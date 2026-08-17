import type { R7RgbImage } from "./world-surface-r7-corner-model";

export function r7Luminance(image: R7RgbImage, x: number, y: number): number {
  const offset = (y * image.width + x) * 3;
  return (
    (image.rgb[offset] ?? 0) * 0.2126 +
    (image.rgb[offset + 1] ?? 0) * 0.7152 +
    (image.rgb[offset + 2] ?? 0) * 0.0722
  );
}

export function r7ChromaDelta(
  image: R7RgbImage,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  const first = (y1 * image.width + x1) * 3;
  const second = (y2 * image.width + x2) * 3;
  const rg = Math.abs(
    ((image.rgb[first] ?? 0) - (image.rgb[first + 1] ?? 0)) -
      ((image.rgb[second] ?? 0) - (image.rgb[second + 1] ?? 0))
  );
  const gb = Math.abs(
    ((image.rgb[first + 1] ?? 0) - (image.rgb[first + 2] ?? 0)) -
      ((image.rgb[second + 1] ?? 0) - (image.rgb[second + 2] ?? 0))
  );
  return (rg + gb) / 2;
}

export function r7OffsetEnergy(
  image: R7RgbImage,
  x: number,
  y: number,
  offset: number
): number {
  const center = r7Luminance(image, x, y);
  const sampleX = x + offset < image.width ? x + offset : Math.max(0, x - offset);
  const sampleY = y + offset < image.height ? y + offset : Math.max(0, y - offset);
  return (
    Math.abs(center - r7Luminance(image, sampleX, y)) +
    Math.abs(center - r7Luminance(image, x, sampleY))
  ) / 2;
}

export function r7Mean(values: readonly number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length);
}

export function r7Variance(values: readonly number[]): number {
  const average = r7Mean(values);
  return r7Mean(values.map((value) => (value - average) ** 2));
}

export function r7Percentile(values: readonly number[], quantile: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor((sorted.length - 1) * quantile))] ?? 0;
}

export function r7Ratio(value: number, reference: number): number {
  return reference === 0
    ? value === 0
      ? 1
      : Number.POSITIVE_INFINITY
    : value / reference;
}

export function r7Within(value: number, minimum: number, maximum: number): boolean {
  return value >= minimum && value <= maximum;
}

export function r7Round6(value: number): number {
  return Number(value.toFixed(6));
}
