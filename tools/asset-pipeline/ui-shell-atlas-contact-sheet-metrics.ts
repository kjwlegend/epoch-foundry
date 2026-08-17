import type { DecodedUiShellPng } from "./ui-shell-atlas-png";
import type {
  UiShellQaAsset,
  UiShellQaBackground,
  UiShellQaCase
} from "./ui-shell-atlas-contact-sheet-model";

export interface UiShellQaRenderMetrics {
  readonly transparentRgbViolations: number;
  readonly originalMismatchPixels: number | null;
  readonly cornerMismatchPixels: number | null;
  readonly minimumLinenContrast: number | null;
  readonly minimumMutedContrast: number | null;
  readonly safeAreaLuminanceRange: number | null;
  readonly alphaBounds: readonly [number, number, number, number] | null;
  readonly seamMaximumDelta: number | null;
  readonly seamMeanDelta: number | null;
}

export function measureUiShellQaRender(input: {
  readonly rgba: Uint8Array;
  readonly width: number;
  readonly height: number;
  readonly asset: UiShellQaAsset;
  readonly target: UiShellQaCase;
  readonly background: UiShellQaBackground;
  readonly atlas: DecodedUiShellPng;
  readonly density: 1 | 2;
  readonly outputScale: number;
}): UiShellQaRenderMetrics {
  const alphaBounds = findAlphaBounds(input.rgba, input.width, input.height);
  const transparentRgbViolations = countTransparentRgb(input.rgba);
  const parity =
    input.asset.kind === "frame" &&
    input.background === "transparent" &&
    input.outputScale === 1
      ? compareOriginalAndCorners(input)
      : { originalMismatchPixels: null, cornerMismatchPixels: null };
  const contrastMetrics =
    input.asset.kind === "frame" &&
    input.background === "deep" &&
    input.outputScale === 1
      ? measureSafeAreaContrast(input)
      : {
          minimumLinenContrast: null,
          minimumMutedContrast: null,
          safeAreaLuminanceRange: null
        };
  const seamMetrics =
    input.asset.kind === "fill" &&
    input.asset.policy.scalingPolicy === "tile" &&
    input.background === "transparent" &&
    input.outputScale === 1
      ? measureSourceSeams(input)
      : { seamMaximumDelta: null, seamMeanDelta: null };
  return {
    transparentRgbViolations,
    alphaBounds,
    ...parity,
    ...contrastMetrics,
    ...seamMetrics
  };
}

function compareOriginalAndCorners(input: {
  readonly rgba: Uint8Array;
  readonly width: number;
  readonly asset: UiShellQaAsset;
  readonly target: UiShellQaCase;
  readonly atlas: DecodedUiShellPng;
  readonly density: 1 | 2;
}) {
  const slice = input.asset.policy.slice;
  if (!slice) throw new Error("Frame slice is missing");
  const reference = extractAtlasAsset(input.atlas, input.asset, input.density);
  let cornerMismatchPixels = 0;
  for (let y = 0; y < input.target.height; y += 1) {
    for (let x = 0; x < input.target.width; x += 1) {
      const sourceX = x < slice.left
        ? x
        : x >= input.target.width - slice.right
          ? reference.width - (input.target.width - x)
          : -1;
      const sourceY = y < slice.top
        ? y
        : y >= input.target.height - slice.bottom
          ? reference.height - (input.target.height - y)
          : -1;
      if (sourceX < 0 || sourceY < 0) continue;
      if (!samePixel(input.rgba, input.width, x, y, reference.rgba, reference.width, sourceX, sourceY)) {
        cornerMismatchPixels += 1;
      }
    }
  }
  const originalMismatchPixels =
    input.target.width === reference.width &&
    input.target.height === reference.height
      ? countPixelMismatches(input.rgba, reference.rgba)
      : null;
  return { originalMismatchPixels, cornerMismatchPixels };
}

function measureSafeAreaContrast(input: {
  readonly rgba: Uint8Array;
  readonly width: number;
  readonly asset: UiShellQaAsset;
  readonly target: UiShellQaCase;
}) {
  const padding = input.asset.policy.safePadding;
  if (!padding) throw new Error("Frame safe padding is missing");
  const linen = relativeLuminance(242, 238, 227);
  const muted = relativeLuminance(168, 181, 173);
  let minimumLinenContrast = Number.POSITIVE_INFINITY;
  let minimumMutedContrast = Number.POSITIVE_INFINITY;
  let minimumLuminance = 1;
  let maximumLuminance = 0;
  for (let y = padding.top; y < input.target.height - padding.bottom; y += 1) {
    for (let x = padding.left; x < input.target.width - padding.right; x += 1) {
      const offset = (y * input.width + x) * 4;
      const background = relativeLuminance(
        input.rgba[offset] ?? 0,
        input.rgba[offset + 1] ?? 0,
        input.rgba[offset + 2] ?? 0
      );
      minimumLuminance = Math.min(minimumLuminance, background);
      maximumLuminance = Math.max(maximumLuminance, background);
      minimumLinenContrast = Math.min(minimumLinenContrast, contrast(linen, background));
      minimumMutedContrast = Math.min(minimumMutedContrast, contrast(muted, background));
    }
  }
  return {
    minimumLinenContrast,
    minimumMutedContrast,
    safeAreaLuminanceRange: maximumLuminance - minimumLuminance
  };
}

