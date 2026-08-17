import type { TileBImageData } from "./world-surface-tile-b-types";

export interface WorldSurfaceRiskMetrics {
  readonly luminance: {
    readonly p05: number;
    readonly p50: number;
    readonly p95: number;
    readonly p95MinusP05: number;
  };
  readonly localGradient: {
    readonly mean: number;
    readonly p95: number;
  };
  readonly orientation: {
    readonly bins: readonly number[];
    readonly dominantBinShare: number;
    readonly dominantAngleDegrees: number;
  };
  readonly strongBrightLocalPeakFraction: number;
  readonly moderateBrightRidgeFraction: number;
  readonly quietAreaFraction: number;
}

export function tileBImageFromRgb(
  width: number,
  height: number,
  rgb: Uint8Array
): TileBImageData {
  if (rgb.length !== width * height * 3) {
    throw new Error("World-surface QA RGB dimensions do not match bytes");
  }
  const rgba = new Uint8Array(width * height * 4);
  for (let pixel = 0; pixel < width * height; pixel += 1) {
    rgba[pixel * 4] = rgb[pixel * 3] ?? 0;
    rgba[pixel * 4 + 1] = rgb[pixel * 3 + 1] ?? 0;
    rgba[pixel * 4 + 2] = rgb[pixel * 3 + 2] ?? 0;
    rgba[pixel * 4 + 3] = 255;
  }
  return {
    width,
    height,
    rgba,
    colorSpace: "sRGB",
    sourceChannels: "srgba",
    sourceDepth: 8
  };
}

export function grayscaleRgb(rgb: Uint8Array): Uint8Array {
  const output = new Uint8Array(rgb.length);
  for (let offset = 0; offset < rgb.length; offset += 3) {
    const value = Math.round(
      (rgb[offset] ?? 0) * 0.2126 +
        (rgb[offset + 1] ?? 0) * 0.7152 +
        (rgb[offset + 2] ?? 0) * 0.0722
    );
    output[offset] = value;
    output[offset + 1] = value;
    output[offset + 2] = value;
  }
  return output;
}

export function measureWorldSurfaceRisk(
  image: TileBImageData
): WorldSurfaceRiskMetrics {
  const luminance = decodeLuminance(image);
  const sorted = Array.from(luminance).sort((first, second) => first - second);
  const p05 = percentile(sorted, 0.05);
  const p50 = percentile(sorted, 0.5);
  const p95 = percentile(sorted, 0.95);
  const localMean = boxBlur(luminance, image.width, image.height, 2);
  const gradients: number[] = [];
  const orientationBins = Array.from({ length: 12 }, () => 0);
  let strongBrightLocalPeaks = 0;
  let moderateBrightRidges = 0;
  let quietPixels = 0;
  let measuredPixels = 0;

  for (let y = 1; y + 1 < image.height; y += 1) {
    for (let x = 1; x + 1 < image.width; x += 1) {
      const offset = y * image.width + x;
      const center = luminance[offset] ?? 0;
      const gx =
        ((luminance[offset + 1] ?? 0) -
          (luminance[offset - 1] ?? 0)) /
        2;
      const gy =
        ((luminance[offset + image.width] ?? 0) -
          (luminance[offset - image.width] ?? 0)) /
        2;
      const gradient = Math.hypot(gx, gy);
      const localContrast = center - (localMean[offset] ?? 0);
      gradients.push(gradient);
      if (gradient > 1) {
        const angle = ((Math.atan2(gy, gx) + Math.PI) % Math.PI) / Math.PI;
        const bin = Math.min(11, Math.floor(angle * 12));
        orientationBins[bin] = (orientationBins[bin] ?? 0) + gradient;
      }
      if (localContrast > 18 && center > p50 + 20) {
        strongBrightLocalPeaks += 1;
      }
      if (localContrast > 8 && center > p50 + 10) {
        moderateBrightRidges += 1;
      }
      if (gradient < 6 && Math.abs(localContrast) < 4) {
        quietPixels += 1;
      }
      measuredPixels += 1;
    }
  }

  gradients.sort((first, second) => first - second);
  const orientationTotal = orientationBins.reduce(
    (total, value) => total + value,
    0
  );
  let dominantIndex = 0;
  for (let index = 1; index < orientationBins.length; index += 1) {
    if ((orientationBins[index] ?? 0) > (orientationBins[dominantIndex] ?? 0)) {
      dominantIndex = index;
    }
  }
  return {
    luminance: {
      p05: round(p05 / 255),
      p50: round(p50 / 255),
      p95: round(p95 / 255),
      p95MinusP05: round((p95 - p05) / 255)
    },
    localGradient: {
      mean: round(mean(gradients) / 255),
      p95: round(percentile(gradients, 0.95) / 255)
    },
    orientation: {
      bins: orientationBins.map((value) =>
        round(orientationTotal === 0 ? 0 : value / orientationTotal)
      ),
      dominantBinShare: round(
        orientationTotal === 0
          ? 0
          : (orientationBins[dominantIndex] ?? 0) / orientationTotal
      ),
      dominantAngleDegrees: round(((dominantIndex + 0.5) * 180) / 12)
    },
    strongBrightLocalPeakFraction: round(
      strongBrightLocalPeaks / measuredPixels
    ),
    moderateBrightRidgeFraction: round(
      moderateBrightRidges / measuredPixels
    ),
    quietAreaFraction: round(quietPixels / measuredPixels)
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

function boxBlur(
  values: Float64Array,
  width: number,
  height: number,
  radius: number
): Float64Array {
  const stride = width + 1;
  const integral = new Float64Array(stride * (height + 1));
  for (let y = 0; y < height; y += 1) {
    let row = 0;
    for (let x = 0; x < width; x += 1) {
      row += values[y * width + x] ?? 0;
      integral[(y + 1) * stride + x + 1] =
        (integral[y * stride + x + 1] ?? 0) + row;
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
        (integral[bottom * stride + right] ?? 0) -
        (integral[top * stride + right] ?? 0) -
        (integral[bottom * stride + left] ?? 0) +
        (integral[top * stride + left] ?? 0);
      output[y * width + x] = sum / ((right - left) * (bottom - top));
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

function mean(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0) / values.length;
}

function round(value: number): number {
  return Number(value.toFixed(6));
}
