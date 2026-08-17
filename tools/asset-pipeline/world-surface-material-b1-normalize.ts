import type { TileBImageData } from "./world-surface-tile-b-types";

export interface ChannelAffine {
  readonly slope: number;
  readonly intercept: number;
}

export function matchMaterialB1ChannelMoments(
  target: TileBImageData,
  source: TileBImageData
): { readonly rgb: Uint8Array; readonly affine: readonly ChannelAffine[] } {
  assertMatchingSize(target, source);
  const targetMoments = channelMoments(target);
  const sourceMoments = channelMoments(source);
  const affine = [0, 1, 2].map((channel) => {
    const targetChannel = requiredMoment(targetMoments, channel);
    const sourceChannel = requiredMoment(sourceMoments, channel);
    const slope = targetChannel.standardDeviation / sourceChannel.standardDeviation;
    return {
      slope,
      intercept: targetChannel.mean - sourceChannel.mean * slope
    };
  });
  return { rgb: applyAffine(source, affine), affine };
}

export function adjustMaterialB1Contrast(
  target: TileBImageData,
  source: TileBImageData,
  slope: number
): { readonly rgb: Uint8Array; readonly affine: readonly ChannelAffine[] } {
  assertMatchingSize(target, source);
  const targetMoments = channelMoments(target);
  const affine = [0, 1, 2].map((channel) => ({
    slope,
    intercept: requiredMoment(targetMoments, channel).mean * (1 - slope)
  }));
  return { rgb: applyAffine(source, affine), affine };
}

export function flattenMaterialB1BroadLuminance(
  source: TileBImageData,
  radius: number,
  strength: number
): Uint8Array {
  if (!Number.isInteger(radius) || radius < 1) {
    throw new Error("Material B1 broad-flatten radius must be a positive integer");
  }
  if (!Number.isFinite(strength) || strength < 0 || strength > 1) {
    throw new Error("Material B1 broad-flatten strength must be in 0..1");
  }
  const pixelCount = source.width * source.height;
  const luminance = new Float64Array(pixelCount);
  let luminanceTotal = 0;
  for (let pixel = 0; pixel < pixelCount; pixel += 1) {
    const offset = pixel * 4;
    const value =
      (source.rgba[offset] ?? 0) * 0.2126 +
      (source.rgba[offset + 1] ?? 0) * 0.7152 +
      (source.rgba[offset + 2] ?? 0) * 0.0722;
    luminance[pixel] = value;
    luminanceTotal += value;
  }
  const broad = wrappedBoxBlur(luminance, source.width, source.height, radius);
  const mean = luminanceTotal / pixelCount;
  const rgb = new Uint8Array(pixelCount * 3);
  for (let pixel = 0; pixel < pixelCount; pixel += 1) {
    const adjustment = (mean - (broad[pixel] ?? mean)) * strength;
    for (let channel = 0; channel < 3; channel += 1) {
      rgb[pixel * 3 + channel] = Math.round(
        Math.max(
          0,
          Math.min(255, (source.rgba[pixel * 4 + channel] ?? 0) + adjustment)
        )
      );
    }
  }
  return rgb;
}

function wrappedBoxBlur(
  values: Float64Array,
  width: number,
  height: number,
  radius: number
): Float64Array {
  const diameter = radius * 2 + 1;
  const horizontal = new Float64Array(values.length);
  for (let y = 0; y < height; y += 1) {
    let sum = 0;
    for (let offset = -radius; offset <= radius; offset += 1) {
      sum += values[y * width + modulo(offset, width)] ?? 0;
    }
    for (let x = 0; x < width; x += 1) {
      horizontal[y * width + x] = sum / diameter;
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
      output[y * width + x] = sum / diameter;
      sum -= horizontal[modulo(y - radius, height) * width + x] ?? 0;
      sum += horizontal[modulo(y + radius + 1, height) * width + x] ?? 0;
    }
  }
  return output;
}

function modulo(value: number, divisor: number): number {
  return ((value % divisor) + divisor) % divisor;
}

function applyAffine(
  source: TileBImageData,
  affine: readonly ChannelAffine[]
): Uint8Array {
  const rgb = new Uint8Array(source.width * source.height * 3);
  for (let pixel = 0; pixel < source.width * source.height; pixel += 1) {
    for (let channel = 0; channel < 3; channel += 1) {
      const transform = affine[channel];
      if (!transform) throw new Error("Missing channel affine transform");
      const value = source.rgba[pixel * 4 + channel] ?? 0;
      rgb[pixel * 3 + channel] = Math.round(
        Math.max(0, Math.min(255, value * transform.slope + transform.intercept))
      );
    }
  }
  return rgb;
}

function channelMoments(image: TileBImageData): readonly {
  readonly mean: number;
  readonly standardDeviation: number;
}[] {
  const totals = [0, 0, 0];
  const squares = [0, 0, 0];
  const count = image.width * image.height;
  for (let pixel = 0; pixel < count; pixel += 1) {
    for (let channel = 0; channel < 3; channel += 1) {
      const value = image.rgba[pixel * 4 + channel] ?? 0;
      totals[channel] = (totals[channel] ?? 0) + value;
      squares[channel] = (squares[channel] ?? 0) + value * value;
    }
  }
  return [0, 1, 2].map((channel) => {
    const mean = (totals[channel] ?? 0) / count;
    const variance = (squares[channel] ?? 0) / count - mean * mean;
    return { mean, standardDeviation: Math.sqrt(Math.max(variance, 0)) };
  });
}

function assertMatchingSize(first: TileBImageData, second: TileBImageData): void {
  if (first.width !== second.width || first.height !== second.height) {
    throw new Error("Material B1 moment inputs must have matching dimensions");
  }
}

function requiredMoment<T>(values: readonly T[], index: number): T {
  const value = values[index];
  if (!value) throw new Error(`Missing channel moment ${index}`);
  return value;
}
