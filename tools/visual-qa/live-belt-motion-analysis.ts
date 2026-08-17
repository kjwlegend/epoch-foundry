import { readFile } from "node:fs/promises";
import path from "node:path";
import { SIMULATION_CONTENT } from "@fluxloom/content";
import { ITEM_PROGRESS_MAX, TICKS_PER_SECOND } from "@fluxloom/sim";
import {
  buildRouteSamples,
  LIVE_BELT_GEOMETRY_CONTRACT
} from "./live-belt-motion-geometry";
import type { LiveBeltMotionFixture } from "./live-belt-motion-fixture";
import type {
  LiveMotionCaptureGeometry,
  LiveMotionEvidencePhase,
  LiveMotionFrame
} from "./live-belt-motion-browser";
import {
  comparePngRoi,
  detectTracer,
  type RoiPixelDifference
} from "./live-belt-motion-pixels";

const DENSE_MAX_INTERVAL_MS = 180;
const MIN_DENSE_PAIRS = 30;
const MIN_DENSE_WITHIN_CELL_PAIRS = 8;
const MIN_DENSE_BOUNDARY_PAIRS = 8;
const MIN_DENSE_TURN_PAIRS = 1;
const MAX_BACKWARD_CELLS = 0.04;
const MAX_BOUNDARY_EXCESS_CELLS = 0.2;
const TRANSITION_RESIDUAL_ALLOWANCE_CELLS = 0.2;

export interface TracerTrajectorySample {
  readonly phase: LiveMotionEvidencePhase;
  readonly frameIndex: number;
  readonly targetElapsedMs: number;
  readonly actualElapsedMs: number;
  readonly browserEpochMs: number;
  readonly pagePerformanceMs: number;
  readonly timingSource: LiveMotionFrame["timingSource"];
  readonly x: number;
  readonly y: number;
  readonly componentPixels: number;
  readonly candidateCount: number;
  readonly routeDistancePx: number;
  readonly routeProgressCells: number;
  readonly crossTrackErrorPx: number;
  readonly cellIndex: number;
  readonly routeKind: "straight" | "corner" | "handoff";
}

export interface TracerTrajectoryPair {
  readonly phase: LiveMotionEvidencePhase;
  readonly firstFrameIndex: number;
  readonly secondFrameIndex: number;
  readonly elapsedMs: number;
  readonly routeAdvancePx: number;
  readonly logicalAdvanceCells: number;
  readonly expectedAdvanceCells: number;
  readonly absoluteTimingResidualCells: number;
  readonly geometricStepPx: number;
  readonly crossedBoundaryCount: number;
  readonly spansTurn: boolean;
  readonly spannedTurnCellIndices: readonly number[];
}

export interface TrajectoryContinuityWindow {
  readonly pairCount: number;
  readonly densePairCount: number;
  readonly maximumIntervalMs: number;
  readonly withinCellPairCount: number;
  readonly boundaryPairCount: number;
  readonly turnPairCount: number;
  readonly visitedTurnCellIndices: readonly number[];
  readonly requestedTurnCellIndices: readonly number[];
  readonly turnCoverageRatio: number;
  readonly ordinaryResidualP95Cells: number | null;
  readonly maximumBoundaryResidualCells: number | null;
  readonly maximumBoundaryExcessCells: number | null;
  readonly maximumTurnResidualCells: number | null;
  readonly maximumTurnExcessCells: number | null;
  readonly backwardPairCount: number;
  readonly samplingSufficient: boolean;
  readonly discontinuityGatePassed: boolean;
  readonly pairs: readonly TracerTrajectoryPair[];
  readonly claimBoundary: string;
}

export interface PhaseTransitionMetric {
  readonly fromPhase: LiveMotionEvidencePhase;
  readonly toPhase: LiveMotionEvidencePhase;
  readonly elapsedWallMs: number;
  readonly logicalAdvanceCells: number;
  readonly expectedMaximumAdvanceCells: number;
  readonly noRollback: boolean;
  readonly withinElapsedEnvelope: boolean;
}

