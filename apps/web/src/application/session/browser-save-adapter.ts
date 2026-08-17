import {
  CURRENT_SAVE_STORAGE_NAMESPACE,
  type SaveStorageNamespace
} from "./save-storage-generation";

export interface SaveStorageKeys {
  readonly canonical: string;
  readonly temporary: string;
  readonly backup: string;
}

export class BrowserSaveAdapter {
  private constructor(
    private readonly storage: Storage,
    private readonly keys: SaveStorageKeys
  ) {}

  static create(
    namespace: SaveStorageNamespace = CURRENT_SAVE_STORAGE_NAMESPACE
  ): BrowserSaveAdapter | null {
    try {
      return BrowserSaveAdapter.fromStorage(window.localStorage, namespace);
    } catch {
      return null;
    }
  }

  static fromStorage(
    storage: Storage,
    namespace: SaveStorageNamespace = CURRENT_SAVE_STORAGE_NAMESPACE
  ): BrowserSaveAdapter {
    return new BrowserSaveAdapter(storage, {
      canonical: namespace.localStorageRoot,
      temporary: `${namespace.localStorageRoot}.pending`,
      backup: `${namespace.localStorageRoot}.backup`
    });
  }

  static forSlot(
    storage: Storage,
    slotId: string,
    namespace: SaveStorageNamespace = CURRENT_SAVE_STORAGE_NAMESPACE
  ): BrowserSaveAdapter {
    const base = `${namespace.localStorageSlotRoot}.${slotId}`;
    return new BrowserSaveAdapter(storage, {
      canonical: base,
      temporary: `${base}.pending`,
      backup: `${base}.backup`
    });
  }

  read(): string | null {
    const canonical = this.readCanonical();
    if (canonical !== null) return canonical;
    return this.readBackup();
  }

  readCanonical(): string | null {
    return this.storage.getItem(this.keys.canonical);
  }

  readBackup(): string | null {
    return this.storage.getItem(this.keys.backup);
  }

  hasBackup(): boolean {
    return this.readBackup() !== null;
  }

  write(serialized: string): void {
    this.storage.setItem(this.keys.temporary, serialized);
    if (this.storage.getItem(this.keys.temporary) !== serialized) {
      throw new Error("Save read-back verification failed");
    }

    const current = this.readCanonical();
    if (current !== null) {
      this.storage.setItem(this.keys.backup, current);
    }
    this.storage.setItem(this.keys.canonical, serialized);
    if (this.readCanonical() !== serialized) {
      throw new Error("Canonical save verification failed");
    }
    this.storage.removeItem(this.keys.temporary);
  }

  restoreBackup(): boolean {
    const backup = this.readBackup();
    if (backup === null) return false;
    this.write(backup);
    return true;
  }

  remove(): void {
    this.storage.removeItem(this.keys.temporary);
    this.storage.removeItem(this.keys.canonical);
    this.storage.removeItem(this.keys.backup);
  }
}
