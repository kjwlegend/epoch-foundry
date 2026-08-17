import type { TileBImageData } from "./world-surface-tile-b-types";

interface Distribution {
  readonly mean: number;
  readonly p95: number;
}

interface EdgeBand {
  readonly id: "edge-near" | "edge-middle" | "edge-inner" | "authored-center";
  readonly minimumEdgeDistance: number;
  readonly maximumEdgeDistance: number;
  readonly sampleCount: number;
  readonly gradient: Distribution;
  readonly micro: Distribution;
  readonly meso: Distribution;
  readonly macro: Distribution;
}

const LIMITS = {
  gradientRatioToCenter: [0.78, 1.22],
  frequencyRatioToCenter: [0.7, 1.4],
  excludedExactEdgePixels: 1
} as const;

/** Strict B2 gate: ratios are measured only against this Tile-B's center. */
export function measureTileB2EdgeDistanceContinuity(image: TileBImageData): {
  readonly bands: readonly EdgeBand[];
  readonly ratiosToCenter: readonly {
    readonly id: Exclude<EdgeBand["id"], "authored-center">;
    readonly gradient: number;
    readonly micro: number;
    readonly meso: number;
    readonly macro: number;
    readonly passed: boolean;
  }[];
  readonly limits: typeof LIMITS;
  readonly passed: boolean;
} {
  const luminance = decodeLuminance(image);
  const blur2 = wrappedBoxBlur(luminance, image.width, image.height, 2);
  const blur12 = wrappedBoxBlur(luminance, image.width, image.height, 12);
  const blur48 = wrappedBoxBlur(luminance, image.width, image.height, 48);
  const maximumDistance = Math.floor(Math.min(image.width, image.height) / 2);
  const definitions = [
    { id: "edge-near" as const, minimum: 1, maximum: 17 },
    { id: "edge-middle" as const, minimum: 18, maximum: 47 },
    { id: "edge-inner" as const, minimum: 48, maximum: 95 },
    { id: "authored-center" as const, minimum: 96, maximum: maximumDistance }
  ];
  const accumulators = definitions.map((definition) => ({
    ...definition,
    gradient: [] as number[],
    micro: [] as number[],
    meso: [] as number[],
    macro: [] as number[]
  }));
  for (let y = 0; y < image.height; y += 1) {
    for (let x = 0; x < image.width; x += 1) {
      const distance = Math.min(x, y, image.width - 1 - x, image.height - 1 - y);
      const accumulator = accumulators.find(
        (candidate) => distance >= candidate.minimum && distance <= candidate.maximum
      );
      if (!accumulator) continue;
      const offset = y * image.width + x;
      const dx =
        (luminance[y * image.width + ((x + 1) % image.width)] ?? 0) -
        (luminance[offset] ?? 0);
      const dy =
        (luminance[((y + 1) % image.height) * image.width + x] ?? 0) -
        (luminance[offset] ?? 0);
      accumulator.gradient.push(Math.hypot(dx, dy));
      accumulator.micro.push(Math.abs((luminance[offset] ?? 0) - (blur2[offset] ?? 0)));
      accumulator.meso.push(Math.abs((blur2[offset] ?? 0) - (blur12[offset] ?? 0)));
      accumulator.macro.push(Math.abs((blur12[offset] ?? 0) - (blur48[offset] ?? 0)));
    }
  }
  const bands: EdgeBand[] = accumulators.map((value) => ({
    id: value.id,
    minimumEdgeDistance: value.minimum,
    maximumEdgeDistance: value.maximum,
    sampleCount: value.gradient.length,
    gradient: distribution(value.gradient),
    micro: distribution(value.micro),
    meso: distribution(value.meso),
    macro: distribution(value.macro)
  }));
  const center = bands.find((band) => band.id === "authored-center");
  if (!center) throw new Error("Tile-B2 edge QA requires an authored center");
  const ratiosToCenter = bands
    .filter((band) => band.id !== "authored-center")
    .map((band) => {
      const ratios = {
        id: band.id as Exclude<EdgeBand["id"], "authored-center">,
        gradient: ratio(band.gradient.mean, center.gradient.mean),
        micro: ratio(band.micro.mean, center.micro.mean),
        meso: ratio(band.meso.mean, center.meso.mean),
        macro: ratio(band.macro.mean, center.macro.mean)
      };
      return {
        ...ratios,
        passed:
          between(ratios.gradient, LIMITS.gradientRatioToCenter) &&
          between(ratios.micro, LIMITS.frequencyRatioToCenter) &&
          between(ratios.meso, LIMITS.frequencyRatioToCenter) &&
          between(ratios.macro, LIMITS.frequencyRatioToCenter)
      };
    });
  return {
    bands,
    ratiosToCenter,
    limits: LIMITS,
    passed: ratiosToCenter.every((entry) => entry.passed)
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

function distribution(values: number[]): Distribution {
  values.sort((first, second) => first - second);
  const index = Math.min(values.length - 1, Math.max(0, Math.ceil(values.length * 0.95) - 1));
  return {
    mean: round(values.reduce((total, value) => total + value, 0) / values.length),
    p95: round(values[index] ?? 0)
  };
}

function ratio(numerator: number, denominator: number): number {
  return round(denominator === 0 ? 0 : numerator / denominator);
}

function between(value: number, limits: readonly [number, number]): boolean {
  return value >= limits[0] && value <= limits[1];
}

function modulo(value: number, period: number): number {
  return ((value % period) + period) % period;
}

function round(value: number): number {
  return Number(value.toFixed(6));
}
