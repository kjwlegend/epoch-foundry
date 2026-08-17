import type { TileBImageData } from "./world-surface-tile-b-types";

export interface NeutralB2FrequencyGains {
  readonly micro: number;
  readonly meso: number;
  readonly macro: number;
  readonly broad: number;
}

export interface NeutralB2ChromaAffine {
  readonly cb: { readonly slope: number; readonly intercept: number };
  readonly cr: { readonly slope: number; readonly intercept: number };
}

/**
 * Rebalances the generated loam's own luminance bands without borrowing any
 * spatial pattern from Tile-A. Tile-A is used later only for scalar colour and
 * contrast targets; the authored arrangement remains independent.
 */
export function rebalanceNeutralB2Frequency(
  source: TileBImageData,
  gains: NeutralB2FrequencyGains
): Uint8Array {
  validateGains(gains);
  const luminance = decodeLuminance(source);
  const blur2 = wrappedBoxBlur(luminance, source.width, source.height, 2);
  const blur12 = wrappedBoxBlur(luminance, source.width, source.height, 12);
  const blur48 = wrappedBoxBlur(luminance, source.width, source.height, 48);
  const mean =
    luminance.reduce((total, value) => total + value, 0) / luminance.length;
  const rgb = new Uint8Array(source.width * source.height * 3);

  for (let pixel = 0; pixel < luminance.length; pixel += 1) {
    const sourceLuminance = luminance[pixel] ?? mean;
    const micro = sourceLuminance - (blur2[pixel] ?? mean);
    const meso = (blur2[pixel] ?? mean) - (blur12[pixel] ?? mean);
    const macro = (blur12[pixel] ?? mean) - (blur48[pixel] ?? mean);
    const broad = (blur48[pixel] ?? mean) - mean;
    const targetLuminance =
      mean +
      micro * gains.micro +
      meso * gains.meso +
      macro * gains.macro +
      broad * gains.broad;
    const shift = targetLuminance - sourceLuminance;
    for (let channel = 0; channel < 3; channel += 1) {
      const sourceValue = source.rgba[pixel * 4 + channel] ?? 0;
      rgb[pixel * 3 + channel] = clampByte(sourceValue + shift);
    }
  }
  return rgb;
}

/**
 * Matches chroma statistics at the 224px logical-tile scale while preserving
 * the source luminance field. This prevents an A/B assignment caused by one
 * tile becoming uniformly brown after 4x downsampling.
 */