function measureSourceSeams(input: {
  readonly asset: UiShellQaAsset;
  readonly atlas: DecodedUiShellPng;
  readonly density: 1 | 2;
}) {
  const source = extractAtlasAsset(input.atlas, input.asset, input.density);
  let maximum = 0;
  let total = 0;
  let samples = 0;
  const accumulate = (ax: number, ay: number, bx: number, by: number) => {
    const a = (ay * source.width + ax) * 4;
    const b = (by * source.width + bx) * 4;
    for (let channel = 0; channel < 4; channel += 1) {
      const delta = Math.abs((source.rgba[a + channel] ?? 0) - (source.rgba[b + channel] ?? 0));
      maximum = Math.max(maximum, delta);
      total += delta;
      samples += 1;
    }
  };
  for (let y = 0; y < source.height; y += 1) accumulate(0, y, source.width - 1, y);
  for (let x = 0; x < source.width; x += 1) accumulate(x, 0, x, source.height - 1);
  return {
    seamMaximumDelta: maximum,
    seamMeanDelta: samples === 0 ? 0 : total / samples
  };
}

export function extractAtlasAsset(
  atlas: DecodedUiShellPng,
  asset: UiShellQaAsset,
  density: 1 | 2
): { readonly width: number; readonly height: number; readonly rgba: Uint8Array } {
  const frame = asset.densityFrames[density === 1 ? "1x" : "2x"];
  const [x, y, width, height] = frame.sourceRect;
  const rgba = new Uint8Array(width * height * 4);
  for (let row = 0; row < height; row += 1) {
    const sourceStart = ((y + row) * atlas.width + x) * 4;
    const targetStart = row * width * 4;
    rgba.set(atlas.rgba.subarray(sourceStart, sourceStart + width * 4), targetStart);
  }
  return { width, height, rgba };
}

function countTransparentRgb(rgba: Uint8Array): number {
  let violations = 0;
  for (let offset = 0; offset < rgba.length; offset += 4) {
    if (
      rgba[offset + 3] === 0 &&
      ((rgba[offset] ?? 0) !== 0 ||
        (rgba[offset + 1] ?? 0) !== 0 ||
        (rgba[offset + 2] ?? 0) !== 0)
    ) {
      violations += 1;
    }
  }
  return violations;
}

function findAlphaBounds(
  rgba: Uint8Array,
  width: number,
  height: number
): readonly [number, number, number, number] | null {
  let left = width;
  let top = height;
  let right = -1;
  let bottom = -1;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if ((rgba[(y * width + x) * 4 + 3] ?? 0) === 0) continue;
      left = Math.min(left, x);
      top = Math.min(top, y);
      right = Math.max(right, x);
      bottom = Math.max(bottom, y);
    }
  }
  return right < left ? null : [left, top, right - left + 1, bottom - top + 1];
}

function samePixel(
  left: Uint8Array,
  leftWidth: number,
  leftX: number,
  leftY: number,
  right: Uint8Array,
  rightWidth: number,
  rightX: number,
  rightY: number
): boolean {
  const leftOffset = (leftY * leftWidth + leftX) * 4;
  const rightOffset = (rightY * rightWidth + rightX) * 4;
  return [0, 1, 2, 3].every(
    (channel) => left[leftOffset + channel] === right[rightOffset + channel]
  );
}

function countPixelMismatches(left: Uint8Array, right: Uint8Array): number {
  let mismatches = 0;
  for (let offset = 0; offset < left.length; offset += 4) {
    if ([0, 1, 2, 3].some((channel) => left[offset + channel] !== right[offset + channel])) {
      mismatches += 1;
    }
  }
  return mismatches;
}

function relativeLuminance(red: number, green: number, blue: number): number {
  const linear = [red, green, blue].map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return (linear[0] ?? 0) * 0.2126 + (linear[1] ?? 0) * 0.7152 + (linear[2] ?? 0) * 0.0722;
}

function contrast(a: number, b: number): number {
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}
