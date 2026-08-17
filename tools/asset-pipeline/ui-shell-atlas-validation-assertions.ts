export function requiredRecord(
  value: unknown,
  label: string
): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`${label} must be an object`);
  }
  return value as Record<string, unknown>;
}

export function requiredArray(value: unknown, label: string): readonly unknown[] {
  if (!Array.isArray(value)) throw new Error(`${label} must be an array`);
  return value;
}

export function requiredNumberArray(
  value: unknown,
  length: number,
  label: string
): number[] {
  if (
    !Array.isArray(value) ||
    value.length !== length ||
    value.some((item) => !Number.isInteger(item))
  ) {
    throw new Error(`${label} must contain ${length} integers`);
  }
  return value as number[];
}

export function requiredValue<T>(value: T | undefined, label: string): T {
  if (value === undefined) throw new Error(`Missing ${label}`);
  return value;
}

export function requireEqual(
  actual: unknown,
  expected: unknown,
  label: string
): void {
  if (actual !== expected) throw new Error(`${label} mismatch`);
}

export function requireOptionalEqual(
  actual: unknown,
  expected: unknown,
  label: string
): void {
  if (expected === undefined) {
    if (actual !== undefined) throw new Error(`${label} must be omitted`);
    return;
  }
  requireEqual(actual, expected, label);
}

export function requireJsonEqual(
  actual: unknown,
  expected: unknown,
  label: string
): void {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`${label} mismatch`);
  }
}

export function arraysEqual(
  left: readonly string[],
  right: readonly string[]
): boolean {
  return (
    left.length === right.length &&
    left.every((value, index) => value === right[index])
  );
}
