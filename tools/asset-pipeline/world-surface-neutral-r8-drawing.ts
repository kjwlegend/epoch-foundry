import { clampByte, deterministicUnit } from "./world-surface-r7-corner-model";

type Rgb = readonly [number, number, number];

export function drawNeutralR8CompactionFacets(
  rgb: Uint8Array,
  size: number,
  seed: number
): void {
  for (let index = 0; index < 11; index += 1) {
    const cx = 9 + deterministicUnit(seed, index, 1) * (size - 18);
    const cy = 9 + deterministicUnit(seed, index, 2) * (size - 18);
    const rx = 14 + deterministicUnit(seed, index, 3) * 22;
    const ry = 8 + deterministicUnit(seed, index, 4) * 13;
    const angle = 0.19 + deterministicUnit(seed, index, 5) * (Math.PI * 2 - 0.38);
    const phase = deterministicUnit(seed, index, 6) * Math.PI * 2;
    const lighter = index % 3 !== 0;
    drawFacet(
      rgb,
      size,
      cx,
      cy,
      rx,
      ry,
      angle,
      phase,
      lighter ? [91, 83, 70] : [65, 62, 55],
      0.17 + deterministicUnit(seed, index, 7) * 0.09
    );
  }
}

export function drawNeutralR8AggregateClusters(
  rgb: Uint8Array,
  size: number,
  seed: number
): void {
  for (let cluster = 0; cluster < 15; cluster += 1) {
    const cx = 7 + deterministicUnit(seed, cluster, 21) * (size - 14);
    const cy = 7 + deterministicUnit(seed, cluster, 22) * (size - 14);
    const spread = 10 + deterministicUnit(seed, cluster, 23) * 18;
    const count = 7 + Math.floor(deterministicUnit(seed, cluster, 24) * 8);
    for (let crumb = 0; crumb < count; crumb += 1) {
      const radial = Math.sqrt(deterministicUnit(seed, cluster, crumb, 25)) * spread;
      const theta = deterministicUnit(seed, cluster, crumb, 26) * Math.PI * 2;
      const x = cx + Math.cos(theta) * radial;
      const y = cy + Math.sin(theta) * radial;
      const coarse = cluster % 4 === 0;
      const rx = (coarse ? 3.2 : 1.8) + deterministicUnit(seed, cluster, crumb, 27) * (coarse ? 5.4 : 3.6);
      const ry = rx * (0.48 + deterministicUnit(seed, cluster, crumb, 28) * 0.44);
      const angle = theta + 0.31 + deterministicUnit(seed, cluster, crumb, 29) * 2.3;
      const polarity = deterministicUnit(seed, cluster, crumb, 30);
      const color: Rgb = polarity < 0.43 ? [59, 57, 51] : [99, 89, 74];
      const opacity = 0.22 + deterministicUnit(seed, cluster, crumb, 31) * 0.18;
      drawLump(rgb, size, x, y, rx, ry, angle, color, opacity, seed + cluster * 71 + crumb);
    }
  }
}

function drawFacet(
  rgb: Uint8Array,
  size: number,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  angle: number,
  phase: number,
  color: Rgb,
  opacity: number
): void {
  const radius = Math.max(rx, ry) * 1.25;
  const bounds = clippedBounds(size, cx, cy, radius);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  for (let y = bounds.minY; y <= bounds.maxY; y += 1) {
    for (let x = bounds.minX; x <= bounds.maxX; x += 1) {
      const dx = x - cx;
      const dy = y - cy;
      const localX = dx * cos + dy * sin;
      const localY = -dx * sin + dy * cos;
      const theta = Math.atan2(localY / ry, localX / rx);
      const wobble = 1 + Math.sin(theta * 3 + phase) * 0.11 + Math.sin(theta * 5 - phase) * 0.055;
      const distance = Math.hypot(localX / rx, localY / ry) / wobble;
      if (distance >= 1.08) continue;
      const edgeFade = smoothstep(1.08, 0.78, distance);
      const plane = 0.78 + 0.22 * Math.sin(localX * 0.07 + localY * 0.11 + phase);
      blend(rgb, size, x, y, color, edgeFade * opacity * plane);
    }
  }
}

function drawLump(
  rgb: Uint8Array,
  size: number,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  angle: number,
  color: Rgb,
  opacity: number,
  salt: number
): void {
  const radius = Math.max(rx, ry) * 1.55 + 2;
  const bounds = clippedBounds(size, cx, cy, radius);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const phase = deterministicUnit(salt, 41) * Math.PI * 2;
  for (let y = bounds.minY; y <= bounds.maxY; y += 1) {
    for (let x = bounds.minX; x <= bounds.maxX; x += 1) {
      const dx = x - cx;
      const dy = y - cy;
      const localX = dx * cos + dy * sin;
      const localY = -dx * sin + dy * cos;
      const theta = Math.atan2(localY / ry, localX / rx);
      const wobble = 1 + Math.sin(theta * 3 + phase) * 0.16 + Math.sin(theta * 5 - phase) * 0.08;
      const distance = Math.hypot(localX / rx, localY / ry) / wobble;
      if (distance > 1.32) continue;
      const coverage = smoothstep(1.32, 0.68, distance) * opacity;
      blend(rgb, size, x, y, color, coverage);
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

function smoothstep(edge0: number, edge1: number, value: number): number {
  const t = clamp((value - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function blend(
  rgb: Uint8Array,
  size: number,
  x: number,
  y: number,
  color: Rgb,
  opacity: number
): void {
  const offset = (y * size + x) * 3;
  for (let channel = 0; channel < 3; channel += 1) {
    rgb[offset + channel] = clampByte(
      (rgb[offset + channel] ?? 0) * (1 - opacity) + (color[channel] ?? 0) * opacity
    );
  }
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.max(minimum, Math.min(maximum, value));
}