export interface LiveBeltMotionAnalysis {
  readonly geometryContract: typeof LIVE_BELT_GEOMETRY_CONTRACT & {
    readonly expectedCellPeriodMs: number;
    readonly denseMaximumIntervalMs: number;
  };
  readonly emptyTrack: {
    readonly roi: LiveMotionCaptureGeometry["emptyTrackRoi"];
    readonly pairDifferences: Readonly<Record<"normal" | "paused" | "resumed", readonly RoiPixelDifference[]>>;
    readonly changedRunningPairs: number;
    readonly changedResumedPairs: number;
    readonly pausedFirstLast: RoiPixelDifference;
    readonly surfaceMotionObserved: boolean;
    readonly pauseFrozen: boolean;
  };
  readonly tracer: {
    readonly requestedItemId: "item.wood-plank";
    readonly samples: readonly TracerTrajectorySample[];
    readonly requestedFrames: number;
    readonly detectedFrames: number;
    readonly detectionRatio: number;
    readonly routeAdvancePx: number;
    readonly logicalAdvanceCells: number;
    readonly backwardPairCount: number;
    readonly monotonicPairRatio: number;
    readonly maximumStepPx: number;
    readonly maximumCrossTrackErrorPx: number;
    readonly withinOnePointFivePx: boolean;
    readonly withinSpriteHalfWidthPx: boolean;
    readonly motionObserved: boolean;
  };
  readonly continuity: {
    readonly coarse400ms: TrajectoryContinuityWindow;
    readonly dense: TrajectoryContinuityWindow;
    readonly crossCellPairCount: number;
    readonly maximumCrossCellStepPx: number;
    readonly visitedTurnCellIndices: readonly number[];
    readonly requestedTurnCellIndices: readonly number[];
    readonly turnSampleCount: number;
    readonly maximumTurnCrossTrackErrorPx: number | null;
    readonly monotonicAcrossObservedCells: boolean;
    readonly temporalSamplingBoundary: string;
  };
  readonly pauseResume: {
    readonly pauseEntry: PhaseTransitionMetric | null;
    readonly resumeEntry: PhaseTransitionMetric | null;
    readonly pausedFirstLastExact: boolean;
    readonly runtimeTransitionGatePassed: boolean;
    readonly fractionalModelProofBoundary: string;
  };
}

