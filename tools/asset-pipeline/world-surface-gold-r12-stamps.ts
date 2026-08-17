import { createHash } from "node:crypto";
import {
  clampByte,
  deterministicUnit,
  type R7RgbImage
} from "./world-surface-r7-corner-model";
import { GOLD_R12 } from "./world-surface-gold-r12-config";

export interface GoldR12StampDefinition {
  readonly id: string;
  readonly tier: "large" | "medium";
  readonly seed: number;
  readonly canvasSize: 48;
  readonly anchor: readonly [24, 24];
  readonly radiusX: number;
  readonly radiusY: number;
  readonly outlineLobes: number;
  readonly outlinePhase: number;
  readonly secondaryPhase: number;
  readonly highlightAngle: number;
  readonly palette: readonly [number, number, number];
  readonly silhouetteSha256: string;
  readonly localNormalLanguage: string;
  readonly resourceNodeGuard: string;
}

export interface GoldR12StampPlacement {
  readonly cx: number;
  readonly cy: number;
  readonly rotation: number;
  readonly scale: number;
  readonly brightness: number;
}

const PALETTE = [
  [166, 136, 67], [151, 125, 70], [139, 117, 76], [178, 143, 59],
  [129, 109, 78], [158, 128, 61], [145, 120, 82]
] as const;

export function createGoldR12StampDefinitions(): readonly GoldR12StampDefinition[] {
  return Array.from({ length: GOLD_R12.scatterStampCount }, (_, index) => {
    const seed = GOLD_R12.materialSeed ^ Math.imul(index + 1, 0x632be59b);
    const tier = index < 10 ? "large" as const : "medium" as const;
    const radiusX = tier === "large"
      ? 10.5 + deterministicUnit(seed, 1) * 3.8
      : 6.3 + deterministicUnit(seed, 1) * 3.7;
    const radiusY = radiusX * (0.56 + deterministicUnit(seed, 2) * 0.3);
    const core = {
      id: `world.surface.gold-gravel.scatter-stamp-${String(index).padStart(2, "0")}`,
      tier,
      seed,
      canvasSize: 48 as const,
      anchor: [24, 24] as const,
      radiusX,
      radiusY,
      outlineLobes: 3 + (index % 4),
      outlinePhase: deterministicUnit(seed, 3) * Math.PI * 2,
      secondaryPhase: deterministicUnit(seed, 4) * Math.PI * 2,
      highlightAngle: deterministicUnit(seed, 5) * Math.PI * 2,
      palette: PALETTE[index % PALETTE.length]!,
      localNormalLanguage:
        "irregular rounded silhouette; stamp-local broken rim; opposing contact/facet shade",
      resourceNodeGuard:
        "non-emissive asymmetric rock; no coin rim, symbol, vein, sparkle core, or harvest marker"
    };
    return { ...core, silhouetteSha256: silhouetteHash(core) };
  });
}

export function renderGoldR12StampSheet(
  definitions: readonly GoldR12StampDefinition[]
): R7RgbImage {
  const cell = 56;
  const columns = 7;
  const rows = Math.ceil(definitions.length / columns);
  const image = {
    width: columns * cell,
    height: rows * cell,
    rgb: new Uint8Array(columns * cell * rows * cell * 3)
  };
  fill(image.rgb, [91, 76, 48]);
  definitions.forEach((definition, index) => {
    const cellX = (index % columns) * cell;
    const cellY = Math.floor(index / columns) * cell;
    drawFrame(image, cellX, cellY, cell);
    drawGoldR12Stamp(image, definition, {
      cx: cellX + cell / 2,
      cy: cellY + cell / 2,
      rotation: 0,
      scale: 1,
      brightness: 1
    });
  });
  return image;
}

