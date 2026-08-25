import { describe, expect, it } from "vitest";
import {
  BrowserSaveRepository,
  DEFAULT_SLOT_ID
} from "../src/application/session/browser-save-repository";
import {
  MvpV8SessionTransaction
} from "../src/application/session/mvp-v8-session-transaction";
import {
  createImportEnvelope,
  createMvpV8Serialized,
  MVP_V8_CONTEXT
} from "./support/mvp-v8-session-candidate";

describe("BrowserSaveRepository", () => {
  it("lists slots by most recent successful save first", async () => {
    const storage = new MemoryStorage();
    let now = "2026-08-19T00:00:00.000Z";
    const ids = ["slot.second", "slot.third"];
    const repository = BrowserSaveRepository.fromStorage(storage, {
      now: () => new Date(now),
      createId: () => ids.shift() ?? "slot.unexpected"
    });

    await repository.writeActive("default");
    now = "2026-08-19T00:01:00.000Z";
    const second = await repository.createSlot("Second", "second");
    now = "2026-08-19T00:02:00.000Z";
    const third = await repository.createSlot("Third", "third");
    now = "2026-08-19T00:03:00.000Z";
    await repository.writeSlot(second.id, "second-newest");

    expect(repository.listSlots().map((slot) => slot.id)).toEqual([
      second.id,
      third.id,
      DEFAULT_SLOT_ID
    ]);
  });

  it("publishes a validated candidate only after read-back and explicit activation", async () => {
    const storage = new MemoryStorage();
    const repository = repositoryFor(storage, "slot.validated");
    await repository.writeActive("default");
    const activeBefore = repository.activeSlotId;
    const observedActive: string[] = [];

    const candidate = await repository.createSlotValidated(
      "Candidate",
      "candidate",
      (readBack) => {
        observedActive.push(repository.activeSlotId);
        expect(readBack).toBe("candidate");
      }
    );

    expect(observedActive).toEqual([activeBefore]);
    expect(repository.activeSlotId).toBe(candidate.id);
    expect(repository.listSlots().map(({ id }) => id)).toEqual([
      DEFAULT_SLOT_ID,
      candidate.id
    ]);
    await expect(repository.readSlot(candidate.id)).resolves.toBe(
      "candidate"
    );
  });

  it("leaves localStorage and visible metadata unchanged when validation throws", async () => {
    const storage = new MemoryStorage();
    const repository = repositoryFor(storage, "slot.invalid");
    await repository.writeActive("default");
    const before = storage.snapshot();

    await expect(
      repository.createSlotValidated(
        "Candidate",
        "tampered",
        () => {
          throw new Error("Sim validator rejected candidate");
        }
      )
    ).rejects.toMatchObject({
      code: "validated-slot-failed",
      primaryStage: "validate",
      secondary: null,
      unindexedResidue: false,
      primaryCause: { message: "Sim validator rejected candidate" }
    });

    expect(repository.activeSlotId).toBe(DEFAULT_SLOT_ID);
    expect(repository.listSlots()).toHaveLength(1);
    expect(storage.snapshot()).toEqual(before);
    const reopened = repositoryFor(storage, "slot.invalid-reopened");
    expect(reopened.activeSlotId).toBe(DEFAULT_SLOT_ID);
    expect(reopened.listSlots()).toHaveLength(1);
    await expect(reopened.readActive()).resolves.toBe("default");
  });

  it("leaves localStorage and visible metadata unchanged when candidate read-back fails", async () => {
    const storage = new MemoryStorage();
    const repository = repositoryFor(storage, "slot.read-failure");
    await repository.writeActive("default");
    const candidateKey = "epoch-foundry.save.g2.slot.slot.read-failure";
    storage.failOnGetCall(candidateKey, 4);
    const before = storage.snapshot();

    await expect(
      repository.createSlotValidated(
        "Candidate",
        "candidate",
        () => undefined
      )
    ).rejects.toMatchObject({
      code: "validated-slot-failed",
      primaryStage: "read-back"
    });

    expect(repository.activeSlotId).toBe(DEFAULT_SLOT_ID);
    expect(repository.listSlots()).toHaveLength(1);
    expect(storage.snapshot()).toEqual(before);
    const reopened = repositoryFor(storage, "slot.read-reopened");
    expect(reopened.activeSlotId).toBe(DEFAULT_SLOT_ID);
    expect(reopened.listSlots()).toHaveLength(1);
    await expect(reopened.readActive()).resolves.toBe("default");
  });

  it("leaves localStorage and visible metadata unchanged when candidate write fails", async () => {
    const storage = new MemoryStorage();
    const repository = repositoryFor(storage, "slot.write-failure");
    await repository.writeActive("default");
    storage.failNextSet("epoch-foundry.save.g2.slot.slot.write-failure.pending");
    const before = storage.snapshot();

    await expect(
      repository.createSlotValidated(
        "Candidate",
        "candidate",
        () => undefined
      )
    ).rejects.toMatchObject({
      code: "validated-slot-failed",
      primaryStage: "write"
    });

    expect(repository.activeSlotId).toBe(DEFAULT_SLOT_ID);
    expect(repository.listSlots()).toHaveLength(1);
    expect(storage.snapshot()).toEqual(before);
    const reopened = repositoryFor(storage, "slot.write-reopened");
    expect(reopened.activeSlotId).toBe(DEFAULT_SLOT_ID);
    expect(reopened.listSlots()).toHaveLength(1);
    await expect(reopened.readActive()).resolves.toBe("default");
  });

  it("leaves localStorage and visible metadata unchanged when active metadata commit fails", async () => {
    const storage = new MemoryStorage();
    const repository = repositoryFor(storage, "slot.metadata-failure");
    await repository.writeActive("default");
    storage.failNextSet("epoch-foundry.save.g2.index");
    const before = storage.snapshot();

    await expect(
      repository.createSlotValidated(
        "Candidate",
        "candidate",
        () => undefined
      )
    ).rejects.toMatchObject({
      code: "validated-slot-failed",
      primaryStage: "publish"
    });

    expect(repository.activeSlotId).toBe(DEFAULT_SLOT_ID);
    expect(repository.listSlots()).toHaveLength(1);
    expect(storage.snapshot()).toEqual(before);
    const reopened = repositoryFor(storage, "slot.metadata-reopened");
    expect(reopened.activeSlotId).toBe(DEFAULT_SLOT_ID);
    expect(reopened.listSlots()).toHaveLength(1);
    await expect(reopened.readActive()).resolves.toBe("default");
  });

  it("keeps a failed candidate invisible even when temporary-byte cleanup fails", async () => {
    const storage = new MemoryStorage();
    const repository = repositoryFor(storage, "slot.cleanup-failure");
    await repository.writeActive("default");
    const candidateKey = "epoch-foundry.save.g2.slot.slot.cleanup-failure";
    storage.failOnRemoveCall(`${candidateKey}.pending`, 2);

    await expect(
      repository.createSlotValidated(
        "Candidate",
        "candidate",
        () => {
          throw new Error("Sim validator rejected candidate");
        }
      )
    ).rejects.toMatchObject({
      code: "validated-slot-failed",
      primaryStage: "validate",
      secondary: "cleanup",
      unindexedResidue: true,
      primaryCause: { message: "Sim validator rejected candidate" }
    });

    expect(repository.activeSlotId).toBe(DEFAULT_SLOT_ID);
    expect(repository.listSlots()).toHaveLength(1);
    expect(storage.getItem("epoch-foundry.save.g2.index")).not.toContain(
      "slot.cleanup-failure"
    );
    const reopened = repositoryFor(storage, "slot.cleanup-reopened");
    expect(reopened.activeSlotId).toBe(DEFAULT_SLOT_ID);
    expect(reopened.listSlots()).toHaveLength(1);
    await expect(reopened.readActive()).resolves.toBe("default");
  });

  it("rejects a changed exact-byte read-back before Sim validation", async () => {
    const storage = new MemoryStorage();
    const repository = repositoryFor(storage, "slot.tampered-read");
    await repository.writeActive("default");
    const candidateKey = "epoch-foundry.save.g2.slot.slot.tampered-read";
    storage.tamperOnGetCall(candidateKey, 4, "changed");

    await expect(
      repository.createSlotValidated(
        "Candidate",
        "candidate",
        () => {
          throw new Error("validator must not run");
        }
      )
    ).rejects.toMatchObject({
      code: "validated-slot-failed",
      primaryStage: "read-back"
    });
    expect(repository.activeSlotId).toBe(DEFAULT_SLOT_ID);
    expect(repository.listSlots()).toHaveLength(1);
  });

  it("rejects a thenable validator without publishing the candidate", async () => {
    const storage = new MemoryStorage();
    const repository = repositoryFor(storage, "slot.thenable");
    await repository.writeActive("default");
    const before = storage.snapshot();

    await expect(
      repository.createSlotValidated(
        "Candidate",
        "candidate",
        async () => undefined
      )
    ).rejects.toMatchObject({
      code: "validated-slot-failed",
      primaryStage: "validate"
    });
    expect(repository.activeSlotId).toBe(DEFAULT_SLOT_ID);
    expect(repository.listSlots()).toHaveLength(1);
    expect(storage.snapshot()).toEqual(before);
  });

  it("skips an unindexed cleanup residue during a later id allocation", async () => {
    const storage = new MemoryStorage();
    const ids = ["slot.residue", "slot.residue", "slot.next"];
    const repository = BrowserSaveRepository.fromStorage(storage, {
      now: () => new Date("2026-07-25T06:00:00.000Z"),
      createId: () => {
        const id = ids.shift();
        if (!id) throw new Error("id fixture exhausted");
        return id;
      }
    });
    await repository.writeActive("default");
    storage.failOnRemoveCall(
      "epoch-foundry.save.g2.slot.slot.residue.pending",
      2
    );

    await expect(
      repository.createSlotValidated(
        "Residue",
        "candidate",
        () => {
          throw new Error("reject residue");
        }
      )
    ).rejects.toMatchObject({
      secondary: "cleanup",
      unindexedResidue: true
    });

    const next = await repository.createSlotValidated(
      "Next",
      "next",
      () => undefined
    );
    expect(next.id).toBe("slot.next");
    expect(repository.listSlots().map(({ id }) => id)).toEqual([
      DEFAULT_SLOT_ID,
      "slot.next"
    ]);
  });

  it("skips pending-only residue during a later id allocation", async () => {
    const storage = new MemoryStorage();
    const ids = ["slot.pending-only", "slot.pending-only", "slot.after-pending"];
    const repository = BrowserSaveRepository.fromStorage(storage, {
      now: () => new Date("2026-07-25T06:00:00.000Z"),
      createId: () => {
        const id = ids.shift();
        if (!id) throw new Error("id fixture exhausted");
        return id;
      }
    });
    await repository.writeActive("default");
    const pendingKey =
      "epoch-foundry.save.g2.slot.slot.pending-only.pending";
    storage.failOnGetCall(pendingKey, 2);
    storage.failOnRemoveCall(pendingKey, 1);

    await expect(
      repository.createSlotValidated(
        "Pending residue",
        "candidate",
        () => undefined
      )
    ).rejects.toMatchObject({
      primaryStage: "write",
      secondary: "cleanup",
      unindexedResidue: true
    });
    expect(storage.getItem(pendingKey)).toBe("candidate");

    const reopened = BrowserSaveRepository.fromStorage(storage, {
      now: () => new Date("2026-07-25T06:00:00.000Z"),
      createId: () => {
        const id = ids.shift();
        if (!id) throw new Error("id fixture exhausted");
        return id;
      }
    });
    const next = await reopened.createSlotValidated(
      "After pending",
      "next",
      () => undefined
    );
    expect(next.id).toBe("slot.after-pending");
    expect(reopened.listSlots().map(({ id }) => id)).toEqual([
      DEFAULT_SLOT_ID,
      "slot.after-pending"
    ]);
  });

  it("enters write-disabled state when publish journal rollback fails", async () => {
    const storage = new MemoryStorage({ unrelated: "keep" });
    const repository = repositoryFor(storage, "slot.rollback-failure");
    await repository.writeActive("default");
    const before = storage.snapshot();
    storage.failOnSetCalls("epoch-foundry.save.g2.index", [2, 3]);

    await expect(
      repository.createSlotValidated(
        "Candidate",
        "candidate",
        () => undefined
      )
    ).rejects.toMatchObject({
      code: "validated-slot-failed",
      primaryStage: "publish",
      secondary: "rollback-failed",
      unindexedResidue: false
    });
    expect(repository.activeSlotId).toBe(DEFAULT_SLOT_ID);
    expect(repository.listSlots()).toHaveLength(1);
    expect(storage.getItem("epoch-foundry.save.g2.index")).toBe(
      before["epoch-foundry.save.g2.index"] ?? null
    );
    expect(storage.getItem("epoch-foundry.save.g2")).toBe(
      before["epoch-foundry.save.g2"] ?? null
    );
    expect(storage.getItem("unrelated")).toBe("keep");
    expect(
      storage.getItem("epoch-foundry.save.g2.slot.slot.rollback-failure")
    ).toBeNull();
    const reopened = repositoryFor(storage, "slot.rollback-reopened");
    expect(reopened.activeSlotId).toBe(DEFAULT_SLOT_ID);
    expect(reopened.listSlots()).toHaveLength(1);
    await expect(reopened.readActive()).resolves.toBe("default");
    await expect(repository.writeActive("next")).rejects.toThrow(
      "write-disabled"
    );
  });

  it("treats pending cleanup failure after INDEX_KEY commit as success", async () => {
    const storage = new MemoryStorage({ unrelated: "keep" });
    const repository = repositoryFor(storage, "slot.post-commit");
    await repository.writeActive("default");
    storage.failOnRemove("epoch-foundry.save.g2.index.pending");

    const candidate = await repository.createSlotValidated(
      "Post commit",
      "candidate",
      () => undefined
    );

    expect(candidate.id).toBe("slot.post-commit");
    expect(repository.activeSlotId).toBe(candidate.id);
    expect(storage.getItem("epoch-foundry.save.g2.index.pending")).not.toBeNull();
    const reopened = repositoryFor(storage, "slot.post-commit-reopened");
    expect(reopened.activeSlotId).toBe(candidate.id);
    expect(reopened.listSlots().map(({ id }) => id)).toEqual([
      DEFAULT_SLOT_ID,
      candidate.id
    ]);
    await expect(reopened.readActive()).resolves.toBe("candidate");
    await expect(reopened.readSlot(DEFAULT_SLOT_ID)).resolves.toBe(
      "default"
    );
    expect(storage.getItem("unrelated")).toBe("keep");
  });

  it("runs the real Sim validator before Browser slot publication", async () => {
    const storage = new MemoryStorage();
    const current = createMvpV8Serialized(1);
    const imported = createMvpV8Serialized(2);
    const repository = repositoryFor(storage, "slot.sim-import");
    await repository.writeActive(current);
    const activeWriteCount = storage.setCount("epoch-foundry.save.g2");
    const session = MvpV8SessionTransaction.fromSerialized(
      repository,
      MVP_V8_CONTEXT,
      current
    );

    await session.importSlot(
      createImportEnvelope("Sim import", imported)
    );

    expect(storage.setCount("epoch-foundry.save.g2")).toBe(
      activeWriteCount + 1
    );
    expect(repository.activeSlotId).toBe("slot.sim-import");
    await expect(repository.readActive()).resolves.toBe(imported);
    await expect(repository.readSlot(DEFAULT_SLOT_ID)).resolves.toBe(
      current
    );
    expect(session.serialized).toBe(imported);
  });

  it("aborts a real Browser import when healthy-active pre-save fails", async () => {
    const storage = new MemoryStorage();
    const current = createMvpV8Serialized(4);
    const imported = createMvpV8Serialized(5);
    const repository = repositoryFor(storage, "slot.pre-save-failure");
    await repository.writeActive(current);
    const before = storage.snapshot();
    storage.failNextSet("epoch-foundry.save.g2.pending");
    const session = MvpV8SessionTransaction.fromSerialized(
      repository,
      MVP_V8_CONTEXT,
      current
    );

    await expect(
      session.importSlot(
        createImportEnvelope("Should not publish", imported)
      )
    ).rejects.toMatchObject({ code: "write-failed" });
    expect(storage.snapshot()).toEqual(before);
    expect(repository.activeSlotId).toBe(DEFAULT_SLOT_ID);
    expect(repository.listSlots()).toHaveLength(1);
    expect(session.serialized).toBe(current);
  });

  it("rejects malformed import before touching Browser storage", async () => {
    const storage = new MemoryStorage();
    const current = createMvpV8Serialized(3);
    const repository = repositoryFor(storage, "slot.invalid-import");
    await repository.writeActive(current);
    const before = storage.snapshot();
    const session = MvpV8SessionTransaction.fromSerialized(
      repository,
      MVP_V8_CONTEXT,
      current
    );

    await expect(session.importSlot("{")).rejects.toMatchObject({
      code: "import-format"
    });
    expect(storage.snapshot()).toEqual(before);
    expect(repository.activeSlotId).toBe(DEFAULT_SLOT_ID);
    expect(repository.listSlots()).toHaveLength(1);
  });

  it("adopts the existing canonical save as the default slot", async () => {
    const storage = new MemoryStorage({
      "epoch-foundry.save.g2": "existing-world"
    });
    const repository = repositoryFor(storage);

    expect(repository.activeSlotId).toBe(DEFAULT_SLOT_ID);
    await expect(repository.readActive()).resolves.toBe(
      "existing-world"
    );
    expect(repository.listSlots()).toMatchObject([
      {
        id: DEFAULT_SLOT_ID,
        name: "Workshop 1",
        hasData: true,
        hasBackup: false
      }
    ]);
  });

  it("keeps an empty canonical distinct from a missing save", async () => {
    const storage = new MemoryStorage({
      "epoch-foundry.save.g2": "",
      "epoch-foundry.save.g2.backup": "verified-backup"
    });
    const repository = repositoryFor(storage);

    await expect(repository.readActive()).resolves.toBe("");
    await expect(
      repository.readBackup(DEFAULT_SLOT_ID)
    ).resolves.toBe("verified-backup");
    expect(repository.listSlots()).toMatchObject([
      {
        id: DEFAULT_SLOT_ID,
        hasData: true,
        hasBackup: true
      }
    ]);
  });

  it("reports null only when canonical and backup are both missing", async () => {
    const repository = repositoryFor(new MemoryStorage());

    await expect(repository.readActive()).resolves.toBeNull();
    await expect(
      repository.readBackup(DEFAULT_SLOT_ID)
    ).resolves.toBeNull();
    await expect(
      repository.restoreBackup(DEFAULT_SLOT_ID)
    ).resolves.toBe(false);
    expect(repository.listSlots()).toMatchObject([
      {
        id: DEFAULT_SLOT_ID,
        hasData: false,
        hasBackup: false
      }
    ]);
  });

  it("keeps named slots, active selection, and backups isolated", async () => {
    const storage = new MemoryStorage();
    let nextId = 1;
    const repository = BrowserSaveRepository.fromStorage(storage, {
      now: () => new Date("2026-07-25T06:00:00.000Z"),
      createId: () => `slot.test-${nextId++}`
    });

    await repository.writeActive("default-v1");
    const second = await repository.createSlot(
      "  Second line  ",
      "second-v1"
    );
    await repository.writeActive("second-v2");

    expect(repository.activeSlotId).toBe(second.id);
    await expect(
      repository.readSlot(DEFAULT_SLOT_ID)
    ).resolves.toBe("default-v1");
    await expect(repository.readSlot(second.id)).resolves.toBe(
      "second-v2"
    );
    await expect(repository.readBackup(second.id)).resolves.toBe(
      "second-v1"
    );

    await repository.renameSlot(second.id, "Expansion");
    await repository.setActiveSlot(DEFAULT_SLOT_ID);
    await repository.deleteSlot(second.id);

    expect(repository.listSlots()).toHaveLength(1);
    expect(storage.getItem(`epoch-foundry.save.g2.slot.${second.id}`)).toBeNull();
    expect(
      storage.getItem(`epoch-foundry.save.g2.slot.${second.id}.backup`)
    ).toBeNull();
  });

  it("swaps a verified backup with the current primary on restore", async () => {
    const storage = new MemoryStorage();
    const repository = repositoryFor(storage);
    await repository.writeActive("v1");
    await repository.writeActive("v2");

    await expect(
      repository.restoreBackup(DEFAULT_SLOT_ID)
    ).resolves.toBe(true);
    await expect(repository.readActive()).resolves.toBe("v1");
    await expect(
      repository.readBackup(DEFAULT_SLOT_ID)
    ).resolves.toBe("v2");
  });

  it("recovers slot metadata from the verified index backup", async () => {
    const storage = new MemoryStorage();
    let nextId = 1;
    const services = {
      now: () => new Date("2026-07-25T06:00:00.000Z"),
      createId: () => `slot.recovery-${nextId++}`
    };
    const repository = BrowserSaveRepository.fromStorage(
      storage,
      services
    );
    await repository.writeActive("default");
    await repository.createSlot("Second", "second");
    await repository.renameSlot(DEFAULT_SLOT_ID, "Primary");
    storage.setItem("epoch-foundry.save.g2.index", "");

    const recovered = BrowserSaveRepository.fromStorage(
      storage,
      services
    );

    expect(recovered.listSlots().map((slot) => slot.name)).toEqual([
      "Workshop 1",
      "Second"
    ]);
  });
});