export async function analyzeLiveBeltMotion(
  outputRoot: string,
  fixture: LiveBeltMotionFixture,
  geometry: LiveMotionCaptureGeometry,
  framesByPhase: Readonly<Record<LiveMotionEvidencePhase, readonly LiveMotionFrame[]>>
): Promise<LiveBeltMotionAnalysis> {
  const route = buildRouteSamples(fixture.route, geometry.transform, {
    x: geometry.crop.x,
    y: geometry.crop.y
  });
  const bytesByPhase = {
    "dense-continuity": await readFrames(outputRoot, framesByPhase["dense-continuity"]),
    normal: await readFrames(outputRoot, framesByPhase.normal),
    paused: await readFrames(outputRoot, framesByPhase.paused),
    resumed: await readFrames(outputRoot, framesByPhase.resumed)
  } as const;
  const pairDifferences = {
    normal: adjacentDifferences(bytesByPhase.normal, geometry),
    paused: adjacentDifferences(bytesByPhase.paused, geometry),
    resumed: adjacentDifferences(bytesByPhase.resumed, geometry)
  };
  const pausedFirstLast = comparePngRoi(
    required(bytesByPhase.paused[0], "first paused frame"),
    required(bytesByPhase.paused.at(-1), "last paused frame"),
    geometry.emptyTrackRoi
  );

  const orderedPhases: readonly LiveMotionEvidencePhase[] = [
    "normal",
    "paused",
    "resumed",
    "dense-continuity"
  ];
  const samples: TracerTrajectorySample[] = [];
  let requestedFrames = 0;
  for (const phase of orderedPhases) {
    const frames = framesByPhase[phase];
    const bytes = bytesByPhase[phase];
    requestedFrames += frames.length;
    for (let index = 0; index < frames.length; index += 1) {
      const frame = required(frames[index], `${phase} frame ${index}`);
      const detection = detectTracer(
        required(bytes[index], `${phase} bytes ${index}`),
        route
      );
      if (!detection) continue;
      samples.push({
        phase,
        frameIndex: frame.index,
        targetElapsedMs: frame.targetElapsedMs,
        actualElapsedMs: frame.actualElapsedMs,
        browserEpochMs: frame.state.browserEpochMs,
        pagePerformanceMs: frame.state.pagePerformanceMs,
        timingSource: frame.timingSource,
        x: round(detection.x, 3),
        y: round(detection.y, 3),
        componentPixels: detection.componentPixels,
        candidateCount: detection.candidateCount,
        routeDistancePx: round(detection.projection.distancePx, 3),
        routeProgressCells: round(detection.projection.routeProgressCells, 6),
        crossTrackErrorPx: round(detection.projection.crossTrackErrorPx, 3),
        cellIndex: detection.projection.cellIndex,
        routeKind: detection.projection.kind
      });
    }
  }

  const expectedCellPeriodMs = expectedBeltCellPeriodMs();
  const coarseSamples = samples.filter(({ phase }) =>
    phase === "normal" || phase === "resumed"
  );
  const denseSamples = samples.filter(({ phase }) => phase === "dense-continuity");
  const coarse400ms = analyzeTrajectoryContinuity(
    coarseSamples,
    fixture.turnCellIndices,
    expectedCellPeriodMs,
    Number.POSITIVE_INFINITY
  );
  const dense = analyzeTrajectoryContinuity(
    denseSamples,
    fixture.turnCellIndices,
    expectedCellPeriodMs,
    DENSE_MAX_INTERVAL_MS
  );
  const allRunningSamples = [...coarseSamples, ...denseSamples];
  const allRunningPairs = trajectoryPairs(allRunningSamples, fixture.turnCellIndices, expectedCellPeriodMs);
  const firstRunning = allRunningSamples[0];
  const lastRunning = allRunningSamples.at(-1);
  const routeAdvancePx = firstRunning && lastRunning
    ? lastRunning.routeDistancePx - firstRunning.routeDistancePx
    : 0;
  const logicalAdvanceCells = firstRunning && lastRunning
    ? lastRunning.routeProgressCells - firstRunning.routeProgressCells
    : 0;
  const backwardPairCount = allRunningPairs.filter(
    ({ logicalAdvanceCells }) => logicalAdvanceCells < -MAX_BACKWARD_CELLS
  ).length;
  const turnSamples = allRunningSamples.filter((sample) =>
    fixture.turnCellIndices.includes(sample.cellIndex)
  );
  const visitedTurnCellIndices = [...new Set(
    turnSamples.map(({ cellIndex }) => cellIndex)
  )].sort((first, second) => first - second);
  const crossCellPairs = allRunningPairs.filter(
    ({ crossedBoundaryCount }) => crossedBoundaryCount > 0
  );
  const pausedSamples = samples.filter(({ phase }) => phase === "paused");
  const normalSamples = samples.filter(({ phase }) => phase === "normal");
  const resumedSamples = samples.filter(({ phase }) => phase === "resumed");
  const pauseEntry = phaseTransitionMetric(
    normalSamples.at(-1),
    pausedSamples[0],
    expectedCellPeriodMs
  );
  const resumeEntry = phaseTransitionMetric(
    pausedSamples.at(-1),
    resumedSamples[0],
    expectedCellPeriodMs
  );
  const pauseResumeRuntimePassed =
    pausedFirstLast.changedPixels === 0 &&
    pauseEntry !== null &&
    pauseEntry.noRollback &&
    pauseEntry.withinElapsedEnvelope &&
    resumeEntry !== null &&
    resumeEntry.noRollback &&
    resumeEntry.withinElapsedEnvelope;

  return {
    geometryContract: {
      ...LIVE_BELT_GEOMETRY_CONTRACT,
      expectedCellPeriodMs,
      denseMaximumIntervalMs: DENSE_MAX_INTERVAL_MS
    },
    emptyTrack: {
      roi: geometry.emptyTrackRoi,
      pairDifferences,
      changedRunningPairs: changedPairs(pairDifferences.normal),
      changedResumedPairs: changedPairs(pairDifferences.resumed),
      pausedFirstLast,
      surfaceMotionObserved:
        changedPairs(pairDifferences.normal) > 0 ||
        changedPairs(pairDifferences.resumed) > 0,
      pauseFrozen: pausedFirstLast.changedPixels === 0
    },
    tracer: {
      requestedItemId: fixture.tracer.itemId,
      samples,
      requestedFrames,
      detectedFrames: samples.length,
      detectionRatio: round(samples.length / requestedFrames, 6),
      routeAdvancePx: round(routeAdvancePx, 3),
      logicalAdvanceCells: round(logicalAdvanceCells, 6),
      backwardPairCount,
      monotonicPairRatio: allRunningPairs.length === 0
        ? 0
        : round((allRunningPairs.length - backwardPairCount) / allRunningPairs.length, 6),
      maximumStepPx: round(maximum(allRunningPairs.map(({ geometricStepPx }) => geometricStepPx)), 3),
      maximumCrossTrackErrorPx: round(
        maximum(samples.map(({ crossTrackErrorPx }) => crossTrackErrorPx)),
        3
      ),
      withinOnePointFivePx: samples.length > 0 && samples.every(
        ({ crossTrackErrorPx }) => crossTrackErrorPx <= 1.5
      ),
      withinSpriteHalfWidthPx: samples.length > 0 && samples.every(
        ({ crossTrackErrorPx }) => crossTrackErrorPx <= 11
      ),
      motionObserved:
        samples.length >= Math.ceil(requestedFrames * 0.8) &&
        logicalAdvanceCells > 2 &&
        backwardPairCount === 0
    },
    continuity: {
      coarse400ms,
      dense,
      crossCellPairCount: crossCellPairs.length,
      maximumCrossCellStepPx: round(
        maximum(crossCellPairs.map(({ geometricStepPx }) => geometricStepPx)),
        3
      ),
      visitedTurnCellIndices,
      requestedTurnCellIndices: fixture.turnCellIndices,
      turnSampleCount: turnSamples.length,
      maximumTurnCrossTrackErrorPx: turnSamples.length === 0
        ? null
        : round(maximum(turnSamples.map(({ crossTrackErrorPx }) => crossTrackErrorPx)), 3),
      monotonicAcrossObservedCells: backwardPairCount === 0 && crossCellPairs.length > 0,
      temporalSamplingBoundary:
        "The 400 ms window is attribution-only. Only the separately gated <=180 ms window can reject a boundary/turn residual; neither proves sub-frame pacing or perceived smoothness."
    },
    pauseResume: {
      pauseEntry,
      resumeEntry,
      pausedFirstLastExact: pausedFirstLast.changedPixels === 0,
      runtimeTransitionGatePassed: pauseResumeRuntimePassed,
      fractionalModelProofBoundary:
        "Runtime screenshots bound transition rollback and elapsed-time excess. Exact fractional-pixel identity is proven only by the renderer model test, not by asynchronous browser capture."
    }
  };
}