export function drawGoldR12Stamp(
  image: R7RgbImage,
  stamp: GoldR12StampDefinition,
  placement: GoldR12StampPlacement
): void {
  const extent = Math.ceil(Math.max(stamp.radiusX, stamp.radiusY) * placement.scale * 1.36 + 3);
  const minX = Math.max(0, Math.floor(placement.cx - extent));
  const maxX = Math.min(image.width - 1, Math.ceil(placement.cx + extent));
  const minY = Math.max(0, Math.floor(placement.cy - extent));
  const maxY = Math.min(image.height - 1, Math.ceil(placement.cy + extent));
  const cos = Math.cos(placement.rotation);
  const sin = Math.sin(placement.rotation);
  for (let y = minY; y <= maxY; y += 1) {
    for (let x = minX; x <= maxX; x += 1) {
      const dx = (x - placement.cx) / placement.scale;
      const dy = (y - placement.cy) / placement.scale;
      const localX = dx * cos + dy * sin;
      const localY = -dx * sin + dy * cos;
      const sample = sampleStamp(stamp, localX, localY);
      if (sample.distance > 1.19) continue;
      const contact = Math.exp(-Math.pow((sample.distance - 1.045) / 0.095, 2));
      addTone(image.rgb, image.width, x, y, -contact * 25 * placement.brightness, 0.82);
      const coverage = smoothstep(1.035, 0.86, sample.distance);
      if (coverage <= 0) continue;
      const rim = Math.exp(-Math.pow((sample.distance - 0.77) / 0.16, 2));
      const angular = Math.cos(sample.theta - stamp.highlightAngle);
      const broken = 0.55 + deterministicUnit(
        stamp.seed, Math.floor(localX * 1.7), Math.floor(localY * 1.7), 91
      ) * 0.45;
      const highlight = Math.max(0, angular) * rim * broken * 31;
      const shade = Math.max(0, -angular) * rim * 18;
      const facet = Math.sin(sample.theta * 3 + stamp.secondaryPhase) *
        smoothstep(0.95, 0.2, sample.distance) * 6;
      const delta = (highlight - shade + facet) * placement.brightness;
      blendColor(image.rgb, image.width, x, y, [
        stamp.palette[0] * placement.brightness + delta * 1.02,
        stamp.palette[1] * placement.brightness + delta * 0.96,
        stamp.palette[2] * placement.brightness + delta * 0.72
      ], coverage * 0.86);
    }
  }
}

function sampleStamp(
  stamp: Omit<GoldR12StampDefinition, "silhouetteSha256">,
  localX: number,
  localY: number
): { readonly distance: number; readonly theta: number } {
  const theta = Math.atan2(localY / stamp.radiusY, localX / stamp.radiusX);
  const irregularity = 1 + Math.sin(theta * stamp.outlineLobes + stamp.outlinePhase) * 0.105 +
    Math.sin(theta * (stamp.outlineLobes + 2) - stamp.secondaryPhase) * 0.055;
  return {
    theta,
    distance: Math.hypot(localX / stamp.radiusX, localY / stamp.radiusY) / irregularity
  };
}

function silhouetteHash(stamp: Omit<GoldR12StampDefinition, "silhouetteSha256">): string {
  const mask = new Uint8Array(stamp.canvasSize * stamp.canvasSize);
  for (let y = 0; y < stamp.canvasSize; y += 1) {
    for (let x = 0; x < stamp.canvasSize; x += 1) {
      const sample = sampleStamp(stamp, x + 0.5 - stamp.anchor[0], y + 0.5 - stamp.anchor[1]);
      mask[y * stamp.canvasSize + x] = sample.distance <= 1 ? 255 : 0;
    }
  }
  return createHash("sha256").update(mask).digest("hex");
}

function drawFrame(image: R7RgbImage, x: number, y: number, size: number): void {
  for (let offset = 0; offset < size; offset += 1) {
    setPixel(image.rgb, image.width, x + offset, y, [73, 62, 42]);
    setPixel(image.rgb, image.width, x, y + offset, [73, 62, 42]);
  }
}

function fill(rgb: Uint8Array, color: readonly [number, number, number]): void {
  for (let offset = 0; offset < rgb.length; offset += 3) {
    rgb[offset] = color[0];
    rgb[offset + 1] = color[1];
    rgb[offset + 2] = color[2];
  }
}

function addTone(
  rgb: Uint8Array, width: number, x: number, y: number, tone: number, opacity: number
): void {
  const offset = (y * width + x) * 3;
  rgb[offset] = clampByte((rgb[offset] ?? 0) + tone * 1.03 * opacity);
  rgb[offset + 1] = clampByte((rgb[offset + 1] ?? 0) + tone * opacity);
  rgb[offset + 2] = clampByte((rgb[offset + 2] ?? 0) + tone * 0.8 * opacity);
}

function blendColor(
  rgb: Uint8Array,
  width: number,
  x: number,
  y: number,
  target: readonly [number, number, number],
  opacity: number
): void {
  const offset = (y * width + x) * 3;
  for (let channel = 0; channel < 3; channel += 1) {
    rgb[offset + channel] = clampByte(
      (rgb[offset + channel] ?? 0) * (1 - opacity) + (target[channel] ?? 0) * opacity
    );
  }
}

function setPixel(
  rgb: Uint8Array, width: number, x: number, y: number, color: readonly [number, number, number]
): void {
  const offset = (y * width + x) * 3;
  rgb[offset] = color[0];
  rgb[offset + 1] = color[1];
  rgb[offset + 2] = color[2];
}

function smoothstep(edge0: number, edge1: number, value: number): number {
  const t = Math.max(0, Math.min(1, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}
