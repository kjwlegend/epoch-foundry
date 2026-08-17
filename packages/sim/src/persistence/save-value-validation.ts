import {
  ITEM_PROGRESS_MAX,
  type Direction,
  type GridPosition,
  type ItemId,
  type ItemState,
  type SimulationContent
} from "../domain/simulation-model";
import { requireKnownItemId } from "../domain/simulation-content";

export function isRecord(
  value: unknown
): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

export function requireExactFields(
  value: Record<string, unknown>,
  expectedFields: readonly string[],
  label: string
): void {
  const expected = new Set(expectedFields);
  for (const field of Object.keys(value)) {
    if (!expected.has(field)) {
      throw new Error(
        `${label} contains unexpected field ${field}`
      );
    }
  }
  for (const field of expectedFields) {
    if (!Object.hasOwn(value, field)) {
      throw new Error(`${label} is missing field ${field}`);
    }
  }
}

export function requireArray(
  value: unknown,
  label: string
): readonly unknown[] {
  if (!Array.isArray(value)) {
    throw new Error(`Invalid ${label}`);
  }
  return value;
}

export function requireNumber(
  value: unknown,
  label: string
): number {
  if (typeof value !== "number") {
    throw new Error(`Invalid ${label}`);
  }
  return value;
}

export function requireNonNegativeInteger(
  value: unknown,
  label: string
): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 0
  ) {
    throw new Error(`Invalid ${label}`);
  }
  return value;
}

export function requirePositiveInteger(
  value: unknown,
  label: string
): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value <= 0
  ) {
    throw new Error(`Invalid ${label}`);
  }
  return value;
}

export function requireFractionalTicks(
  value: unknown
): number {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < 0 ||
    value >= 1
  ) {
    throw new Error("Invalid fractional ticks");
  }
  return value;
}

export function requireUint32(
  value: unknown,
  label: string
): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 0 ||
    value > 0xffff_ffff
  ) {
    throw new Error(`Invalid ${label}`);
  }
  return value;
}

export function requireDirection(value: unknown): Direction {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 0 ||
    value > 3
  ) {
    throw new Error("Invalid building direction");
  }
  return value as Direction;
}

export function requireGridPosition(
  value: unknown,
  label: string
): GridPosition {
  if (
    !isRecord(value) ||
    typeof value.x !== "number" ||
    typeof value.y !== "number" ||
    !Number.isSafeInteger(value.x) ||
    !Number.isSafeInteger(value.y)
  ) {
    throw new Error(`Invalid ${label}`);
  }
  requireExactFields(value, ["x", "y"], label);
  return {
    x: value.x === 0 ? 0 : value.x,
    y: value.y === 0 ? 0 : value.y
  };
}

export function cloneAndValidateItem(
  value: unknown,
  content: SimulationContent,
  path: string
): ItemState | null {
  if (value === null) return null;
  if (!isRecord(value) || typeof value.itemId !== "string") {
    throw new Error(`Invalid saved item at ${path}`);
  }
  requireExactFields(value, ["id", "itemId", "progress"], path);
  const id = requirePositiveInteger(value.id, `${path} id`);
  const progress = requireNonNegativeInteger(
    value.progress,
    `${path} progress`
  );
  if (progress > ITEM_PROGRESS_MAX) {
    throw new Error(`Invalid item progress at ${path}`);
  }
  const itemId = requireKnownItemId(
    content,
    value.itemId as ItemId,
    path
  );
  return { id, itemId, progress };
}