export function analyzeTrajectoryContinuity(
  samples: readonly TracerTrajectorySample[],
  turnCellIndices: readonly number[],
  expectedCellPeriodMs: number,
  denseMaximumIntervalMs: number
): TrajectoryContinuityWindow {
  const pairs = trajectoryPairs(samples, turnCellIndices, expectedCellPeriodMs);
  const densePairs = pairs.filter(({ elapsedMs }) => elapsedMs <= denseMaximumIntervalMs);
  const withinCell = densePairs.filter(({ crossedBoundaryCount }) => crossedBoundaryCount === 0);
  const boundary = densePairs.filter(({ crossedBoundaryCount }) => crossedBoundaryCount > 0);
  const turns = boundary.filter(({ spansTurn }) => spansTurn);
  const visitedTurnCellIndices = [...new Set(
    turns.flatMap(({ spannedTurnCellIndices }) => spannedTurnCellIndices)
  )].sort((first, second) => first - second);
  const ordinaryResidualP95Cells = percentile(
    withinCell.map(({ absoluteTimingResidualCells }) => absoluteTimingResidualCells),
    0.95
  );
  const maximumBoundaryResidualCells = nullableMaximum(
    boundary.map(({ absoluteTimingResidualCells }) => absoluteTimingResidualCells)
  );
  const maximumTurnResidualCells = nullableMaximum(
    turns.map(({ absoluteTimingResidualCells }) => absoluteTimingResidualCells)
  );
  const maximumBoundaryExcessCells = excessAbove(
    maximumBoundaryResidualCells,
    ordinaryResidualP95Cells
  );
  const maximumTurnExcessCells = excessAbove(
    maximumTurnResidualCells,
    ordinaryResidualP95Cells
  );
  const backwardPairCount = densePairs.filter(
    ({ logicalAdvanceCells }) => logicalAdvanceCells < -MAX_BACKWARD_CELLS
  ).length;
  const samplingSufficient =
    densePairs.length >= MIN_DENSE_PAIRS &&
    withinCell.length >= MIN_DENSE_WITHIN_CELL_PAIRS &&
    boundary.length >= MIN_DENSE_BOUNDARY_PAIRS &&
    turns.length >= MIN_DENSE_TURN_PAIRS &&
    ordinaryResidualP95Cells !== null &&
    maximumBoundaryExcessCells !== null &&
    maximumTurnExcessCells !== null;
  const discontinuityGatePassed =
    samplingSufficient &&
    backwardPairCount === 0 &&
    requiredNumber(maximumBoundaryExcessCells) <= MAX_BOUNDARY_EXCESS_CELLS &&
    requiredNumber(maximumTurnExcessCells) <= MAX_BOUNDARY_EXCESS_CELLS;

  return {
    pairCount: pairs.length,
    densePairCount: densePairs.length,
    maximumIntervalMs: round(maximum(pairs.map(({ elapsedMs }) => elapsedMs)), 3),
    withinCellPairCount: withinCell.length,
    boundaryPairCount: boundary.length,
    turnPairCount: turns.length,
    visitedTurnCellIndices,
    requestedTurnCellIndices: turnCellIndices,
    turnCoverageRatio: turnCellIndices.length === 0
      ? 1
      : round(visitedTurnCellIndices.length / turnCellIndices.length, 6),
    ordinaryResidualP95Cells: nullableRound(ordinaryResidualP95Cells, 6),
    maximumBoundaryResidualCells: nullableRound(maximumBoundaryResidualCells, 6),
    maximumBoundaryExcessCells: nullableRound(maximumBoundaryExcessCells, 6),
    maximumTurnResidualCells: nullableRound(maximumTurnResidualCells, 6),
    maximumTurnExcessCells: nullableRound(maximumTurnExcessCells, 6),
    backwardPairCount,
    samplingSufficient,
    discontinuityGatePassed,
    pairs,
    claimBoundary:
      denseMaximumIntervalMs === Number.POSITIVE_INFINITY
        ? "Coarse pairs describe motion but are never accepted as a discontinuity gate."
        : `Fail closed unless >=${MIN_DENSE_PAIRS} pairs at <=${DENSE_MAX_INTERVAL_MS} ms include within-cell, >=${MIN_DENSE_BOUNDARY_PAIRS} boundary and >=${MIN_DENSE_TURN_PAIRS} turn pairs; boundary/turn residual excess must be <=${MAX_BOUNDARY_EXCESS_CELLS} cells.`
  };
}

