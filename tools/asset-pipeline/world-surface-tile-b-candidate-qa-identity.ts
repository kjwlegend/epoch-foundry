import { summarizeTileBImage } from "./world-surface-tile-b-candidate-qa-seam";
import type { TileBImageData } from "./world-surface-tile-b-types";

export function compareTileBCenterIdentity(
  tileA: TileBImageData,
  tileB: TileBImageData,
  insetPixels: number
): {
  readonly centerMeanAbsoluteRgbDelta: number;
  readonly centerChangedPixelRatio: number;
  readonly coarseLuminanceCorrelation: number;
} {
  if (tileA.width !== tileB.width || tileA.height !== tileB.height) {
    throw new Error("Tile-B identity images must have matching dimensions");
  }
  const left = insetPixels;
  const top = insetPixels;
  const right = tileA.width - insetPixels;
  const bottom = tileA.height - insetPixels;
  if (left >= right || top >= bottom) {
    throw new Error("Tile-B identity inset removes the complete center");
  }
  let totalDelta = 0;
  let changedPixels = 0;
  let pixelCount = 0;
  for (let y = top; y < bottom; y += 1) {
    for (let x = left; x < right; x += 1) {
      const offset = (y * tileA.width + x) * 4;
      let changed = false;
      for (let channel = 0; channel < 3; channel += 1) {
        const delta = Math.abs(
          (tileA.rgba[offset + channel] ?? 0) -
            (tileB.rgba[offset + channel] ?? 0)
        );
        totalDelta += delta;
        if (delta !== 0) changed = true;
      }
      if (changed) changedPixels += 1;
      pixelCount += 1;
    }
  }
  return {
    centerMeanAbsoluteRgbDelta: round(totalDelta / (pixelCount * 3)),
    centerChangedPixelRatio: round(changedPixels / pixelCount),
    coarseLuminanceCorrelation: coarseCorrelation(
      tileA,
      tileB,
      insetPixels,
      16
    )
  };
}

export function summarizeTileBBlendBands(
  image: TileBImageData,
  edgeLockPixels: number,
  fullSynthesisInsetPixels: number
): {
  readonly bands: readonly object[];
  readonly maximumAdjacentLuminanceMeanDelta: number;
  readonly normalizedMeanDeltaLimit: number;
  readonly passed: boolean;
} {
  const transitionWidth = fullSynthesisInsetPixels - edgeLockPixels;
  const first = edgeLockPixels + Math.ceil(transitionWidth / 3);
  const second = edgeLockPixels + Math.ceil((transitionWidth * 2) / 3);
  const ranges = [
    { id: "edge-lock", minimum: 0, maximum: edgeLockPixels },
    { id: "blend-outer", minimum: edgeLockPixels + 1, maximum: first },
    { id: "blend-middle", minimum: first + 1, maximum: second },
    {
      id: "blend-inner",
      minimum: second + 1,
      maximum: fullSynthesisInsetPixels - 1
    },
    {
      id: "authored-center",
      minimum: fullSynthesisInsetPixels,
      maximum: Math.floor(Math.min(image.width, image.height) / 2)
    }
  ];
  const accumulators = ranges.map((range) => ({
    ...range,
    count: 0,
    luminanceTotal: 0,
    gradientValues: [] as number[]
  }));
  for (let y = 0; y < image.height; y += 1) {
    for (let x = 0; x < image.width; x += 1) {
      const distance = Math.min(
        x,
        y,
        image.width - 1 - x,
        image.height - 1 - y
      );
      const accumulator = accumulators.find(
        (candidate) =>
          distance >= candidate.minimum && distance <= candidate.maximum
      );
      if (!accumulator) continue;
      const luminance = pixelLuminance(image, x, y);
      accumulator.luminanceTotal += luminance;
      accumulator.count += 1;
      if (x + 1 < image.width && y + 1 < image.height) {
        const dx = Math.abs(pixelLuminance(image, x + 1, y) - luminance);
        const dy = Math.abs(pixelLuminance(image, x, y + 1) - luminance);
        accumulator.gradientValues.push(Math.hypot(dx, dy));
      }
    }
  }
  const bands = accumulators.map((accumulator) => ({
    id: accumulator.id,
    minimumEdgeDistance: accumulator.minimum,
    maximumEdgeDistance: accumulator.maximum,
    pixelCount: accumulator.count,
    luminanceMean: round(accumulator.luminanceTotal / accumulator.count),
    gradient: distribution(accumulator.gradientValues)
  }));
  let maximumAdjacentLuminanceMeanDelta = 0;
  for (let index = 1; index < bands.length; index += 1) {
    const current = bands[index] as { readonly luminanceMean: number };
    const prior = bands[index - 1] as { readonly luminanceMean: number };
    maximumAdjacentLuminanceMeanDelta = Math.max(
      maximumAdjacentLuminanceMeanDelta,
      Math.abs(current.luminanceMean - prior.luminanceMean)
    );
  }
  const imageSummary = summarizeTileBImage(image);
  const normalizedMeanDeltaLimit = round(
    Math.max(2, imageSummary.luminanceStandardDeviation * 0.25)
  );
  return {
    bands,
    maximumAdjacentLuminanceMeanDelta: round(
      maximumAdjacentLuminanceMeanDelta
    ),
    normalizedMeanDeltaLimit,
    passed: maximumAdjacentLuminanceMeanDelta <= normalizedMeanDeltaLimit
  };
}

