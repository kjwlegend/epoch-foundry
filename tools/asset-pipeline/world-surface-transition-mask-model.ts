import { createHash } from "node:crypto";

export const WORLD_SURFACE_MASK_CASE_COUNT = 16;
export const WORLD_SURFACE_MASK_MASTER_SIZE = 224;
export const WORLD_SURFACE_MASK_PREVIEW_SIZES = [56, 112] as const;
export const WORLD_SURFACE_MASK_VARIANTS = [
  "a",
  "b",
  "c",
  "d"
] as const;

export type WorldSurfaceMaskVariant =
  (typeof WORLD_SURFACE_MASK_VARIANTS)[number];

export type WorldSurfaceMaskCorner =
  | "northWest"
  | "northEast"
  | "southEast"
  | "southWest";

export interface WorldSurfaceMaskCorners {
  readonly northWest: 0 | 1;
  readonly northEast: 0 | 1;
  readonly southEast: 0 | 1;
  readonly southWest: 0 | 1;
}

export interface WorldSurfaceMaskFrame {
  readonly id: string;
  readonly caseId: number;
  readonly caseLabel: string;
  readonly variant: WorldSurfaceMaskVariant;
  readonly size: number;
  readonly corners: WorldSurfaceMaskCorners;
  readonly pixels: Uint8Array;
}

interface VariantProfile {
  readonly phaseU: number;
  readonly phaseV: number;
  readonly frequencyU: number;
  readonly frequencyV: number;
  readonly direction: number;
}

const TWO_PI = Math.PI * 2;
const COVERAGE_HALF_WIDTH = 0.065;
const SADDLE_FOREGROUND_BIAS = 0.18;
const INTERIOR_WARP_AMPLITUDE = 0.032;

export const WORLD_SURFACE_MASK_VARIANT_PROFILES: Readonly<
  Record<WorldSurfaceMaskVariant, VariantProfile>
> = {
  a: {
    phaseU: 0.19,
    phaseV: 0.73,
    frequencyU: 1,
    frequencyV: 2,
    direction: 1
  },
  b: {
    phaseU: 1.11,
    phaseV: 0.37,
    frequencyU: 2,
    frequencyV: 1,
    direction: -1
  },
  c: {
    phaseU: 0.53,
    phaseV: 1.43,
    frequencyU: 2,
    frequencyV: 3,
    direction: 1
  },
  d: {
    phaseU: 1.79,
    phaseV: 0.91,
    frequencyU: 3,
    frequencyV: 2,
    direction: -1
  }
};

export function worldSurfaceMaskCaseLabel(caseId: number): string {
  assertCaseId(caseId);
  return caseId.toString().padStart(2, "0");
}

export function worldSurfaceMaskAssetId(
  caseId: number,
  variant: WorldSurfaceMaskVariant
): string {
  return `world.surface.transition-mask.case-${worldSurfaceMaskCaseLabel(caseId)}.variant-${variant}`;
}

export function worldSurfaceMaskCorners(
  caseId: number
): WorldSurfaceMaskCorners {
  assertCaseId(caseId);
  return {
    northWest: bit(caseId, 0),
    northEast: bit(caseId, 1),
    southEast: bit(caseId, 2),
    southWest: bit(caseId, 3)
  };
}

export function renderWorldSurfaceMaskFrame(
  caseId: number,
  variant: WorldSurfaceMaskVariant,
  size: number
): WorldSurfaceMaskFrame {
  assertCaseId(caseId);
  assertVariant(variant);
  if (!Number.isInteger(size) || size < 2) {
    throw new Error(`Mask size must be an integer >= 2; received ${size}`);
  }

  const corners = worldSurfaceMaskCorners(caseId);
  const pixels = new Uint8Array(size * size);
  for (let y = 0; y < size; y += 1) {
    const v = y / (size - 1);
    for (let x = 0; x < size; x += 1) {
      const u = x / (size - 1);
      pixels[y * size + x] = sampleCoverage(
        caseId,
        corners,
        variant,
        u,
        v
      );
    }
  }

  return {
    id: worldSurfaceMaskAssetId(caseId, variant),
    caseId,
    caseLabel: worldSurfaceMaskCaseLabel(caseId),
    variant,
    size,
    corners,
    pixels
  };
}

