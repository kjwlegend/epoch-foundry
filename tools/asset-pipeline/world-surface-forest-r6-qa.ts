import type { TileBImageData } from "./world-surface-tile-b-types";

export interface ForestR6LandmarkRisk {
  readonly diagnosticScale: {
    readonly blurRadiusLogicalPixels: number;
    readonly neutralValue: number;
    readonly fixedGain: number;
  };
  readonly coarseEnvelopeStandardDeviation: number;
  readonly coarseEnvelopeP95MinusP05: number;
  readonly blockMeanCoefficientOfVariation: number;
  readonly brightComponentCount: number;
  readonly largestBrightComponentArea: number;
  readonly largestBrightComponentSpan: number;
  readonly limits: {
    readonly coarseEnvelopeStandardDeviationMaximum: number;
    readonly coarseEnvelopeP95MinusP05Maximum: number;
    readonly blockMeanCoefficientOfVariationMaximum: number;
    readonly largestBrightComponentAreaMaximum: number;
    readonly largestBrightComponentSpanMaximum: number;
  };
  readonly passed: boolean;
}

export function measureForestR6LandmarkRisk(
  image: TileBImageData
): ForestR6LandmarkRisk {
  const luminance = decodeLuminance(image);
  const coarse = wrappedBoxBlur(luminance, image.width, image.height, 16);
  const coarseSorted = Array.from(coarse).sort((first, second) => first - second);
  const coarseMean = mean(coarse);
  const coarseEnvelopeStandardDeviation = Math.sqrt(
    coarse.reduce((sum, value) => sum + (value - coarseMean) ** 2, 0) /
      coarse.length
  );
  const coarseEnvelopeP95MinusP05 =
    percentile(coarseSorted, 0.95) - percentile(coarseSorted, 0.05);
  const blockMeans = measureBlockMeans(luminance, image.width, image.height, 16);
  const blockMean = mean(blockMeans);
  const blockStandardDeviation = Math.sqrt(
    blockMeans.reduce((sum, value) => sum + (value - blockMean) ** 2, 0) /
      blockMeans.length
  );
  const local = wrappedBoxBlur(luminance, image.width, image.height, 2);
  const bright = new Uint8Array(luminance.length);
  for (let index = 0; index < luminance.length; index += 1) {
    const contrast = (luminance[index] ?? 0) - (local[index] ?? 0);
    bright[index] = contrast >= 5.5 ? 1 : 0;
  }
  const components = measureToroidalComponents(bright, image.width, image.height);
  const limits = {
    coarseEnvelopeStandardDeviationMaximum: 0.5,
    coarseEnvelopeP95MinusP05Maximum: 1.5,
    blockMeanCoefficientOfVariationMaximum: 0.03,
    largestBrightComponentAreaMaximum: 12,
    largestBrightComponentSpanMaximum: 8
  } as const;
  const values = {
    coarseEnvelopeStandardDeviation: round(coarseEnvelopeStandardDeviation),
    coarseEnvelopeP95MinusP05: round(coarseEnvelopeP95MinusP05),
    blockMeanCoefficientOfVariation: round(
      blockMean === 0 ? 0 : blockStandardDeviation / blockMean
    ),
    brightComponentCount: components.length,
    largestBrightComponentArea: Math.max(
      0,
      ...components.map((component) => component.area)
    ),
    largestBrightComponentSpan: Math.max(
      0,
      ...components.map((component) => component.maximumSpan)
    )
  };
  return {
    diagnosticScale: {
      blurRadiusLogicalPixels: 16,
      neutralValue: 128,
      fixedGain: 12
    },
    ...values,
    limits,
    passed:
      values.coarseEnvelopeStandardDeviation <=
        limits.coarseEnvelopeStandardDeviationMaximum &&
      values.coarseEnvelopeP95MinusP05 <=
        limits.coarseEnvelopeP95MinusP05Maximum &&
      values.blockMeanCoefficientOfVariation <=
        limits.blockMeanCoefficientOfVariationMaximum &&
      values.largestBrightComponentArea <=
        limits.largestBrightComponentAreaMaximum &&
      values.largestBrightComponentSpan <=
        limits.largestBrightComponentSpanMaximum
  };
}

export function renderForestR6DensityDiagnostic(
  image: TileBImageData
): Uint8Array {
  const luminance = decodeLuminance(image);
  const coarse = wrappedBoxBlur(luminance, image.width, image.height, 16);
  const center = mean(coarse);
  const fixedGain = 12;
  const output = new Uint8Array(luminance.length * 3);
  for (let index = 0; index < coarse.length; index += 1) {
    const value = Math.max(
      0,
      Math.min(
        255,
        Math.round(128 + ((coarse[index] ?? center) - center) * fixedGain)
      )
    );
    output[index * 3] = value;
    output[index * 3 + 1] = value;
    output[index * 3 + 2] = value;
  }
  return output;
}

