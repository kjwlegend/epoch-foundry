import type { PackedSpriteAtlas, PackedSpriteFrame } from "./sprite-atlas-model";
import type {
  SpriteDensity,
} from "./sprite-authoring-model";
import type {
  SpriteQaBackground,
  SpriteQaPoint,
  SpriteQaPreviewView,
  SpriteQaRect,
  SpriteQaSampler,
  SpriteQaScale,
  SpriteQaSize
} from "./sprite-contact-sheet-model";

export interface RgbaImage extends SpriteQaSize {
  readonly rgba: Uint8Array;
}

export const DARK = [24, 30, 36, 255] as const;
export const CARD = [17, 23, 29, 255] as const;
export const CYAN = [30, 207, 220, 255] as const;
export const ORANGE = [240, 148, 52, 255] as const;
export const MAGENTA = [234, 77, 154, 255] as const;
export const WHITE = [248, 249, 245, 255] as const;
const LIGHT = [244, 239, 225, 255] as const;
const CHECKER_A = [205, 209, 207, 255] as const;
const CHECKER_B = [238, 239, 232, 255] as const;

export function scaleImage(source: RgbaImage, size: SpriteQaSize, sampler: SpriteQaSampler): RgbaImage {
  if (source.width === size.width && source.height === size.height) {
    return { ...size, rgba: new Uint8Array(source.rgba) };
  }
  const rgba = new Uint8Array(size.width * size.height * 4);
  for (let y = 0; y < size.height; y += 1) {
    for (let x = 0; x < size.width; x += 1) {
      const targetOffset = (y * size.width + x) * 4;
      const pixel = sampler === "nearest"
        ? nearestPixel(source, x, y, size)
        : linearPixel(source, x, y, size);
      rgba.set(pixel, targetOffset);
    }
  }
  return { ...size, rgba };
}

function nearestPixel(source: RgbaImage, x: number, y: number, target: SpriteQaSize): Uint8Array {
  const sourceX = Math.min(source.width - 1, Math.floor(((x * 2 + 1) * source.width) / (target.width * 2)));
  const sourceY = Math.min(source.height - 1, Math.floor(((y * 2 + 1) * source.height) / (target.height * 2)));
  const offset = (sourceY * source.width + sourceX) * 4;
  return source.rgba.slice(offset, offset + 4);
}

function linearPixel(source: RgbaImage, x: number, y: number, target: SpriteQaSize): Uint8Array {
  const xFixed = Math.floor((((x * 2 + 1) * source.width * 32768) / target.width) - 32768);
  const yFixed = Math.floor((((y * 2 + 1) * source.height * 32768) / target.height) - 32768);
  const x0Unclamped = Math.floor(xFixed / 65536);
  const y0Unclamped = Math.floor(yFixed / 65536);
  const fractionX = ((xFixed % 65536) + 65536) % 65536;
  const fractionY = ((yFixed % 65536) + 65536) % 65536;
  const x0 = clamp(x0Unclamped, 0, source.width - 1);
  const y0 = clamp(y0Unclamped, 0, source.height - 1);
  const x1 = clamp(x0Unclamped + 1, 0, source.width - 1);
  const y1 = clamp(y0Unclamped + 1, 0, source.height - 1);
  const weights = [
    (65536 - fractionX) * (65536 - fractionY),
    fractionX * (65536 - fractionY),
    (65536 - fractionX) * fractionY,
    fractionX * fractionY
  ];
  const coordinates = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]] as const;
  let alphaWeighted = 0;
  const rgbPremultiplied = [0, 0, 0];
  for (let index = 0; index < coordinates.length; index += 1) {
    const [sampleX, sampleY] = required(coordinates[index], "linear sample");
    const weight = required(weights[index], "linear weight");
    const offset = (sampleY * source.width + sampleX) * 4;
    const alpha = source.rgba[offset + 3] ?? 0;
    alphaWeighted += alpha * weight;
    for (let channel = 0; channel < 3; channel += 1) {
      rgbPremultiplied[channel] = (rgbPremultiplied[channel] ?? 0) + (source.rgba[offset + channel] ?? 0) * alpha * weight;
    }
  }
  const divisor = 65536 * 65536;
  const alpha = Math.round(alphaWeighted / divisor);
  if (alpha === 0 || alphaWeighted === 0) return Uint8Array.of(0, 0, 0, 0);
  return Uint8Array.of(
    Math.round((rgbPremultiplied[0] ?? 0) / alphaWeighted),
    Math.round((rgbPremultiplied[1] ?? 0) / alphaWeighted),
    Math.round((rgbPremultiplied[2] ?? 0) / alphaWeighted),
    alpha
  );
}

