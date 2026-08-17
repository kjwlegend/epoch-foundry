import { DIRECTION_VECTORS, type Direction } from "@fluxloom/sim";
import {
  beltDisplayInputSide,
  oppositeDirection,
  type BeltTopologySegment,
} from "./belt-topology";

export interface BeltPathPoint {
  readonly x: number;
  readonly y: number;
}

export interface BeltPathBranch {
  readonly start: BeltPathPoint;
  readonly control: BeltPathPoint | null;
  readonly end: BeltPathPoint;
  readonly role: "main" | "merge-input" | "merge-output";
}

export interface BeltPathGeometry {
  readonly branches: readonly BeltPathBranch[];
  readonly inputCapped: boolean;
  readonly outputCapped: boolean;
  readonly inputSide: Direction | null;
  readonly outputSide: Direction;
}

const TRACK_EDGE = 28;
const CAPPED_EDGE = 21;
const ITEM_INSET = 20;
const MERGE_FORWARD_OFFSET = 8;
const MERGE_SIDE_CONTROL = 12;

export function createBeltPathGeometry(
  segment: BeltTopologySegment,
): BeltPathGeometry {
  const outputExtent = segment.outputConnected ? TRACK_EDGE : CAPPED_EDGE;
  if (segment.pathKind === "merge") {
    const mergePoint = pointOnSide(
      segment.outputDirection,
      MERGE_FORWARD_OFFSET,
    );
    return {
      branches: [
        ...segment.incomingSides
          .filter((side) => side !== segment.outputDirection)
          .map((side): BeltPathBranch => {
            const start = pointOnSide(side, TRACK_EDGE);
            const bendsIntoOutput =
              side !== oppositeDirection(segment.outputDirection) &&
              side !== segment.outputDirection;
            return {
              start,
              control: bendsIntoOutput
                ? pointOnSide(side, MERGE_SIDE_CONTROL)
                : null,
              end: mergePoint,
              role: "merge-input",
            };
          }),
        {
          start: mergePoint,
          control: null,
          end: pointOnSide(segment.outputDirection, outputExtent),
          role: "merge-output",
        },
      ],
      inputCapped: false,
      outputCapped: !segment.outputConnected,
      inputSide: null,
      outputSide: segment.outputDirection,
    };
  }

  const actualInput = segment.incomingSides.length === 1;
  const inputSide =
    segment.pathKind === "opposed"
      ? oppositeDirection(segment.outputDirection)
      : (beltDisplayInputSide(segment) ??
        oppositeDirection(segment.outputDirection));
  const start = pointOnSide(
    inputSide,
    actualInput && segment.pathKind !== "opposed" ? TRACK_EDGE : CAPPED_EDGE,
  );
  const end = pointOnSide(segment.outputDirection, outputExtent);
  return {
    branches: [
      {
        start,
        control: segment.pathKind === "corner" ? { x: 0, y: 0 } : null,
        end,
        role: "main",
      },
    ],
    inputCapped: !actualInput || segment.pathKind === "opposed",
    outputCapped: !segment.outputConnected,
    inputSide,
    outputSide: segment.outputDirection,
  };
}

/**
 * Returns the item center within a belt cell. A single real input follows
 * the same straight/curved path as the track. A belt snapshot does not retain
 * which competing merge input won, so merges use a stable real input branch:
 * the rear branch when present, otherwise the first non-output branch.
 */
export function beltItemLocalPosition(
  segment: BeltTopologySegment,
  progress: number,
  mergeInputSide?: Direction | null,
): BeltPathPoint {
  const normalized = clamp(progress, 0, 1);
  if (segment.pathKind === "merge") {
    const rearSide = oppositeDirection(segment.outputDirection);
    const inputSide =
      mergeInputSide !== null &&
      mergeInputSide !== undefined &&
      segment.incomingSides.includes(mergeInputSide) &&
      mergeInputSide !== segment.outputDirection
        ? mergeInputSide
        : stableBeltItemInputSide(segment);
    const mergePoint = pointOnSide(
      segment.outputDirection,
      MERGE_FORWARD_OFFSET,
    );
    const outputPoint = pointOnSide(
      segment.outputDirection,
      segment.outputConnected ? TRACK_EDGE : ITEM_INSET,
    );
    if (inputSide === null) {
      return interpolateLine({ x: 0, y: 0 }, outputPoint, normalized);
    }

    const start = pointOnSide(inputSide, TRACK_EDGE);
    const bendsIntoOutput =
      inputSide !== rearSide && inputSide !== segment.outputDirection;
    const control = bendsIntoOutput
      ? pointOnSide(inputSide, MERGE_SIDE_CONTROL)
      : null;
    const inputBranch: BeltPathBranch = {
      start,
      control,
      end: mergePoint,
      role: "merge-input",
    };
    const outputBranch: BeltPathBranch = {
      start: mergePoint,
      control: null,
      end: outputPoint,
      role: "merge-output",
    };
    const inputLength = approximateBranchLength(inputBranch);
    const outputLength = approximateBranchLength(outputBranch);
    const mergeProgress = inputLength / (inputLength + outputLength);

    if (normalized <= mergeProgress) {
      const inputProgress = mergeProgress > 0 ? normalized / mergeProgress : 1;
      return sampleBranchByArcProgress(inputBranch, inputProgress);
    }
    return sampleBranchByArcProgress(
      outputBranch,
      (normalized - mergeProgress) / (1 - mergeProgress),
    );
  }
  const inputSide =
    segment.pathKind === "opposed"
      ? oppositeDirection(segment.outputDirection)
      : (beltDisplayInputSide(segment) ??
        oppositeDirection(segment.outputDirection));
  const hasConnectedInput =
    segment.incomingSides.length === 1 &&
    segment.pathKind !== "opposed";
  const start = pointOnSide(
    inputSide,
    hasConnectedInput ? TRACK_EDGE : ITEM_INSET,
  );
  const end = pointOnSide(
    segment.outputDirection,
    segment.outputConnected ? TRACK_EDGE : ITEM_INSET,
  );
  return sampleBranchByArcProgress(
    {
      start,
      control: segment.pathKind === "corner" ? { x: 0, y: 0 } : null,
      end,
      role: "main",
    },
    normalized,
  );
}

