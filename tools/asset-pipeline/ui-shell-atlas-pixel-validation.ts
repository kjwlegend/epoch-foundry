import type { DecodedUiShellPng } from "./ui-shell-atlas-png";
import type { UiShellAtlasFrame } from "./ui-shell-atlas-types";
import { requiredValue } from "./ui-shell-atlas-validation-assertions";

export function validateUiShellAtlasPacking(
  png: DecodedUiShellPng,
  frames: readonly UiShellAtlasFrame[],
  padding: number,
  extrusion: number
): void {
  const occupied = new Uint8Array(png.width * png.height);
  validateFrameSpacing(frames, padding, extrusion);
  for (const frame of frames) {
    const left = frame.x - extrusion;
    const top = frame.y - extrusion;
    const right = frame.x + frame.width + extrusion;
    const bottom = frame.y + frame.height + extrusion;
    if (
      left < padding ||
      top < padding ||
      right + padding > png.width ||
      bottom + padding > png.height
    ) {
      throw new Error(`${frame.assetId} violates atlas boundary padding`);
    }
    for (let y = top; y < bottom; y += 1) {
      for (let x = left; x < right; x += 1) {
        const occupancyOffset = y * png.width + x;
        if (occupied[occupancyOffset]) {
          throw new Error(`${frame.assetId} overlaps another frame`);
        }
        occupied[occupancyOffset] = 1;
        const sourceX = clamp(x, frame.x, frame.x + frame.width - 1);
        const sourceY = clamp(y, frame.y, frame.y + frame.height - 1);
        assertPixelEqual(png.rgba, png.width, x, y, sourceX, sourceY, frame.assetId);
      }
    }
  }
  for (let pixel = 0; pixel < occupied.length; pixel += 1) {
    if (occupied[pixel]) continue;
    const offset = pixel * 4;
    if (
      (png.rgba[offset] ?? 0) !== 0 ||
      (png.rgba[offset + 1] ?? 0) !== 0 ||
      (png.rgba[offset + 2] ?? 0) !== 0 ||
      (png.rgba[offset + 3] ?? 0) !== 0
    ) {
      throw new Error(`Atlas padding contains bleed at pixel ${pixel}`);
    }
  }
}

function validateFrameSpacing(
  frames: readonly UiShellAtlasFrame[],
  padding: number,
  extrusion: number
): void {
  for (let firstIndex = 0; firstIndex < frames.length; firstIndex += 1) {
    const first = requiredValue(frames[firstIndex], "first atlas frame");
    const firstOuter = outerRect(first, extrusion);
    for (let secondIndex = firstIndex + 1; secondIndex < frames.length; secondIndex += 1) {
      const second = requiredValue(frames[secondIndex], "second atlas frame");
      const secondOuter = outerRect(second, extrusion);
      const overlapsX = firstOuter.left < secondOuter.right && secondOuter.left < firstOuter.right;
      const overlapsY = firstOuter.top < secondOuter.bottom && secondOuter.top < firstOuter.bottom;
      if (overlapsX && overlapsY) throw new Error(`${first.assetId} overlaps ${second.assetId}`);
      if (overlapsX) {
        const gap = Math.max(secondOuter.top - firstOuter.bottom, firstOuter.top - secondOuter.bottom);
        if (gap < padding) throw new Error(`${first.assetId}/${second.assetId} vertical padding is too small`);
      }
      if (overlapsY) {
        const gap = Math.max(secondOuter.left - firstOuter.right, firstOuter.left - secondOuter.right);
        if (gap < padding) throw new Error(`${first.assetId}/${second.assetId} horizontal padding is too small`);
      }
    }
  }
}

function outerRect(frame: UiShellAtlasFrame, extrusion: number) {
  return {
    left: frame.x - extrusion,
    top: frame.y - extrusion,
    right: frame.x + frame.width + extrusion,
    bottom: frame.y + frame.height + extrusion
  };
}

function assertPixelEqual(
  rgba: Uint8Array,
  width: number,
  x: number,
  y: number,
  sourceX: number,
  sourceY: number,
  assetId: string
): void {
  const targetOffset = (y * width + x) * 4;
  const sourceOffset = (sourceY * width + sourceX) * 4;
  for (let channel = 0; channel < 4; channel += 1) {
    if (rgba[targetOffset + channel] !== rgba[sourceOffset + channel]) {
      throw new Error(`${assetId} extrusion mismatch at ${x},${y}`);
    }
  }
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.max(minimum, Math.min(maximum, value));
}