function repositoryFor(
  storage: Storage,
  id = "slot.test"
): BrowserSaveRepository {
  return BrowserSaveRepository.fromStorage(storage, {
    now: () => new Date("2026-07-25T06:00:00.000Z"),
    createId: () => id
  });
}

class MemoryStorage implements Storage {
  private readonly values = new Map<string, string>();
  private readonly getFailureCalls = new Map<string, number>();
  private readonly nextSetFailures = new Set<string>();
  private readonly setFailureCalls = new Map<string, Set<number>>();
  private readonly removeFailures = new Set<string>();
  private readonly removeFailureCalls = new Map<string, number>();
  private readonly getTamperValues = new Map<string, {
    readonly call: number;
    readonly value: string;
  }>();
  private readonly getCalls = new Map<string, number>();
  private readonly removeCalls = new Map<string, number>();
  private readonly setCalls = new Map<string, number>();

  constructor(initial: Readonly<Record<string, string>> = {}) {
    for (const [key, value] of Object.entries(initial)) {
      this.values.set(key, value);
    }
  }

  get length(): number {
    return this.values.size;
  }

  clear(): void {
    this.values.clear();
  }

  getItem(key: string): string | null {
    const calls = (this.getCalls.get(key) ?? 0) + 1;
    this.getCalls.set(key, calls);
    if (this.getFailureCalls.get(key) === calls) {
      throw new Error(`Injected getItem failure for ${key}`);
    }
    const tamper = this.getTamperValues.get(key);
    if (tamper?.call === calls) return tamper.value;
    return this.values.get(key) ?? null;
  }

