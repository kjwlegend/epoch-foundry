import { clampByte, deterministicUnit } from "./world-surface-r7-corner-model";
import type { GoldR10DrawingProfile } from "./world-surface-gold-r10-drawing";

/** Adds low-amplitude toroidal gravel to the world-anchored bed without copying source pixels. */
export function drawGoldR10PeriodicBedGravel(
  rgb: Uint8Array,
  size: number,
  seed: number,
  profile: GoldR10DrawingProfile
): void {
  const count = Math.round(68 * profile.aggregateScale);
  for (let index = 0; index < count; index += 1) {
    const cx = deterministicUnit(seed, index, 1) * size;
    const cy = deterministicUnit(seed, index, 2) * size;
    const radiusX = 5 + deterministicUnit(seed, index, 3) * 12;
    const radiusY = radiusX * (0.58 + deterministicUnit(seed, index, 4) * 0.34);
    const angle = deterministicUnit(seed, index, 5) * Math.PI * 2;
    const phase = deterministicUnit(seed, index, 6) * Math.PI * 2;
    const strength = (10 + deterministicUnit(seed, index, 7) * 7) * profile.contrastScale;
    drawWrappedPebble(rgb, size, cx, cy, radiusX, radiusY, angle, phase, strength);
  }
}

function drawWrappedPebble(
  rgb: Uint8Array,
  size: number,
  cx: number,
  cy: number,
  radiusX: number,
  radiusY: number,
  angle: number,
  phase: number,
  strength: number
): void {
  const extent = Math.ceil(Math.max(radiusX, radiusY) * 1.3);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  for (let dy = -extent; dy <= extent; dy += 1) {
    for (let dx = -extent; dx <= extent; dx += 1) {
      const localX = dx * cos + dy * sin;
      const localY = -dx * sin + dy * cos;
      const theta = Math.atan2(localY / radiusY, localX / radiusX);
      const edge = 1 + Math.sin(theta * 4 + phase) * 0.08;
      const distance = Math.hypot(localX / radiusX, localY / radiusY) / edge;
      if (distance >= 1.16) continue;
      const coverage = smoothstep(1.16, 0.82, distance);
      const dome = smoothstep(1, 0.1, distance);
      const contact = Math.exp(-Math.pow((distance - 0.91) / 0.12, 2));
      const brokenFacet = 0.88 + Math.sin(theta * 3 + phase) * 0.12;
      const tone = (dome * 0.72 * brokenFacet - contact * 0.58) * strength * coverage;
      addTone(rgb, size, wrap(Math.round(cx + dx), size), wrap(Math.round(cy + dy), size), tone);
    }
  }
}

function addTone(rgb: Uint8Array, size: number, x: number, y: number, tone: number): void {
  const offset = (y * size + x) * 3;
  rgb[offset] = clampByte((rgb[offset] ?? 0) + tone * 1.12);
  rgb[offset + 1] = clampByte((rgb[offset + 1] ?? 0) + tone);
  rgb[offset + 2] = clampByte((rgb[offset + 2] ?? 0) + tone * 0.66);
}

function wrap(value: number, size: number): number {
  return ((value % size) + size) % size;
}

function smoothstep(edge0: number, edge1: number, value: number): number {
  const t = Math.max(0, Math.min(1, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}
