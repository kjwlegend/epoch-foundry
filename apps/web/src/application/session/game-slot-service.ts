import { Simulation } from "@fluxloom/sim";
import {
  readSaveImport,
  LEGACY_V7_SIMULATION_PROFILE,
  type SimulationPersistenceProfile
} from "./save-exchange";
import {
  decodeSaveOperationError,
  normalizeSaveOperationError,
  SaveOperationError,
  type SaveExportFile,
  type SessionSaveStatus
} from "./save-management-model";
import type { SaveRepository } from "./save-repository";
import { SerializedOperationQueue } from "./serialized-operation-queue";

interface SessionStatePort {
  getSimulation(): Simulation;
  replaceSimulation(simulation: Simulation): void;
  isProtected(): boolean;
  clearProtected(): void;
}

export class GameSlotService {
  private readonly operations = new SerializedOperationQueue();

  static forSerialized(repository: SaveRepository): GameSlotService {
    return new GameSlotService(repository, null);
  }

  constructor(
    readonly repository: SaveRepository,
    private readonly state: SessionStatePort | null,
    private readonly profile: SimulationPersistenceProfile =
      LEGACY_V7_SIMULATION_PROFILE
  ) {}

  save(): Promise<SessionSaveStatus> {
    const state = this.requireState();
    return this.operations.run(async () => {
      if (state.isProtected()) {
        return "protected";
      }
      const slotId = this.repository.activeSlotId;
      let serialized: string;
      try {
        serialized = this.profile.serializeSimulation(
          state.getSimulation()
        );
      } catch {
        return "failed";
      }
      try {
        await this.repository.writeSlot(slotId, serialized);
        return "saved";
      } catch {
        return "failed";
      }
    });
  }

  create(name: string): Promise<void> {
    const state = this.requireState();
    return this.operations.run(async () => {
      await this.persistCurrentIfWritable();
      const simulation = this.profile.createSimulation();
      try {
        await this.createSlot(
          name,
          this.profile.serializeSimulation(simulation)
        );
        state.replaceSimulation(simulation);
        state.clearProtected();
      } catch (error) {
        throw normalizeSaveOperationError(error, "write-failed");
      }
    });
  }

  switchTo(slotId: string): Promise<void> {
    return this.operations.run(() =>
      this.switchWithinOperation(slotId)
    );
  }

  rename(slotId: string, name: string): Promise<void> {
    return this.operations.run(async () => {
      try {
        await this.repository.renameSlot(slotId, name);
      } catch (error) {
        throw normalizeSaveOperationError(error, "invalid-name");
      }
    });
  }

  delete(slotId: string): Promise<void> {
    const state = this.requireState();
    return this.operations.run(async () => {
      const slots = this.repository.listSlots();
      if (slots.length <= 1) {
        throw new SaveOperationError("last-slot");
      }
      if (slotId === this.repository.activeSlotId) {
        const replacement = slots.find(
          (slot) => slot.id !== slotId
        );
        if (!replacement) {
          throw new SaveOperationError("last-slot");
        }
        await this.persistCurrentIfWritable();
        const simulation = await this.loadSimulation(
          replacement.id
        );
        try {
          await this.repository.deleteSlot(
            slotId,
            replacement.id
          );
        } catch (error) {
          throw normalizeSaveOperationError(
            error,
            "write-failed"
          );
        }
        state.replaceSimulation(simulation);
        state.clearProtected();
        return;
      }
      try {
        await this.repository.deleteSlot(slotId);
      } catch (error) {
        throw normalizeSaveOperationError(error, "unknown-slot");
      }
    });
  }

  restore(slotId: string): Promise<void> {
    const state = this.requireState();
    return this.operations.run(async () => {
      let backup: string | null;
      try {
        backup = await this.repository.readBackup(slotId);
      } catch {
        throw new SaveOperationError("unknown-slot");
      }
      if (backup === null) {
        throw new SaveOperationError("missing-backup");
      }
      let simulation: Simulation;
      try {
        simulation = this.profile.simulationFromSerialized(backup);
      } catch (error) {
        throw decodeSaveOperationError(error);
      }
      try {
        if (!(await this.repository.restoreBackup(slotId))) {
          throw new SaveOperationError("missing-backup");
        }
        if (slotId === this.repository.activeSlotId) {
          state.replaceSimulation(simulation);
          state.clearProtected();
        }
      } catch (error) {
        throw normalizeSaveOperationError(error, "write-failed");
      }
    });
  }

  export(slotId: string): Promise<SaveExportFile> {
    return this.operations.run(async () => {
      let serialized: string | null;
      try {
        serialized = await this.repository.readSlot(slotId);
      } catch {
        throw new SaveOperationError("unknown-slot");
      }
      if (serialized === null) {
        throw new SaveOperationError("unreadable");
      }
      try {
        const slot = this.repository
          .listSlots()
          .find((candidate) => candidate.id === slotId);
        if (!slot) throw new SaveOperationError("unknown-slot");
        return this.profile.createExport(slot.name, serialized);
      } catch (error) {
        throw decodeSaveOperationError(error);
      }
    });
  }

  async import(serialized: string): Promise<void> {
    const state = this.requireState();
    const { simulation, slotName } = readSaveImport(
      serialized,
      this.profile
    );
    await this.operations.run(async () => {
      await this.persistCurrentIfWritable();
      try {
        await this.createSlot(
          slotName,
          this.profile.serializeSimulation(simulation)
        );
        state.replaceSimulation(simulation);
        state.clearProtected();
      } catch (error) {
        throw normalizeSaveOperationError(error, "write-failed");
      }
    });
  }

  close(): Promise<void> {
    return this.operations.drain().then(() => {
      this.repository.close();
    });
  }

  runSerialized<T>(operation: () => Promise<T>): Promise<T> {
    return this.operations.run(operation);
  }

  private async persistCurrentIfWritable(): Promise<void> {
    const state = this.requireState();
    if (state.isProtected()) return;
    try {
      await this.repository.writeActive(
        this.profile.serializeSimulation(state.getSimulation())
      );
    } catch {
      throw new SaveOperationError("write-failed");
    }
  }

  private createSlot(
    name: string,
    serialized: string
  ): Promise<void> {
    const validateSerialized = this.profile.validateSerialized;
    if (validateSerialized) {
      return this.repository
        .createSlotValidated(
          name,
          serialized,
          validateSerialized
        )
        .then(() => undefined);
    }
    return this.repository
      .createSlot(name, serialized)
      .then(() => undefined);
  }

  private async switchWithinOperation(
    slotId: string
  ): Promise<void> {
    if (slotId === this.repository.activeSlotId) return;
    await this.persistCurrentIfWritable();
    const simulation = await this.loadSimulation(slotId);
    try {
      await this.repository.setActiveSlot(slotId);
    } catch (error) {
      throw normalizeSaveOperationError(error, "write-failed");
    }
    const state = this.requireState();
    state.replaceSimulation(simulation);
    state.clearProtected();
  }

  private async loadSimulation(
    slotId: string
  ): Promise<Simulation> {
    let serialized: string | null;
    try {
      serialized = await this.repository.readSlot(slotId);
    } catch {
      throw new SaveOperationError("unknown-slot");
    }
    try {
      return serialized === null
        ? this.profile.createSimulation()
        : this.profile.simulationFromSerialized(serialized);
    } catch (error) {
      throw decodeSaveOperationError(error);
    }
  }

  private requireState(): SessionStatePort {
    if (!this.state) {
      throw new SaveOperationError("storage-unavailable");
    }
    return this.state;
  }

}
