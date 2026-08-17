import { createHash } from "node:crypto";
import { PNG } from "pngjs";

export interface PngArtifact {
  readonly file: string;
  readonly sha256: string;
  readonly bytes: number;
  readonly width: number;
  readonly height: number;
  readonly nonTransparentPixelRatio: number;
}

export interface PixelDifference {
  readonly comparedPixels: number;
  readonly mismatchPixelCount: number;
  readonly mismatchRatio: number;
  readonly meanAbsoluteChannelDelta: number;
  readonly maximumChannelDelta: number;
  readonly differenceBounds: {
    readonly minX: number;
    readonly minY: number;
    readonly maxX: number;
    readonly maxY: number;
  } | null;
}

export interface PixelCrop {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface VisiblePixelTarget {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly neutralPixelCount: number;
  readonly cornerPixelRatio: number;
}

export function describePng(
  file: string,
  bytes: Buffer
): PngArtifact {
  const png = PNG.sync.read(bytes);
  let nonTransparentPixels = 0;
  for (let offset = 3; offset < png.data.length; offset += 4) {
    if ((png.data[offset] ?? 0) > 0) nonTransparentPixels += 1;
  }
  return {
    file,
    sha256: createHash("sha256").update(bytes).digest("hex"),
    bytes: bytes.length,
    width: png.width,
    height: png.height,
    nonTransparentPixelRatio:
      nonTransparentPixels / (png.width * png.height)
  };
}

export function comparePng(
  leftBytes: Buffer,
  rightBytes: Buffer,
  crop?: PixelCrop
): PixelDifference {
  const left = PNG.sync.read(leftBytes);
  const right = PNG.sync.read(rightBytes);
  if (left.width !== right.width || left.height !== right.height) {
    throw new Error(
      `PNG dimensions differ: ${left.width}x${left.height} vs ${right.width}x${right.height}`
    );
  }
  const region = normalizedCrop(left.width, left.height, crop);
  let mismatchPixelCount = 0;
  let absoluteChannelDelta = 0;
  let maximumChannelDelta = 0;
  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  for (let y = region.y; y < region.y + region.height; y += 1) {
    for (let x = region.x; x < region.x + region.width; x += 1) {
      const offset = (y * left.width + x) * 4;
      let pixelChanged = false;
      for (let channel = 0; channel < 4; channel += 1) {
        const delta = Math.abs(
          (left.data[offset + channel] ?? 0) -
            (right.data[offset + channel] ?? 0)
        );
        absoluteChannelDelta += delta;
        maximumChannelDelta = Math.max(maximumChannelDelta, delta);
        if (delta > 0) pixelChanged = true;
      }
      if (!pixelChanged) continue;
      mismatchPixelCount += 1;
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
  }
  const comparedPixels = region.width * region.height;
  return {
    comparedPixels,
    mismatchPixelCount,
    mismatchRatio:
      comparedPixels > 0 ? mismatchPixelCount / comparedPixels : 0,
    meanAbsoluteChannelDelta:
      comparedPixels > 0
        ? absoluteChannelDelta / (comparedPixels * 4)
        : 0,
    maximumChannelDelta,
    differenceBounds:
      mismatchPixelCount > 0 ? { minX, minY, maxX, maxY } : null
  };
}

export function findNeutralResourceCell(bytes: Buffer): VisiblePixelTarget {
  const png = PNG.sync.read(bytes);
  const left = Math.floor(png.width * 0.22);
  const right = Math.ceil(png.width * 0.72);
  const top = Math.floor(png.height * 0.45);
  const bottom = Math.ceil(png.height * 0.88);
  const mask = new Uint8Array(png.width * png.height);
  for (let y = top; y < bottom; y += 1) {
    for (let x = left; x < right; x += 1) {
      const offset = (y * png.width + x) * 4;
      const red = png.data[offset] ?? 0;
      const green = png.data[offset + 1] ?? 0;
      const blue = png.data[offset + 2] ?? 0;
      const alpha = png.data[offset + 3] ?? 0;
      const maximum = Math.max(red, green, blue);
      const minimum = Math.min(red, green, blue);
      const luminance = (red + green + blue) / 3;
      if (
        alpha >= 250 && maximum - minimum <= 18 &&
        luminance >= 135 && luminance <= 214
      ) {
        mask[y * png.width + x] = 1;
      }
    }
  }

  const candidates: Array<VisiblePixelTarget & { readonly score: number }> = [];
  const queue: number[] = [];
  for (let y = top; y < bottom; y += 1) {
    for (let x = left; x < right; x += 1) {
      const start = y * png.width + x;
      if (mask[start] !== 1) continue;
      mask[start] = 2;
      queue.length = 0;
      queue.push(start);
      let minX = x;
      let maxX = x;
      let minY = y;
      let maxY = y;
      let count = 0;
      for (let cursor = 0; cursor < queue.length; cursor += 1) {
        const index = queue[cursor];
        if (index === undefined) continue;
        const pointX = index % png.width;
        const pointY = Math.floor(index / png.width);
        count += 1;
        minX = Math.min(minX, pointX);
        maxX = Math.max(maxX, pointX);
        minY = Math.min(minY, pointY);
        maxY = Math.max(maxY, pointY);
        for (const neighbor of [
          index - 1,
          index + 1,
          index - png.width,
          index + png.width
        ]) {
          const neighborX = neighbor % png.width;
          const neighborY = Math.floor(neighbor / png.width);
          if (
            neighborX < left || neighborX >= right ||
            neighborY < top || neighborY >= bottom ||
            Math.abs(neighborX - pointX) + Math.abs(neighborY - pointY) !== 1 ||
            mask[neighbor] !== 1
          ) continue;
          mask[neighbor] = 2;
          queue.push(neighbor);
        }
      }
      const width = maxX - minX + 1;
      const height = maxY - minY + 1;
      if (
        width < 18 || width > 36 || height < 18 || height > 36 ||
        count < 80 || count > 900
      ) continue;
      const cornerWidth = Math.max(2, Math.floor(width * 0.24));
      const cornerHeight = Math.max(2, Math.floor(height * 0.24));
      let cornerPixels = 0;
      for (const index of queue) {
        const pointX = index % png.width;
        const pointY = Math.floor(index / png.width);
        const inHorizontalCorner =
          pointX < minX + cornerWidth || pointX > maxX - cornerWidth;
        const inVerticalCorner =
          pointY < minY + cornerHeight || pointY > maxY - cornerHeight;
        if (inHorizontalCorner && inVerticalCorner) cornerPixels += 1;
      }
      const cornerPixelRatio = cornerPixels / count;
      if (cornerPixelRatio > 0.14) continue;
      const centerX = (minX + maxX) / 2;
      const centerY = (minY + maxY) / 2;
      const centerDistance = Math.hypot(
        centerX - png.width * 0.43,
        centerY - png.height * 0.68
      );
      candidates.push({
        x: Math.round(centerX),
        y: Math.round(centerY),
        width,
        height,
        neutralPixelCount: count,
        cornerPixelRatio,
        score:
          count - Math.abs(width - height) * 8 -
          cornerPixelRatio * 500 - centerDistance * 0.05
      });
    }
  }
  const best = candidates.sort((leftValue, rightValue) =>
    rightValue.score - leftValue.score ||
    leftValue.y - rightValue.y ||
    leftValue.x - rightValue.x
  )[0];
  if (!best) {
    throw new Error("No visible neutral circular resource cell was detected");
  }
  const { score: _score, ...target } = best;
  return target;
}

function normalizedCrop(
  width: number,
  height: number,
  crop: PixelCrop | undefined
): PixelCrop {
  if (!crop) return { x: 0, y: 0, width, height };
  const x = Math.max(0, Math.min(width, Math.floor(crop.x)));
  const y = Math.max(0, Math.min(height, Math.floor(crop.y)));
  const right = Math.max(x, Math.min(width, Math.ceil(crop.x + crop.width)));
  const bottom = Math.max(y, Math.min(height, Math.ceil(crop.y + crop.height)));
  return { x, y, width: right - x, height: bottom - y };
}
