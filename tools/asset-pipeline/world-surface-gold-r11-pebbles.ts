import { clampByte, deterministicUnit } from "./world-surface-r7-corner-model";
import type { GoldR10SourceAnalysis } from "./world-surface-gold-r10-source-inputs";

export interface GoldR11DrawingProfile {
  readonly baseRgb: readonly [number, number, number];
  readonly aggregateScale: number;
  readonly particleScale: number;
  readonly contrastScale: number;
}

interface PebbleTier {
  readonly count: number;
  readonly minimumRadius: number;
  readonly maximumRadius: number;
  readonly minimumAspect: number;
  readonly maximumAspect: number;
}

const PEBBLE_PALETTE = [
  [164, 132, 62],
  [148, 121, 67],
  [132, 111, 76],
  [119, 103, 79],
  [173, 139, 58]
] as const;

export function createGoldR11DrawingProfile(
  analysis: GoldR10SourceAnalysis
): GoldR11DrawingProfile {
  const source = analysis.reconstructionProfile;
  return {
    baseRgb: [128, 106, 62],
    aggregateScale: source.aggregateScale,
    particleScale: source.particleDensity,
    contrastScale: Math.min(1.78, Math.max(1.48, source.contrastScale * 1.08))
  };
}

/** Draws a three-tier gravel population whose local highlights have no shared light direction. */
export function drawGoldR11InteriorGravel(
  rgb: Uint8Array,
  size: number,
  seed: number,
  profile: GoldR11DrawingProfile
): void {
  const tiers: readonly PebbleTier[] = [
    {
      count: Math.round(6 * profile.aggregateScale),
      minimumRadius: 23,
      maximumRadius: 39,
      minimumAspect: 0.6,
      maximumAspect: 0.88
    },
    {
      count: Math.round(16 * profile.aggregateScale),
      minimumRadius: 12,
      maximumRadius: 23,
      minimumAspect: 0.64,
      maximumAspect: 0.94
    },
    {
      count: Math.round(30 * profile.particleScale),
      minimumRadius: 5,
      maximumRadius: 12,
      minimumAspect: 0.68,
      maximumAspect: 0.98
    }
  ];
  let ordinal = 0;
  for (let tierIndex = 0; tierIndex < tiers.length; tierIndex += 1) {
    const tier = tiers[tierIndex]!;
    for (let index = 0; index < tier.count; index += 1) {
      const pebbleSeed = seed ^ Math.imul(ordinal + 1, 0x632be59b);
      const margin = 5;
      const cx = margin + deterministicUnit(pebbleSeed, 1) * (size - margin * 2);
      const cy = margin + deterministicUnit(pebbleSeed, 2) * (size - margin * 2);
      const radiusX = tier.minimumRadius +
        deterministicUnit(pebbleSeed, 3) * (tier.maximumRadius - tier.minimumRadius);
      const aspect = tier.minimumAspect +
        deterministicUnit(pebbleSeed, 4) * (tier.maximumAspect - tier.minimumAspect);
      const palette = PEBBLE_PALETTE[
        Math.floor(deterministicUnit(pebbleSeed, 5) * PEBBLE_PALETTE.length)
      ]!;
      drawGoldR11Pebble(rgb, size, {
        cx,
        cy,
        radiusX,
        radiusY: radiusX * aspect,
        angle: deterministicUnit(pebbleSeed, 6) * Math.PI * 2,
        highlightAngle: deterministicUnit(pebbleSeed, 7) * Math.PI * 2,
        edgePhase: deterministicUnit(pebbleSeed, 8) * Math.PI * 2,
        palette,
        strength: profile.contrastScale * (tierIndex === 0 ? 0.86 : tierIndex === 1 ? 0.79 : 0.68),
        salt: pebbleSeed
      });
      ordinal += 1;
    }
  }
}

/** Keeps the periodic bed quiet while preserving a small amount of rounded aggregate language. */
export function drawGoldR11WrappedBedGravel(
  rgb: Uint8Array,
  size: number,
  seed: number,
  profile: GoldR11DrawingProfile
): void {
  const count = Math.round(34 * profile.aggregateScale);
  for (let index = 0; index < count; index += 1) {
    const pebbleSeed = seed ^ Math.imul(index + 1, 0x27d4eb2d);
    const cx = deterministicUnit(pebbleSeed, 1) * size;
    const cy = deterministicUnit(pebbleSeed, 2) * size;
    const radius = 7 + deterministicUnit(pebbleSeed, 3) * 13;
    const extent = Math.ceil(radius * 1.35);
    for (let offsetY = -extent; offsetY <= extent; offsetY += 1) {
      for (let offsetX = -extent; offsetX <= extent; offsetX += 1) {
        const x = wrap(Math.round(cx + offsetX), size);
        const y = wrap(Math.round(cy + offsetY), size);
        const distance = Math.hypot(offsetX / radius, offsetY / (radius * 0.72));
        if (distance > 1.18) continue;
        const contact = Math.exp(-Math.pow((distance - 1.02) / 0.11, 2));
        const body = smoothstep(1.02, 0.76, distance);
        const tone = (body * 7.5 - contact * 10.5) * profile.contrastScale;
        addTone(rgb, size, x, y, tone, 0.62);
      }
    }
  }
}