export function worldSurfaceMaskPixelHash(
  frames: readonly WorldSurfaceMaskFrame[]
): string {
  const hash = createHash("sha256");
  for (const frame of frames) {
    hash.update(frame.id);
    hash.update("\0");
    hash.update(String(frame.size));
    hash.update("\0");
    hash.update(frame.pixels);
  }
  return hash.digest("hex");
}

function sampleCoverage(
  caseId: number,
  corners: WorldSurfaceMaskCorners,
  variant: WorldSurfaceMaskVariant,
  u: number,
  v: number
): number {
  if (caseId === 0) return 0;
  if (caseId === 15) return 255;

  const north = lerp(corners.northWest, corners.northEast, u);
  const south = lerp(corners.southWest, corners.southEast, u);
  const bilinear = lerp(north, south, v);
  // Squared factors make both the warp value and its first derivative zero at
  // every frame edge. Variants therefore cannot introduce an edge kink.
  const envelope =
    256 *
    u *
    u *
    (1 - u) *
    (1 - u) *
    v *
    v *
    (1 - v) *
    (1 - v);
  const saddleBias =
    caseId === 5 || caseId === 10
      ? SADDLE_FOREGROUND_BIAS * envelope
      : 0;
  const edgeDistance = Math.min(u, 1 - u, v, 1 - v);
  const variantEnvelope =
    envelope * smoothstep01((edgeDistance - 0.035) / 0.075);
  const field =
    bilinear +
    saddleBias +
    interiorWarp(variant, u, v, variantEnvelope);
  const normalized = clamp01(
    (field - (0.5 - COVERAGE_HALF_WIDTH)) /
      (COVERAGE_HALF_WIDTH * 2)
  );
  const coverage = normalized * normalized * (3 - 2 * normalized);
  return Math.round(coverage * 255);
}

function interiorWarp(
  variant: WorldSurfaceMaskVariant,
  u: number,
  v: number,
  envelope: number
): number {
  const profile = WORLD_SURFACE_MASK_VARIANT_PROFILES[variant];
  const primary =
    Math.sin(
      TWO_PI * profile.frequencyU * u + profile.phaseU
    ) *
    Math.cos(
      TWO_PI * profile.frequencyV * v + profile.phaseV
    );
  const secondary =
    Math.sin(
      TWO_PI * (u + v) + profile.phaseU - profile.phaseV
    ) * 0.32;
  return (
    envelope *
    INTERIOR_WARP_AMPLITUDE *
    profile.direction *
    (primary * 0.68 + secondary)
  );
}

function bit(value: number, index: number): 0 | 1 {
  return ((value >> index) & 1) as 0 | 1;
}

function lerp(a: number, b: number, amount: number): number {
  return a + (b - a) * amount;
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function smoothstep01(value: number): number {
  const normalized = clamp01(value);
  return normalized * normalized * (3 - 2 * normalized);
}

function assertCaseId(caseId: number): void {
  if (
    !Number.isInteger(caseId) ||
    caseId < 0 ||
    caseId >= WORLD_SURFACE_MASK_CASE_COUNT
  ) {
    throw new Error(`Mask case must be 0..15; received ${caseId}`);
  }
}

function assertVariant(
  variant: string
): asserts variant is WorldSurfaceMaskVariant {
  if (
    !WORLD_SURFACE_MASK_VARIANTS.includes(
      variant as WorldSurfaceMaskVariant
    )
  ) {
    throw new Error(`Unknown world-surface mask variant: ${variant}`);
  }
}
