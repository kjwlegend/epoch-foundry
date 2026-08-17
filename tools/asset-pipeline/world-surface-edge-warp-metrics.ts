import {
  sampleEdgeWarpDerivative
} from "./world-surface-edge-warp-model";
import type {
  EdgeWarpFieldDefinition,
  EdgeWarpFrame,
  EdgeWarpRasterMetrics,
  EdgeWarpSpectrumMetrics
} from "./world-surface-edge-warp-types";

export interface EdgeWarpDerivativeSeamMetrics {
  readonly assetId: string;
  readonly sampleCount: number;
  readonly maximumAnalyticDerivativeDelta: number;
}

export function buildEdgeWarpRasterMetrics(
  frame: EdgeWarpFrame
): EdgeWarpRasterMetrics {
  let sum = 0;
  let minimum = 255;
  let maximum = 0;
  for (const value of frame.pixels) {
    sum += value;
    minimum = Math.min(minimum, value);
    maximum = Math.max(maximum, value);
  }
  const mean = sum / frame.pixels.length;
  let varianceSum = 0;
  for (const value of frame.pixels) varianceSum += (value - mean) ** 2;
  const variance = varianceSum / frame.pixels.length;
  const edge = edgeMetrics(frame);
  const gradients = gradientMetrics(frame);
  const period = frame.size - 1;
  return {
    assetId: frame.definition.assetId,
    size: frame.size,
    mean,
    standardDeviation: Math.sqrt(variance),
    minimum,
    maximum,
    oppositeEdgeMismatchPixels: edge.mismatchPixels,
    oppositeEdgeMaximumDelta: edge.maximumDelta,
    firstTrendMeanDelta: edge.trendMeanDelta,
    firstTrendMaximumDelta: edge.trendMaximumDelta,
    horizontalGradientEnergy: gradients.horizontal,
    verticalGradientEnergy: gradients.vertical,
    gradientEnergyRatio: gradients.horizontal / gradients.vertical,
    halfPeriodAutocorrelation: autocorrelation(
      frame,
      Math.floor(period / 2),
      Math.floor(period / 2)
    ),
    quarterPeriodAutocorrelation: autocorrelation(
      frame,
      Math.floor(period / 4),
      Math.floor(period / 4)
    )
  };
}

export function buildEdgeWarpSpectrumMetrics(
  definition: EdgeWarpFieldDefinition
): EdgeWarpSpectrumMetrics {
  const powers = definition.modes.map((mode) => mode.amplitude ** 2);
  const totalModePower = powers.reduce((sum, power) => sum + power, 0);
  const axisAlignedPower = definition.modes.reduce(
    (sum, mode, index) =>
      sum + (mode.kx === 0 || mode.ky === 0 ? powers[index] ?? 0 : 0),
    0
  );
  return {
    assetId: definition.assetId,
    totalModePower,
    axisAlignedPowerFraction: axisAlignedPower / totalModePower,
    highestFrequencyMagnitude: Math.max(
      ...definition.modes.map(({ kx, ky }) => Math.hypot(kx, ky))
    ),
    occupiedFrequencyBins: definition.modes
      .flatMap(({ kx, ky }) => [`${kx},${ky}`, `${-kx},${-ky}`])
      .sort()
  };
}

export function buildDerivativeSeamMetrics(
  definition: EdgeWarpFieldDefinition,
  sampleCount = 65
): EdgeWarpDerivativeSeamMetrics {
  let maximumAnalyticDerivativeDelta = 0;
  for (let index = 0; index < sampleCount; index += 1) {
    const t = index / (sampleCount - 1);
    const horizontal = Math.abs(
      sampleEdgeWarpDerivative(definition, 0, t, "u") -
      sampleEdgeWarpDerivative(definition, 1, t, "u")
    );
    const vertical = Math.abs(
      sampleEdgeWarpDerivative(definition, t, 0, "v") -
      sampleEdgeWarpDerivative(definition, t, 1, "v")
    );
    maximumAnalyticDerivativeDelta = Math.max(
      maximumAnalyticDerivativeDelta,
      horizontal,
      vertical
    );
  }
  return {
    assetId: definition.assetId,
    sampleCount,
    maximumAnalyticDerivativeDelta
  };
}

