import { describe, expect, it } from "vitest";
import {
  MvpV8SessionTransaction
} from "../src/application/session/mvp-v8-session-transaction";
import {
  createContentMismatchImport,
  createFutureImport,
  createImportEnvelope,
  createMvpV8Serialized,
  createReferenceInvalidImport,
  createRulesetMismatchImport,
  createV7Import,
  createMvpV8SessionCandidate,
  createMvpSaveBoundaryProbe,
  collectRawHashDriftProof,
  MVP_V8_CONTEXT,
  TrackingSaveRepository
} from "./support/mvp-v8-session-candidate";

describe("MVP SaveGame V8 session transaction", () => {
  it("exposes a tests-only structural candidate factory", () => {
    const candidate = createMvpV8SessionCandidate({ seed: 11 });

    expect(candidate.session.serialized).toBe(candidate.serialized);
    expect(candidate.session.repository).toBe(candidate.repository);
    expect(candidate.context).toBe(MVP_V8_CONTEXT);
  });

  it("exposes the final backend-aware Q-SAVE v2 probe", async () => {
    const probe = await createMvpSaveBoundaryProbe();
    const localStorage = await probe.collectLocalStorage();
    const indexedDb = await probe.collectIndexedDb();

    expect(probe.evidenceVersion).toBe(2);
    expect(probe.coverage).toBe("measured");
    expect(probe.validationBoundary).toBe("sim-validator");
    expect(localStorage).toMatchObject({
      backend: "browser-local-storage",
      evidenceStatus: "measured",
      healthyActiveV8Before: true,
      transaction: {
        repositoryKind: "browser-local-storage",
        atomicity: "explicit-rollback",
        publicationCommit: "index-key-atomic"
      }
    });
    expect(localStorage.validImport?.writeObservations.map(({ phase }) => phase)).toEqual([
      "pre-save",
      "create",
      "read",
      "validate",
      "commit"
    ]);
    expect(localStorage.validImport?.createdSlotId).not.toBe(
      localStorage.validImport?.requestedExistingSlotId
    );
    expect(localStorage.validImport?.before?.visibleIndexHash).not.toBe(
      localStorage.validImport?.after?.visibleIndexHash
    );
    expect(localStorage.validImport?.before?.storageHash).not.toBe(
      localStorage.validImport?.after?.storageHash
    );
    expect(localStorage.invalidImports.map(({ caseId }) => caseId)).toEqual([
      "malformed",
      "protected-v7",
      "future-version",
      "content-version-mismatch",
      "ruleset-version-mismatch",
      "reference-missing",
      "civilization-half-state",
      "world-bounds-mismatch",
      "authority-anchor-mismatch"
    ]);
    expect(localStorage.invalidImports.every((candidate) =>
      candidate.rejected &&
      candidate.validationCompletedBeforeWrite &&
      candidate.transaction.repositoryCallCounts &&
      Object.values(candidate.transaction.repositoryCallCounts).every((count) => count === 0) &&
      candidate.writeObservations.length === 0
    )).toBe(true);
    const v7 = localStorage.invalidImports.find(({ caseId }) => caseId === "protected-v7");
    expect(v7?.v7Protection).toBeTruthy();
    expect(v7?.v7Protection && Object.values(v7.v7Protection).every(({ exactByteMatch, recoverable }) =>
      exactByteMatch === true && recoverable === true
    )).toBe(true);
    expect(localStorage.stageFailures.map(({ stage }) => stage)).toEqual([
      "pre-save",
      "create",
      "read",
      "validate",
      "commit"
    ]);
    expect(localStorage.postCommitCleanup).toMatchObject({
      caseId: "post-commit-cleanup-delete-failed",
      operationSucceeded: true,
      rollbackAttempted: false,
      transactionFailed: false,
      cleanupFailed: true,
      pendingSlotRemoved: false,
      pendingSlotUnindexed: true,
      pendingSlotReturned: false
    });
    expect(localStorage.postCommitCleanup?.pendingSlotId).toBe(
      "epoch-foundry.save.g2.index.pending"
    );
    expect(localStorage.postCommitCleanup?.writeObservations[0]?.targetSlotId).toBe(
      localStorage.postCommitCleanup?.pendingSlotId
    );
    expect(localStorage.postCommitCleanup?.before).toEqual(
      localStorage.postCommitCleanup?.after
    );
    expect(indexedDb.backend).toBe("browser-indexeddb");
    expect(indexedDb.evidenceStatus).toBe("structural-only");
    expect(indexedDb.healthyActiveV8Before).toBeNull();
    expect(indexedDb.transaction.atomicity).toBe("single-transaction");
    expect(indexedDb.transaction.publicationCommit).toBe("single-transaction");
    expect(indexedDb.postCommitCleanup).toBeNull();
  });

  it("hashes raw INDEX_KEY and unrelated storage drift independently", async () => {
    await expect(collectRawHashDriftProof()).resolves.toEqual({
      visibleIdsUnchangedForIndexDrift: true,
      visibleIndexHashChangedForIndexDrift: true,
      storageHashChangedForIndexDrift: true,
      visibleIndexHashUnchangedForUnrelatedDrift: true,
      storageHashChangedForUnrelatedDrift: true
    });
  });

  it("imports a valid V8 save into a newly allocated slot after saving active V8", async () => {
    const current = createMvpV8Serialized(1);
    const imported = createMvpV8Serialized(2);
    const repository = new TrackingSaveRepository(current);
    const session = MvpV8SessionTransaction.fromSerialized(
      repository,
      MVP_V8_CONTEXT,
      current
    );

    await session.importSlot(
      createImportEnvelope("Imported branch", imported)
    );

    expect(repository.creates).toHaveLength(1);
    expect(repository.creates[0]?.slotId).not.toBe("slot.default");
    expect(repository.writes).toEqual([
      { slotId: "slot.default", serialized: current }
    ]);
    expect(repository.activeSlotId).toBe(repository.creates[0]?.slotId);
    expect(repository.activeSwitches).toEqual([
      repository.creates[0]?.slotId
    ]);
    expect(repository.operations.slice(0, 4)).toEqual([
      { operation: "write", slotId: "slot.default" },
      { operation: "create", slotId: repository.creates[0]?.slotId },
      {
        operation: "read-back",
        slotId: repository.creates[0]?.slotId
      },
      {
        operation: "activate",
        slotId: repository.creates[0]?.slotId
      }
    ]);
    await expect(repository.readSlot("slot.default")).resolves.toBe(current);
    expect(session.serialized).toBe(imported);
  });

  it.each([
    ["malformed", "{"],
    ["V7", createV7Import()],
    ["future", createFutureImport()],
    ["content mismatch", createContentMismatchImport()],
    ["ruleset mismatch", createRulesetMismatchImport()],
    ["reference invalid", createReferenceInvalidImport()]
  ])(
    "rejects %s import with zero repository writes",
    async (_label, serialized) => {
      const current = createMvpV8Serialized();
      const repository = new TrackingSaveRepository(current);
      const session = MvpV8SessionTransaction.fromSerialized(
        repository,
        MVP_V8_CONTEXT,
        current
      );
      const before = repository.snapshot();
      const activeBefore = repository.activeSlotId;

      await expect(session.importSlot(serialized)).rejects.toMatchObject({
        code: expect.any(String)
      });

      expect(repository.snapshot()).toEqual(before);
      expect(repository.activeSlotId).toBe(activeBefore);
      expect(repository.writes).toHaveLength(0);
      expect(repository.creates).toHaveLength(0);
      expect(repository.activeSwitches).toHaveLength(0);
    }
  );

  it("aborts import before create when active V8 pre-save fails", async () => {
    const current = createMvpV8Serialized();
    const repository = new TrackingSaveRepository(current);
    repository.failNextWrite = true;
    const session = MvpV8SessionTransaction.fromSerialized(
      repository,
      MVP_V8_CONTEXT,
      current
    );
    const before = repository.snapshot();

    await expect(
      session.importSlot(
        createImportEnvelope("Should not exist", createMvpV8Serialized(2))
      )
    ).rejects.toMatchObject({ code: "write-failed" });

    expect(repository.snapshot()).toEqual(before);
    expect(repository.activeSlotId).toBe("slot.default");
    expect(repository.writes).toHaveLength(0);
    expect(repository.creates).toHaveLength(0);
    expect(session.serialized).toBe(current);
  });

  it("rolls back a created slot when read-back fails before activation", async () => {
    const current = createMvpV8Serialized();
    const repository = new TrackingSaveRepository(current);
    repository.failNextRead = true;
    const session = MvpV8SessionTransaction.fromSerialized(
      repository,
      MVP_V8_CONTEXT,
      current
    );

    await expect(
      session.importSlot(
        createImportEnvelope("Read-back failure", createMvpV8Serialized(2))
      )
    ).rejects.toMatchObject({ code: "write-failed" });

    expect(repository.snapshot()).toHaveLength(1);
    expect(repository.activeSlotId).toBe("slot.default");
    expect(repository.activeSwitches).toHaveLength(0);
    expect(repository.writes).toHaveLength(1);
    expect(repository.creates).toHaveLength(1);
    expect(repository.operations.slice(0, 4)).toEqual([
      { operation: "write", slotId: "slot.default" },
      { operation: "create", slotId: repository.creates[0]?.slotId },
      {
        operation: "read-back",
        slotId: repository.creates[0]?.slotId
      },
      { operation: "delete", slotId: repository.creates[0]?.slotId }
    ]);
    expect(session.serialized).toBe(current);
  });

  it("rolls back a created slot when Sim rejects its read-back", async () => {
    const current = createMvp8(1);
    const repository = new TrackingSaveRepository(current);
    repository.tamperNextCreateReadBack = true;
    const session = MvpV8SessionTransaction.fromSerialized(
      repository,
      MVP_V8_CONTEXT,
      current
    );

    await expect(
      session.importSlot(
        createImportEnvelope("Validator failure", createMvp8(2))
      )
    ).rejects.toMatchObject({ code: "unreadable" });

    expect(repository.snapshot()).toHaveLength(1);
    expect(repository.activeSlotId).toBe("slot.default");
    expect(repository.activeSwitches).toHaveLength(0);
    expect(repository.writes).toHaveLength(1);
    expect(repository.creates).toHaveLength(1);
    expect(repository.operations.slice(0, 4)).toEqual([
      { operation: "write", slotId: "slot.default" },
      { operation: "create", slotId: repository.creates[0]?.slotId },
      {
        operation: "read-back",
        slotId: repository.creates[0]?.slotId
      },
      { operation: "delete", slotId: repository.creates[0]?.slotId }
    ]);
    expect(session.serialized).toBe(current);
  });

  it("rolls back a created slot when explicit activation fails", async () => {
    const current = createMvp8(1);
    const repository = new TrackingSaveRepository(current);
    repository.failNextActivation = true;
    const session = MvpV8SessionTransaction.fromSerialized(
      repository,
      MVP_V8_CONTEXT,
      current
    );

    await expect(
      session.importSlot(
        createImportEnvelope("Activation failure", createMvp8(2))
      )
    ).rejects.toMatchObject({ code: "write-failed" });

    expect(repository.snapshot()).toHaveLength(1);
    expect(repository.activeSlotId).toBe("slot.default");
    expect(repository.activeSwitches).toHaveLength(0);
    expect(repository.writes).toHaveLength(1);
    expect(repository.creates).toHaveLength(1);
    expect(repository.operations.slice(0, 5)).toEqual([
      { operation: "write", slotId: "slot.default" },
      { operation: "create", slotId: repository.creates[0]?.slotId },
      {
        operation: "read-back",
        slotId: repository.creates[0]?.slotId
      },
      {
        operation: "activate",
        slotId: repository.creates[0]?.slotId
      },
      { operation: "delete", slotId: repository.creates[0]?.slotId }
    ]);
    expect(session.serialized).toBe(current);
  });

  it("exports protected V7 bytes exactly and leaves the slot untouched on rejected import", async () => {
    const rawV7 = ' \n { "z": 1, "schemaVersion": 7, "a": 2 } \n ';
    const rawBackup = ' { "backup": true, "schemaVersion": 7 } ';
    const repository = new TrackingSaveRepository(rawV7, {
      name: "Legacy Workshop",
      backup: rawBackup
    });
    const loaded = await MvpV8SessionTransaction.loadFromRepository(
      repository,
      MVP_V8_CONTEXT
    );
    expect(loaded.loadStatus).toBe("unsupported-older");
    expect(loaded.session.protectedRecovery).toMatchObject({
      slotId: "slot.default",
      slotName: "Legacy Workshop",
      reason: "unsupported-older",
      serialized: rawV7
    });
    const before = repository.snapshot();
    const activeBefore = repository.activeSlotId;

    await expect(loaded.session.save()).resolves.toBe("protected");
    expect(loaded.session.exportProtected().serialized).toBe(rawV7);
    await expect(loaded.session.importSlot("{")).rejects.toMatchObject({
      code: "import-format"
    });

    expect(repository.snapshot()).toEqual(before);
    expect(repository.activeSlotId).toBe(activeBefore);
    expect(repository.writes).toHaveLength(0);
    expect(repository.creates).toHaveLength(0);

    await loaded.session.importSlot(
      createImportEnvelope("New V8", createMvpV8Serialized(3))
    );
    const legacy = repository.snapshot().find(
      (record) => record.id === "slot.default"
    );
    expect(legacy).toMatchObject({
      id: "slot.default",
      name: "Legacy Workshop",
      canonical: rawV7,
      backup: rawBackup
    });
    expect(repository.writes).toHaveLength(0);
    expect(repository.creates).toHaveLength(1);
    expect(repository.activeSlotId).not.toBe("slot.default");
    expect(repository.activeSwitches).toHaveLength(1);
  });

  it("classifies a newer Sim schema while preserving raw bytes and metadata", async () => {
    const rawFuture = '{ "schemaVersion": 9, "future": true }';
    const rawBackup = '{ "backup": "future", "schemaVersion": 9 }';
    const repository = new TrackingSaveRepository(rawFuture, {
      name: "Future Workshop",
      backup: rawBackup
    });

    const loaded = await MvpV8SessionTransaction.loadFromRepository(
      repository,
      MVP_V8_CONTEXT
    );
    const before = repository.snapshot();

    expect(loaded.loadStatus).toBe("unsupported-newer");
    expect(loaded.session.protectedRecovery).toMatchObject({
      slotId: "slot.default",
      slotName: "Future Workshop",
      reason: "unsupported-newer",
      serialized: rawFuture
    });
    expect(loaded.session.exportProtected().serialized).toBe(rawFuture);
    expect(repository.snapshot()).toEqual(before);
    expect(repository.activeSlotId).toBe("slot.default");
    expect(repository.writes).toHaveLength(0);
    expect(repository.creates).toHaveLength(0);
  });

  it("keeps the old active slot when new-slot creation fails", async () => {
    const current = createMvpV8Serialized();
    const repository = new TrackingSaveRepository(current);
    repository.failNextCreate = true;
    const session = MvpV8SessionTransaction.fromSerialized(
      repository,
      MVP_V8_CONTEXT,
      current
    );

    await expect(
      session.createSlot("Failed branch", createMvpV8Serialized(2))
    ).rejects.toMatchObject({ code: "write-failed" });

    expect(repository.activeSlotId).toBe("slot.default");
    expect(repository.creates).toHaveLength(0);
    expect(repository.writes).toHaveLength(1);
    await expect(repository.readSlot("slot.default")).resolves.toBe(current);
    expect(session.serialized).toBe(current);
  });

  it("rejects an invalid create name before saving the active V8 slot", async () => {
    const current = createMvpV8Serialized();
    const repository = new TrackingSaveRepository(current);
    repository.failNextWrite = true;
    const session = MvpV8SessionTransaction.fromSerialized(
      repository,
      MVP_V8_CONTEXT,
      current
    );
    const before = repository.snapshot();

    await expect(
      session.createSlot("   ", createMvpV8Serialized(2))
    ).rejects.toMatchObject({ code: "invalid-name" });

    expect(repository.snapshot()).toEqual(before);
    expect(repository.activeSlotId).toBe("slot.default");
    expect(repository.writes).toHaveLength(0);
    expect(repository.creates).toHaveLength(0);
    expect(session.serialized).toBe(current);
  });

  it("rejects an invalid import slot name before saving the active V8 slot", async () => {
    const current = createMvpV8Serialized();
    const repository = new TrackingSaveRepository(current);
    repository.failNextWrite = true;
    const session = MvpV8SessionTransaction.fromSerialized(
      repository,
      MVP_V8_CONTEXT,
      current
    );
    const before = repository.snapshot();

    await expect(
      session.importSlot(
        createImportEnvelope(" \t\n ", createMvpV8Serialized(2))
      )
    ).rejects.toMatchObject({ code: "invalid-name" });

    expect(repository.snapshot()).toEqual(before);
    expect(repository.activeSlotId).toBe("slot.default");
    expect(repository.writes).toHaveLength(0);
    expect(repository.creates).toHaveLength(0);
    expect(session.serialized).toBe(current);
  });

  it("restores a non-active slot without replacing the active in-memory save", async () => {
    const active = createMvp8(1);
    const activeBackup = createMvp8(2);
    const other = createMvp8(3);
    const otherBackup = createMvp8(4);
    const repository = new TrackingSaveRepository(active, {
      backup: activeBackup
    });
    const otherId = repository.seedSlot(
      "Other",
      other,
      otherBackup
    );
    const session = MvpV8SessionTransaction.fromSerialized(
      repository,
      MVP_V8_CONTEXT,
      active
    );

    await session.restoreBackup(otherId);

    expect(session.serialized).toBe(active);
    expect(repository.activeSlotId).toBe("slot.default");
    await expect(repository.readSlot(otherId)).resolves.toBe(otherBackup);
    await expect(repository.readBackup(otherId)).resolves.toBe(other);

    await session.restoreBackup("slot.default");
    expect(session.serialized).toBe(activeBackup);
    await expect(repository.readSlot("slot.default")).resolves.toBe(activeBackup);
  });

  it("serializes two active restores against the backup produced by the prior restore", async () => {
    const active = createMvp8(1);
    const firstBackup = createMvp8(2);
    const repository = new TrackingSaveRepository(active, {
      backup: firstBackup
    });
    const session = MvpV8SessionTransaction.fromSerialized(
      repository,
      MVP_V8_CONTEXT,
      active
    );

    await Promise.all([
      session.restoreBackup("slot.default"),
      session.restoreBackup("slot.default")
    ]);

    const finalActive = await repository.readActive();
    expect(session.serialized).toBe(finalActive);
    expect(finalActive).toBe(active);
  });

  it("executes switch, restore, import, and save in invocation order without state drift", async () => {
    const active = createMvp8(1);
    const restored = createMvp8(2);
    const imported = createMvp8(3);
    const repository = new TrackingSaveRepository(active, {
      backup: restored
    });
    const other = createMvp8(4);
    const otherId = repository.seedSlot("Other", other);
    const session = MvpV8SessionTransaction.fromSerialized(
      repository,
      MVP_V8_CONTEXT,
      active
    );

    const restore = session.restoreBackup("slot.default");
    const switchOperation = session.switchTo(otherId);
    const importOperation = session.importSlot(
      createImportEnvelope("Ordered", imported)
    );
    const save = session.save();
    await Promise.all([
      restore,
      switchOperation,
      importOperation,
      save
    ]);

    const finalActive = await repository.readActive();
    expect(repository.activeSlotId).toBe(repository.creates[0]?.slotId);
    expect(session.serialized).toBe(finalActive);
    expect(finalActive).toBe(imported);
    expect(repository.writes.map(({ slotId, serialized }) => ({
      slotId,
      serialized
    }))).toEqual([
      { slotId: "slot.default", serialized: restored },
      { slotId: otherId, serialized: other },
      { slotId: repository.creates[0]?.slotId, serialized: imported }
    ]);
    expect(repository.activeSwitches).toEqual([
      otherId,
      repository.creates[0]?.slotId
    ]);
  });

  it("validates a switch target before changing the active slot", async () => {
    const current = createMvp8(1);
    const repository = new TrackingSaveRepository(current);
    const invalidId = repository.seedSlot(
      "Invalid",
      createReferenceInvalidSave()
    );
    const valid = createMvp8(2);
    const validId = repository.seedSlot("Valid", valid);
    const session = MvpV8SessionTransaction.fromSerialized(
      repository,
      MVP_V8_CONTEXT,
      current
    );

    await expect(session.switchTo(invalidId)).rejects.toMatchObject({
      code: "unreadable"
    });
    expect(repository.activeSlotId).toBe("slot.default");
    expect(repository.activeSwitches).toHaveLength(0);
    expect(session.serialized).toBe(current);

    await session.switchTo(validId);
    expect(repository.activeSlotId).toBe(validId);
    expect(repository.activeSwitches).toEqual([validId]);
    expect(session.serialized).toBe(valid);
  });

  it("pre-saves the healthy active V8 before switching and aborts on write failure", async () => {
    const current = createMvp8(1);
    const repository = new TrackingSaveRepository(current);
    const targetId = repository.seedSlot("Target", createMvp8(2));
    repository.failNextWrite = true;
    const session = MvpV8SessionTransaction.fromSerialized(
      repository,
      MVP_V8_CONTEXT,
      current
    );
    const before = repository.snapshot();

    await expect(session.switchTo(targetId)).rejects.toMatchObject({
      code: "write-failed"
    });

    expect(repository.snapshot()).toEqual(before);
    expect(repository.activeSlotId).toBe("slot.default");
    expect(repository.activeSwitches).toHaveLength(0);
    expect(repository.writes).toHaveLength(0);
    expect(session.serialized).toBe(current);
  });

  it("normal save writes only the active V8 slot", async () => {
    const current = createMvp8(1);
    const repository = new TrackingSaveRepository(current);
    const session = MvpV8SessionTransaction.fromSerialized(
      repository,
      MVP_V8_CONTEXT,
      current
    );

    await expect(session.save()).resolves.toBe("saved");

    expect(repository.writes).toEqual([
      { slotId: "slot.default", serialized: current }
    ]);
    expect(repository.creates).toHaveLength(0);
    expect(repository.activeSwitches).toHaveLength(0);
  });

  it("serializes import and the following save as one ordered session queue", async () => {
    const current = createMvp8(1);
    const imported = createMvp8(2);
    const repository = new TrackingSaveRepository(current);
    repository.holdNextWrite();
    const session = MvpV8SessionTransaction.fromSerialized(
      repository,
      MVP_V8_CONTEXT,
      current
    );

    const importOperation = session.importSlot(
      createImportEnvelope("Queued", imported)
    );
    await repository.waitForWrite();
    const saveOperation = session.save();
    repository.releaseWrite();

    await expect(importOperation).resolves.toBeUndefined();
    await expect(saveOperation).resolves.toBe("saved");
    expect(repository.creates).toHaveLength(1);
    expect(repository.writes.map(({ slotId }) => slotId)).toEqual([
      "slot.default",
      repository.creates[0]?.slotId
    ]);
    expect(repository.writes.at(-1)?.serialized).toBe(imported);
  });

  it("does not mutate storage when the Sim validator rejects a candidate", () => {
    const repository = new TrackingSaveRepository(createMvp8(1));
    const before = repository.snapshot();

    expect(() =>
      MvpV8SessionTransaction.fromSerialized(
        repository,
        MVP_V8_CONTEXT,
        createReferenceInvalidSave()
      )
    ).toThrow();

    expect(repository.snapshot()).toEqual(before);
    expect(repository.writes).toHaveLength(0);
    expect(repository.creates).toHaveLength(0);
  });
});

function createMvp8(seed: number): string {
  return createMvpV8Serialized(seed);
}

function createReferenceInvalidSave(): string {
  const save = JSON.parse(createMvp8(5)) as {
    headquarters: Record<string, unknown>;
  } & Record<string, unknown>;
  save.headquarters = {
    ...save.headquarters,
    id: "headquarters.invalid"
  };
  return JSON.stringify(save);
}
