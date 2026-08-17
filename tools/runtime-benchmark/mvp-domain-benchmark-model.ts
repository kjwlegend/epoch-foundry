export type MvpBenchmarkStatus =
  | "PASS"
  | "FAIL"
  | "INSUFFICIENT-EVIDENCE";

export interface MvpSampleStatistics {
  readonly sampleCount: number;
  readonly averageMs: number | null;
  readonly p50Ms: number | null;
  readonly p95Ms: number | null;
  readonly p99Ms: number | null;
  readonly maxMs: number | null;
}

export function summarizeMvpSamples(
  samples: readonly number[]
): MvpSampleStatistics {
  if (samples.length === 0) {
    return {
      sampleCount: 0,
      averageMs: null,
      p50Ms: null,
      p95Ms: null,
      p99Ms: null,
      maxMs: null
    };
  }
  const sorted = [...samples].sort((first, second) => first - second);
  const total = samples.reduce((sum, sample) => sum + sample, 0);
  return {
    sampleCount: samples.length,
    averageMs: total / samples.length,
    p50Ms: percentile(sorted, 0.5),
    p95Ms: percentile(sorted, 0.95),
    p99Ms: percentile(sorted, 0.99),
    maxMs: sorted[sorted.length - 1] ?? null
  };
}

export function percentile(
  sortedSamples: readonly number[],
  quantile: number
): number | null {
  if (sortedSamples.length === 0) return null;
  if (quantile < 0 || quantile > 1) {
    throw new Error("MVP benchmark percentile must be between 0 and 1");
  }
  const index = Math.min(
    sortedSamples.length - 1,
    Math.max(0, Math.ceil(quantile * sortedSamples.length) - 1)
  );
  return sortedSamples[index] ?? null;
}

export function finiteNonNegative(
  value: number | null
): boolean {
  return value !== null && Number.isFinite(value) && value >= 0;
}

export function measuredThresholdStatus(
  value: number | null,
  threshold: number,
  acceptanceReady: boolean
): MvpBenchmarkStatus {
  if (value === null || !Number.isFinite(value) || value < 0) {
    return "INSUFFICIENT-EVIDENCE";
  }
  if (value >= threshold) return "FAIL";
  return acceptanceReady ? "PASS" : "INSUFFICIENT-EVIDENCE";
}

export function sameJson(
  first: unknown,
  second: unknown
): boolean {
  return JSON.stringify(first) === JSON.stringify(second);
}
