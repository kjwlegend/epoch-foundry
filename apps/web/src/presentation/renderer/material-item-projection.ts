import {
  DIRECTION_VECTORS,
  ITEM_PROGRESS_MAX,
  TICKS_PER_SECOND,
  type BuildingSnapshot
} from "@fluxloom/sim";
import { currentBuildingOutput } from "../../application/building-output-item";
import { CELL_SIZE } from "../camera/world-camera";
import { beltItemLocalPosition } from "./belt-path-geometry";
import {
  beltTopologyAt,
  type BeltRenderMode,
  type BeltTopologySegment
} from "./belt-topology";
import type { MovingMaterialItemDrawCommand } from "./material-item-layer";
import type {
  MaterialItemProjectionHistory,
  MaterialItemTransferEvidence
} from "./material-item-continuity";
import { precisionSplitterRenderModel } from "./precision-splitter-render-model";

export interface MovingMaterialPresentation {
  readonly simulationSeed: number;
  readonly presentationTimeSeconds: number;
  readonly simulationTick: number;
  readonly beltProgressPerTick: number;
  readonly simulationPaused: boolean;
  readonly reducedMotion: boolean;
}

const BELT_TRANSFER_EDGE = 28;
const MACHINE_THROAT_INNER = 14;

/**
 * Projects authoritative snapshots into presentation-only moving-item commands.
 * Curved continuous belts use their exact path point. Extractors and
 * processors use a bounded inner throat; only consecutive authoritative
 * snapshots with the same item ID may animate the outer transfer segment.
 */
export function projectMovingMaterialItems(
  buildings: readonly BuildingSnapshot[],
  beltTopology: ReadonlyMap<string, BeltTopologySegment>,
  beltRenderMode: BeltRenderMode,
  candidateMachineArt: boolean,
  presentation?: MovingMaterialPresentation,
  history?: MaterialItemProjectionHistory
): readonly MovingMaterialItemDrawCommand[] {
  const commands: MovingMaterialItemDrawCommand[] = [];
  if (presentation && history) {
    history.beginFrame(
      presentation.simulationSeed,
      presentation.simulationTick
    );
  }
  for (const building of buildings) {
    const output = currentBuildingOutput(building);
    if (!output) continue;
    const centerX = building.position.x * CELL_SIZE;
    const centerY = building.position.y * CELL_SIZE;
    const normalizedSnapshotProgress = clamp(
      output.progress / ITEM_PROGRESS_MAX,
      0,
      1
    );
    const authoritativeProgress = building.kind === "belt" && presentation
      ? interpolatedBeltItemProgress(
          output.progress,
          presentation
        )
      : output.progress;
    const normalizedAuthoritativeProgress = clamp(
      authoritativeProgress / ITEM_PROGRESS_MAX,
      0,
      1
    );
    const progress = building.kind === "splitter"
      ? (precisionSplitterRenderModel(building).itemProgress ?? 0) * 0.5
      : clamp(
          normalizedAuthoritativeProgress,
          0,
          candidateMachineArt && building.kind === "extractor"
            ? 0.72
            : 1
        );
    const beltSegment = building.kind === "belt" &&
      beltRenderMode === "continuous-v1"
      ? beltTopologyAt(beltTopology, building.position)
      : null;
    const continuity = history
      ? history.resolveProjection(
          output.id,
          {
            kind: building.kind,
            position: building.position,
            direction: building.direction,
            progress: normalizedSnapshotProgress
          },
          beltSegment
        )
      : { mergeInputSide: null, transfer: null };
    const localPosition = beltSegment
      ? beltItemLocalPosition(
          beltSegment,
          continuity.transfer?.kind === "machine-to-belt"
            ? normalizedSnapshotProgress
            : progress,
          continuity.mergeInputSide
        )
      : null;
    const authoritativePosition = localPosition
      ? [
          centerX + localPosition.x,
          centerY + localPosition.y
        ] as const
      : beltRenderMode === "continuous-v1" &&
          (building.kind === "tuner" || building.kind === "extractor")
        ? machineItemThroatPosition(
            centerX,
            centerY,
            building.direction,
            normalizedSnapshotProgress
          )
        : undefined;
    const position =
      authoritativePosition && continuity.transfer && presentation
        ? projectTransferPosition(
            continuity.transfer,
            authoritativePosition,
            history
              ? history.resolveTransferProgress(
                  output.id,
                  presentation.reducedMotion
                    ? 1
                    : fractionalTickProgress(presentation),
                  presentation.simulationPaused
                )
              : fractionalTickProgress(presentation)
          )
        : authoritativePosition;
    commands.push({
      key: output.id,
      itemInstanceId: output.id,
      itemId: output.itemId,
      centerX,
      centerY,
      direction: building.direction,
      progress,
      ...(position ? { position } : {})
    });
  }
  history?.finishFrame();
  return commands;
}

/**
 * Smooths only the already-authorized travel inside the current belt cell.
 * A pause freezes presentation time at the same fractional tick; continuing
 * to evaluate that fraction preserves the exact pre-pause pixel instead of
 * snapping backward to the last whole-tick progress. The output edge remains
 * clamped, so this never predicts a cross-cell transfer.
 */
export function interpolatedBeltItemProgress(
  progress: number,
  presentation: MovingMaterialPresentation
): number {
  const authoritative = clamp(
    progress,
    0,
    ITEM_PROGRESS_MAX
  );
  if (
    presentation.reducedMotion ||
    authoritative >= ITEM_PROGRESS_MAX ||
    !Number.isFinite(presentation.beltProgressPerTick) ||
    presentation.beltProgressPerTick <= 0
  ) {
    return authoritative;
  }
  const fractionalTick = fractionalTickProgress(presentation);
  return clamp(
    authoritative +
      fractionalTick * presentation.beltProgressPerTick,
    0,
    ITEM_PROGRESS_MAX
  );
}

/**
 * Keeps processing items inside the machine body. Snapshot-to-snapshot
 * transfer evidence owns the two short outer throat segments.
 */
export function machineItemThroatPosition(
  centerX: number,
  centerY: number,
  direction: BuildingSnapshot["direction"],
  progress: number
): readonly [number, number] {
  const vector = DIRECTION_VECTORS[direction];
  const distance = -MACHINE_THROAT_INNER +
    clamp(progress, 0, 1) * MACHINE_THROAT_INNER * 2;
  return [
    centerX + vector.x * distance,
    centerY + vector.y * distance
  ];
}

function projectTransferPosition(
  transfer: MaterialItemTransferEvidence,
  currentPosition: readonly [number, number],
  progress: number
): readonly [number, number] {
  const previous = transfer.previous;
  const sourceVector = DIRECTION_VECTORS[previous.direction];
  const sourceExtent = transfer.kind === "belt-to-machine"
    ? BELT_TRANSFER_EDGE
    : MACHINE_THROAT_INNER;
  const start = [
    previous.position.x * CELL_SIZE + sourceVector.x * sourceExtent,
    previous.position.y * CELL_SIZE + sourceVector.y * sourceExtent
  ] as const;
  const normalized = clamp(progress, 0, 1);
  return [
    start[0] + (currentPosition[0] - start[0]) * normalized,
    start[1] + (currentPosition[1] - start[1]) * normalized
  ];
}

function fractionalTickProgress(
  presentation: MovingMaterialPresentation
): number {
  return clamp(
    presentation.presentationTimeSeconds * TICKS_PER_SECOND -
      presentation.simulationTick,
    0,
    1
  );
}

function clamp(
  value: number,
  minimum: number,
  maximum: number
): number {
  return Math.min(Math.max(value, minimum), maximum);
}
