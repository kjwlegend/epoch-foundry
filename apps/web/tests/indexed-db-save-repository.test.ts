import { describe, expect, it } from "vitest";
import { IndexedDbSaveRepository } from "../src/application/session/indexed-db-save-repository";
import { DeterministicIndexedDbFactory } from "./support/fake-indexed-db";

describe("IndexedDbSaveRepository validated slot transaction", () => {
  it("lists slots by most recent successful save first", async () => {
    const factory = new DeterministicIndexedDbFactory();
    let now = "2026-08-19T00:00:00.000Z";
    const ids = ["slot.idb-second", "slot.idb-third"];
    const repository = await IndexedDbSaveRepository.create(
      factory as unknown as IDBFactory,
      null,
      {
        now: () => new Date(now),
        createId: () => ids.shift() ?? "slot.idb-unexpected"
      }
    );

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
      "slot.default"
    ]);
    repository.close();
  });

  it("keeps active metadata unchanged until exact read-back validation then activates", async () => {
    const factory = new DeterministicIndexedDbFactory();
    const repository = await repositoryFor(factory, "slot.idb-success");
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
    await expect(repository.readSlot(candidate.id)).resolves.toBe(
      "candidate"
    );
    expect(factory.durableSlotIds()).toEqual([
      "slot.default",
      candidate.id
    ]);
    repository.close();
  });

  it("keeps legacy createSlot callers implicitly active", async () => {
    const factory = new DeterministicIndexedDbFactory();
    const repository = await repositoryFor(factory, "slot.idb-legacy");

    const candidate = await repository.createSlot("Legacy", "legacy");

    expect(repository.activeSlotId).toBe(candidate.id);
    await expect(repository.readActive()).resolves.toBe("legacy");
    expect(factory.durableActiveSlotId()).toBe(candidate.id);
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
