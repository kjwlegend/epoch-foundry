const LOADING_PROLOGUE_MARKER_KEY =
  "epoch-foundry.presentation.loading-prologue.v1";

interface LoadingPrologueMarkerV1 {
  readonly version: 1;
  readonly familyId: string;
  readonly completed: true;
}

/**
 * Browser-only onboarding marker. It is deliberately separate from world
 * saves: replaying or forgetting the prologue never changes simulation facts.
 */
export class LoadingPrologueMarkerStore {
  private constructor(private readonly storage: Storage) {}

  static create(): LoadingPrologueMarkerStore | null {
    try {
      return new LoadingPrologueMarkerStore(window.localStorage);
    } catch {
      return null;
    }
  }

  static fromStorage(storage: Storage): LoadingPrologueMarkerStore {
    return new LoadingPrologueMarkerStore(storage);
  }

  isCompleted(familyId: string): boolean {
    try {
      const raw = this.storage.getItem(LOADING_PROLOGUE_MARKER_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw) as Partial<LoadingPrologueMarkerV1>;
      return parsed.version === 1 &&
        parsed.completed === true &&
        parsed.familyId === familyId;
    } catch {
      return false;
    }
  }

  markCompleted(familyId: string): boolean {
    const marker: LoadingPrologueMarkerV1 = Object.freeze({
      version: 1,
      familyId,
      completed: true
    });
    try {
      const serialized = JSON.stringify(marker);
      this.storage.setItem(LOADING_PROLOGUE_MARKER_KEY, serialized);
      return this.storage.getItem(LOADING_PROLOGUE_MARKER_KEY) === serialized;
    } catch {
      return false;
    }
  }
}
