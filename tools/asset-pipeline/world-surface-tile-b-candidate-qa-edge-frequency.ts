import type { TileBImageData } from "./world-surface-tile-b-types";

interface FrequencyDistribution {
  readonly mean: number;
  readonly p95: number;
}

interface EdgeFrequencyBand {
  readonly id: "blend-outer" | "blend-middle" | "blend-inner" | "authored-center";
  readonly minimumEdgeDistance: number;
  readonly maximumEdgeDistance: number;
  readonly sampleCount: number;
  readonly gradient: FrequencyDistribution;
  readonly microResidual: FrequencyDistribution;
  readonly mesoResidual: FrequencyDistribution;
}

interface EdgeFrequencyRatios {
  readonly id: EdgeFrequencyBand["id"];
  readonly gradient: number;
  readonly microResidual: number;
  readonly mesoResidual: number;
}

const RATIO_LIMITS = {
  absoluteRatioToCenter: [0.55, 1.45],
  ratioToReferenceBaseline: [0.85, 1.18]
} as const;

/**
 * Detects the rectangular low-detail frame which can be hidden by mean-luma
 * checks. Measurements are grouped by distance from the nearest image edge and
 * compared with the fully-authored center and with Tile-A's own edge-distance
 * baseline. That baseline matters because periodization already softens the
 * outer source band; the gate rejects any *additional* low-detail frame rather
 * than falsely rejecting an unchanged source edge. The one-pixel exact edge
 * lock is excluded because its negligible area is intentionally inherited.
 */
export function summarizeTileBEdgeFrequencyContinuity(
  reference: TileBImageData,
  image: TileBImageData,
  edgeLockPixels: number,
  fullSynthesisInsetPixels: number
): {
  readonly bands: readonly EdgeFrequencyBand[];
  readonly ratiosToAuthoredCenter: readonly EdgeFrequencyRatios[];
  readonly referenceBands: readonly EdgeFrequencyBand[];
  readonly referenceRatiosToReferenceCenter: readonly EdgeFrequencyRatios[];
  readonly ratiosToReferenceBaseline: readonly (EdgeFrequencyRatios & {
    readonly passed: boolean;
  })[];
  readonly limits: typeof RATIO_LIMITS;
  readonly passed: boolean;
} {
  if (reference.width !== image.width || reference.height !== image.height) {
    throw new Error("Tile-B edge-frequency reference dimensions must match");
  }
  const bands = measureBands(image, edgeLockPixels, fullSynthesisInsetPixels);
  const referenceBands = measureBands(
    reference,
    edgeLockPixels,
    fullSynthesisInsetPixels
  );
  const ratiosToAuthoredCenter = ratiosToCenter(bands);
  const referenceRatiosToReferenceCenter = ratiosToCenter(referenceBands);
  const ratiosToReferenceBaseline = ratiosToAuthoredCenter.map((output) => {
    const baseline = referenceRatiosToReferenceCenter.find(
      (candidate) => candidate.id === output.id
    );
    if (!baseline) throw new Error(`Missing reference band ${output.id}`);
    const normalized = {
      id: output.id,
      gradient: ratio(output.gradient, baseline.gradient),
      microResidual: ratio(output.microResidual, baseline.microResidual),
      mesoResidual: ratio(output.mesoResidual, baseline.mesoResidual)
    };
    return {
      ...normalized,
      passed:
        absoluteRatiosPass(output) &&
        between(
          normalized.gradient,
          RATIO_LIMITS.ratioToReferenceBaseline
        ) &&
        between(
          normalized.microResidual,
          RATIO_LIMITS.ratioToReferenceBaseline
        ) &&
        between(
          normalized.mesoResidual,
          RATIO_LIMITS.ratioToReferenceBaseline
        )
    };
  });
  return {
    bands,
    ratiosToAuthoredCenter,
    referenceBands,
    referenceRatiosToReferenceCenter,
    ratiosToReferenceBaseline,
    limits: RATIO_LIMITS,
    passed: ratiosToReferenceBaseline.every((entry) => entry.passed)
  };
}

