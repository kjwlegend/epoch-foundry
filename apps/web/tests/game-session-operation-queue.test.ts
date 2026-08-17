import { SIMULATION_CONTENT } from "@fluxloom/content";
import { Simulation } from "@fluxloom/sim";
import { describe, expect, it, vi } from "vitest";
import { GameSession } from "../src/application/session/game-session";
import { GameSlotService } from "../src/application/session/game-slot-service";
import type { SaveRepository } from "../src/application/session/save-repository";
import type { SaveSlotSummary } from "../src/application/session/browser-save-repository";

describe("GameSession operation queue", () => {
  it("never lets an older delayed save overwrite a newer snapshot", async () => {
    const repository = new ControlledRepository();
    const session = new GameSession(
      new Simulation(undefined, SIMULATION_CONTENT),
      repository
    );

    const first = session.save();
    await vi.waitFor(() =>
      expect(repository.pendingWrites).toBe(1)
    );
    expect(
      session.simulation.placeBuilding(
        "building.belt",
        { x: 2, y: 2 },
        1
      )
    ).toMatchObject({ ok: true });
    const second = session.save();

    await vi.waitFor(() =>
      expect(repository.pendingWrites).toBe(1)
    );
    repository.completeNextWrite();
    await expect(first).resolves.toBe("saved");
    await vi.waitFor(() =>
      expect(repository.pendingWrites).toBe(1)
    );
    repository.completeNextWrite();
    await expect(second).resolves.toBe("saved");

    expect(
      repository.committed.map((serialized) => {
        const save = JSON.parse(serialized) as {
          readonly buildings: readonly unknown[];
        };
        return save.buildings.length;
      })
    ).toEqual([0, 1]);
  });

  it("captures the active slot and simulation only when a queued save starts", async () => {
    const repository = new QueuedRepository();
    const simulation = new Simulation(undefined, SIMULATION_CONTENT);
    const service = new GameSlotService(repository, {
      getSimulation: () => simulation,
      replaceSimulation: () => undefined,
      isProtected: () => false,
      clearProtected: () => undefined
    });
    let release!: () => void;
    const blocker = service.runSerialized(
      () =>
        new Promise<void>((resolve) => {
          release = resolve;
        })
    );

    const save = service.save();
    await vi.waitFor(() =>
      expect(typeof release).toBe("function")
    );
    repository.activeSlotIdValue = "slot.other";
    expect(
      simulation.placeBuilding("building.belt", { x: 2, y: 2 }, 1)
    ).toMatchObject({ ok: true });
    release();

    await blocker;
    await expect(save).resolves.toBe("saved");
    expect(repository.writes).toHaveLength(1);
    expect(repository.writes[0]?.slotId).toBe("slot.other");
    expect(
      JSON.parse(repository.writes[0]?.serialized ?? "{}").buildings
    ).toHaveLength(1);
    await service.close();
  });

  it("waits for queued saves before closing the repository", async () => {
    const repository = new ControlledRepository();
    const session = new GameSession(
      new Simulation(undefined, SIMULATION_CONTENT),
      repository
    );

    const save = session.save();
    const close = session.close();
    expect(repository.closed).toBe(false);
    await vi.waitFor(() =>
      expect(repository.pendingWrites).toBe(1)
    );
    repository.completeNextWrite();
    await expect(save).resolves.toBe("saved");
    await close;
    expect(repository.closed).toBe(true);
  });
});

class ControlledRepository implements SaveRepository {
  readonly backend = "indexed-db" as const;
  readonly activeSlotId = "slot.default";
  readonly committed: string[] = [];
  closed = false;
  private readonly pending: {
    readonly serialized: string;
    readonly resolve: () => void;
  }[] = [];

  get pendingWrites(): number {
    return this.pending.length;
  }