export function phaseTransitionMetric(
  first: TracerTrajectorySample | undefined,
  second: TracerTrajectorySample | undefined,
  expectedCellPeriodMs: number
): PhaseTransitionMetric | null {
  if (!first || !second || expectedCellPeriodMs <= 0) return null;
  const elapsedWallMs = Math.max(0, second.browserEpochMs - first.browserEpochMs);
  const logicalAdvanceCells = second.routeProgressCells - first.routeProgressCells;
  const expectedMaximumAdvanceCells =
    elapsedWallMs / expectedCellPeriodMs + TRANSITION_RESIDUAL_ALLOWANCE_CELLS;
  return {
    fromPhase: first.phase,
    toPhase: second.phase,
    elapsedWallMs: round(elapsedWallMs, 3),
    logicalAdvanceCells: round(logicalAdvanceCells, 6),
    expectedMaximumAdvanceCells: round(expectedMaximumAdvanceCells, 6),
    noRollback: logicalAdvanceCells >= -MAX_BACKWARD_CELLS,
    withinElapsedEnvelope:
      logicalAdvanceCells <= expectedMaximumAdvanceCells
  };
}

function trajectoryPairs(
  samples: readonly TracerTrajectorySample[],
  turnCellIndices: readonly number[],
  expectedCellPeriodMs: number
): readonly TracerTrajectoryPair[] {
  return samples.slice(1).flatMap((second, index) => {
    const first = required(samples[index], `trajectory predecessor ${index}`);
    if (first.phase !== second.phase) return [];
    const elapsedMs =
      first.timingSource === "decoded-video-pts" &&
      second.timingSource === "decoded-video-pts"
        ? second.targetElapsedMs - first.targetElapsedMs
        : second.pagePerformanceMs - first.pagePerformanceMs;
    if (!Number.isFinite(elapsedMs) || elapsedMs <= 0) return [];
    const logicalAdvanceCells = second.routeProgressCells - first.routeProgressCells;
    const expectedAdvanceCells = elapsedMs / expectedCellPeriodMs;
    const start = Math.min(first.routeProgressCells, second.routeProgressCells);
    const end = Math.max(first.routeProgressCells, second.routeProgressCells);
    const firstBoundary = Math.floor(start) + 1;
    const lastBoundary = Math.floor(end + 1e-9);
    const crossedBoundaryCount = Math.max(0, lastBoundary - firstBoundary + 1);
    const spannedTurnCellIndices = turnCellIndices.filter((turnIndex) =>
      end >= turnIndex && start <= turnIndex + 1
    );
    return [{
      phase: second.phase,
      firstFrameIndex: first.frameIndex,
      secondFrameIndex: second.frameIndex,
      elapsedMs: round(elapsedMs, 3),
      routeAdvancePx: round(second.routeDistancePx - first.routeDistancePx, 3),
      logicalAdvanceCells: round(logicalAdvanceCells, 6),
      expectedAdvanceCells: round(expectedAdvanceCells, 6),
      absoluteTimingResidualCells: round(
        Math.abs(logicalAdvanceCells - expectedAdvanceCells),
        6
      ),
      geometricStepPx: round(Math.hypot(second.x - first.x, second.y - first.y), 3),
      crossedBoundaryCount,
      spansTurn: spannedTurnCellIndices.length > 0,
      spannedTurnCellIndices
    }];
  });
}