/**
 * Conservative first-frame fallback for a merge. Once the presentation has a
 * previous authoritative cell for the stable item ID it supplies that real
 * incoming side instead.
 */
export function stableBeltItemInputSide(
  segment: BeltTopologySegment,
): Direction | null {
  const rearSide = oppositeDirection(segment.outputDirection);
  return segment.incomingSides.includes(rearSide)
    ? rearSide
    : (segment.incomingSides.find(
        (side) => side !== segment.outputDirection,
      ) ?? null);
}

export function sampleBeltPathBranch(
  branch: BeltPathBranch,
  progress: number,
): BeltPathPoint {
  const normalized = clamp(progress, 0, 1);
  return branch.control
    ? interpolateQuadratic(branch.start, branch.control, branch.end, normalized)
    : interpolateLine(branch.start, branch.end, normalized);
}

export function beltPathTangent(
  branch: BeltPathBranch,
  progress: number,
): BeltPathPoint {
  const normalized = clamp(progress, 0, 1);
  const tangent = branch.control
    ? {
        x:
          2 *
          ((1 - normalized) * (branch.control.x - branch.start.x) +
            normalized * (branch.end.x - branch.control.x)),
        y:
          2 *
          ((1 - normalized) * (branch.control.y - branch.start.y) +
            normalized * (branch.end.y - branch.control.y)),
      }
    : {
        x: branch.end.x - branch.start.x,
        y: branch.end.y - branch.start.y,
      };
  const length = Math.hypot(tangent.x, tangent.y);
  return length > 0
    ? { x: tangent.x / length, y: tangent.y / length }
    : { x: 0, y: 0 };
}

function pointOnSide(direction: Direction, distance: number): BeltPathPoint {
  const vector = DIRECTION_VECTORS[direction];
  return {
    x: vector.x * distance,
    y: vector.y * distance,
  };
}

function distance(start: BeltPathPoint, end: BeltPathPoint): number {
  return Math.hypot(end.x - start.x, end.y - start.y);
}

function approximateBranchLength(
  branch: BeltPathBranch,
  steps = 24,
): number {
  let length = 0;
  let previous = sampleBeltPathBranch(branch, 0);
  for (let index = 1; index <= steps; index += 1) {
    const point = sampleBeltPathBranch(branch, index / steps);
    length += distance(previous, point);
    previous = point;
  }
  return length;
}

function sampleBranchByArcProgress(
  branch: BeltPathBranch,
  progress: number,
  steps = 24,
): BeltPathPoint {
  const normalized = clamp(progress, 0, 1);
  if (!branch.control) {
    return interpolateLine(branch.start, branch.end, normalized);
  }
  const samples: Array<{
    readonly progress: number;
    readonly distance: number;
  }> = [{ progress: 0, distance: 0 }];
  let length = 0;
  let previous = sampleBeltPathBranch(branch, 0);
  for (let index = 1; index <= steps; index += 1) {
    const sampleProgress = index / steps;
    const point = sampleBeltPathBranch(branch, sampleProgress);
    length += distance(previous, point);
    samples.push({ progress: sampleProgress, distance: length });
    previous = point;
  }
  const target = length * normalized;
  for (let index = 1; index < samples.length; index += 1) {
    const end = samples[index];
    const start = samples[index - 1];
    if (!start || !end || target > end.distance) continue;
    const span = end.distance - start.distance;
    const ratio = span > 0 ? (target - start.distance) / span : 0;
    return sampleBeltPathBranch(
      branch,
      start.progress + (end.progress - start.progress) * ratio,
    );
  }
  return sampleBeltPathBranch(branch, 1);
}

function interpolateLine(
  start: BeltPathPoint,
  end: BeltPathPoint,
  progress: number,
): BeltPathPoint {
  return {
    x: start.x + (end.x - start.x) * progress,
    y: start.y + (end.y - start.y) * progress,
  };
}

function interpolateQuadratic(
  start: BeltPathPoint,
  control: BeltPathPoint,
  end: BeltPathPoint,
  progress: number,
): BeltPathPoint {
  const inverse = 1 - progress;
  return {
    x:
      inverse * inverse * start.x +
      2 * inverse * progress * control.x +
      progress * progress * end.x,
    y:
      inverse * inverse * start.y +
      2 * inverse * progress * control.y +
      progress * progress * end.y,
  };
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(Math.max(value, minimum), maximum);
}
