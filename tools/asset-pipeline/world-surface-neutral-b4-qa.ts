import type { TileBImageData } from "./world-surface-tile-b-types";

export interface NeutralB4StationarityReport {
  readonly luminanceMean: number;
  readonly luminanceStandardDeviation: number;
  readonly broadRms: number;
  readonly broadRmsFraction: number;
  readonly blockMeanRange: number;
  readonly blockMeanStandardDeviation: number;
  readonly axisGradientEnergyRatioXToY: number;
  readonly limits: {
    readonly broadRmsFractionMaximum: number;
    readonly blockMeanRangeMaximum: number;
    readonly axisGradientEnergyRatioXToY: readonly [number, number];
  };
  readonly passed: boolean;
}

export function measureNeutralB4Stationarity(
  image: TileBImageData
): NeutralB4StationarityReport {
  const luminance = decodeLuminance(image);
  const mean = average(luminance);
  const standardDeviation = rmsFromMean(luminance, mean);
  const broad = wrappedGaussianApproximation(
    luminance,
    image.width,
    image.height,
    Math.max(2, Math.round(image.width / 16)),
    3
  );
  const broadRms = rmsFromMean(broad, average(broad));
  const blockMeans = measureBlockMeans(luminance, image.width, image.height, 8);
  const blockMean = average(blockMeans);
  const blockMeanRange = Math.max(...blockMeans) - Math.min(...blockMeans);
  let xEnergy = 0;
  let yEnergy = 0;
  for (let y = 0; y < image.height; y += 1) {
    for (let x = 0; x < image.width; x += 1) {
      const offset = y * image.width + x;
      const center = luminance[offset] ?? 0;
      const dx =
        (luminance[y * image.width + modulo(x + 1, image.width)] ?? 0) -
        center;
      const dy =
        (luminance[modulo(y + 1, image.height) * image.width + x] ?? 0) -
        center;
      xEnergy += dx * dx;
      yEnergy += dy * dy;
    }
  }
  const broadRmsFraction = standardDeviation === 0 ? 0 : broadRms / standardDeviation;
  const axisGradientEnergyRatioXToY = yEnergy === 0 ? 0 : xEnergy / yEnergy;
  const limits = {
    broadRmsFractionMaximum: 0.12,
    blockMeanRangeMaximum: 2.5,
    axisGradientEnergyRatioXToY: [0.85, 1.18] as const
  };
  return {
    luminanceMean: round(mean),
    luminanceStandardDeviation: round(standardDeviation),
    broadRms: round(broadRms),
    broadRmsFraction: round(broadRmsFraction),
    blockMeanRange: round(blockMeanRange),
    blockMeanStandardDeviation: round(rmsFromMean(blockMeans, blockMean)),
    axisGradientEnergyRatioXToY: round(axisGradientEnergyRatioXToY),
    limits,
    passed:
      broadRmsFraction <= limits.broadRmsFractionMaximum &&
      blockMeanRange <= limits.blockMeanRangeMaximum &&
      axisGradientEnergyRatioXToY >= limits.axisGradientEnergyRatioXToY[0] &&
      axisGradientEnergyRatioXToY <= limits.axisGradientEnergyRatioXToY[1]
  };
}

export function renderNeutralB4LowFrequencyDiagnostic(
  image: TileBImageData
): Uint8Array {
  const luminance = decodeLuminance(image);
  const broad = wrappedGaussianApproximation(
    luminance,
    image.width,
    image.height,
    Math.max(2, Math.round(image.width / 24)),
    3
  );
  const mean = average(broad);
  const standardDeviation = rmsFromMean(broad, mean);
  const output = new Uint8Array(image.width * image.height * 3);
  for (let index = 0; index < broad.length; index += 1) {
    const normalized = standardDeviation === 0 ? 0 : ((broad[index] ?? mean) - mean) / standardDeviation;
    const value = Math.round(Math.max(0, Math.min(255, 128 + normalized * 28)));
    output[index * 3] = value;
    output[index * 3 + 1] = value;
    output[index * 3 + 2] = value;
  }
  return output;
}