function measureBands(
  image: TileBImageData,
  edgeLockPixels: number,
  fullSynthesisInsetPixels: number
): readonly EdgeFrequencyBand[] {
  const transitionWidth = fullSynthesisInsetPixels - edgeLockPixels;
  const first = edgeLockPixels + Math.ceil(transitionWidth / 3);
  const second = edgeLockPixels + Math.ceil((transitionWidth * 2) / 3);
  const maximumDistance = Math.floor(Math.min(image.width, image.height) / 2);
  const definitions = [
    {
      id: "blend-outer" as const,
      minimum: edgeLockPixels + 1,
      maximum: first
    },
    {
      id: "blend-middle" as const,
      minimum: first + 1,
      maximum: second
    },
    {
      id: "blend-inner" as const,
      minimum: second + 1,
      maximum: fullSynthesisInsetPixels - 1
    },
    {
      id: "authored-center" as const,
      minimum: fullSynthesisInsetPixels,
      maximum: maximumDistance
    }
  ];
  const luminance = decodeLuminance(image);
  const accumulators = definitions.map((definition) => ({
    ...definition,
    gradient: [] as number[],
    microResidual: [] as number[],
    mesoResidual: [] as number[]
  }));

  for (let y = 4; y + 4 < image.height; y += 1) {
    for (let x = 4; x + 4 < image.width; x += 1) {
      const distance = Math.min(
        x,
        y,
        image.width - 1 - x,
        image.height - 1 - y
      );
      const accumulator = accumulators.find(
        (candidate) =>
          distance >= candidate.minimum && distance <= candidate.maximum
      );
      if (!accumulator) continue;
      const center = at(luminance, image.width, x, y);
      const dx = at(luminance, image.width, x + 1, y) - center;
      const dy = at(luminance, image.width, x, y + 1) - center;
      accumulator.gradient.push(Math.hypot(dx, dy));
      accumulator.microResidual.push(
        Math.abs(center - crossMean(luminance, image.width, x, y, 1))
      );
      accumulator.mesoResidual.push(
        Math.abs(center - crossMean(luminance, image.width, x, y, 4))
      );
    }
  }

  return accumulators.map(
    (accumulator) => ({
      id: accumulator.id,
      minimumEdgeDistance: accumulator.minimum,
      maximumEdgeDistance: accumulator.maximum,
      sampleCount: accumulator.gradient.length,
      gradient: distribution(accumulator.gradient),
      microResidual: distribution(accumulator.microResidual),
      mesoResidual: distribution(accumulator.mesoResidual)
    })
  );
}

function ratiosToCenter(
  bands: readonly EdgeFrequencyBand[]
): readonly EdgeFrequencyRatios[] {
  const authoredCenter = bands.find((band) => band.id === "authored-center");
  if (!authoredCenter || authoredCenter.sampleCount === 0) {
    throw new Error("Tile-B edge-frequency QA requires an authored center band");
  }
  return bands
    .filter((band) => band.id !== "authored-center")
    .map((band) => ({
      id: band.id,
      gradient: ratio(band.gradient.mean, authoredCenter.gradient.mean),
      microResidual: ratio(
          band.microResidual.mean,
          authoredCenter.microResidual.mean
      ),
      mesoResidual: ratio(
          band.mesoResidual.mean,
          authoredCenter.mesoResidual.mean
      )
    }));
}

function absoluteRatiosPass(ratios: EdgeFrequencyRatios): boolean {
  return (
    between(ratios.gradient, RATIO_LIMITS.absoluteRatioToCenter) &&
    between(ratios.microResidual, RATIO_LIMITS.absoluteRatioToCenter) &&
    between(ratios.mesoResidual, RATIO_LIMITS.absoluteRatioToCenter)
  );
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

function crossMean(
  values: Float64Array,
  width: number,
  x: number,
  y: number,
  radius: number
): number {
  return (
    at(values, width, x - radius, y) +
    at(values, width, x + radius, y) +
    at(values, width, x, y - radius) +
    at(values, width, x, y + radius)
  ) / 4;
}

function at(values: Float64Array, width: number, x: number, y: number): number {
  return values[y * width + x] ?? 0;
}

function distribution(values: number[]): FrequencyDistribution {
  if (values.length === 0) return { mean: 0, p95: 0 };
  values.sort((first, second) => first - second);
  const percentileIndex = Math.min(
    values.length - 1,
    Math.ceil(values.length * 0.95) - 1
  );
  return {
    mean: round(values.reduce((total, value) => total + value, 0) / values.length),
    p95: round(values[percentileIndex] ?? 0)
  };
}

function ratio(numerator: number, denominator: number): number {
  return round(denominator === 0 ? 0 : numerator / denominator);
}

function between(value: number, limits: readonly [number, number]): boolean {
  return value >= limits[0] && value <= limits[1];
}

function round(value: number): number {
  return Number(value.toFixed(6));
}
