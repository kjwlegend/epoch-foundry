export const DEFAULT_SLOT_ID = "slot.default";

export interface SaveSlotMetadata {
  readonly id: string;
  readonly name: string;
  readonly createdAtIso: string;
  readonly updatedAtIso: string;
}

export interface SaveIndexV1 {
  readonly version: 1;
  readonly activeSlotId: string;
  readonly slots: readonly SaveSlotMetadata[];
}

/**
 * Present saves in the order players most recently persisted them. Modern
 * JavaScript sorting is stable, so equal timestamps retain repository order
 * instead of making the list jump nondeterministically.
 */
export function latestSavedFirst<T extends Pick<
  SaveSlotMetadata,
  "updatedAtIso"
>>(slots: readonly T[]): readonly T[] {
  return [...slots].sort((first, second) =>
    Date.parse(second.updatedAtIso) - Date.parse(first.updatedAtIso)
  );
}

export function createDefaultIndex(timestamp: string): SaveIndexV1 {
  return {
    version: 1,
    activeSlotId: DEFAULT_SLOT_ID,
    slots: [
      {
        id: DEFAULT_SLOT_ID,
        name: "Workshop 1",
        createdAtIso: timestamp,
        updatedAtIso: timestamp
      }
    ]
  };
}

export function normalizeSlotName(name: string): string {
  const normalized = name.trim();
  const length = [...normalized].length;
  if (length < 1 || length > 40) {
    throw new Error("Save slot names must contain 1 to 40 characters");
  }
  return normalized;
}

export function validateIndex(value: unknown): SaveIndexV1 {
  if (!value || typeof value !== "object") {
    throw new Error("Invalid save index");
  }
  const candidate = value as Partial<SaveIndexV1>;
  if (
    candidate.version !== 1 ||
    typeof candidate.activeSlotId !== "string" ||
    !Array.isArray(candidate.slots) ||
    candidate.slots.length < 1
  ) {
    throw new Error("Invalid save index header");
  }
  const ids = new Set<string>();
  const slots = candidate.slots.map((entry) => {
    if (!entry || typeof entry !== "object") {
      throw new Error("Invalid save slot metadata");
    }
    const slot = entry as Partial<SaveSlotMetadata>;
    if (
      typeof slot.id !== "string" ||
      !isSlotId(slot.id) ||
      ids.has(slot.id) ||
      typeof slot.name !== "string" ||
      typeof slot.createdAtIso !== "string" ||
      typeof slot.updatedAtIso !== "string" ||
      !isIsoDate(slot.createdAtIso) ||
      !isIsoDate(slot.updatedAtIso)
    ) {
      throw new Error("Invalid save slot metadata fields");
    }
    ids.add(slot.id);
    return {
      id: slot.id,
      name: normalizeSlotName(slot.name),
      createdAtIso: slot.createdAtIso,
      updatedAtIso: slot.updatedAtIso
    };
  });
  if (!ids.has(candidate.activeSlotId)) {
    throw new Error("Active save slot is missing");
  }
  return {
    version: 1,
    activeSlotId: candidate.activeSlotId,
    slots
  };
}

export function isSlotId(value: string): boolean {
  return value === DEFAULT_SLOT_ID || /^slot\.[a-z0-9-]{1,64}$/.test(value);
}

function isIsoDate(value: string): boolean {
  return Number.isFinite(Date.parse(value));
}
