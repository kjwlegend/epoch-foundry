import { clampByte, deterministicUnit } from "./world-surface-r7-corner-model";

export interface NeutralR9DrawingProfile {
  readonly baseRgb: readonly [number, number, number];
  readonly aggregateScale: number;
  readonly facetScale: number;
  readonly particleDensity: number;
  readonly contrastScale: number;
}

export function drawNeutralR9CompactedFacets(
  rgb: Uint8Array,
  size: number,
  seed: number,
  profile: NeutralR9DrawingProfile
): void {
  for (let index = 0; index < 7; index += 1) {
    const cx = 18 + deterministicUnit(seed, index, 1) * (size - 36);
    const cy = 18 + deterministicUnit(seed, index, 2) * (size - 36);
    const radiusX = (14 + deterministicUnit(seed, index, 3) * 18) * profile.facetScale;
    const radiusY = radiusX * (0.48 + deterministicUnit(seed, index, 4) * 0.36);
    const angle = deterministicUnit(seed, index, 5) * Math.PI * 2;
    const phase = deterministicUnit(seed, index, 6) * Math.PI * 2;
    const polarity = deterministicUnit(seed, index, 7) < 0.48 ? -1 : 1;
    drawFacet(
      rgb,
      size,
      cx,
      cy,
      radiusX,
      radiusY,
      angle,
      phase,
      polarity * (8.1 + deterministicUnit(seed, index, 8) * 5.8) * profile.contrastScale,
      0.58 + deterministicUnit(seed, index, 9) * 0.24,
      profile.baseRgb
    );
  }
}

export function drawNeutralR9AggregateClusters(
  rgb: Uint8Array,
  size: number,
  seed: number,
  profile: NeutralR9DrawingProfile
): void {
  for (let cluster = 0; cluster < 10; cluster += 1) {
    const cx = 14 + deterministicUnit(seed, cluster, 21) * (size - 28);
    const cy = 14 + deterministicUnit(seed, cluster, 22) * (size - 28);
    const spread = (7 + deterministicUnit(seed, cluster, 23) * 14) * profile.aggregateScale;
    const count = 4 + Math.floor(deterministicUnit(seed, cluster, 24) * 5);
    const clusterPolarity = deterministicUnit(seed, cluster, 25) < 0.5 ? -1 : 1;
    for (let crumb = 0; crumb < count; crumb += 1) {
      const radial = Math.sqrt(deterministicUnit(seed, cluster, crumb, 26)) * spread;
      const theta = deterministicUnit(seed, cluster, crumb, 27) * Math.PI * 2;
      const x = cx + Math.cos(theta) * radial;
      const y = cy + Math.sin(theta) * radial;
      const coarse = deterministicUnit(seed, cluster, crumb, 28) > 0.72;
      const radius = (
        (coarse ? 5.1 : 2.4) +
        deterministicUnit(seed, cluster, crumb, 29) * (coarse ? 5.9 : 3.6)
      ) * profile.aggregateScale;
      const radiusY = radius * (0.52 + deterministicUnit(seed, cluster, crumb, 30) * 0.4);
      const localPolarity = deterministicUnit(seed, cluster, crumb, 31) < 0.24
        ? -clusterPolarity
        : clusterPolarity;
      drawCrumb(
        rgb,
        size,
        x,
        y,
        radius,
        radiusY,
        theta + deterministicUnit(seed, cluster, crumb, 32) * 1.7,
        localPolarity * (8.8 + deterministicUnit(seed, cluster, crumb, 33) * 7.2) * profile.contrastScale,
        0.48 + deterministicUnit(seed, cluster, crumb, 34) * 0.3,
        profile.baseRgb,
        seed + cluster * 83 + crumb
      );
    }
  }
}

export function drawNeutralR9FineParticles(
  rgb: Uint8Array,
  size: number,
  seed: number,
  profile: NeutralR9DrawingProfile
): void {
  const count = Math.round(165 * profile.particleDensity);
  for (let index = 0; index < count; index += 1) {
    const x = 6 + deterministicUnit(seed, index, 41) * (size - 12);
    const y = 6 + deterministicUnit(seed, index, 42) * (size - 12);
    const radiusX = 1.6 + deterministicUnit(seed, index, 43) * 3.9;
    const radiusY = radiusX * (0.46 + deterministicUnit(seed, index, 44) * 0.45);
    const angle = deterministicUnit(seed, index, 45) * Math.PI * 2;
    const polarity = deterministicUnit(seed, index, 46) < 0.55 ? -1 : 1;
    drawCrumb(
      rgb,
      size,
      x,
      y,
      radiusX,
      radiusY,
      angle,
      polarity * (4.8 + deterministicUnit(seed, index, 47) * 6.4) * profile.contrastScale,
      0.36 + deterministicUnit(seed, index, 48) * 0.3,
      profile.baseRgb,
      seed + index * 17
    );
  }
}

function drawFacet(
  rgb: Uint8Array,
  size: number,
  cx: number,
  cy: number,
  radiusX: number,
  radiusY: number,
  angle: number,
  phase: number,
  tone: number,
  opacity: number,
  base: readonly [number, number, number]
): void {
  const bounds = clippedBounds(size, cx, cy, Math.max(radiusX, radiusY) * 1.3 + 2);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  for (let y = bounds.minY; y <= bounds.maxY; y += 1) {
    for (let x = bounds.minX; x <= bounds.maxX; x += 1) {
      const dx = x - cx;
      const dy = y - cy;
      const localX = dx * cos + dy * sin;
      const localY = -dx * sin + dy * cos;
      const theta = Math.atan2(localY / radiusY, localX / radiusX);
      const edge = 1 + Math.sin(theta * 3 + phase) * 0.13 + Math.sin(theta * 5 - phase * 0.7) * 0.08;
      const distance = Math.hypot(localX / radiusX, localY / radiusY) / edge;
      if (distance > 1.12) continue;
      const coverage = smoothstep(1.12, 0.7, distance) * opacity;
      const brokenPlane = 0.76 + 0.24 * Math.sin(theta * 4 + localX * 0.11 - localY * 0.07 + phase);
      blendTone(rgb, size, x, y, base, tone * brokenPlane, coverage);
    }
  }
}

function drawCrumb(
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
  const bounds = clippedBounds(size, cx, cy, Math.max(radiusX, radiusY) * 1.45 + 1);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const phase = deterministicUnit(salt, 51) * Math.PI * 2;
  for (let y = bounds.minY; y <= bounds.maxY; y += 1) {
    for (let x = bounds.minX; x <= bounds.maxX; x += 1) {
      const dx = x - cx;
      const dy = y - cy;
      const localX = dx * cos + dy * sin;
      const localY = -dx * sin + dy * cos;
      const theta = Math.atan2(localY / radiusY, localX / radiusX);
      const edge = 1 + Math.sin(theta * 3 + phase) * 0.18 + Math.sin(theta * 6 - phase) * 0.07;
      const distance = Math.hypot(localX / radiusX, localY / radiusY) / edge;
      if (distance > 1.24) continue;
      const coverage = smoothstep(1.24, 0.57, distance) * opacity;
      const interior = 0.84 + deterministicUnit(salt, x, y, 52) * 0.16;
      blendTone(rgb, size, x, y, base, tone * interior, coverage);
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
  const target = [base[0] + tone * 1.06, base[1] + tone, base[2] + tone * 0.88];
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
