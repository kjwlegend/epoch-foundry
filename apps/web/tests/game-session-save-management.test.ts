import { SIMULATION_CONTENT } from "@fluxloom/content";
import {
  CURRENT_SAVE_SCHEMA_VERSION,
  Simulation,
  encodeSave
} from "@fluxloom/sim";
import { describe, expect, it } from "vitest";
import {
  BrowserSaveRepository,
  DEFAULT_SLOT_ID
} from "../src/application/session/browser-save-repository";
import {
  GameSession,
  SaveOperationError
} from "../src/application/session/game-session";

describe("GameSession save management", () => {
  it.each([
    {
      label: "retired older schema",
      serialized:
        '{"schemaVersion":6,"retiredMarker":"byte-exact"}',
      reason: "unsupported-older" as const
    },
    {
      label: "future schema",
      serialized:
        '{"schemaVersion":8,"futureMarker":"byte-exact"}',
      reason: "unsupported-newer" as const
    },
    {
      label: "unreadable current schema",
      serialized: `{"schemaVersion":${CURRENT_SAVE_SCHEMA_VERSION},"broken":true}`,
      reason: "unreadable" as const
    },
    {
      label: "non-integer schema",
      serialized: '{"schemaVersion":6.5,"marker":"byte-exact"}',
      reason: "unreadable" as const
    }
  ])(
    "protects $label bytes during browser repository load",
    async ({ serialized, reason }) => {
      const storage = new MemoryStorage();
      const repository = BrowserSaveRepository.fromStorage(storage, {
        now: () => new Date("2026-07-25T06:00:00.000Z")
      });
      await repository.writeActive(serialized);
      const before = storage.snapshot();

      const loaded =
        await GameSession.loadFromRepository(repository);

      expect(loaded.loadStatus).toBe(reason);
      expect(
        loaded.session.saveManagement.protectedRecovery
      ).toMatchObject({
        slotId: "slot.default",
        reason,
        byteLength: serialized.length
      });
      await expect(loaded.session.save()).resolves.toBe(
        "protected"
      );
      expect(loaded.session.reset()).toBe(false);
      await expect(loaded.session.save()).resolves.toBe(
        "protected"
      );
      await expect(loaded.session.save()).resolves.toBe(
        "protected"
      );
      expect(storage.snapshot()).toEqual(before);
      await expect(
        loaded.session.exportProtectedSave()
      ).resolves.toMatchObject({ serialized });
    }
  );

  it("starts a new session only for a genuinely missing canonical", async () => {
    const storage = new MemoryStorage();
    const repository = BrowserSaveRepository.fromStorage(storage, {
      now: () => new Date("2026-07-25T06:00:00.000Z")
    });

    const loaded =
      await GameSession.loadFromRepository(repository);

    expect(loaded.loadStatus).toBe("new");
    expect(
      loaded.session.saveManagement.protectedRecovery
    ).toBeNull();
    expect(storage.snapshot()).toEqual({});
  });

  it("opens the most recently saved populated slot for homepage continuation", async () => {
    const storage = new MemoryStorage();
    let now = "2026-08-19T00:00:00.000Z";
    const repository = BrowserSaveRepository.fromStorage(storage, {
      now: () => new Date(now),
      createId: () => "slot.latest"
    });
    const original = new Simulation(undefined, SIMULATION_CONTENT);
    await repository.writeActive(encodeSave(original.toSave()));

    const latestSimulation = new Simulation(undefined, SIMULATION_CONTENT);
    expect(
      latestSimulation.placeBuilding("building.belt", { x: 2, y: 2 }, 1)
    ).toMatchObject({ ok: true });
    now = "2026-08-19T00:05:00.000Z";
    const latest = await repository.createSlot(
      "Latest",
      encodeSave(latestSimulation.toSave())
    );
    await repository.setActiveSlot(DEFAULT_SLOT_ID);

    const loaded = await GameSession.loadFromRepository(repository);
    expect(loaded.session.simulation.snapshot().buildings).toHaveLength(0);

    await loaded.session.openLatestSlot();

    expect(loaded.session.saveManagement.activeSlotId).toBe(latest.id);
    expect(
      loaded.session.simulation.getBuilding({ x: 2, y: 2 })?.kind
    ).toBe("belt");
  });

  it("protects an empty canonical without falling back to its backup", async () => {
    const validBackup = encodeSave(
      new Simulation(undefined, SIMULATION_CONTENT).toSave()
    );
    const storage = new MemoryStorage();
    storage.setItem("epoch-foundry.save.g2", "");
    storage.setItem("epoch-foundry.save.g2.backup", validBackup);
    const repository = BrowserSaveRepository.fromStorage(storage, {
      now: () => new Date("2026-07-25T06:00:00.000Z")
    });
    const before = storage.snapshot();

    const loaded =
      await GameSession.loadFromRepository(repository);

    expect(loaded.loadStatus).toBe("unreadable");
    expect(
      loaded.session.saveManagement.protectedRecovery
    ).toMatchObject({
      slotId: "slot.default",
      reason: "unreadable",
      byteLength: 0
    });
    await expect(loaded.session.save()).resolves.toBe(
      "protected"
    );
    await expect(repository.readActive()).resolves.toBe("");
    await expect(
      repository.readBackup("slot.default")
    ).resolves.toBe(validBackup);
    expect(storage.snapshot()).toEqual(before);
  });

  it("exports and imports a validated world as a new active slot", async () => {
    const { session } = createSession();
    expect(
      session.simulation.placeBuilding(
        "building.belt",
        { x: 2, y: 2 },
        1
      )
    ).toMatchObject({ ok: true });
    await expect(session.save()).resolves.toBe("saved");

    const exported = await session.exportSlot(
      session.saveManagement.activeSlotId
    );
    await session.createSlot("Empty branch");
    expect(session.simulation.snapshot().buildings).toHaveLength(0);

    await session.importSlot(exported.serialized);

    expect(session.saveManagement.slots).toHaveLength(3);
    expect(session.simulation.getBuilding({ x: 2, y: 2 })?.kind).toBe(
      "belt"
    );
    expect(exported.filename).toMatch(/\.epoch-foundry\.json$/);
  });

  it("does not replace the current slot when import validation fails", async () => {
    const { session, storage } = createSession();
    await session.save();
    const before = storage.snapshot();
    const activeBefore = session.saveManagement.activeSlotId;

    await expect(
      session.importSlot(
        JSON.stringify({
          format: "fluxloom-save-export",
          exportVersion: 1,
          slotName: "Broken",
          save: { schemaVersion: CURRENT_SAVE_SCHEMA_VERSION }
        })
      )
    ).rejects.toBeInstanceOf(SaveOperationError);

    expect(session.saveManagement.activeSlotId).toBe(activeBefore);
    expect(storage.snapshot()).toEqual(before);
  });

  it("classifies oversized, malformed, and future imports without mutation", async () => {
    const { session, storage } = createSession();
    await session.save();
    const before = storage.snapshot();
    const cases = [
      {
        serialized: "x".repeat(5 * 1024 * 1024 + 1),
        code: "import-too-large"
      },
      {
        serialized: "{}",
        code: "import-format"
      },
      {
        serialized: JSON.stringify({
          format: "fluxloom-save-export",
          exportVersion: 1,
          slotName: "Future",
          save: { schemaVersion: 8 }
        }),
        code: "unsupported-newer"
      },
      {
        serialized: JSON.stringify({
          format: "fluxloom-save-export",
          exportVersion: 1,
          slotName: "Retired",
          save: { schemaVersion: 6 }
        }),
        code: "unsupported-older"
      },
      {
        serialized: JSON.stringify({
          format: "fluxloom-save-export",
          exportVersion: 1,
          slotName: "Fractional",
          save: { schemaVersion: 6.5 }
        }),
        code: "unreadable"
      }
    ] as const;

    for (const candidate of cases) {
      await expect(
        session.importSlot(candidate.serialized)
      ).rejects.toMatchObject({ code: candidate.code });
      expect(storage.snapshot()).toEqual(before);
    }
  });

  it("switches away safely before deleting the active slot", async () => {
    const { session } = createSession();
    await session.save();
    await session.createSlot("Second");
    const secondId = session.saveManagement.activeSlotId;

    await session.deleteSlot(secondId);

    expect(session.saveManagement.slots).toHaveLength(1);
    expect(session.saveManagement.activeSlotId).not.toBe(secondId);
  });

  it("atomically rejects an empty named canonical without touching its backup", async () => {
    const storage = new MemoryStorage();
    const repository = BrowserSaveRepository.fromStorage(storage, {
      now: () => new Date("2026-07-25T06:00:00.000Z"),
      createId: () => "slot.empty-target"
    });
    const valid = encodeSave(
      new Simulation(undefined, SIMULATION_CONTENT).toSave()
    );
    await repository.writeActive(valid);
    const target = await repository.createSlot(
      "Empty target",
      valid
    );
    await repository.writeSlot(target.id, "");
    await repository.setActiveSlot(DEFAULT_SLOT_ID);
    const session = new GameSession(
      new Simulation(undefined, SIMULATION_CONTENT),
      repository
    );
    const simulationBefore = session.simulation;
    const targetBefore = {
      canonical: await repository.readSlot(target.id),
      backup: await repository.readBackup(target.id)
    };

    await expect(session.switchSlot(target.id)).rejects.toMatchObject({
      code: "unreadable"
    });

    expect(session.saveManagement.activeSlotId).toBe(DEFAULT_SLOT_ID);
    expect(session.saveManagement.protectedRecovery).toBeNull();
    expect(session.simulation).toBe(simulationBefore);
    await expect(session.save()).resolves.toBe("saved");
    await expect(repository.readSlot(target.id)).resolves.toBe(
      targetBefore.canonical
    );
    await expect(repository.readBackup(target.id)).resolves.toBe(
      targetBefore.backup
    );
    await expect(repository.readActive()).resolves.not.toBe("");
    await expect(session.exportSlot(target.id)).rejects.toMatchObject({
      code: "unreadable"
    });
  });

  it("classifies an empty backup as unreadable and a missing backup as absent", async () => {
    const valid = encodeSave(
      new Simulation(undefined, SIMULATION_CONTENT).toSave()
    );
    const storage = new MemoryStorage();
    storage.setItem("epoch-foundry.save.g2", valid);
    storage.setItem("epoch-foundry.save.g2.backup", "");
    const repository = BrowserSaveRepository.fromStorage(storage, {
      now: () => new Date("2026-07-25T06:00:00.000Z")
    });
    const loaded =
      await GameSession.loadFromRepository(repository);
    const before = storage.snapshot();

    await expect(
      loaded.session.restoreBackup(DEFAULT_SLOT_ID)
    ).rejects.toMatchObject({ code: "unreadable" });
    expect(storage.snapshot()).toEqual(before);

    const missing = createSession();
    await expect(
      missing.session.restoreBackup(DEFAULT_SLOT_ID)
    ).rejects.toMatchObject({ code: "missing-backup" });
  });

  it("keeps the active protected session unchanged when atomic deletion fails", async () => {
    const storage = new MemoryStorage();
    const repository = BrowserSaveRepository.fromStorage(storage, {
      now: () => new Date("2026-07-25T06:00:00.000Z"),
      createId: () => "slot.healthy"
    });
    const protectedBytes =
      '{"schemaVersion":99,"futureMarker":"keep"}';
    await repository.writeActive(protectedBytes);
    await repository.createSlot(
      "Healthy",
      encodeSave(
        new Simulation(undefined, SIMULATION_CONTENT).toSave()
      )
    );
    await repository.setActiveSlot("slot.default");
    const session = new GameSession(
      new Simulation(undefined, SIMULATION_CONTENT),
      repository,
      {
        slotId: "slot.default",
        slotName: "Workshop 1",
        reason: "unsupported-newer",
        serialized: protectedBytes
      }
    );
    storage.rejectNextWriteTo("epoch-foundry.save.g2.index.pending");

    await expect(
      session.deleteSlot("slot.default")
    ).rejects.toMatchObject({ code: "write-failed" });

    expect(session.saveManagement.activeSlotId).toBe(
      "slot.default"
    );
    expect(session.saveManagement.protectedRecovery).not.toBeNull();
    await expect(
      repository.readSlot("slot.default")
    ).resolves.toBe(protectedBytes);
  });

  it("preserves and exports protected bytes until switching to a healthy slot", async () => {
    const storage = new MemoryStorage();
    let nextId = 1;
    const repository = BrowserSaveRepository.fromStorage(storage, {
      now: () => new Date("2026-07-25T06:00:00.000Z"),
      createId: () => `slot.protected-${nextId++}`
    });
    const original =
      '{"schemaVersion":99,"futureMarker":"byte-exact"}';
    await repository.writeActive(original);
    const healthy = await repository.createSlot(
      "Healthy",
      encodeSave(
        new Simulation(undefined, SIMULATION_CONTENT).toSave()
      )
    );
    await repository.setActiveSlot("slot.default");
    const session = new GameSession(
      new Simulation(undefined, SIMULATION_CONTENT),
      repository,
      {
        slotId: "slot.default",
        slotName: "Workshop 1",
        reason: "unsupported-newer",
        serialized: original
      }
    );
    const before = storage.snapshot();

    await expect(session.save()).resolves.toBe("protected");
    expect(storage.snapshot()).toEqual(before);
    await expect(session.exportProtectedSave()).resolves.toMatchObject({
      serialized: original,
      filename:
        "Workshop-1.protected-unsupported-newer.json"
    });
    expect(
      session.saveManagement.protectedRecovery
    ).toMatchObject({
      slotId: "slot.default",
      reason: "unsupported-newer",
      byteLength: original.length
    });

    await session.switchSlot(healthy.id);

    expect(session.saveManagement.protectedRecovery).toBeNull();
    await expect(
      repository.readSlot("slot.default")
    ).resolves.toBe(original);
    await expect(session.save()).resolves.toBe("saved");
  });

  it("restores a validated backup without losing the protected primary", async () => {
    const { session: seedSession, storage } = createSession();
    await expect(seedSession.save()).resolves.toBe("saved");
    const valid = storage.getItem("epoch-foundry.save.g2");
    expect(valid).not.toBeNull();
    const repository = BrowserSaveRepository.fromStorage(storage, {
      now: () => new Date("2026-07-25T06:00:00.000Z")
    });
    const corrupted =
      `{"schemaVersion":${CURRENT_SAVE_SCHEMA_VERSION},"broken":true}`;
    await repository.writeActive(corrupted);
    const session = new GameSession(
      new Simulation(undefined, SIMULATION_CONTENT),
      repository,
      {
        slotId: "slot.default",
        slotName: "Workshop 1",
        reason: "unreadable",
        serialized: corrupted
      }
    );

    await expect(
      session.exportProtectedSave()
    ).resolves.toMatchObject({
      serialized: corrupted,
      filename: "Workshop-1.protected-unreadable.json"
    });
    await session.restoreBackup("slot.default");

    expect(session.saveManagement.protectedRecovery).toBeNull();
    await expect(repository.readActive()).resolves.toBe(valid);
    await expect(
      repository.readBackup("slot.default")
    ).resolves.toBe(corrupted);
    expect(session.simulation.snapshot().buildings).toHaveLength(0);
  });
});

