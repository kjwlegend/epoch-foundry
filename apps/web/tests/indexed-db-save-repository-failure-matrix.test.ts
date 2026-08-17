import { describe, expect, it } from "vitest";
import {
  SLOT_STORE,
  type IndexedSaveSlotRecord
} from "../src/application/session/indexed-db-schema";
import { IndexedDbSaveRepository } from "../src/application/session/indexed-db-save-repository";
import { DeterministicIndexedDbFactory } from "./support/fake-indexed-db";

describe("IndexedDbSaveRepository validated failure matrix", () => {
  it("aborts when Sim validation throws without durable drift", async () => {
    const factory = new DeterministicIndexedDbFactory();
    const repository = await repositoryFor(factory, "slot.idb-validator");
    await repository.writeActive("default");
    const before = await snapshotRepository(repository);

    await expect(
      repository.createSlotValidated("Candidate", "tampered", () => {
        throw new Error("Sim validator rejected candidate");
      })
    ).rejects.toMatchObject({
      code: "validated-slot-failed",
      primaryStage: "validate",
      secondary: null,
      unindexedResidue: false,
      primaryCause: { message: "Sim validator rejected candidate" }
    });

    expect(await snapshotRepository(repository)).toEqual(before);
    expect(factory.durableSlotIds()).toEqual(["slot.default"]);
    expect(repository.activeSlotId).toBe("slot.default");
    repository.close();
  });

  it("rejects a thenable validator before metadata publication", async () => {
    const factory = new DeterministicIndexedDbFactory();
    const repository = await repositoryFor(factory, "slot.idb-thenable");
    await repository.writeActive("default");
    const before = await snapshotRepository(repository);

    await expect(
      repository.createSlotValidated(
        "Candidate",
        "candidate",
        async () => undefined
      )
    ).rejects.toMatchObject({
      code: "validated-slot-failed",
      primaryStage: "validate",
      secondary: null,
      unindexedResidue: false
    });

    expect(await snapshotRepository(repository)).toEqual(before);
    expect(factory.durableSlotIds()).toEqual(["slot.default"]);
    repository.close();
  });

  it("aborts on metadata publication failure without an orphan", async () => {
    const factory = new DeterministicIndexedDbFactory();
    const repository = await repositoryFor(factory, "slot.idb-publish-failure");
    await repository.writeActive("default");
    const before = await snapshotRepository(repository);
    factory.failNext("put");

    await expect(
      repository.createSlotValidated("Candidate", "candidate", () => undefined)
    ).rejects.toMatchObject({
      code: "validated-slot-failed",
      primaryStage: "publish",
      secondary: null,
      unindexedResidue: false
    });

    expect(await snapshotRepository(repository)).toEqual(before);
    expect(factory.durableSlotIds()).toEqual(["slot.default"]);
    expect(repository.activeSlotId).toBe("slot.default");
    repository.close();
  });

  it("aborts on candidate read failure without an orphan", async () => {
    const factory = new DeterministicIndexedDbFactory();
    const repository = await repositoryFor(factory, "slot.idb-read-failure");
    await repository.writeActive("default");
    const before = await snapshotRepository(repository);
    factory.failNext("get");

    await expect(
      repository.createSlotValidated("Candidate", "candidate", () => undefined)
    ).rejects.toMatchObject({
      code: "validated-slot-failed",
      primaryStage: "read-back",
      secondary: null,
      unindexedResidue: false
    });

    expect(await snapshotRepository(repository)).toEqual(before);
    expect(factory.durableSlotIds()).toEqual(["slot.default"]);
    repository.close();
  });

  it("rejects tampered exact-byte read-back without invoking Sim", async () => {
    const factory = new DeterministicIndexedDbFactory();
    const repository = await repositoryFor(factory, "slot.idb-tampered");
    await repository.writeActive("default");
    const before = await snapshotRepository(repository);
    let validatorCalled = false;
    factory.tamperNextSlotReadback("slot.idb-tampered", "tampered");

    await expect(
      repository.createSlotValidated("Candidate", "candidate", () => {
        validatorCalled = true;
      })
    ).rejects.toMatchObject({
      code: "validated-slot-failed",
      primaryStage: "read-back",
      secondary: null,
      unindexedResidue: false
    });

    expect(validatorCalled).toBe(false);
    expect(await snapshotRepository(repository)).toEqual(before);
    expect(factory.durableSlotIds()).toEqual(["slot.default"]);
    expect(repository.activeSlotId).toBe("slot.default");
    repository.close();
  });
});

async function repositoryFor(
  factory: DeterministicIndexedDbFactory,
  id: string
): Promise<IndexedDbSaveRepository> {
  return IndexedDbSaveRepository.create(
    factory as unknown as IDBFactory,
    null,
    {
      now: () => new Date("2026-08-06T00:00:00.000Z"),
      createId: () => id
    }
  );
}

async function snapshotRepository(
  repository: IndexedDbSaveRepository
) {
  const slots = await Promise.all(
    repository.listSlots().map(async (slot) => ({
      id: slot.id,
      canonical: await repository.readSlot(slot.id),
      backup: await repository.readBackup(slot.id)
    }))
  );
  return {
    activeSlotId: repository.activeSlotId,
    slots
  };
}