function expectedBeltCellPeriodMs(): number {
  const ticksPerCell = Math.ceil(
    ITEM_PROGRESS_MAX / SIMULATION_CONTENT.beltProgressPerTick
  );
  return round(ticksPerCell / TICKS_PER_SECOND * 1_000, 6);
}

async function readFrames(
  root: string,
  frames: readonly LiveMotionFrame[]
): Promise<readonly Buffer[]> {
  return Promise.all(frames.map((frame) => readFile(path.join(root, frame.file))));
}

function adjacentDifferences(
  frames: readonly Buffer[],
  geometry: LiveMotionCaptureGeometry
): readonly RoiPixelDifference[] {
  return frames.slice(1).map((frame, index) => comparePngRoi(
    required(frames[index], `ROI predecessor ${index}`),
    frame,
    geometry.emptyTrackRoi
  ));
}

function changedPairs(values: readonly RoiPixelDifference[]): number {
  return values.filter(({ changedPixels }) => changedPixels > 0).length;
}

function percentile(values: readonly number[], quantile: number): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((first, second) => first - second);
  const index = Math.min(
    sorted.length - 1,
    Math.max(0, Math.ceil(sorted.length * quantile) - 1)
  );
  return required(sorted[index], `percentile ${quantile}`);
}

function nullableMaximum(values: readonly number[]): number | null {
  return values.length === 0 ? null : Math.max(...values);
}

function excessAbove(value: number | null, baseline: number | null): number | null {
  return value === null || baseline === null ? null : Math.max(0, value - baseline);
}

function maximum(values: readonly number[]): number {
  return values.length === 0 ? 0 : Math.max(...values);
}

function nullableRound(value: number | null, digits: number): number | null {
  return value === null ? null : round(value, digits);
}

function requiredNumber(value: number | null): number {
  if (value === null) throw new Error("Missing required numeric continuity metric");
  return value;
}

function round(value: number, digits: number): number {
  const scale = 10 ** digits;
  return Math.round(value * scale) / scale;
}

function required<T>(value: T | undefined, label: string): T {
  if (value === undefined) throw new Error(`Missing ${label}`);
  return value;
}
