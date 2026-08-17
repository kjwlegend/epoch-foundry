import { compareUnicodeCodePoints } from "./sprite-code-point-order";

export type UnknownRecord = Record<string, unknown>;

export function recordValue(value: unknown, context: string): UnknownRecord {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error(`${context} must be an object`);
  }
  return value as UnknownRecord;
}

export function exactKeys(
  value: UnknownRecord,
  expected: readonly string[],
  context: string
): void {
  const actual = Object.keys(value).sort(compareCodePoint);
  const accepted = [...expected].sort(compareCodePoint);
  const missing = accepted.filter((key) => !Object.hasOwn(value, key));
  const unknown = actual.filter((key) => !accepted.includes(key));
  if (missing.length > 0 || unknown.length > 0) {
    throw new Error(
      `${context} keys invalid; missing=[${missing.join(",")}] unknown=[${unknown.join(",")}]`
    );
  }
}

export function stringValue(value: unknown, context: string): string {
  if (typeof value !== "string" || value.length === 0) {
    throw new Error(`${context} must be a non-empty string`);
  }
  return value;
}

export function booleanValue(value: unknown, context: string): boolean {
  if (typeof value !== "boolean") {
    throw new Error(`${context} must be a boolean`);
  }
  return value;
}

export function integerValue(
  value: unknown,
  context: string,
  minimum = Number.MIN_SAFE_INTEGER
): number {
  if (!Number.isSafeInteger(value) || (value as number) < minimum) {
    throw new Error(`${context} must be an integer >= ${minimum}`);
  }
  return value as number;
}

export function finiteNumberValue(value: unknown, context: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(`${context} must be a finite number`);
  }
  return value;
}

export function arrayValue(value: unknown, context: string): readonly unknown[] {
  if (!Array.isArray(value)) {
    throw new Error(`${context} must be an array`);
  }
  return value;
}

export function nonEmptyArrayValue(
  value: unknown,
  context: string
): readonly unknown[] {
  const result = arrayValue(value, context);
  if (result.length === 0) throw new Error(`${context} must not be empty`);
  return result;
}

export function positiveIntegerPair(
  value: unknown,
  context: string
): readonly [number, number] {
  const pair = arrayValue(value, context);
  if (pair.length !== 2) throw new Error(`${context} must contain two values`);
  return [
    integerValue(pair[0], `${context}[0]`, 1),
    integerValue(pair[1], `${context}[1]`, 1)
  ];
}

export function finiteNumberPair(
  value: unknown,
  context: string
): readonly [number, number] {
  const pair = arrayValue(value, context);
  if (pair.length !== 2) throw new Error(`${context} must contain two values`);
  return [
    finiteNumberValue(pair[0], `${context}[0]`),
    finiteNumberValue(pair[1], `${context}[1]`)
  ];
}

export function literalValue<const T extends string | number | boolean>(
  value: unknown,
  expected: T,
  context: string
): T {
  if (value !== expected) {
    throw new Error(`${context} must equal ${String(expected)}`);
  }
  return expected;
}

export function enumValue<const T extends string>(
  value: unknown,
  accepted: readonly T[],
  context: string
): T {
  const candidate = stringValue(value, context);
  if (!(accepted as readonly string[]).includes(candidate)) {
    throw new Error(`${context} must be one of ${accepted.join(", ")}`);
  }
  return candidate as T;
}

export function uniqueValues(
  values: readonly string[],
  context: string
): void {
  if (new Set(values).size !== values.length) {
    throw new Error(`${context} must contain unique values`);
  }
}

export const compareCodePoint = compareUnicodeCodePoints;
