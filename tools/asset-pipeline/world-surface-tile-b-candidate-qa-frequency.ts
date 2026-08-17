import type { TileBImageData } from "./world-surface-tile-b-types";

export interface TileBTextureProfile {
  readonly luminance: {
    readonly p05: number;
    readonly p50: number;
    readonly p95: number;
  };
  readonly localGradient: {
    readonly mean: number;
    readonly p95: number;
  };
  readonly frequencyEnergy: {
    readonly micro: number;
    readonly meso: number;
    readonly macro: number;
    readonly broad: number;
  };
}

export function measureTileBTextureProfile(
  image: TileBImageData
): TileBTextureProfile {
  const luminance = decodeLuminance(image);
  const sortedLuminance = Array.from(luminance).sort(
    (first, second) => first - second
  );
  const localGradient = measureGradient(luminance, image.width, image.height);
  const blur2 = boxBlur(luminance, image.width, image.height, 2);
  const blur12 = boxBlur(luminance, image.width, image.height, 12);
  const blur48 = boxBlur(luminance, image.width, image.height, 48);
  return {
    luminance: {
      p05: round(percentile(sortedLuminance, 0.05)),
      p50: round(percentile(sortedLuminance, 0.5)),
      p95: round(percentile(sortedLuminance, 0.95))
    },
    localGradient,
    frequencyEnergy: {
      micro: round(rootMeanSquareDifference(luminance, blur2)),
      meso: round(rootMeanSquareDifference(blur2, blur12)),
      macro: round(rootMeanSquareDifference(blur12, blur48)),
      broad: round(rootMeanSquareFromMean(blur48))
    }
  };
}

export function compareTileBTextureProfiles(
  tileA: TileBTextureProfile,
  tileB: TileBTextureProfile
): {
  readonly luminanceP05AbsoluteDelta: number;
  readonly luminanceP95AbsoluteDelta: number;
  readonly gradientMeanRatioBToA: number;
  readonly frequencyEnergyRatioBToA: TileBTextureProfile["frequencyEnergy"];
  readonly limits: object;
  readonly passed: boolean;
} {
  const energyRatio = {
    micro: ratio(tileB.frequencyEnergy.micro, tileA.frequencyEnergy.micro),
    meso: ratio(tileB.frequencyEnergy.meso, tileA.frequencyEnergy.meso),
    macro: ratio(tileB.frequencyEnergy.macro, tileA.frequencyEnergy.macro),
    broad: ratio(tileB.frequencyEnergy.broad, tileA.frequencyEnergy.broad)
  };
  const luminanceP05AbsoluteDelta = round(
    Math.abs(tileB.luminance.p05 - tileA.luminance.p05)
  );
  const luminanceP95AbsoluteDelta = round(
    Math.abs(tileB.luminance.p95 - tileA.luminance.p95)
  );
  const gradientMeanRatioBToA = ratio(
    tileB.localGradient.mean,
    tileA.localGradient.mean
  );
  const passed =
    luminanceP05AbsoluteDelta <= 5 &&
    luminanceP95AbsoluteDelta <= 5 &&
    between(gradientMeanRatioBToA, 0.7, 1.4) &&
    between(energyRatio.micro, 0.6, 1.5) &&
    between(energyRatio.meso, 0.6, 1.5) &&
    between(energyRatio.macro, 0.5, 1.6) &&
    between(energyRatio.broad, 0.5, 1.6);
  return {
    luminanceP05AbsoluteDelta,
    luminanceP95AbsoluteDelta,
    gradientMeanRatioBToA,
    frequencyEnergyRatioBToA: energyRatio,
    limits: {
      luminanceP05AbsoluteDeltaMaximum: 5,
      luminanceP95AbsoluteDeltaMaximum: 5,
      gradientMeanRatioBToA: [0.7, 1.4],
      frequencyEnergyRatioBToA: {
        micro: [0.6, 1.5],
        meso: [0.6, 1.5],
        macro: [0.5, 1.6],
        broad: [0.5, 1.6]
      }
    },
    passed
  };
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

function measureGradient(
  luminance: Float64Array,
  width: number,
  height: number
): { readonly mean: number; readonly p95: number } {
  const values: number[] = [];
  let total = 0;
  for (let y = 0; y + 1 < height; y += 1) {
    for (let x = 0; x + 1 < width; x += 1) {
      const offset = y * width + x;
      const center = luminance[offset] ?? 0;
      const dx = (luminance[offset + 1] ?? 0) - center;
      const dy = (luminance[offset + width] ?? 0) - center;
      const value = Math.hypot(dx, dy);
      values.push(value);
      total += value;
    }
  }
  values.sort((first, second) => first - second);
  return {
    mean: round(total / values.length),
    p95: round(percentile(values, 0.95))
  };
}

function boxBlur(
  values: Float64Array,
  width: number,
  height: number,
  radius: number
): Float64Array {
  const integralWidth = width + 1;
  const integral = new Float64Array(integralWidth * (height + 1));
  for (let y = 0; y < height; y += 1) {
    let rowTotal = 0;
    for (let x = 0; x < width; x += 1) {
      rowTotal += values[y * width + x] ?? 0;
      integral[(y + 1) * integralWidth + x + 1] =
        (integral[y * integralWidth + x + 1] ?? 0) + rowTotal;
    }
  }
  const output = new Float64Array(values.length);
  for (let y = 0; y < height; y += 1) {
    const top = Math.max(0, y - radius);
    const bottom = Math.min(height, y + radius + 1);
    for (let x = 0; x < width; x += 1) {
      const left = Math.max(0, x - radius);
      const right = Math.min(width, x + radius + 1);
      const sum =
        (integral[bottom * integralWidth + right] ?? 0) -
        (integral[top * integralWidth + right] ?? 0) -
        (integral[bottom * integralWidth + left] ?? 0) +
        (integral[top * integralWidth + left] ?? 0);
      output[y * width + x] = sum / ((right - left) * (bottom - top));
    }
  }
  return output;
}

function rootMeanSquareDifference(
  first: Float64Array,
  second: Float64Array
): number {
  let total = 0;
  for (let index = 0; index < first.length; index += 1) {
    const difference = (first[index] ?? 0) - (second[index] ?? 0);
    total += difference * difference;
  }
  return Math.sqrt(total / first.length);
}

function rootMeanSquareFromMean(values: Float64Array): number {
  const average = values.reduce((total, value) => total + value, 0) / values.length;
  let total = 0;
  for (const value of values) {
    const difference = value - average;
    total += difference * difference;
  }
  return Math.sqrt(total / values.length);
}

function percentile(sorted: readonly number[], fraction: number): number {
  const index = Math.min(
    sorted.length - 1,
    Math.max(0, Math.ceil(sorted.length * fraction) - 1)
  );
  return sorted[index] ?? 0;
}

function ratio(numerator: number, denominator: number): number {
  return round(denominator === 0 ? 0 : numerator / denominator);
}

function between(value: number, minimum: number, maximum: number): boolean {
  return value >= minimum && value <= maximum;
}

function round(value: number): number {
  return Number(value.toFixed(6));
}
