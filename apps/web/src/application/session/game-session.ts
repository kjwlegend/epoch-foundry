import { Simulation, TICKS_PER_SECOND } from "@fluxloom/sim";
import { BrowserSaveRepository } from "./browser-save-repository";
import { GameSlotService } from "./game-slot-service";
import { IndexedDbSaveRepository } from "./indexed-db-save-repository";
import {
  createProtectedSaveExport,
  LEGACY_V7_SIMULATION_PROFILE,
  type SimulationPersistenceProfile
} from "./save-exchange";
import {
  SaveOperationError,
  type ProtectedSaveReason,
  type ProtectedSaveRecovery,
  type SaveExportFile,
  type SaveManagementState,
  type SessionSaveStatus
} from "./save-management-model";
import {
  saveFactsFromSnapshots,
  saveFactsFromSerializedCatalog,
  type SaveFacts
} from "./save-slot-facts";
import type { SaveRepository } from "./save-repository";
import {
  CURRENT_SAVE_STORAGE_NAMESPACE,
  resetLegacySaveStorage
} from "./save-storage-generation";

export {
  SaveOperationError
} from "./save-management-model";
export type {
  ProtectedSaveReason,
  ProtectedSaveRecovery,
  SaveFacts,
  SaveExportFile,
  SaveManagementState,
  SaveOperationErrorCode,
  SessionSaveStatus
} from "./save-management-model";

export type SessionLoadStatus =
  | "new"
  | "restored"
  | "storage-unavailable"
  | "unsupported-older"
  | "unsupported-newer"
  | "unreadable";

export interface LoadedGameSession {
  readonly session: GameSession;
  readonly loadStatus: SessionLoadStatus;
}

export interface ProtectedSaveSource {
  readonly slotId: string;
  readonly slotName: string;
  readonly reason: ProtectedSaveReason;
  readonly serialized: string;
}

export class GameSession {
  private simulationValue: Simulation;
  private protectedSave: ProtectedSaveSource | null;
  private slotFacts = new Map<string, SaveFacts | null>();
  private slotLoadable = new Map<string, boolean>();
  private readonly slots: GameSlotService | null;
  private ephemeralQaResetFactory:
    | (() => Simulation)
    | null = null;

  constructor(
    simulation: Simulation,
    repository: SaveRepository | null,
    protectedSave: ProtectedSaveSource | null = null,
    private readonly profile: SimulationPersistenceProfile =
      LEGACY_V7_SIMULATION_PROFILE
  ) {
    this.simulationValue = simulation;
    this.protectedSave = protectedSave;
    this.slots = repository
      ? new GameSlotService(repository, {
          getSimulation: () => this.simulationValue,
          replaceSimulation: (next) => {
            this.simulationValue = next;
          },
          isProtected: () => this.protectedSave !== null,
          clearProtected: () => {
            this.protectedSave = null;
          }
        }, this.profile)
      : null;
  }

  static createEphemeralQa(
    simulation: Simulation,
    resetFactory: () => Simulation
  ): GameSession {
    const session = new GameSession(simulation, null);
    const source = simulation.toSave();
    session.ephemeralQaResetFactory = () => {
      const reset = resetFactory();
      const resetSave = reset.toSave();
      if (
        resetSave.contentVersion !== source.contentVersion ||
        resetSave.rulesetVersion !== source.rulesetVersion
      ) {
        throw new Error(
          "Ephemeral QA reset must preserve content and ruleset versions"
        );
      }
      return reset;
    };
    return session;
  }

  static async loadFromBrowser(
    profile: SimulationPersistenceProfile =
      LEGACY_V7_SIMULATION_PROFILE
  ): Promise<LoadedGameSession> {
    try {
      await resetLegacySaveStorage(window.localStorage, window.indexedDB);
    } catch {
      return temporarySession("storage-unavailable", profile);
    }
    const fallback = BrowserSaveRepository.create(
      CURRENT_SAVE_STORAGE_NAMESPACE
    );
    let repository: SaveRepository | null = null;
    try {
      repository = await IndexedDbSaveRepository.create(
        window.indexedDB,
        null
      );
    } catch {
      repository = fallback;
    }
    if (!repository) {
      return temporarySession("storage-unavailable", profile);
    }
    return GameSession.loadFromRepository(repository, profile);
  }

