import { createHash } from "node:crypto";
import path from "node:path";
import {
  exactKeys,
  finiteNumberValue,
  integerValue,
  recordValue,
  stringValue
} from "./sprite-manifest-value-guards";

const SHA256 = /^[0-9a-f]{64}$/;
const STABLE_ID = /^[a-z][a-z0-9-]*(?:\.[a-z][a-z0-9-]*)+$/;
const FRAME_ID = /^[a-z][a-z0-9-]*(?:\.[a-z0-9][a-z0-9-]*)+$/;
const KEBAB = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;

export interface SpriteVerifierSize {
  readonly width: number;
  readonly height: number;
}

export interface SpriteVerifierPoint {
  readonly x: number;
  readonly y: number;
}

export interface SpriteVerifierRect extends SpriteVerifierSize, SpriteVerifierPoint {}

export function parseCanonicalJson(bytes: Buffer, context: string): unknown {
  const text = decodeUtf8(bytes, context);
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch (error) {
    throw new Error(`Invalid JSON in ${context}`, { cause: error });
  }
  if (`${JSON.stringify(value, null, 2)}\n` !== text) {
    throw new Error(`${context} is not canonical deterministic JSON`);
  }
  return value;
}

export function parseAnyJson(bytes: Buffer, context: string): unknown {
  try {
    return JSON.parse(decodeUtf8(bytes, context));
  } catch (error) {
    throw new Error(`Invalid JSON in ${context}`, { cause: error });
  }
}

export function decodeUtf8(bytes: Buffer, context: string): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch (error) {
    throw new Error(`${context} is not valid UTF-8`, { cause: error });
  }
}

export function validateBundlePath(candidate: string, rejectLedger = false): string {
  if (
    candidate.length === 0 || /[\0\r\n\\]/.test(candidate) ||
    path.posix.isAbsolute(candidate) || path.win32.isAbsolute(candidate) ||
    candidate.split("/").some((segment) => segment === "" || segment === "." || segment === "..") ||
    path.posix.normalize(candidate) !== candidate ||
    (rejectLedger && (candidate === "hashes.json" || candidate === "hashes.sha256"))
  ) throw new Error(`Invalid sprite bundle path: ${candidate}`);
  return candidate;
}

export function validateSourcePath(candidate: string): string {
  if (
    !candidate.startsWith("masters/") || candidate === "masters/" ||
    !/\.(?:png|svg)$/.test(candidate) || /[\0\r\n\\]/.test(candidate) ||
    path.posix.isAbsolute(candidate) || path.posix.normalize(candidate) !== candidate ||
    candidate.split("/").some((segment) => segment === "" || segment === "." || segment === "..")
  ) throw new Error(`Invalid sprite source path: ${candidate}`);
  return candidate;
}

export function stableId(value: unknown, context: string, prefix: string): string {
  const candidate = stringValue(value, context);
  if (!STABLE_ID.test(candidate) || !candidate.startsWith(prefix)) {
    throw new Error(`${context} must be a stable ID beginning with ${prefix}`);
  }
  return candidate;
}

export function frameIdValue(value: unknown, context: string): string {
  const candidate = stringValue(value, context);
  if (!FRAME_ID.test(candidate)) throw new Error(`${context} is invalid`);
  return candidate;
}

export function kebabValue(value: unknown, context: string): string {
  const candidate = stringValue(value, context);
  if (!KEBAB.test(candidate)) throw new Error(`${context} must use kebab-case`);
  return candidate;
}

export function sha256Value(value: unknown, context: string): string {
  const candidate = stringValue(value, context);
  if (!SHA256.test(candidate)) throw new Error(`${context} must be a lowercase SHA-256`);
  return candidate;
}

export function enumNumber<const T extends number>(
  value: unknown,
  accepted: readonly T[],
  context: string
): T {
  if (typeof value !== "number" || !accepted.includes(value as T)) {
    throw new Error(`${context} must be one of ${accepted.join(", ")}`);
  }
  return value as T;
}

export function parseSize(value: unknown, context: string): SpriteVerifierSize {
  const size = recordValue(value, context);
  exactKeys(size, ["width", "height"], context);
  return {
    width: integerValue(size.width, `${context}.width`, 1),
    height: integerValue(size.height, `${context}.height`, 1)
  };
}

export function parsePoint(value: unknown, context: string): SpriteVerifierPoint {
  const point = recordValue(value, context);
  exactKeys(point, ["x", "y"], context);
  return {
    x: finiteNumberValue(point.x, `${context}.x`),
    y: finiteNumberValue(point.y, `${context}.y`)
  };
}

export function parseRect(value: unknown, context: string): SpriteVerifierRect {
  const rect = recordValue(value, context);
  exactKeys(rect, ["x", "y", "width", "height"], context);
  return {
    x: integerValue(rect.x, `${context}.x`, 0),
    y: integerValue(rect.y, `${context}.y`, 0),
    width: integerValue(rect.width, `${context}.width`, 1),
    height: integerValue(rect.height, `${context}.height`, 1)
  };
}

export function validateRectWithin(
  rect: SpriteVerifierRect,
  size: SpriteVerifierSize,
  context: string
): void {
  if (rect.x + rect.width > size.width || rect.y + rect.height > size.height) {
    throw new Error(`${context} is outside bounds`);
  }
}

export function assertSorted(values: readonly string[], context: string): void {
  const sorted = [...values].sort(compareCodePoints);
  if (!sameOrdered(values, sorted)) throw new Error(`${context} must use Unicode code-point order`);
}

export function assertSameSet(
  actual: ReadonlySet<string>,
  expected: ReadonlySet<string>,
  context: string
): void {
  const missing = [...expected].filter((entry) => !actual.has(entry)).sort(compareCodePoints);
  const extra = [...actual].filter((entry) => !expected.has(entry)).sort(compareCodePoints);
  if (missing.length > 0 || extra.length > 0) {
    throw new Error(`${context} mismatch; missing=[${missing}] extra=[${extra}]`);
  }
}

export function compareCodePoints(left: string, right: string): number {
  const a = [...left];
  const b = [...right];
  for (let index = 0; index < Math.min(a.length, b.length); index += 1) {
    const difference = (a[index]?.codePointAt(0) ?? 0) - (b[index]?.codePointAt(0) ?? 0);
    if (difference !== 0) return difference;
  }
  return a.length - b.length;
}

export function sameOrdered(left: readonly string[], right: readonly string[]): boolean {
  return left.length === right.length && left.every((value, index) => value === right[index]);
}

export function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

export function overlaps(left: SpriteVerifierRect, right: SpriteVerifierRect): boolean {
  return left.x < right.x + right.width && left.x + left.width > right.x &&
    left.y < right.y + right.height && left.y + left.height > right.y;
}

export function nearlyEqual(left: number, right: number): boolean {
  return Math.abs(left - right) <= 1e-7;
}
