export interface DurationStatistics {
  readonly samples: number;
  readonly averageMs: number;
  readonly p50Ms: number;
  readonly p95Ms: number;
  readonly maxMs: number;
}

export function durationStatistics(
  values: readonly number[]
): DurationStatistics {
  if (values.length === 0) {
    throw new Error("At least one duration sample is required");
  }
  const sorted = [...values].sort((a, b) => a - b);
  return {
    samples: sorted.length,
    averageMs: round(
      sorted.reduce((total, value) => total + value, 0) /
        sorted.length
    ),
    p50Ms: round(percentile(sorted, 0.5)),
    p95Ms: round(percentile(sorted, 0.95)),
    maxMs: round(sorted[sorted.length - 1] ?? 0)
  };
}

export function round(value: number): number {
  return Math.round(value * 100) / 100;
}

function percentile(
  sorted: readonly number[],
  quantile: number
): number {
  const index = Math.max(
    0,
    Math.ceil(sorted.length * quantile) - 1
  );
  return sorted[index] ?? 0;
}
