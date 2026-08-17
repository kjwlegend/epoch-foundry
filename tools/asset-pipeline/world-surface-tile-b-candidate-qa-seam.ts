import type { TileBImageData } from "./world-surface-tile-b-types";

export interface TileBDistribution {
  readonly mean: number;
  readonly p95: number;
  readonly maximum: number;
}

export interface TileBWrappedSeamAxisReport {
  readonly luminance: {
    readonly seam: TileBDistribution;
    readonly interior: TileBDistribution;
    readonly passed: boolean;
  };
  readonly chroma: {
    readonly seam: TileBDistribution;
    readonly interior: TileBDistribution;
    readonly passed: boolean;
  };
  readonly passed: boolean;
}

export interface TileBImageSummary {
  readonly meanRgb: readonly [number, number, number];
  readonly standardDeviationRgb: readonly [number, number, number];
  readonly luminanceMean: number;
  readonly luminanceStandardDeviation: number;
}

export function summarizeTileBImage(image: TileBImageData): TileBImageSummary {
  const totals = [0, 0, 0];
  const squaredTotals = [0, 0, 0];
  let luminanceTotal = 0;
  let luminanceSquaredTotal = 0;
  const pixelCount = image.width * image.height;
  for (let pixel = 0; pixel < pixelCount; pixel += 1) {
    const offset = pixel * 4;
    const red = image.rgba[offset] ?? 0;
    const green = image.rgba[offset + 1] ?? 0;
    const blue = image.rgba[offset + 2] ?? 0;
    const values = [red, green, blue];
    for (let channel = 0; channel < 3; channel += 1) {
      const value = values[channel] ?? 0;
      totals[channel] = (totals[channel] ?? 0) + value;
      squaredTotals[channel] = (squaredTotals[channel] ?? 0) + value * value;
    }
    const luminance = rgbLuminance(red, green, blue);
    luminanceTotal += luminance;
    luminanceSquaredTotal += luminance * luminance;
  }
  return {
    meanRgb: meanTuple(totals, pixelCount),
    standardDeviationRgb: standardDeviationTuple(
      totals,
      squaredTotals,
      pixelCount
    ),
    luminanceMean: round(luminanceTotal / pixelCount),
    luminanceStandardDeviation: round(
      standardDeviation(luminanceTotal, luminanceSquaredTotal, pixelCount)
    )
  };
}

export function compareTileBWrappedSeams(image: TileBImageData): {
  readonly horizontal: TileBWrappedSeamAxisReport;
  readonly vertical: TileBWrappedSeamAxisReport;
  readonly passed: boolean;
} {
  const horizontal = compareAxis(image, "horizontal");
  const vertical = compareAxis(image, "vertical");
  return {
    horizontal,
    vertical,
    passed: horizontal.passed && vertical.passed
  };
}

function compareAxis(
  image: TileBImageData,
  axis: "horizontal" | "vertical"
): TileBWrappedSeamAxisReport {
  const seamLuminance: number[] = [];
  const seamChroma: number[] = [];
  const interiorLuminance: number[] = [];
  const interiorChroma: number[] = [];
  const outer = axis === "horizontal" ? image.height : image.width;
  const inner = axis === "horizontal" ? image.width : image.height;
  for (let outerIndex = 0; outerIndex < outer; outerIndex += 1) {
    const first = pixelRgb(
      image,
      axis === "horizontal" ? 0 : outerIndex,
      axis === "horizontal" ? outerIndex : 0
    );
    const last = pixelRgb(
      image,
      axis === "horizontal" ? inner - 1 : outerIndex,
      axis === "horizontal" ? outerIndex : inner - 1
    );
    seamLuminance.push(
      Math.abs(rgbLuminance(...first) - rgbLuminance(...last))
    );
    seamChroma.push(chromaDistance(first, last));
    for (let innerIndex = 1; innerIndex < inner; innerIndex += 1) {
      const prior = pixelRgb(
        image,
        axis === "horizontal" ? innerIndex - 1 : outerIndex,
        axis === "horizontal" ? outerIndex : innerIndex - 1
      );
      const current = pixelRgb(
        image,
        axis === "horizontal" ? innerIndex : outerIndex,
        axis === "horizontal" ? outerIndex : innerIndex
      );
      interiorLuminance.push(
        Math.abs(rgbLuminance(...prior) - rgbLuminance(...current))
      );
      interiorChroma.push(chromaDistance(prior, current));
    }
  }
  const luminanceSeam = distribution(seamLuminance);
  const luminanceInterior = distribution(interiorLuminance);
  const chromaSeam = distribution(seamChroma);
  const chromaInterior = distribution(interiorChroma);
  const luminancePassed = luminanceSeam.p95 <= luminanceInterior.p95;
  const chromaPassed = chromaSeam.p95 <= chromaInterior.p95;
  return {
    luminance: {
      seam: luminanceSeam,
      interior: luminanceInterior,
      passed: luminancePassed
    },
    chroma: {
      seam: chromaSeam,
      interior: chromaInterior,
      passed: chromaPassed
    },
    passed: luminancePassed && chromaPassed
  };
}

function pixelRgb(
  image: TileBImageData,
  x: number,
  y: number
): readonly [number, number, number] {
  const offset = (y * image.width + x) * 4;
  return [
    image.rgba[offset] ?? 0,
    image.rgba[offset + 1] ?? 0,
    image.rgba[offset + 2] ?? 0
  ];
}

function rgbLuminance(red: number, green: number, blue: number): number {
  return red * 0.2126 + green * 0.7152 + blue * 0.0722;
}

function chromaDistance(
  first: readonly [number, number, number],
  second: readonly [number, number, number]
): number {
  const firstCb = -0.114572 * first[0] - 0.385428 * first[1] + 0.5 * first[2];
  const firstCr = 0.5 * first[0] - 0.454153 * first[1] - 0.045847 * first[2];
  const secondCb = -0.114572 * second[0] - 0.385428 * second[1] + 0.5 * second[2];
  const secondCr = 0.5 * second[0] - 0.454153 * second[1] - 0.045847 * second[2];
  return Math.hypot(firstCb - secondCb, firstCr - secondCr);
}

function distribution(values: number[]): TileBDistribution {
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

function meanTuple(
  totals: readonly number[],
  count: number
): readonly [number, number, number] {
  return [
    round((totals[0] ?? 0) / count),
    round((totals[1] ?? 0) / count),
    round((totals[2] ?? 0) / count)
  ];
}

function standardDeviationTuple(
  totals: readonly number[],
  squaredTotals: readonly number[],
  count: number
): readonly [number, number, number] {
  return [0, 1, 2].map((channel) =>
    round(
      standardDeviation(
        totals[channel] ?? 0,
        squaredTotals[channel] ?? 0,
        count
      )
    )
  ) as [number, number, number];
}

function standardDeviation(
  total: number,
  squaredTotal: number,
  count: number
): number {
  const average = total / count;
  return Math.sqrt(Math.max(0, squaredTotal / count - average * average));
}

function round(value: number): number {
  return Number(value.toFixed(6));
}