export function renderNeutralB4EdgeEnergy(image: TileBImageData): Uint8Array {
  const luminance = decodeLuminance(image);
  const output = new Uint8Array(image.width * image.height * 3);
  for (let y = 0; y < image.height; y += 1) {
    for (let x = 0; x < image.width; x += 1) {
      const offset = y * image.width + x;
      const center = luminance[offset] ?? 0;
      const dx =
        (luminance[y * image.width + modulo(x + 1, image.width)] ?? 0) -
        center;
      const dy =
        (luminance[modulo(y + 1, image.height) * image.width + x] ?? 0) -
        center;
      const energy = Math.min(255, Math.round(Math.hypot(dx, dy) * 14));
      output[offset * 3] = energy;
      output[offset * 3 + 1] = energy;
      output[offset * 3 + 2] = energy;
    }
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

function measureBlockMeans(
  values: Float64Array,
  width: number,
  height: number,
  divisions: number
): number[] {
  const means: number[] = [];
  for (let blockY = 0; blockY < divisions; blockY += 1) {
    const top = Math.floor((blockY * height) / divisions);
    const bottom = Math.floor(((blockY + 1) * height) / divisions);
    for (let blockX = 0; blockX < divisions; blockX += 1) {
      const left = Math.floor((blockX * width) / divisions);
      const right = Math.floor(((blockX + 1) * width) / divisions);
      let total = 0;
      let count = 0;
      for (let y = top; y < bottom; y += 1) {
        for (let x = left; x < right; x += 1) {
          total += values[y * width + x] ?? 0;
          count += 1;
        }
      }
      means.push(total / count);
    }
  }
  return means;
}

function wrappedGaussianApproximation(
  source: Float64Array,
  width: number,
  height: number,
  radius: number,
  passes: number
): Float64Array {
  let current = source;
  for (let pass = 0; pass < passes; pass += 1) {
    current = wrappedBoxBlur(current, width, height, radius);
  }
  return current;
}

function wrappedBoxBlur(
  source: Float64Array,
  width: number,
  height: number,
  radius: number
): Float64Array {
  const size = radius * 2 + 1;
  const horizontal = new Float64Array(source.length);
  for (let y = 0; y < height; y += 1) {
    let total = 0;
    for (let offset = -radius; offset <= radius; offset += 1) {
      total += source[y * width + modulo(offset, width)] ?? 0;
    }
    for (let x = 0; x < width; x += 1) {
      horizontal[y * width + x] = total / size;
      total -= source[y * width + modulo(x - radius, width)] ?? 0;
      total += source[y * width + modulo(x + radius + 1, width)] ?? 0;
    }
  }
  const output = new Float64Array(source.length);
  for (let x = 0; x < width; x += 1) {
    let total = 0;
    for (let offset = -radius; offset <= radius; offset += 1) {
      total += horizontal[modulo(offset, height) * width + x] ?? 0;
    }
    for (let y = 0; y < height; y += 1) {
      output[y * width + x] = total / size;
      total -= horizontal[modulo(y - radius, height) * width + x] ?? 0;
      total += horizontal[modulo(y + radius + 1, height) * width + x] ?? 0;
    }
  }
  return output;
}

function average(values: Float64Array | readonly number[]): number {
  let total = 0;
  for (const value of values) total += value;
  return total / values.length;
}

function rmsFromMean(values: Float64Array | readonly number[], mean: number): number {
  let total = 0;
  for (const value of values) total += (value - mean) ** 2;
  return Math.sqrt(total / values.length);
}

function modulo(value: number, period: number): number {
  return ((value % period) + period) % period;
}

function round(value: number): number {
  return Number(value.toFixed(6));
}