  key(index: number): string | null {
    return [...this.values.keys()].sort()[index] ?? null;
  }

  removeItem(key: string): void {
    const calls = (this.removeCalls.get(key) ?? 0) + 1;
    this.removeCalls.set(key, calls);
    if (
      this.removeFailures.has(key) ||
      this.removeFailureCalls.get(key) === calls
    ) {
      throw new Error(`Injected removeItem failure for ${key}`);
    }
    this.values.delete(key);
  }

  setItem(key: string, value: string): void {
    const calls = (this.setCalls.get(key) ?? 0) + 1;
    this.setCalls.set(key, calls);
    if (this.nextSetFailures.delete(key)) {
      throw new Error(`Injected setItem failure for ${key}`);
    }
    const failures = this.setFailureCalls.get(key);
    if (failures?.has(calls)) {
      failures.delete(calls);
      throw new Error(`Injected setItem failure for ${key}`);
    }
    this.values.set(key, value);
  }

  failOnGetCall(key: string, call: number): void {
    this.getFailureCalls.set(key, call);
  }

  tamperOnGetCall(key: string, call: number, value: string): void {
    this.getTamperValues.set(key, { call, value });
  }

  failNextSet(key: string): void {
    this.nextSetFailures.add(key);
  }

  failOnSetCalls(key: string, calls: readonly number[]): void {
    this.setFailureCalls.set(key, new Set(calls));
  }

  setCount(key: string): number {
    return this.setCalls.get(key) ?? 0;
  }

  failOnRemove(key: string): void {
    this.removeFailures.add(key);
  }

  failOnRemoveCall(key: string, call: number): void {
    this.removeFailureCalls.set(key, call);
  }

  snapshot(): Readonly<Record<string, string>> {
    return Object.fromEntries(this.values.entries());
  }
}
