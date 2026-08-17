export interface RuntimeStatistics {
  readonly samples: number;
  readonly p50Ms: number;
  readonly p95Ms: number;
  readonly maxMs: number;
}

export function runtimeStatistics(
  values: readonly number[]
): RuntimeStatistics {
  if (values.length === 0) {
    throw new Error("Runtime benchmark produced no samples");
  }
  const sorted = [...values].sort((a, b) => a - b);
  return {
    samples: sorted.length,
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
