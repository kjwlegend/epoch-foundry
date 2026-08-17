import {
  beltPathTangent,
  sampleBeltPathBranch,
  type BeltPathBranch,
  type BeltPathPoint
} from "./belt-path-geometry";

const DEFAULT_ARC_STEPS = 24;

export interface BeltPathArcSample {
  readonly progress: number;
  readonly distance: number;
  readonly point: BeltPathPoint;
}

export interface BeltPathMetric {
  readonly branch: BeltPathBranch;
  readonly length: number;
  readonly samples: readonly BeltPathArcSample[];
}

/**
 * Builds a deterministic piecewise-linear arc-length approximation. The
 * metric is topology-owned and can be cached; render frames only sample it.
 */
export function createBeltPathMetric(
  branch: BeltPathBranch,
  steps = DEFAULT_ARC_STEPS
): BeltPathMetric {
  if (!Number.isInteger(steps) || steps < 2) {
    throw new Error("Belt path arc steps must be an integer of at least 2");
  }
  const samples: BeltPathArcSample[] = [];
  let distance = 0;
  let previous = sampleBeltPathBranch(branch, 0);
  samples.push({ progress: 0, distance: 0, point: previous });
  for (let index = 1; index <= steps; index += 1) {
    const progress = index / steps;
    const point = sampleBeltPathBranch(branch, progress);
    distance += Math.hypot(
      point.x - previous.x,
      point.y - previous.y
    );
    samples.push({ progress, distance, point });
    previous = point;
  }
  return { branch, length: distance, samples };
}

export function sampleBeltPathAtDistance(
  metric: BeltPathMetric,
  distance: number
): BeltPathPoint {
  return sampleBeltPathBranch(
    metric.branch,
    progressAtBeltPathDistance(metric, distance)
  );
}

export function beltPathTangentAtDistance(
  metric: BeltPathMetric,
  distance: number
): BeltPathPoint {
  return beltPathTangent(
    metric.branch,
    progressAtBeltPathDistance(metric, distance)
  );
}

export function progressAtBeltPathDistance(
  metric: BeltPathMetric,
  distance: number
): number {
  if (metric.length <= 0) return 0;
  const target = clamp(distance, 0, metric.length);
  let low = 0;
  let high = metric.samples.length - 1;
  while (low + 1 < high) {
    const middle = Math.floor((low + high) / 2);
    const sample = metric.samples[middle];
    if (!sample || sample.distance > target) high = middle;
    else low = middle;
  }
  const start = metric.samples[low];
  const end = metric.samples[high];
  if (!start || !end) return 0;
  const span = end.distance - start.distance;
  const ratio = span > 0
    ? (target - start.distance) / span
    : 0;
  return start.progress + (end.progress - start.progress) * ratio;
}

function clamp(
  value: number,
  minimum: number,
  maximum: number
): number {
  return Math.min(Math.max(value, minimum), maximum);
}
