import { readFile } from "node:fs/promises";
import path from "node:path";
import { PNG } from "pngjs";

export const COAL_SILT = {
  materialId: "world.surface.coal-silt",
  bedId: "world.surface.coal-silt.bed",
  microtilePrefix: "world.surface.coal-silt.microtile.case-",
  version: "completion-v1",
  seed: 0x434f414c,
  sourceScale: 4,
  bedLogicalSize: 112,
  microtileLogicalSize: 56,
  caseCount: 16,
  microtileWeight: 0.46,
  sourceRoot: path.resolve(
    "assets/source/sprites/world/world-surface-v1/materials/completion-sprint/coal-silt"
  ),
  sourceRelative: "source/world.surface.coal-silt.authoring-source.v1.png"
} as const;

export interface RgbImage {
  readonly width: number;
  readonly height: number;
  readonly rgb: Uint8Array;
}

export interface CornerBits {
  readonly nw: 0 | 1;
  readonly ne: 0 | 1;
  readonly se: 0 | 1;
  readonly sw: 0 | 1;
}

export interface CoalSiltProfile {
  readonly source: {
    readonly width: number;
    readonly height: number;
    readonly colorType: 2;
    readonly sampledMeanRgb: readonly [number, number, number];
    readonly lumaP10: number;
    readonly lumaP50: number;
    readonly lumaP90: number;
    readonly gradientP75: number;
  };
  readonly baseRgb: readonly [number, number, number];
  readonly contrast: number;
  readonly grain: number;
}

export async function loadCoalSiltProfile(): Promise<CoalSiltProfile> {
  const bytes = await readFile(path.join(COAL_SILT.sourceRoot, COAL_SILT.sourceRelative));
  if (bytes[24] !== 8 || bytes[25] !== 2) {
    throw new Error("Coal Silt authoring source must be an 8-bit RGB PNG");
  }
  const decoded = PNG.sync.read(bytes, { checkCRC: true });
  const lumas: number[] = [];
  const gradients: number[] = [];
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let count = 0;
  const stride = 5;
  for (let y = 1; y < decoded.height - 1; y += stride) {
    for (let x = 1; x < decoded.width - 1; x += stride) {
      const offset = (y * decoded.width + x) * 4;
      const r = decoded.data[offset] ?? 0;
      const g = decoded.data[offset + 1] ?? 0;
      const b = decoded.data[offset + 2] ?? 0;
      const luma = rgbLuma(r, g, b);
      const right = pixelLuma(decoded.data, decoded.width, x + 1, y);
      const down = pixelLuma(decoded.data, decoded.width, x, y + 1);
      lumas.push(luma);
      gradients.push(Math.hypot(right - luma, down - luma));
      sumR += r;
      sumG += g;
      sumB += b;
      count += 1;
    }
  }
  if (count === 0) throw new Error("Coal Silt authoring source has no analysis samples");
  lumas.sort((a, b) => a - b);
  gradients.sort((a, b) => a - b);
  const sourceMean: readonly [number, number, number] = [sumR / count, sumG / count, sumB / count];
  const sourceLuma = rgbLuma(...sourceMean);
  const targetLuma = clamp(sourceLuma * 1.18 + 17, 61, 70);
  const baseRgb = sourceMean.map((value) =>
    Math.round(targetLuma + (value - sourceLuma) * 0.42)
  ) as [number, number, number];
  return {
    source: {
      width: decoded.width,
      height: decoded.height,
      colorType: 2,
      sampledMeanRgb: sourceMean.map(round6) as [number, number, number],
      lumaP10: round6(percentile(lumas, 0.1)),
      lumaP50: round6(percentile(lumas, 0.5)),
      lumaP90: round6(percentile(lumas, 0.9)),
      gradientP75: round6(percentile(gradients, 0.75))
    },
    baseRgb,
    contrast: round6(clamp((percentile(lumas, 0.9) - percentile(lumas, 0.1)) / 31, 0.88, 1.24)),
    grain: round6(clamp(percentile(gradients, 0.75) / 14, 0.72, 1.18))
  };
}