export function matchNeutralB2LogicalChromaMoments(
  target: TileBImageData,
  source: TileBImageData,
  downsampleFactor = 4
): { readonly rgb: Uint8Array; readonly affine: NeutralB2ChromaAffine } {
  if (target.width !== source.width || target.height !== source.height) {
    throw new Error("Neutral B2 chroma inputs must have matching dimensions");
  }
  if (
    !Number.isInteger(downsampleFactor) ||
    downsampleFactor < 1 ||
    target.width % downsampleFactor !== 0 ||
    target.height % downsampleFactor !== 0
  ) {
    throw new Error("Neutral B2 chroma downsample factor must divide the image");
  }
  const targetMoments = logicalChromaMoments(target, downsampleFactor);
  const sourceMoments = logicalChromaMoments(source, downsampleFactor);
  const affine: NeutralB2ChromaAffine = {
    cb: momentAffine(targetMoments.cb, sourceMoments.cb),
    cr: momentAffine(targetMoments.cr, sourceMoments.cr)
  };
  const rgb = new Uint8Array(source.width * source.height * 3);
  for (let pixel = 0; pixel < source.width * source.height; pixel += 1) {
    const offset = pixel * 4;
    const red = source.rgba[offset] ?? 0;
    const green = source.rgba[offset + 1] ?? 0;
    const blue = source.rgba[offset + 2] ?? 0;
    const y = red * 0.299 + green * 0.587 + blue * 0.114;
    const cb = -0.168736 * red - 0.331264 * green + 0.5 * blue;
    const cr = 0.5 * red - 0.418688 * green - 0.081312 * blue;
    const adjustedCb = cb * affine.cb.slope + affine.cb.intercept;
    const adjustedCr = cr * affine.cr.slope + affine.cr.intercept;
    rgb[pixel * 3] = clampByte(y + 1.402 * adjustedCr);
    rgb[pixel * 3 + 1] = clampByte(
      y - 0.344136 * adjustedCb - 0.714136 * adjustedCr
    );
    rgb[pixel * 3 + 2] = clampByte(y + 1.772 * adjustedCb);
  }
  return { rgb, affine };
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

function logicalChromaMoments(
  image: TileBImageData,
  factor: number
): {
  readonly cb: { readonly mean: number; readonly standardDeviation: number };
  readonly cr: { readonly mean: number; readonly standardDeviation: number };
} {
  const cbValues: number[] = [];
  const crValues: number[] = [];
  for (let y = 0; y < image.height; y += factor) {
    for (let x = 0; x < image.width; x += factor) {
      const totals = [0, 0, 0];
      for (let sampleY = 0; sampleY < factor; sampleY += 1) {
        for (let sampleX = 0; sampleX < factor; sampleX += 1) {
          const offset = ((y + sampleY) * image.width + x + sampleX) * 4;
          totals[0] = (totals[0] ?? 0) + (image.rgba[offset] ?? 0);
          totals[1] = (totals[1] ?? 0) + (image.rgba[offset + 1] ?? 0);
          totals[2] = (totals[2] ?? 0) + (image.rgba[offset + 2] ?? 0);
        }
      }
      const count = factor * factor;
      const red = (totals[0] ?? 0) / count;
      const green = (totals[1] ?? 0) / count;
      const blue = (totals[2] ?? 0) / count;
      cbValues.push(-0.168736 * red - 0.331264 * green + 0.5 * blue);
      crValues.push(0.5 * red - 0.418688 * green - 0.081312 * blue);
    }
  }
  return { cb: moments(cbValues), cr: moments(crValues) };
}

function momentAffine(
  target: { readonly mean: number; readonly standardDeviation: number },
  source: { readonly mean: number; readonly standardDeviation: number }
): { readonly slope: number; readonly intercept: number } {
  if (source.standardDeviation <= 0) {
    throw new Error("Neutral B2 source chroma variance must be positive");
  }
  const slope = target.standardDeviation / source.standardDeviation;
  return { slope, intercept: target.mean - source.mean * slope };
}

function moments(values: readonly number[]): {
  readonly mean: number;
  readonly standardDeviation: number;
} {
  const mean = values.reduce((total, value) => total + value, 0) / values.length;
  const variance =
    values.reduce((total, value) => total + (value - mean) ** 2, 0) /
    values.length;
  return { mean, standardDeviation: Math.sqrt(Math.max(0, variance)) };
}

function wrappedBoxBlur(
  values: Float64Array,
  width: number,
  height: number,
  radius: number
): Float64Array {
  const size = radius * 2 + 1;
  const horizontal = new Float64Array(values.length);
  for (let y = 0; y < height; y += 1) {
    let total = 0;
    for (let offset = -radius; offset <= radius; offset += 1) {
      total += values[y * width + modulo(offset, width)] ?? 0;
    }
    for (let x = 0; x < width; x += 1) {
      horizontal[y * width + x] = total / size;
      total -= values[y * width + modulo(x - radius, width)] ?? 0;
      total += values[y * width + modulo(x + radius + 1, width)] ?? 0;
    }
  }
  const output = new Float64Array(values.length);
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

function validateGains(gains: NeutralB2FrequencyGains): void {
  for (const [id, gain] of Object.entries(gains)) {
    if (!Number.isFinite(gain) || gain < 0 || gain > 4) {
      throw new Error(`Neutral B2 ${id} gain must be in 0..4`);
    }
  }
}

function modulo(value: number, period: number): number {
  return ((value % period) + period) % period;
}

function clampByte(value: number): number {
  return Math.round(Math.max(0, Math.min(255, value)));
}
