import { clampByte, deterministicUnit } from "./world-surface-r7-corner-model";
import type { NeutralR9DrawingProfile } from "./world-surface-neutral-r9-drawing";

export type GoldR10DrawingProfile = NeutralR9DrawingProfile;

export function drawGoldR10RoundedGravel(
  rgb: Uint8Array,
  size: number,
  seed: number,
  profile: GoldR10DrawingProfile
): void {
  const count = Math.round(46 * profile.aggregateScale);
  for (let index = 0; index < count; index += 1) {
    const x = 5 + deterministicUnit(seed, index, 1) * (size - 10);
    const y = 5 + deterministicUnit(seed, index, 2) * (size - 10);
    const large = deterministicUnit(seed, index, 3) > 0.8;
    const radiusX = (large ? 14 : 7) + deterministicUnit(seed, index, 4) * (large ? 10 : 8);
    const radiusY = radiusX * (0.57 + deterministicUnit(seed, index, 5) * 0.34);
    const angle = deterministicUnit(seed, index, 6) * Math.PI * 2;
    const polarity = deterministicUnit(seed, index, 7) < 0.22 ? -1 : 1;
    drawRadialPebble(
      rgb,
      size,
      x,
      y,
      radiusX,
      radiusY,
      angle,
      polarity * (20 + deterministicUnit(seed, index, 8) * 14) * profile.contrastScale,
      0.72 + deterministicUnit(seed, index, 9) * 0.23,
      profile.baseRgb,
      seed + index * 29
    );
  }
}

export function drawGoldR10SparkleTroughs(
  rgb: Uint8Array,
  size: number,
  seed: number,
  profile: GoldR10DrawingProfile
): void {
  const count = Math.round(9 * profile.particleDensity);
  for (let index = 0; index < count; index += 1) {
    const cx = 10 + deterministicUnit(seed, index, 11) * (size - 20);
    const cy = 10 + deterministicUnit(seed, index, 12) * (size - 20);
    const length = 12 + deterministicUnit(seed, index, 13) * 20;
    const angle = deterministicUnit(seed, index, 14) * Math.PI * 2;
    const bend = (deterministicUnit(seed, index, 15) * 2 - 1) * length * 0.055;
    const flecks = 4 + Math.floor(deterministicUnit(seed, index, 16) * 4);
    for (let fleck = 0; fleck < flecks; fleck += 1) {
      if (deterministicUnit(seed, index, fleck, 17) < 0.22) continue;
      const t = flecks === 1 ? 0.5 : fleck / (flecks - 1);
      const along = (t - 0.5) * length;
      const across = Math.sin(t * Math.PI) * bend;
      const x = cx + Math.cos(angle) * along - Math.sin(angle) * across;
      const y = cy + Math.sin(angle) * along + Math.cos(angle) * across;
      const polarity = (fleck + index) % 3 === 0 ? 1 : -1;
      drawSoftDisc(
        rgb,
        size,
        x,
        y,
        2.4 + deterministicUnit(seed, index, fleck, 18) * 3.6,
        polarity * (14 + deterministicUnit(seed, index, fleck, 19) * 9) * profile.contrastScale,
        0.58 + deterministicUnit(seed, index, fleck, 20) * 0.25,
        profile.baseRgb
      );
    }
  }
}

export function drawGoldR10AlluvialStriations(
  rgb: Uint8Array,
  size: number,
  seed: number,
  profile: GoldR10DrawingProfile
): void {
  const groups = Math.round(11 * profile.facetScale);
  for (let index = 0; index < groups; index += 1) {
    const cx = 12 + deterministicUnit(seed, index, 31) * (size - 24);
    const cy = 12 + deterministicUnit(seed, index, 32) * (size - 24);
    const length = 16 + deterministicUnit(seed, index, 33) * 20;
    const angle = deterministicUnit(seed, index, 34) * Math.PI * 2;
    const curvature = (deterministicUnit(seed, index, 35) * 2 - 1) * length * 0.045;
    const lineCount = 1;
    const polarity = deterministicUnit(seed, index, 37) < 0.5 ? -1 : 1;
    for (let line = 0; line < lineCount; line += 1) {
      const offset = (line - (lineCount - 1) / 2) * (2.4 + deterministicUnit(seed, index, line, 38) * 2.2);
      drawBrokenCurve(
        rgb,
        size,
        cx - Math.sin(angle) * offset,
        cy + Math.cos(angle) * offset,
        length * (0.82 + deterministicUnit(seed, index, line, 39) * 0.18),
        angle,
        curvature,
        polarity * (13 + deterministicUnit(seed, index, line, 40) * 7) * profile.contrastScale,
        0.58 + deterministicUnit(seed, index, line, 41) * 0.23,
        profile.baseRgb,
        seed + index * 97 + line
      );
    }
  }
}