export function cornersFromCaseId(caseId: number): CornerBits {
  if (!Number.isInteger(caseId) || caseId < 0 || caseId >= COAL_SILT.caseCount) {
    throw new Error(`Invalid Coal Silt case ID: ${caseId}`);
  }
  return {
    nw: bit(caseId >>> 3),
    ne: bit(caseId >>> 2),
    se: bit(caseId >>> 1),
    sw: bit(caseId)
  };
}

export function caseIdAtCell(seed: number, x: number, y: number): number {
  return (
    vertexBit(seed, x, y) * 8 +
    vertexBit(seed, x + 1, y) * 4 +
    vertexBit(seed, x + 1, y + 1) * 2 +
    vertexBit(seed, x, y + 1)
  );
}

export function periodicNoise2d(
  u: number,
  v: number,
  cellsX: number,
  cellsY: number,
  seed: number
): number {
  const px = u * cellsX;
  const py = v * cellsY;
  const x0 = Math.floor(px);
  const y0 = Math.floor(py);
  const tx = smooth(px - x0);
  const ty = smooth(py - y0);
  const a = hashUnit(seed, modulo(x0, cellsX), modulo(y0, cellsY));
  const b = hashUnit(seed, modulo(x0 + 1, cellsX), modulo(y0, cellsY));
  const c = hashUnit(seed, modulo(x0, cellsX), modulo(y0 + 1, cellsY));
  const d = hashUnit(seed, modulo(x0 + 1, cellsX), modulo(y0 + 1, cellsY));
  return lerp(lerp(a, b, tx), lerp(c, d, tx), ty);
}

export function hashUnit(seed: number, ...coordinates: readonly number[]): number {
  let value = mix32(seed >>> 0);
  for (let index = 0; index < coordinates.length; index += 1) {
    value = mix32(value ^ Math.imul(coordinates[index] ?? 0, (0x9e3779b1 + index * 0x51ed270b) | 0));
  }
  return value / 0x1_0000_0000;
}

export function toneColor(
  profile: CoalSiltProfile,
  tone: number,
  coolShift = 0
): readonly [number, number, number] {
  const [r, g, b] = profile.baseRgb;
  return [
    clampByte(r + tone * 0.98 - coolShift * 0.35),
    clampByte(g + tone),
    clampByte(b + tone * 1.04 + coolShift * 0.48)
  ];
}

export function clamp(value: number, low: number, high: number): number {
  return Math.max(low, Math.min(high, value));
}

export function clampByte(value: number): number {
  return Math.round(clamp(value, 0, 255));
}

function vertexBit(seed: number, x: number, y: number): 0 | 1 {
  return bit(mix32(seed ^ Math.imul(x, 0x9e3779b1) ^ Math.imul(y, 0x85ebca77)));
}

function bit(value: number): 0 | 1 {
  return (value & 1) === 0 ? 0 : 1;
}

function modulo(value: number, modulus: number): number {
  return ((value % modulus) + modulus) % modulus;
}

function smooth(value: number): number {
  return value * value * (3 - 2 * value);
}

function lerp(a: number, b: number, amount: number): number {
  return a + (b - a) * amount;
}

function mix32(input: number): number {
  let value = input >>> 0;
  value ^= value >>> 16;
  value = Math.imul(value, 0x7feb352d);
  value ^= value >>> 15;
  value = Math.imul(value, 0x846ca68b);
  value ^= value >>> 16;
  return value >>> 0;
}

function pixelLuma(data: Buffer, width: number, x: number, y: number): number {
  const offset = (y * width + x) * 4;
  return rgbLuma(data[offset] ?? 0, data[offset + 1] ?? 0, data[offset + 2] ?? 0);
}

function rgbLuma(r: number, g: number, b: number): number {
  return r * 0.2126 + g * 0.7152 + b * 0.0722;
}

function percentile(sorted: readonly number[], amount: number): number {
  const index = Math.max(0, Math.min(sorted.length - 1, Math.floor((sorted.length - 1) * amount)));
  return sorted[index] ?? 0;
}

function round6(value: number): number {
  return Number(value.toFixed(6));
}