  listSlots(): readonly SaveSlotSummary[] {
    return [
      {
        id: "slot.default",
        name: "Workshop 1",
        createdAtIso: "2026-07-25T06:00:00.000Z",
        updatedAtIso: "2026-07-25T06:00:00.000Z",
        hasData: this.committed.length > 0,
        hasBackup: this.committed.length > 1
      }
    ];
  }

  readActive(): Promise<string | null> {
    return this.readSlot(this.activeSlotId);
  }

  readSlot(_slotId?: string): Promise<string | null> {
    return Promise.resolve(this.committed.at(-1) ?? null);
  }

  readBackup(): Promise<string | null> {
    return Promise.resolve(this.committed.at(-2) ?? null);
  }

  writeActive(serialized: string): Promise<void> {
    return this.writeSlot(this.activeSlotId, serialized);
  }

  writeSlot(
    _slotId: string,
    serialized: string
  ): Promise<void> {
    return new Promise((resolve) => {
      this.pending.push({ serialized, resolve });
    });
  }

  createSlot(): Promise<SaveSlotSummary> {
    return Promise.reject(new Error("Not used"));
  }

  createSlotValidated(): Promise<SaveSlotSummary> {
    return Promise.reject(new Error("Not used"));
  }

  setActiveSlot(): Promise<void> {
    return Promise.reject(new Error("Not used"));
  }

  renameSlot(): Promise<void> {
    return Promise.reject(new Error("Not used"));
  }

  deleteSlot(): Promise<void> {
    return Promise.reject(new Error("Not used"));
  }

  restoreBackup(): Promise<boolean> {
    return Promise.reject(new Error("Not used"));
  }

  close(): void {
    this.closed = true;
  }

  completeNextWrite(): void {
    const operation = this.pending.shift();
    if (!operation) throw new Error("No pending save write");
    this.committed.push(operation.serialized);
    operation.resolve();
  }
}

class QueuedRepository implements SaveRepository {
  readonly backend = "indexed-db" as const;
  activeSlotIdValue = "slot.default";
  readonly writes: Array<{
    readonly slotId: string;
    readonly serialized: string;
  }> = [];

  get activeSlotId(): string {
    return this.activeSlotIdValue;
  }

  listSlots(): readonly SaveSlotSummary[] {
    return [
      {
        id: "slot.default",
        name: "Workshop 1",
        createdAtIso: "2026-07-25T06:00:00.000Z",
        updatedAtIso: "2026-07-25T06:00:00.000Z",
        hasData: true,
        hasBackup: false
      },
      {
        id: "slot.other",
        name: "Workshop 2",
        createdAtIso: "2026-07-25T06:00:00.000Z",
        updatedAtIso: "2026-07-25T06:00:00.000Z",
        hasData: true,
        hasBackup: false
      }
    ];
  }

  readActive(): Promise<string | null> {
    return Promise.resolve(null);
  }

  readSlot(): Promise<string | null> {
    return Promise.resolve(null);
  }

  readBackup(): Promise<string | null> {
    return Promise.resolve(null);
  }

  writeActive(serialized: string): Promise<void> {
    return this.writeSlot(this.activeSlotId, serialized);
  }

  writeSlot(slotId: string, serialized: string): Promise<void> {
    this.writes.push({ slotId, serialized });
    return Promise.resolve();
  }

  createSlot(): Promise<SaveSlotSummary> {
    return Promise.reject(new Error("Not used"));
  }

  createSlotValidated(): Promise<SaveSlotSummary> {
    return Promise.reject(new Error("Not used"));
  }

  setActiveSlot(slotId: string): Promise<void> {
    this.activeSlotIdValue = slotId;
    return Promise.resolve();
  }

  renameSlot(): Promise<void> {
    return Promise.reject(new Error("Not used"));
  }

  deleteSlot(): Promise<void> {
    return Promise.reject(new Error("Not used"));
  }

  restoreBackup(): Promise<boolean> {
    return Promise.reject(new Error("Not used"));
  }

  close(): void {}
}