  static async loadFromRepository(
    repository: SaveRepository,
    profile: SimulationPersistenceProfile =
      LEGACY_V7_SIMULATION_PROFILE
  ): Promise<LoadedGameSession> {
    let serialized: string | null;
    try {
      serialized = await repository.readActive();
    } catch {
      repository.close();
      return temporarySession("storage-unavailable", profile);
    }

    if (serialized === null) {
      return {
        session: new GameSession(
          profile.createSimulation(),
          repository,
          null,
          profile
        ),
        loadStatus: "new"
      };
    }

    try {
      return {
        session: new GameSession(
          profile.simulationFromSerialized(serialized),
          repository,
          null,
          profile
        ),
        loadStatus: "restored"
      };
    } catch {
      const reason = protectedReason(
        serialized,
        profile.schemaVersion
      );
      const slot =
        repository
          .listSlots()
          .find(
            (candidate) =>
              candidate.id === repository.activeSlotId
          ) ?? null;
      return {
        session: new GameSession(
          profile.createSimulation(),
          repository,
          {
            slotId: repository.activeSlotId,
            slotName: slot?.name ?? "Workshop",
            reason,
            serialized
          },
          profile
        ),
        loadStatus: reason
      };
    }
  }

  get simulation(): Simulation {
    return this.simulationValue;
  }

  get saveManagement(): SaveManagementState {
    if (!this.slots) {
      return {
        available: false,
        operationPending: false,
        backend: null,
        activeSlotId: "",
        slots: [],
        protectedRecovery: null
      };
    }
    return {
      available: true,
      operationPending: false,
      backend: this.slots.repository.backend,
      activeSlotId: this.slots.repository.activeSlotId,
      slots: this.slots.repository.listSlots(),
      protectedRecovery: this.protectedRecovery,
      activeFacts: this.protectedSave
        ? saveFactsFromSerializedCatalog(
            this.protectedSave.serialized,
            TICKS_PER_SECOND
          )
        : saveFactsFromSnapshots(
            this.simulationValue.summarySnapshot(),
            this.simulationValue.civilizationSnapshot(),
            TICKS_PER_SECOND
          ),
      slotFacts: Object.fromEntries(this.slotFacts),
      slotLoadable: Object.fromEntries(this.slotLoadable)
    };
  }

  /**
   * Decode each slot through the active persistence profile while holding the
   * same serialized queue used by writes. Older content tuples may expose only
   * their stable catalog facts; restore eligibility remains a separate result.
   * Missing or structurally unsafe bytes still fail closed to null.
   */
  refreshSlotFacts(): Promise<void> {
    if (!this.slots) {
      this.slotFacts = new Map();
      this.slotLoadable = new Map();
      return Promise.resolve();
    }
    return this.slots.runSerialized(async () => {
      const facts = new Map<string, SaveFacts | null>();
      const loadable = new Map<string, boolean>();
      for (const slot of this.slots!.repository.listSlots()) {
        let serialized: string | null;
        try {
          serialized = await this.slots!.repository.readSlot(slot.id);
        } catch {
          facts.set(slot.id, null);
          loadable.set(slot.id, false);
          continue;
        }
        if (serialized === null) {
          facts.set(slot.id, null);
          loadable.set(slot.id, false);
          continue;
        }
        try {
          const simulation =
            this.profile.simulationFromSerialized(serialized);
          facts.set(
            slot.id,
            saveFactsFromSnapshots(
              simulation.summarySnapshot(),
              simulation.civilizationSnapshot(),
              TICKS_PER_SECOND
            )
          );
          loadable.set(slot.id, true);
        } catch {
          facts.set(
            slot.id,
            saveFactsFromSerializedCatalog(
              serialized,
              TICKS_PER_SECOND
            )
          );
          loadable.set(slot.id, false);
        }
      }
      this.slotFacts = facts;
      this.slotLoadable = loadable;
    });
  }

  get protectedRecovery(): ProtectedSaveRecovery | null {
    if (!this.protectedSave) return null;
    return {
      slotId: this.protectedSave.slotId,
      slotName: this.protectedSave.slotName,
      reason: this.protectedSave.reason,
      byteLength: new TextEncoder().encode(
        this.protectedSave.serialized
      ).byteLength
    };
  }