export function fitImage(source: RgbaImage, maximumWidth: number, maximumHeight: number, sampler: SpriteQaSampler): RgbaImage {
  const scale = Math.min(1, maximumWidth / source.width, maximumHeight / source.height);
  return scaleImage(source, {
    width: Math.max(1, Math.floor(source.width * scale)),
    height: Math.max(1, Math.floor(source.height * scale))
  }, sampler);
}

export function repeatImage(source: RgbaImage, columns: number, rows: number): RgbaImage {
  const width = source.width * columns;
  const height = source.height * rows;
  const rgba = new Uint8Array(width * height * 4);
  for (let tileY = 0; tileY < rows; tileY += 1) {
    for (let tileX = 0; tileX < columns; tileX += 1) {
      for (let y = 0; y < source.height; y += 1) {
        const targetStart = (((tileY * source.height + y) * width) + tileX * source.width) * 4;
        rgba.set(source.rgba.subarray(y * source.width * 4, (y + 1) * source.width * 4), targetStart);
      }
    }
  }
  return { width, height, rgba };
}

export function alphaVisualization(source: RgbaImage): RgbaImage {
  const rgba = new Uint8Array(source.rgba.length);
  for (let offset = 0; offset < rgba.length; offset += 4) {
    const alpha = source.rgba[offset + 3] ?? 0;
    rgba[offset] = alpha;
    rgba[offset + 1] = alpha;
    rgba[offset + 2] = alpha;
    rgba[offset + 3] = 255;
  }
  return { width: source.width, height: source.height, rgba };
}

export function opaqueImage(width: number, height: number, color: readonly [number, number, number, number]): RgbaImage {
  const rgba = new Uint8Array(width * height * 4);
  for (let offset = 0; offset < rgba.length; offset += 4) rgba.set(color, offset);
  return { width, height, rgba };
}

export function fillBackground(target: Uint8Array, targetWidth: number, rect: SpriteQaRect, background: SpriteQaBackground): void {
  if (background === "light") return fillRect(target, targetWidth, rect, LIGHT);
  if (background === "dark") return fillRect(target, targetWidth, rect, DARK);
  for (let y = rect.y; y < rect.y + rect.height; y += 1) {
    for (let x = rect.x; x < rect.x + rect.width; x += 1) {
      setPixel(target, targetWidth, x, y, ((Math.floor(x / 8) + Math.floor(y / 8)) % 2 === 0) ? CHECKER_A : CHECKER_B);
    }
  }
}

export function fillRect(target: Uint8Array, targetWidth: number, rect: SpriteQaRect, color: readonly [number, number, number, number]): void {
  for (let y = rect.y; y < rect.y + rect.height; y += 1) {
    for (let x = rect.x; x < rect.x + rect.width; x += 1) setPixel(target, targetWidth, x, y, color);
  }
}

export function compositeImage(target: Uint8Array, targetWidth: number, source: RgbaImage, targetX: number, targetY: number): void {
  for (let y = 0; y < source.height; y += 1) {
    for (let x = 0; x < source.width; x += 1) {
      const sourceOffset = (y * source.width + x) * 4;
      const targetOffset = ((targetY + y) * targetWidth + targetX + x) * 4;
      const sourceAlpha = source.rgba[sourceOffset + 3] ?? 0;
      if (sourceAlpha === 0) continue;
      if (sourceAlpha === 255) {
        target.set(source.rgba.subarray(sourceOffset, sourceOffset + 4), targetOffset);
        continue;
      }
      const inverse = 255 - sourceAlpha;
      for (let channel = 0; channel < 3; channel += 1) {
        target[targetOffset + channel] = Math.round(((source.rgba[sourceOffset + channel] ?? 0) * sourceAlpha + (target[targetOffset + channel] ?? 0) * inverse) / 255);
      }
      target[targetOffset + 3] = 255;
    }
  }
}

export function blitOpaque(target: Uint8Array, targetWidth: number, source: RgbaImage, targetX: number, targetY: number): void {
  for (let y = 0; y < source.height; y += 1) {
    const targetStart = ((targetY + y) * targetWidth + targetX) * 4;
    target.set(source.rgba.subarray(y * source.width * 4, (y + 1) * source.width * 4), targetStart);
  }
}

