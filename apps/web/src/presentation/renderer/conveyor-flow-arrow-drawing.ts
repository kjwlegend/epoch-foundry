import { Graphics } from "pixi.js";
import {
  beltPathTangent,
  createBeltPathGeometry,
  sampleBeltPathBranch,
  type BeltPathBranch
} from "./belt-path-geometry";
import type { BeltTopologySegment } from "./belt-topology";

export const CONVEYOR_ARROW_MIN_ALPHA = 0.2;
export const CONVEYOR_ARROW_MAX_ALPHA = 0.5;

const MAIN_ARROW_PROGRESS = [0.24, 0.5, 0.76] as const;
const MERGE_INPUT_ARROW_PROGRESS = [0.22, 0.48] as const;
const MERGE_OUTPUT_ARROW_PROGRESS = [0.42, 0.76] as const;
const ARROW_CYCLE_PER_SECOND = 1.15;
const ARROW_HALF_WIDTH = 3.2;
const ARROW_LENGTH = 5.5;
const ARROW_COLOR = 0xf0c98b;

export interface ConveyorFlowArrowPresentation {
  readonly presentationTimeSeconds: number;
  readonly simulationPaused: boolean;
  readonly reducedMotion: boolean;
  readonly alphaScale?: number;
}

/**
 * Presentation-only flow cue. The SVG identity remains static and contains no
 * baked arrows, cargo, endpoints or state. Paused and reduced-motion modes keep
 * one low-contrast direction cue without implying that the belt is moving.
 */
export function drawConveyorFlowArrows(
  graphics: Graphics,
  centerX: number,
  centerY: number,
  segment: BeltTopologySegment,
  presentation: ConveyorFlowArrowPresentation
): void {
  const geometry = createBeltPathGeometry(segment);
  const phaseOffset = wrap(
    segment.position.x * 0.071 + segment.position.y * 0.047,
    1
  );
  for (const branch of geometry.branches) {
    drawBranchArrows(
      graphics,
      centerX,
      centerY,
      branch,
      phaseOffset,
      presentation
    );
  }
}

export function conveyorArrowOpacity(
  presentationTimeSeconds: number,
  arrowIndex: number,
  phaseOffset = 0,
  frozen = false
): number {
  if (frozen) return CONVEYOR_ARROW_MIN_ALPHA;
  const phase = wrap(
    presentationTimeSeconds * ARROW_CYCLE_PER_SECOND -
      arrowIndex / MAIN_ARROW_PROGRESS.length +
      phaseOffset,
    1
  );
  const smoothPulse = (1 - Math.cos(phase * Math.PI * 2)) / 2;
  return (
    CONVEYOR_ARROW_MIN_ALPHA +
    (CONVEYOR_ARROW_MAX_ALPHA - CONVEYOR_ARROW_MIN_ALPHA) *
      smoothPulse
  );
}

function drawBranchArrows(
  graphics: Graphics,
  centerX: number,
  centerY: number,
  branch: BeltPathBranch,
  phaseOffset: number,
  presentation: ConveyorFlowArrowPresentation
): void {
  const frozen =
    presentation.simulationPaused || presentation.reducedMotion;
  const alphaScale = clamp(presentation.alphaScale ?? 1, 0, 1);
  const arrowProgress = branch.role === "merge-input"
    ? MERGE_INPUT_ARROW_PROGRESS
    : branch.role === "merge-output"
      ? MERGE_OUTPUT_ARROW_PROGRESS
      : MAIN_ARROW_PROGRESS;
  arrowProgress.forEach((progress, arrowIndex) => {
    const point = sampleBeltPathBranch(branch, progress);
    const tangent = beltPathTangent(branch, progress);
    const normal = { x: -tangent.y, y: tangent.x };
    const tipX = centerX + point.x + tangent.x * ARROW_LENGTH / 2;
    const tipY = centerY + point.y + tangent.y * ARROW_LENGTH / 2;
    const backX = centerX + point.x - tangent.x * ARROW_LENGTH / 2;
    const backY = centerY + point.y - tangent.y * ARROW_LENGTH / 2;
    graphics
      .moveTo(
        backX + normal.x * ARROW_HALF_WIDTH,
        backY + normal.y * ARROW_HALF_WIDTH
      )
      .lineTo(tipX, tipY)
      .lineTo(
        backX - normal.x * ARROW_HALF_WIDTH,
        backY - normal.y * ARROW_HALF_WIDTH
      )
      .stroke({
        color: ARROW_COLOR,
        width: 1.7,
        alpha:
          conveyorArrowOpacity(
            presentation.presentationTimeSeconds,
            arrowIndex,
            phaseOffset,
            frozen
          ) * alphaScale,
        cap: "butt",
        join: "miter"
      });
  });
}

function wrap(value: number, modulus: number): number {
  return ((value % modulus) + modulus) % modulus;
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(Math.max(value, minimum), maximum);
}