function drawRadialPebble(
  rgb: Uint8Array,
  size: number,
  cx: number,
  cy: number,
  radiusX: number,
  radiusY: number,
  angle: number,
  tone: number,
  opacity: number,
  base: readonly [number, number, number],
  salt: number
): void {
  const bounds = clippedBounds(size, cx, cy, radiusX * 1.35 + 2);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const phase = deterministicUnit(salt, 1) * Math.PI * 2;
  for (let y = bounds.minY; y <= bounds.maxY; y += 1) {
    for (let x = bounds.minX; x <= bounds.maxX; x += 1) {
      const dx = x - cx;
      const dy = y - cy;
      const localX = dx * cos + dy * sin;
      const localY = -dx * sin + dy * cos;
      const theta = Math.atan2(localY / radiusY, localX / radiusX);
      const irregularity = 1 + Math.sin(theta * 3 + phase) * 0.08 + Math.sin(theta * 5 - phase) * 0.05;
      const distance = Math.hypot(localX / radiusX, localY / radiusY) / irregularity;
      if (distance > 1.18) continue;
      const coverage = smoothstep(1.18, 0.62, distance) * opacity;
      const dome = smoothstep(1, 0.08, distance);
      const contact = Math.exp(-Math.pow((distance - 0.91) / 0.12, 2));
      const brokenFacet = 0.86 + Math.cos(theta * 3 + phase) * 0.14;
      const radial = dome * 0.78 * brokenFacet - contact * 0.62;
      blendTone(rgb, size, x, y, base, tone * radial, coverage);
    }
  }
}

function drawBrokenCurve(
  rgb: Uint8Array,
  size: number,
  cx: number,
  cy: number,
  length: number,
  angle: number,
  curvature: number,
  tone: number,
  opacity: number,
  base: readonly [number, number, number],
  salt: number
): void {
  const steps = Math.max(10, Math.round(length * 0.8));
  for (let step = 0; step <= steps; step += 1) {
    if (deterministicUnit(salt, Math.floor(step / 3), 1) < 0.2) continue;
    const t = step / steps;
    const along = (t - 0.5) * length;
    const across = Math.sin(t * Math.PI) * curvature;
    const x = cx + Math.cos(angle) * along - Math.sin(angle) * across;
    const y = cy + Math.sin(angle) * along + Math.cos(angle) * across;
    drawSoftDisc(rgb, size, x, y, 2.25, tone, opacity, base);
  }
}

function drawSoftDisc(
  rgb: Uint8Array,
  size: number,
  cx: number,
  cy: number,
  radius: number,
  tone: number,
  opacity: number,
  base: readonly [number, number, number]
): void {
  const bounds = clippedBounds(size, cx, cy, radius + 1);
  for (let y = bounds.minY; y <= bounds.maxY; y += 1) {
    for (let x = bounds.minX; x <= bounds.maxX; x += 1) {
      const distance = Math.hypot(x - cx, y - cy) / radius;
      if (distance > 1.2) continue;
      blendTone(rgb, size, x, y, base, tone, smoothstep(1.2, 0.25, distance) * opacity);
    }
  }
}

function clippedBounds(size: number, cx: number, cy: number, radius: number) {
  return {
    minX: Math.max(4, Math.floor(cx - radius)),
    maxX: Math.min(size - 5, Math.ceil(cx + radius)),
    minY: Math.max(4, Math.floor(cy - radius)),
    maxY: Math.min(size - 5, Math.ceil(cy + radius))
  };
}

function blendTone(
  rgb: Uint8Array,
  size: number,
  x: number,
  y: number,
  base: readonly [number, number, number],
  tone: number,
  opacity: number
): void {
  const offset = (y * size + x) * 3;
  const target = [base[0] + tone * 1.11, base[1] + tone, base[2] + tone * 0.7];
  for (let channel = 0; channel < 3; channel += 1) {
    rgb[offset + channel] = clampByte(
      (rgb[offset + channel] ?? 0) * (1 - opacity) + (target[channel] ?? 0) * opacity
    );
  }
}

function smoothstep(edge0: number, edge1: number, value: number): number {
  const t = Math.max(0, Math.min(1, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}
