import { describe, expect, it } from "vitest";
import { LoadingPrologueMarkerStore } from
  "../src/application/loading/loading-prologue-marker";

class MemoryStorage implements Storage {
  private readonly values = new Map<string, string>();
  get length(): number { return this.values.size; }
  clear(): void { this.values.clear(); }
  getItem(key: string): string | null { return this.values.get(key) ?? null; }
  key(index: number): string | null { return [...this.values.keys()][index] ?? null; }
  removeItem(key: string): void { this.values.delete(key); }
  setItem(key: string, value: string): void { this.values.set(key, value); }
}

describe("loading prologue marker", () => {
  it("marks only the exact published family as completed", () => {
    const store = LoadingPrologueMarkerStore.fromStorage(new MemoryStorage());
    expect(store.isCompleted("family.v1")).toBe(false);
    expect(store.markCompleted("family.v1")).toBe(true);
    expect(store.isCompleted("family.v1")).toBe(true);
    expect(store.isCompleted("family.v2")).toBe(false);
  });

  it("fails open for malformed browser presentation state", () => {
    const storage = new MemoryStorage();
    storage.setItem(
      "epoch-foundry.presentation.loading-prologue.v1",
      "not-json"
    );
    const store = LoadingPrologueMarkerStore.fromStorage(storage);
    expect(store.isCompleted("family.v1")).toBe(false);
  });
});