function createSession(): {
  readonly session: GameSession;
  readonly storage: MemoryStorage;
} {
  const storage = new MemoryStorage();
  let nextId = 1;
  const repository = BrowserSaveRepository.fromStorage(storage, {
    now: () => new Date("2026-07-25T06:00:00.000Z"),
    createId: () => `slot.session-${nextId++}`
  });
  return {
    session: new GameSession(
      new Simulation(undefined, SIMULATION_CONTENT),
      repository
    ),
    storage
  };
}

class MemoryStorage implements Storage {
  private readonly values = new Map<string, string>();
  private rejectedWriteKey: string | null = null;

  get length(): number {
    return this.values.size;
  }

  clear(): void {
    this.values.clear();
  }

  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  key(index: number): string | null {
    return [...this.values.keys()].sort()[index] ?? null;
  }

  removeItem(key: string): void {
    this.values.delete(key);
  }

  setItem(key: string, value: string): void {
    if (key === this.rejectedWriteKey) {
      this.rejectedWriteKey = null;
      throw new DOMException(
        "Injected storage failure",
        "QuotaExceededError"
      );
    }
    this.values.set(key, value);
  }

  rejectNextWriteTo(key: string): void {
    this.rejectedWriteKey = key;
  }

  snapshot(): Readonly<Record<string, string>> {
    return Object.fromEntries(
      [...this.values.entries()].sort(([a], [b]) =>
        a.localeCompare(b)
      )
    );
  }
}