function measureBlockMeans(
  values: Float64Array,
  width: number,
  height: number,
  blockSize: number
): number[] {
  const output: number[] = [];
  for (let top = 0; top < height; top += blockSize) {
    for (let left = 0; left < width; left += blockSize) {
      let total = 0;
      let count = 0;
      for (let y = top; y < Math.min(height, top + blockSize); y += 1) {
        for (let x = left; x < Math.min(width, left + blockSize); x += 1) {
          total += values[y * width + x] ?? 0;
          count += 1;
        }
      }
      output.push(total / count);
    }
  }
  return output;
}

function measureToroidalComponents(
  mask: Uint8Array,
  width: number,
  height: number
): readonly { readonly area: number; readonly maximumSpan: number }[] {
  const visited = new Uint8Array(mask.length);
  const output: { area: number; maximumSpan: number }[] = [];
  for (let start = 0; start < mask.length; start += 1) {
    if (!mask[start] || visited[start]) continue;
    const queue = [start];
    visited[start] = 1;
    let area = 0;
    let minimumX = width;
    let maximumX = 0;
    let minimumY = height;
    let maximumY = 0;
    while (queue.length > 0) {
      const index = queue.pop();
      if (index === undefined) break;
      area += 1;
      const x = index % width;
      const y = Math.floor(index / width);
      minimumX = Math.min(minimumX, x);
      maximumX = Math.max(maximumX, x);
      minimumY = Math.min(minimumY, y);
      maximumY = Math.max(maximumY, y);
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1]
      ] as const) {
        const neighbor =
          modulo(y + dy, height) * width + modulo(x + dx, width);
        if (mask[neighbor] && !visited[neighbor]) {
          visited[neighbor] = 1;
          queue.push(neighbor);
        }
      }
    }
    const directSpanX = maximumX - minimumX + 1;
    const directSpanY = maximumY - minimumY + 1;
    output.push({
      area,
      maximumSpan: Math.max(
        Math.min(directSpanX, width - directSpanX + 2),
        Math.min(directSpanY, height - directSpanY + 2)
      )
    });
  }
  return output;
}

function decodeLuminance(image: TileBImageData): Float64Array {
  const output = new Float64Array(image.width * image.height);
  for (let pixel = 0; pixel < output.length; pixel += 1) {
    const offset = pixel * 4;
    output[pixel] =
      (image.rgba[offset] ?? 0) * 0.2126 +
      (image.rgba[offset + 1] ?? 0) * 0.7152 +
      (image.rgba[offset + 2] ?? 0) * 0.0722;
  }
  return output;
}

function wrappedBoxBlur(
  values: Float64Array,
  width: number,
  height: number,
  radius: number
): Float64Array {
  const horizontal = new Float64Array(values.length);
  const size = radius * 2 + 1;
  for (let y = 0; y < height; y += 1) {
    let sum = 0;
    for (let offset = -radius; offset <= radius; offset += 1) {
      sum += values[y * width + modulo(offset, width)] ?? 0;
    }
    for (let x = 0; x < width; x += 1) {
      horizontal[y * width + x] = sum / size;
      sum -= values[y * width + modulo(x - radius, width)] ?? 0;
      sum += values[y * width + modulo(x + radius + 1, width)] ?? 0;
    }
  }
  const output = new Float64Array(values.length);
  for (let x = 0; x < width; x += 1) {
    let sum = 0;
    for (let offset = -radius; offset <= radius; offset += 1) {
      sum += horizontal[modulo(offset, height) * width + x] ?? 0;
    }
    for (let y = 0; y < height; y += 1) {
      output[y * width + x] = sum / size;
      sum -= horizontal[modulo(y - radius, height) * width + x] ?? 0;
      sum += horizontal[modulo(y + radius + 1, height) * width + x] ?? 0;
    }
  }
  return output;
}

function percentile(sorted: readonly number[], fraction: number): number {
  const index = Math.min(
    sorted.length - 1,
    Math.max(0, Math.ceil(sorted.length * fraction) - 1)
  );
  return sorted[index] ?? 0;
}

function mean(values: ArrayLike<number>): number {
  let total = 0;
  for (let index = 0; index < values.length; index += 1) {
    total += values[index] ?? 0;
  }
  return total / values.length;
}

function modulo(value: number, period: number): number {
  return ((value % period) + period) % period;
}

function round(value: number): number {
  return Number(value.toFixed(6));
}
