import { describe, expect, it } from "vitest";
import { BrowserSaveAdapter } from "../src/application/session/browser-save-adapter";

describe("BrowserSaveAdapter", () => {
  it("promotes a verified canonical save while preserving its backup", () => {
    const storage = new MemoryStorage({
      "epoch-foundry.save.g2": "canonical"
    });
    const adapter = BrowserSaveAdapter.fromStorage(storage);

    expect(adapter.read()).toBe("canonical");
    adapter.write("next");

    expect(storage.getItem("epoch-foundry.save.g2")).toBe("next");
    expect(storage.getItem("epoch-foundry.save.g2.backup")).toBe(
      "canonical"
    );
    expect(storage.getItem("epoch-foundry.save.g2.pending")).toBeNull();
  });

  it("falls back only to the current canonical backup", () => {
    const storage = new MemoryStorage({
      "epoch-foundry.save.g2.backup": "verified-backup"
    });
    const adapter = BrowserSaveAdapter.fromStorage(storage);

    expect(adapter.read()).toBe("verified-backup");
    expect(storage.entries()).toEqual({
      "epoch-foundry.save.g2.backup": "verified-backup"
    });
  });

  it("distinguishes a missing canonical from an empty canonical", () => {
    const missing = BrowserSaveAdapter.fromStorage(
      new MemoryStorage()
    );
    const storage = new MemoryStorage({
      "epoch-foundry.save.g2": "",
      "epoch-foundry.save.g2.backup": "verified-backup"
    });
    const empty = BrowserSaveAdapter.fromStorage(storage);

    expect(missing.read()).toBeNull();
    expect(empty.read()).toBe("");
    expect(empty.readBackup()).toBe("verified-backup");
  });

  it("preserves an empty canonical when a backup is explicitly restored", () => {
    const storage = new MemoryStorage({
      "epoch-foundry.save.g2": ""
    });
    const adapter = BrowserSaveAdapter.fromStorage(storage);

    adapter.write("verified-backup");
    expect(adapter.readBackup()).toBe("");
    expect(adapter.restoreBackup()).toBe(true);

    expect(adapter.read()).toBe("");
    expect(adapter.readBackup()).toBe("verified-backup");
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
    return [...this.values.keys()].sort()[index] ?? null;
  }

  removeItem(key: string): void {
    this.values.delete(key);
  }

  setItem(key: string, value: string): void {
    this.values.set(key, value);
  }

  entries(): Record<string, string> {
    return Object.fromEntries(
      [...this.values.entries()].sort(([a], [b]) =>
        a.localeCompare(b)
      )
    );
  }
}