export function drawGoldR11Pebble(
  rgb: Uint8Array,
  size: number,
  pebble: {
    readonly cx: number;
    readonly cy: number;
    readonly radiusX: number;
    readonly radiusY: number;
    readonly angle: number;
    readonly highlightAngle: number;
    readonly edgePhase: number;
    readonly palette: readonly [number, number, number];
    readonly strength: number;
    readonly salt: number;
  }
): void {
  const extent = Math.ceil(Math.max(pebble.radiusX, pebble.radiusY) * 1.24 + 2);
  const minX = Math.max(4, Math.floor(pebble.cx - extent));
  const maxX = Math.min(size - 5, Math.ceil(pebble.cx + extent));
  const minY = Math.max(4, Math.floor(pebble.cy - extent));
  const maxY = Math.min(size - 5, Math.ceil(pebble.cy + extent));
  const cos = Math.cos(pebble.angle);
  const sin = Math.sin(pebble.angle);
  for (let y = minY; y <= maxY; y += 1) {
    for (let x = minX; x <= maxX; x += 1) {
      const dx = x - pebble.cx;
      const dy = y - pebble.cy;
      const localX = dx * cos + dy * sin;
      const localY = -dx * sin + dy * cos;
      const theta = Math.atan2(localY / pebble.radiusY, localX / pebble.radiusX);
      const irregularity = 1 + Math.sin(theta * 3 + pebble.edgePhase) * 0.075 +
        Math.sin(theta * 5 - pebble.edgePhase * 0.7) * 0.04;
      const distance = Math.hypot(localX / pebble.radiusX, localY / pebble.radiusY) / irregularity;
      if (distance > 1.2) continue;
      const contact = Math.exp(-Math.pow((distance - 1.04) / 0.105, 2));
      const bodyCoverage = smoothstep(1.04, 0.86, distance);
      const rim = Math.exp(-Math.pow((distance - 0.79) / 0.14, 2));
      const angular = Math.cos(theta - pebble.highlightAngle);
      const broken = 0.58 + deterministicUnit(pebble.salt, x >> 2, y >> 2, 91) * 0.42;
      const highlight = Math.max(0, angular) * rim * broken * 34;
      const shade = Math.max(0, -angular) * rim * 18;
      const facet = Math.sin(theta * 3 + pebble.edgePhase) *
        smoothstep(0.94, 0.18, distance) * 7;
      addTone(rgb, size, x, y, -contact * 29 * pebble.strength, 0.82);
      if (bodyCoverage > 0) {
        const target: readonly [number, number, number] = [
          pebble.palette[0] + (highlight - shade + facet) * 1.02 * pebble.strength,
          pebble.palette[1] + (highlight - shade + facet) * 0.96 * pebble.strength,
          pebble.palette[2] + (highlight - shade + facet) * 0.72 * pebble.strength
        ];
        blendColor(rgb, size, x, y, target, bodyCoverage * 0.82);
      }
    }
  }
}

function addTone(
  rgb: Uint8Array,
  size: number,
  x: number,
  y: number,
  tone: number,
  opacity: number
): void {
  const offset = (y * size + x) * 3;
  rgb[offset] = clampByte((rgb[offset] ?? 0) + tone * 1.04 * opacity);
  rgb[offset + 1] = clampByte((rgb[offset + 1] ?? 0) + tone * opacity);
  rgb[offset + 2] = clampByte((rgb[offset + 2] ?? 0) + tone * 0.8 * opacity);
}

function blendColor(
  rgb: Uint8Array,
  size: number,
  x: number,
  y: number,
  target: readonly [number, number, number],
  opacity: number
): void {
  const offset = (y * size + x) * 3;
  for (let channel = 0; channel < 3; channel += 1) {
    rgb[offset + channel] = clampByte(
      (rgb[offset + channel] ?? 0) * (1 - opacity) + (target[channel] ?? 0) * opacity
    );
  }
}

function wrap(value: number, size: number): number {
  return ((value % size) + size) % size;
}

function smoothstep(edge0: number, edge1: number, value: number): number {
  const t = Math.max(0, Math.min(1, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}
