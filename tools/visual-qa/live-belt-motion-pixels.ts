import { PNG } from "pngjs";
import {
  projectPointToRoute,
  type Point,
  type RouteProjection,
  type RouteSample
} from "./live-belt-motion-geometry";

export interface PixelRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface RoiPixelDifference {
  readonly changedPixels: number;
  readonly totalPixels: number;
  readonly changedPixelRatio: number;
  readonly maxChannelDelta: number;
}

export interface TracerDetection extends Point {
  readonly componentPixels: number;
  readonly bounds: PixelRect;
  readonly projection: RouteProjection;
  readonly candidateCount: number;
}

const TRACER_RGB = [0xc9, 0x9b, 0x5b] as const;
const COLOR_TOLERANCE = 10;

export function cropPng(bytes: Buffer, rect: PixelRect): Buffer {
  const source = PNG.sync.read(bytes, { checkCRC: true, skipRescale: true });
  assertRect(source, rect);
  const result = new PNG({ width: rect.width, height: rect.height, colorType: 6 });
  for (let y = 0; y < rect.height; y += 1) {
    const sourceStart = ((rect.y + y) * source.width + rect.x) * 4;
    const targetStart = y * rect.width * 4;
    source.data.copy(
      result.data,
      targetStart,
      sourceStart,
      sourceStart + rect.width * 4
    );
  }
  return PNG.sync.write(result);
}

export function comparePngRoi(
  beforeBytes: Buffer,
  afterBytes: Buffer,
  rect: PixelRect
): RoiPixelDifference {
  const before = PNG.sync.read(beforeBytes, { checkCRC: true, skipRescale: true });
  const after = PNG.sync.read(afterBytes, { checkCRC: true, skipRescale: true });
  if (before.width !== after.width || before.height !== after.height) {
    throw new Error("ROI comparison frame dimensions differ");
  }
  assertRect(before, rect);
  let changedPixels = 0;
  let maxChannelDelta = 0;
  for (let y = rect.y; y < rect.y + rect.height; y += 1) {
    for (let x = rect.x; x < rect.x + rect.width; x += 1) {
      const offset = (y * before.width + x) * 4;
      let changed = false;
      for (let channel = 0; channel < 4; channel += 1) {
        const first = required(before.data[offset + channel], "before channel");
        const second = required(after.data[offset + channel], "after channel");
        const delta = Math.abs(first - second);
        if (delta > 0) changed = true;
        maxChannelDelta = Math.max(maxChannelDelta, delta);
      }
      if (changed) changedPixels += 1;
    }
  }
  const totalPixels = rect.width * rect.height;
  return {
    changedPixels,
    totalPixels,
    changedPixelRatio: round(changedPixels / totalPixels, 9),
    maxChannelDelta
  };
}

export function detectTracer(
  bytes: Buffer,
  route: readonly RouteSample[],
  maximumRouteDistancePx = 18
): TracerDetection | null {
  const image = PNG.sync.read(bytes, { checkCRC: true, skipRescale: true });
  const mask = new Uint8Array(image.width * image.height);
  for (let pixel = 0; pixel < mask.length; pixel += 1) {
    const offset = pixel * 4;
    if (matchesTracer(image.data, offset)) mask[pixel] = 1;
  }

  const candidates: Array<{
    readonly x: number;
    readonly y: number;
    readonly pixels: number;
    readonly bounds: PixelRect;
    readonly projection: RouteProjection;
  }> = [];
  for (let pixel = 0; pixel < mask.length; pixel += 1) {
    if (mask[pixel] !== 1) continue;
    const component = consumeComponent(mask, image.width, image.height, pixel);
    if (
      component.pixels < 24 ||
      component.pixels > 420 ||
      component.bounds.width > 30 ||
      component.bounds.height > 30
    ) {
      continue;
    }
    const projection = projectPointToRoute(component, route);
    if (projection.crossTrackErrorPx > maximumRouteDistancePx) continue;
    candidates.push({ ...component, projection });
  }

  candidates.sort(
    (first, second) =>
      first.projection.crossTrackErrorPx - second.projection.crossTrackErrorPx ||
      second.pixels - first.pixels ||
      first.projection.distancePx - second.projection.distancePx
  );
  const selected = candidates[0];
  return selected
    ? { ...selected, componentPixels: selected.pixels, candidateCount: candidates.length }
    : null;
}

function consumeComponent(
  mask: Uint8Array,
  width: number,
  height: number,
  start: number
): { readonly x: number; readonly y: number; readonly pixels: number; readonly bounds: PixelRect } {
  const queue = [start];
  mask[start] = 2;
  let cursor = 0;
  let pixels = 0;
  let sumX = 0;
  let sumY = 0;
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  while (cursor < queue.length) {
    const pixel = required(queue[cursor++], "component queue pixel");
    const x = pixel % width;
    const y = Math.floor(pixel / width);
    pixels += 1;
    sumX += x;
    sumY += y;
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
    for (const neighbor of [pixel - 1, pixel + 1, pixel - width, pixel + width]) {
      if (neighbor < 0 || neighbor >= mask.length || mask[neighbor] !== 1) continue;
      const neighborX = neighbor % width;
      if (Math.abs(neighborX - x) > 1) continue;
      mask[neighbor] = 2;
      queue.push(neighbor);
    }
  }
  return {
    x: sumX / pixels,
    y: sumY / pixels,
    pixels,
    bounds: { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 }
  };
}

function matchesTracer(data: Buffer, offset: number): boolean {
  const alpha = required(data[offset + 3], "alpha channel");
  if (alpha < 250) return false;
  return TRACER_RGB.every(
    (target, channel) =>
      Math.abs(required(data[offset + channel], "color channel") - target) <=
      COLOR_TOLERANCE
  );
}

function assertRect(image: PNG, rect: PixelRect): void {
  if (
    !Number.isSafeInteger(rect.x) || !Number.isSafeInteger(rect.y) ||
    !Number.isSafeInteger(rect.width) || !Number.isSafeInteger(rect.height) ||
    rect.x < 0 || rect.y < 0 || rect.width <= 0 || rect.height <= 0 ||
    rect.x + rect.width > image.width || rect.y + rect.height > image.height
  ) {
    throw new Error(`PNG rectangle is outside ${image.width}x${image.height}`);
  }
}

function round(value: number, digits: number): number {
  const scale = 10 ** digits;
  return Math.round(value * scale) / scale;
}

function required<T>(value: T | undefined, label: string): T {
  if (value === undefined) throw new Error(`Missing ${label}`);
  return value;
}