export function renderSpectrumPixels(
  definition: EdgeWarpFieldDefinition,
  radius = 6,
  cellSize = 24
): { readonly size: number; readonly pixels: Uint8Array } {
  const gridSize = radius * 2 + 1;
  const size = gridSize * cellSize;
  const pixels = new Uint8Array(size * size).fill(8);
  const maximumPower = Math.max(
    ...definition.modes.map(({ amplitude }) => amplitude ** 2)
  );
  for (const mode of definition.modes) {
    for (const sign of [-1, 1]) {
      const x = mode.kx * sign + radius;
      const y = radius - mode.ky * sign;
      if (x < 0 || x >= gridSize || y < 0 || y >= gridSize) continue;
      const intensity = Math.round(48 + 207 * mode.amplitude ** 2 / maximumPower);
      fillCell(pixels, size, x, y, cellSize, intensity);
    }
  }
  fillCell(pixels, size, radius, radius, cellSize, 24);
  return { size, pixels };
}

function edgeMetrics(frame: EdgeWarpFrame): {
  mismatchPixels: number;
  maximumDelta: number;
  trendMeanDelta: number;
  trendMaximumDelta: number;
} {
  const last = frame.size - 1;
  let mismatchPixels = 0;
  let maximumDelta = 0;
  const trendDeltas: number[] = [];
  for (let index = 0; index < frame.size; index += 1) {
    for (const [first, opposite] of [
      [pixel(frame, 0, index), pixel(frame, last, index)],
      [pixel(frame, index, 0), pixel(frame, index, last)]
    ] as const) {
      const delta = Math.abs(first - opposite);
      if (delta !== 0) mismatchPixels += 1;
      maximumDelta = Math.max(maximumDelta, delta);
    }
    trendDeltas.push(Math.abs(
      (pixel(frame, 1, index) - pixel(frame, 0, index)) -
      (pixel(frame, last, index) - pixel(frame, last - 1, index))
    ));
    trendDeltas.push(Math.abs(
      (pixel(frame, index, 1) - pixel(frame, index, 0)) -
      (pixel(frame, index, last) - pixel(frame, index, last - 1))
    ));
  }
  return {
    mismatchPixels,
    maximumDelta,
    trendMeanDelta: average(trendDeltas),
    trendMaximumDelta: Math.max(...trendDeltas)
  };
}

function gradientMetrics(frame: EdgeWarpFrame): {
  horizontal: number;
  vertical: number;
} {
  let horizontal = 0;
  let vertical = 0;
  const last = frame.size - 1;
  for (let y = 0; y < last; y += 1) {
    for (let x = 0; x < last; x += 1) {
      horizontal += (pixel(frame, x + 1, y) - pixel(frame, x, y)) ** 2;
      vertical += (pixel(frame, x, y + 1) - pixel(frame, x, y)) ** 2;
    }
  }
  return { horizontal, vertical };
}

function autocorrelation(frame: EdgeWarpFrame, dx: number, dy: number): number {
  const period = frame.size - 1;
  let mean = 0;
  for (let y = 0; y < period; y += 1) {
    for (let x = 0; x < period; x += 1) mean += pixel(frame, x, y);
  }
  mean /= period * period;
  let covariance = 0;
  let variance = 0;
  for (let y = 0; y < period; y += 1) {
    for (let x = 0; x < period; x += 1) {
      const centered = pixel(frame, x, y) - mean;
      covariance += centered * (pixel(frame, (x + dx) % period, (y + dy) % period) - mean);
      variance += centered * centered;
    }
  }
  return covariance / variance;
}

function fillCell(
  pixels: Uint8Array,
  size: number,
  cellX: number,
  cellY: number,
  cellSize: number,
  value: number
): void {
  const inset = Math.max(2, Math.floor(cellSize / 6));
  for (let y = inset; y < cellSize - inset; y += 1) {
    for (let x = inset; x < cellSize - inset; x += 1) {
      pixels[(cellY * cellSize + y) * size + cellX * cellSize + x] = value;
    }
  }
}

function pixel(frame: EdgeWarpFrame, x: number, y: number): number {
  return frame.pixels[y * frame.size + x] ?? 0;
}

function average(values: readonly number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}
