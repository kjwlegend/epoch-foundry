import {
  clampByte,
  deterministicUnit,
  type CornerBit,
  type CornerBits
} from "./world-surface-r7-corner-model";
import type { GoldR10DrawingProfile } from "./world-surface-gold-r10-drawing";

/**
 * Mirrors small gravel profiles inward from matching case edges. Adjacent legal cases therefore
 * continue the same half-pebbles across the seam instead of exposing a quiet rectangular moat.
 */
export function drawGoldR10EdgeGravel(
  rgb: Uint8Array,
  size: number,
  corners: CornerBits,
  seed: number,
  profile: GoldR10DrawingProfile
): void {
  const horizontalSeed = seed ^ 0x484f52;
  const verticalSeed = seed ^ 0x564552;
  drawEdge(rgb, size, "h", corners.nw, corners.ne, horizontalSeed, false, profile);
  drawEdge(rgb, size, "h", corners.sw, corners.se, horizontalSeed, true, profile);
  drawEdge(rgb, size, "v", corners.nw, corners.sw, verticalSeed, false, profile);
  drawEdge(rgb, size, "v", corners.ne, corners.se, verticalSeed, true, profile);
}

function drawEdge(
  rgb: Uint8Array,
  size: number,
  axis: "h" | "v",
  start: CornerBit,
  end: CornerBit,
  seed: number,
  farSide: boolean,
  profile: GoldR10DrawingProfile
): void {
  const pair = start * 2 + end;
  const sharedSeed = seed ^ Math.imul(pair + 1, 0x27d4eb2d);
  for (let pebble = 0; pebble < 4; pebble += 1) {
    const alongCenter = 28 + deterministicUnit(sharedSeed, pebble, 1) * (size - 56);
    const radiusAlong = 8 + deterministicUnit(sharedSeed, pebble, 2) * 12;
    const radiusInward = 10 + deterministicUnit(sharedSeed, pebble, 3) * 15;
    const centerInward = deterministicUnit(sharedSeed, pebble, 4) * 4;
    const phase = deterministicUnit(sharedSeed, pebble, 5) * Math.PI * 2;
    const strength = (13 + deterministicUnit(sharedSeed, pebble, 6) * 9) * profile.contrastScale;
    const inwardLimit = Math.ceil(centerInward + radiusInward * 1.2);
    const alongLimit = Math.ceil(radiusAlong * 1.2);
    for (let inward = 4; inward <= inwardLimit; inward += 1) {
      for (let along = Math.floor(alongCenter - alongLimit); along <= alongCenter + alongLimit; along += 1) {
        if (along < 20 || along >= size - 20) continue;
        const localAlong = along - alongCenter;
        const localInward = inward - centerInward;
        const theta = Math.atan2(localInward / radiusInward, localAlong / radiusAlong);
        const irregularity = 1 + Math.sin(theta * 4 + phase) * 0.07;
        const distance = Math.hypot(localAlong / radiusAlong, localInward / radiusInward) / irregularity;
        if (distance >= 1.14) continue;
        const coverage = smoothstep(1.14, 0.8, distance);
        const dome = smoothstep(1, 0.08, distance);
        const rim = Math.exp(-Math.pow((distance - 0.9) / 0.13, 2));
        const tone = (dome * 0.78 - rim * 0.62) * strength * coverage;
        const x = axis === "h" ? along : (farSide ? size - 1 - inward : inward);
        const y = axis === "h" ? (farSide ? size - 1 - inward : inward) : along;
        addTone(rgb, size, x, y, tone);
      }
    }
  }
}

function addTone(rgb: Uint8Array, size: number, x: number, y: number, tone: number): void {
  const offset = (y * size + x) * 3;
  rgb[offset] = clampByte((rgb[offset] ?? 0) + tone * 1.12);
  rgb[offset + 1] = clampByte((rgb[offset + 1] ?? 0) + tone);
  rgb[offset + 2] = clampByte((rgb[offset + 2] ?? 0) + tone * 0.68);
}

function smoothstep(edge0: number, edge1: number, value: number): number {
  const t = Math.max(0, Math.min(1, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}
