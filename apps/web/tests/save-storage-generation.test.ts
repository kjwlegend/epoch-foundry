import { describe, expect, it } from "vitest";
import { BrowserSaveRepository } from
  "../src/application/session/browser-save-repository";
import {
  CURRENT_SAVE_STORAGE_NAMESPACE,
  SAVE_STORAGE_GENERATION,
  SAVE_STORAGE_GENERATION_MARKER,
  resetLegacySaveStorage
} from "../src/application/session/save-storage-generation";

describe("save storage generation 2", () => {
  it("deletes only known legacy save records and commits a one-time marker", async () => {
    const storage = new MemoryStorage({
      "fluxloom.save": "old-canonical",
      "fluxloom.save.pending": "old-pending",
      "fluxloom.save.backup": "old-backup",
      "fluxloom.save.index": "old-index",
      "fluxloom.save.index.pending": "old-index-pending",
      "fluxloom.save.index.backup": "old-index-backup",
      "fluxloom.save.slot.slot.alpha": "old-slot",
      "fluxloom.save.slot.slot.alpha.pending": "old-slot-pending",
      "fluxloom.save.slot.slot.alpha.backup": "old-slot-backup",
      "fluxloom.save.slot.not-a-valid-slot": "not-a-known-save-key",
      "fluxloom.preferences": "keep-preferences",
      "another-app.save": "keep-unrelated",
      [CURRENT_SAVE_STORAGE_NAMESPACE.localStorageRoot]: "new-world"
    });
    const factory = new DeleteTrackingFactory();

    await resetLegacySaveStorage(
      storage,
      factory as unknown as IDBFactory
    );

    expect(factory.deletedNames).toEqual(["fluxloom"]);
    expect(storage.getItem(SAVE_STORAGE_GENERATION_MARKER)).toBe(
      String(SAVE_STORAGE_GENERATION)
    );
    expect(storage.getItem("fluxloom.save")).toBeNull();
    expect(storage.getItem("fluxloom.save.index.backup")).toBeNull();
    expect(storage.getItem("fluxloom.save.slot.slot.alpha.backup")).toBeNull();
    expect(storage.getItem("fluxloom.save.slot.not-a-valid-slot")).toBe(
      "not-a-known-save-key"
    );
    expect(storage.getItem("fluxloom.preferences")).toBe("keep-preferences");
    expect(storage.getItem("another-app.save")).toBe("keep-unrelated");
    expect(storage.getItem(CURRENT_SAVE_STORAGE_NAMESPACE.localStorageRoot))
      .toBe("new-world");

    await resetLegacySaveStorage(
      storage,
      factory as unknown as IDBFactory
    );
    expect(factory.deletedNames).toEqual(["fluxloom"]);
    expect(storage.getItem(CURRENT_SAVE_STORAGE_NAMESPACE.localStorageRoot))
      .toBe("new-world");
  });

  it("rejects a future marker without deleting browser data", async () => {
    const storage = new MemoryStorage({
      [SAVE_STORAGE_GENERATION_MARKER]: "3",
      "fluxloom.save": "older-world",
      "unrelated": "keep"
    });
    const factory = new DeleteTrackingFactory();

    await expect(resetLegacySaveStorage(
      storage,
      factory as unknown as IDBFactory
    )).rejects.toThrow("newer than this Runtime");

    expect(factory.deletedNames).toEqual([]);
    expect(storage.getItem("fluxloom.save")).toBe("older-world");
    expect(storage.getItem("unrelated")).toBe("keep");
  });

  it("persists and reloads new saves only from the generation-2 namespace", async () => {
    const storage = new MemoryStorage({
      "fluxloom.save": "retired-world"
    });
    const factory = new DeleteTrackingFactory();
    await resetLegacySaveStorage(
      storage,
      factory as unknown as IDBFactory
    );

    const repository = BrowserSaveRepository.fromStorage(storage, {
      now: () => new Date("2026-08-16T00:00:00.000Z")
    });
    await repository.writeActive("save-game-v12");
    repository.close();

    const reopened = BrowserSaveRepository.fromStorage(storage, {
      now: () => new Date("2026-08-16T00:01:00.000Z")
    });
    await expect(reopened.readActive()).resolves.toBe("save-game-v12");
    expect(storage.getItem("fluxloom.save")).toBeNull();
    expect(storage.getItem(CURRENT_SAVE_STORAGE_NAMESPACE.localStorageRoot))
      .toBe("save-game-v12");
  });
});

class MemoryStorage implements Storage {
  private readonly values = new Map<string, string>();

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
    return this.values.get(key) ?? null;
  }

  key(index: number): string | null {
    return [...this.values.keys()][index] ?? null;
  }

  removeItem(key: string): void {
    this.values.delete(key);
  }

  setItem(key: string, value: string): void {
    this.values.set(key, value);
  }
}

class DeleteTrackingFactory {
  readonly deletedNames: string[] = [];

  deleteDatabase(name: string): IDBOpenDBRequest {
    this.deletedNames.push(name);
    const request: Partial<IDBOpenDBRequest> = {};
    queueMicrotask(() => request.onsuccess?.call(
      request as IDBOpenDBRequest,
      new Event("success")
    ));
    return request as IDBOpenDBRequest;
  }
}