  reset(): boolean {
    if (this.protectedSave) return false;
    this.simulationValue = this.ephemeralQaResetFactory
      ? this.ephemeralQaResetFactory()
      : this.profile.createSimulation();
    return true;
  }

  save(): Promise<SessionSaveStatus> {
    if (this.ephemeralQaResetFactory) {
      return Promise.resolve("saved");
    }
    return this.slots
      ? this.slots.save()
      : Promise.resolve("storage-unavailable");
  }

  /**
   * Homepage continuation is a startup-only operation: no simulation has run
   * yet, so select the newest persisted slot without first rewriting the old
   * active slot and accidentally making it look newest.
   */
  openLatestSlot(): Promise<void> {
    const slots = this.requireSlots();
    return slots.runSerialized(async () => {
      const latest = slots.repository
        .listSlots()
        .find((slot) => slot.hasData);
      if (!latest || latest.id === slots.repository.activeSlotId) return;

      let serialized: string | null;
      try {
        serialized = await slots.repository.readSlot(latest.id);
      } catch {
        throw new SaveOperationError("unknown-slot");
      }
      if (serialized === null) return;

      let simulation: Simulation;
      try {
        simulation = this.profile.simulationFromSerialized(serialized);
      } catch {
        await slots.repository.setActiveSlot(latest.id);
        this.simulationValue = this.profile.createSimulation();
        this.protectedSave = {
          slotId: latest.id,
          slotName: latest.name,
          reason: protectedReason(serialized, this.profile.schemaVersion),
          serialized
        };
        return;
      }

      try {
        await slots.repository.setActiveSlot(latest.id);
      } catch {
        throw new SaveOperationError("write-failed");
      }
      this.simulationValue = simulation;
      this.protectedSave = null;
    });
  }

  createSlot(name: string): Promise<void> {
    return this.requireSlots().create(name);
  }

  switchSlot(slotId: string): Promise<void> {
    return this.requireSlots().switchTo(slotId);
  }

  renameSlot(slotId: string, name: string): Promise<void> {
    return this.requireSlots().rename(slotId, name);
  }

  deleteSlot(slotId: string): Promise<void> {
    return this.requireSlots().delete(slotId);
  }

  restoreBackup(slotId: string): Promise<void> {
    return this.requireSlots().restore(slotId);
  }

  exportSlot(slotId: string): Promise<SaveExportFile> {
    return this.requireSlots().export(slotId);
  }

  exportProtectedSave(): Promise<SaveExportFile> {
    if (!this.protectedSave) {
      return Promise.reject(new SaveOperationError("unreadable"));
    }
    return Promise.resolve(
      createProtectedSaveExport(
        this.protectedSave.slotName,
        this.protectedSave.reason,
        this.protectedSave.serialized
      )
    );
  }

  importSlot(serialized: string): Promise<void> {
    return this.requireSlots().import(serialized);
  }

  close(): Promise<void> {
    return this.slots?.close() ?? Promise.resolve();
  }

  private requireSlots(): GameSlotService {
    if (!this.slots) {
      throw new SaveOperationError("storage-unavailable");
    }
    return this.slots;
  }
}

function temporarySession(
  loadStatus: SessionLoadStatus,
  profile: SimulationPersistenceProfile
): LoadedGameSession {
  return {
    session: new GameSession(
      profile.createSimulation(),
      null,
      null,
      profile
    ),
    loadStatus
  };
}

function protectedReason(
  serialized: string,
  supportedSchemaVersion: number
): ProtectedSaveReason {
  try {
    const value = JSON.parse(serialized) as {
      readonly schemaVersion?: unknown;
    };
    if (
      typeof value.schemaVersion === "number" &&
      Number.isSafeInteger(value.schemaVersion)
    ) {
      if (value.schemaVersion < supportedSchemaVersion) {
        return "unsupported-older";
      }
      if (value.schemaVersion > supportedSchemaVersion) {
        return "unsupported-newer";
      }
    }
  } catch {
    // Malformed JSON is protected as unreadable below.
  }
  return "unreadable";
}