export function strokeRect(target: Uint8Array, targetWidth: number, rect: SpriteQaRect, color: readonly [number, number, number, number]): void {
  if (rect.width <= 0 || rect.height <= 0) return;
  for (let x = rect.x; x < rect.x + rect.width; x += 1) {
    setPixelSafe(target, targetWidth, x, rect.y, color);
    setPixelSafe(target, targetWidth, x, rect.y + rect.height - 1, color);
  }
  for (let y = rect.y; y < rect.y + rect.height; y += 1) {
    setPixelSafe(target, targetWidth, rect.x, y, color);
    setPixelSafe(target, targetWidth, rect.x + rect.width - 1, y, color);
  }
}

export function drawCross(target: Uint8Array, targetWidth: number, point: SpriteQaPoint, color: readonly [number, number, number, number], radius: number): void {
  for (let delta = -radius; delta <= radius; delta += 1) {
    setPixelSafe(target, targetWidth, point.x + delta, point.y, color);
    setPixelSafe(target, targetWidth, point.x, point.y + delta, color);
  }
}

export function drawLogicalGrid(target: Uint8Array, targetWidth: number, rect: SpriteQaRect, scale: SpriteQaScale): void {
  const spacing = Math.max(1, Math.round(56 * scale));
  const color = [105, 123, 132, 255] as const;
  for (let x = rect.x + spacing; x < rect.x + rect.width; x += spacing) {
    for (let y = rect.y; y < rect.y + rect.height; y += 2) setPixelSafe(target, targetWidth, x, y, color);
  }
  for (let y = rect.y + spacing; y < rect.y + rect.height; y += spacing) {
    for (let x = rect.x; x < rect.x + rect.width; x += 2) setPixelSafe(target, targetWidth, x, y, color);
  }
}

function setPixel(target: Uint8Array, width: number, x: number, y: number, color: readonly [number, number, number, number]): void {
  target.set(color, (y * width + x) * 4);
}

function setPixelSafe(target: Uint8Array, width: number, x: number, y: number, color: readonly [number, number, number, number]): void {
  const height = target.length / 4 / width;
  if (x < 0 || y < 0 || x >= width || y >= height) return;
  setPixel(target, width, x, y, color);
}

export function mapRectFromAtlas(rect: SpriteQaRect, atlas: PackedSpriteAtlas, mapRect: SpriteQaRect): SpriteQaRect {
  const startX = mapRect.x + Math.floor((rect.x * mapRect.width) / atlas.width);
  const startY = mapRect.y + Math.floor((rect.y * mapRect.height) / atlas.height);
  const endX = mapRect.x + Math.ceil(((rect.x + rect.width) * mapRect.width) / atlas.width);
  const endY = mapRect.y + Math.ceil(((rect.y + rect.height) * mapRect.height) / atlas.height);
  return { x: startX, y: startY, width: Math.max(1, endX - startX), height: Math.max(1, endY - startY) };
}

export function scaledSubRect(sourceRect: SpriteQaRect, density: SpriteDensity, preview: { readonly numerator: number; readonly denominator: number }, targetRect: SpriteQaRect): SpriteQaRect {
  const x = divideRound((sourceRect.x / density) * preview.numerator, preview.denominator);
  const y = divideRound((sourceRect.y / density) * preview.numerator, preview.denominator);
  const endX = divideRound(((sourceRect.x + sourceRect.width) / density) * preview.numerator, preview.denominator);
  const endY = divideRound(((sourceRect.y + sourceRect.height) / density) * preview.numerator, preview.denominator);
  return { x: targetRect.x + x, y: targetRect.y + y, width: Math.max(1, endX - x), height: Math.max(1, endY - y) };
}

export function translateView(view: SpriteQaPreviewView, x: number, y: number): SpriteQaPreviewView {
  return {
    ...view,
    rect: translateRect(view.rect, x, y),
    trimRect: translateRect(view.trimRect, x, y),
    anchor: { x: view.anchor.x + x, y: view.anchor.y + y },
    pivot: { x: view.pivot.x + x, y: view.pivot.y + y }
  };
}

export function translateRect(rect: SpriteQaRect, x: number, y: number): SpriteQaRect {
  return { ...rect, x: rect.x + x, y: rect.y + y };
}

export function packedRect(frame: PackedSpriteFrame): SpriteQaRect {
  return { x: frame.x, y: frame.y, width: frame.width, height: frame.height };
}

export function outerRect(frame: PackedSpriteFrame): SpriteQaRect {
  return { x: frame.outerX, y: frame.outerY, width: frame.outerWidth, height: frame.outerHeight };
}

export function divideRound(numerator: number, denominator: number): number {
  return Math.floor(numerator / denominator + 0.5);
}

export function required<T>(value: T | undefined, context: string): T {
  if (value === undefined) throw new Error(`Missing ${context}`);
  return value;
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.max(minimum, Math.min(maximum, value));
}