function coarseCorrelation(
  first: TileBImageData,
  second: TileBImageData,
  insetPixels: number,
  divisions: number
): number {
  const firstValues: number[] = [];
  const secondValues: number[] = [];
  const usableWidth = first.width - insetPixels * 2;
  const usableHeight = first.height - insetPixels * 2;
  for (let blockY = 0; blockY < divisions; blockY += 1) {
    for (let blockX = 0; blockX < divisions; blockX += 1) {
      const left = insetPixels + Math.floor((blockX * usableWidth) / divisions);
      const right =
        insetPixels + Math.floor(((blockX + 1) * usableWidth) / divisions);
      const top = insetPixels + Math.floor((blockY * usableHeight) / divisions);
      const bottom =
        insetPixels + Math.floor(((blockY + 1) * usableHeight) / divisions);
      firstValues.push(blockMeanLuminance(first, left, top, right, bottom));
      secondValues.push(blockMeanLuminance(second, left, top, right, bottom));
    }
  }
  const firstMean = mean(firstValues);
  const secondMean = mean(secondValues);
  let numerator = 0;
  let firstSquared = 0;
  let secondSquared = 0;
  for (let index = 0; index < firstValues.length; index += 1) {
    const firstDelta = (firstValues[index] ?? 0) - firstMean;
    const secondDelta = (secondValues[index] ?? 0) - secondMean;
    numerator += firstDelta * secondDelta;
    firstSquared += firstDelta * firstDelta;
    secondSquared += secondDelta * secondDelta;
  }
  const denominator = Math.sqrt(firstSquared * secondSquared);
  return round(denominator === 0 ? 0 : numerator / denominator);
}

function blockMeanLuminance(
  image: TileBImageData,
  left: number,
  top: number,
  right: number,
  bottom: number
): number {
  let total = 0;
  let count = 0;
  for (let y = top; y < bottom; y += 1) {
    for (let x = left; x < right; x += 1) {
      total += pixelLuminance(image, x, y);
      count += 1;
    }
  }
  return total / count;
}

function pixelLuminance(image: TileBImageData, x: number, y: number): number {
  const offset = (y * image.width + x) * 4;
  return rgbLuminance(
    image.rgba[offset] ?? 0,
    image.rgba[offset + 1] ?? 0,
    image.rgba[offset + 2] ?? 0
  );
}

function rgbLuminance(red: number, green: number, blue: number): number {
  return red * 0.2126 + green * 0.7152 + blue * 0.0722;
}

function distribution(values: number[]): {
  readonly mean: number;
  readonly p95: number;
  readonly maximum: number;
} {
  if (values.length === 0) return { mean: 0, p95: 0, maximum: 0 };
  values.sort((first, second) => first - second);
  const index = Math.min(values.length - 1, Math.ceil(values.length * 0.95) - 1);
  return {
    mean: round(mean(values)),
    p95: round(values[index] ?? 0),
    maximum: round(values[values.length - 1] ?? 0)
  };
}

function mean(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0) / values.length;
}

function round(value: number): number {
  return Number(value.toFixed(6));
}
