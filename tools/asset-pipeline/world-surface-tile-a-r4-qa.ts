import type { TileBImageData } from "./world-surface-tile-b-types";

interface Distribution {
  readonly mean: number;
  readonly p95: number;
}

interface EdgeDistanceBand {
  readonly id: "edge-near" | "edge-middle" | "edge-inner" | "authored-center";
  readonly minimumEdgeDistance: number;
  readonly maximumEdgeDistance: number;
  readonly sampleCount: number;
  readonly gradient: Distribution;
  readonly micro: Distribution;
  readonly meso: Distribution;
  readonly macro: Distribution;
}

const CONTINUITY_LIMITS = {
  gradientRatioToCenter: [0.78, 1.22],
  frequencyRatioToCenter: [0.7, 1.4]
} as const;

export function measureTileAEdgeDistanceContinuity(image: TileBImageData): {
  readonly bands: readonly EdgeDistanceBand[];
  readonly ratiosToCenter: readonly {
    readonly id: Exclude<EdgeDistanceBand["id"], "authored-center">;
    readonly gradient: number;
    readonly micro: number;
    readonly meso: number;
    readonly macro: number;
    readonly passed: boolean;
  }[];
  readonly limits: typeof CONTINUITY_LIMITS;
  readonly passed: boolean;
} {
  const luminance = decodeLuminance(image);
  const blur2 = wrappedBoxBlur(luminance, image.width, image.height, 2);
  const blur12 = wrappedBoxBlur(luminance, image.width, image.height, 12);
  const blur48 = wrappedBoxBlur(luminance, image.width, image.height, 48);
  const definitions = [
    { id: "edge-near" as const, minimum: 0, maximum: 31 },
    { id: "edge-middle" as const, minimum: 32, maximum: 63 },
    { id: "edge-inner" as const, minimum: 64, maximum: 95 },
    {
      id: "authored-center" as const,
      minimum: 96,
      maximum: Math.floor(Math.min(image.width, image.height) / 2)
    }
  ];
  const values = definitions.map((definition) => ({
    ...definition,
    gradient: [] as number[],
    micro: [] as number[],
    meso: [] as number[],
    macro: [] as number[]
  }));
  for (let y = 0; y < image.height; y += 1) {
    for (let x = 0; x < image.width; x += 1) {
      const offset = y * image.width + x;
      const distance = Math.min(
        x,
        y,
        image.width - 1 - x,
        image.height - 1 - y
      );
      const accumulator = values.find(
        (candidate) =>
          distance >= candidate.minimum && distance <= candidate.maximum
      );
      if (!accumulator) continue;
      const dx =
        (luminance[y * image.width + ((x + 1) % image.width)] ?? 0) -
        (luminance[offset] ?? 0);
      const dy =
        (luminance[((y + 1) % image.height) * image.width + x] ?? 0) -
        (luminance[offset] ?? 0);
      accumulator.gradient.push(Math.hypot(dx, dy));
      accumulator.micro.push(
        Math.abs((luminance[offset] ?? 0) - (blur2[offset] ?? 0))
      );
      accumulator.meso.push(
        Math.abs((blur2[offset] ?? 0) - (blur12[offset] ?? 0))
      );
      accumulator.macro.push(
        Math.abs((blur12[offset] ?? 0) - (blur48[offset] ?? 0))
      );
    }
  }
  const bands: EdgeDistanceBand[] = values.map((value) => ({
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
  if (!center) throw new Error("Tile-A R4 continuity requires a center band");
  const ratiosToCenter = bands
    .filter((band) => band.id !== "authored-center")
    .map((band) => {
      const ratios = {
        id: band.id as Exclude<EdgeDistanceBand["id"], "authored-center">,
        gradient: ratio(band.gradient.mean, center.gradient.mean),
        micro: ratio(band.micro.mean, center.micro.mean),
        meso: ratio(band.meso.mean, center.meso.mean),
        macro: ratio(band.macro.mean, center.macro.mean)
      };
      return {
        ...ratios,
        passed:
          between(ratios.gradient, CONTINUITY_LIMITS.gradientRatioToCenter) &&
          between(ratios.micro, CONTINUITY_LIMITS.frequencyRatioToCenter) &&
          between(ratios.meso, CONTINUITY_LIMITS.frequencyRatioToCenter) &&
          between(ratios.macro, CONTINUITY_LIMITS.frequencyRatioToCenter)
      };
    });
  return {
    bands,
    ratiosToCenter,
    limits: CONTINUITY_LIMITS,
    passed: ratiosToCenter.every((entry) => entry.passed)
  };
}

export function measureTileASubperiodAutocorrelation(image: TileBImageData): {
  readonly correlations: Readonly<Record<string, number>>;
  readonly maximumAbsoluteCorrelation: number;
  readonly limit: number;
  readonly passed: boolean;
} {
  const luminance = decodeLuminance(image);
  const quarterX = Math.floor(image.width / 4);
  const quarterY = Math.floor(image.height / 4);
  const halfX = Math.floor(image.width / 2);
  const halfY = Math.floor(image.height / 2);
  const shifts = {
    quarterX: [quarterX, 0],
    quarterY: [0, quarterY],
    quarterDiagonal: [quarterX, quarterY],
    quarterAntiDiagonal: [quarterX, -quarterY],
    halfX: [halfX, 0],
    halfY: [0, halfY],
    halfDiagonal: [halfX, halfY],
    halfAntiDiagonal: [halfX, -halfY]
  } as const;
  const correlations = Object.fromEntries(
    Object.entries(shifts).map(([id, [dx, dy]]) => [
      id,
      wrappedCorrelation(luminance, image.width, image.height, dx, dy)
    ])
  );
  const maximumAbsoluteCorrelation = Math.max(
    ...Object.values(correlations).map(Math.abs)
  );
  const limit = 0.35;
  return {
    correlations,
    maximumAbsoluteCorrelation: round(maximumAbsoluteCorrelation),
    limit,
    passed: maximumAbsoluteCorrelation <= limit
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

function wrappedCorrelation(
  values: Float64Array,
  width: number,
  height: number,
  dx: number,
  dy: number
): number {
  const mean = values.reduce((total, value) => total + value, 0) / values.length;
  let covariance = 0;
  let variance = 0;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const first = (values[y * width + x] ?? 0) - mean;
      const second =
        (values[
          modulo(y + dy, height) * width + modulo(x + dx, width)
        ] ?? 0) - mean;
      covariance += first * second;
      variance += first * first;
    }
  }
  return round(variance === 0 ? 0 : covariance / variance);
}

function distribution(values: number[]): Distribution {
  values.sort((first, second) => first - second);
  const p95Index = Math.min(
    values.length - 1,
    Math.max(0, Math.ceil(values.length * 0.95) - 1)
  );
  return {
    mean: round(values.reduce((total, value) => total + value, 0) / values.length),
    p95: round(values[p95Index] ?? 0)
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
