import {
  type BuildingDiagnostic,
  type BuildingSnapshot,
  type GridPosition,
  type ItemId
} from "@fluxloom/sim";
import { Graphics } from "pixi.js";
import { currentBuildingOutput } from "../../../application/building-output-item";
import { CELL_SIZE } from "../../camera/world-camera";
import {
  beltItemLocalPosition
} from "../belt-path-geometry";
import {
  beltTopologyAt,
  projectBeltTopology,
  type BeltRenderMode,
  type BeltTopologySegment
} from "../belt-topology";
import {
  drawConnectedBeltFeedback
} from "../connected-belt-drawing";
import {
  drawConveyorFlowArrows
} from "../conveyor-flow-arrow-drawing";
import {
  drawItemAt,
  drawMovingItem
} from "../item-drawing";
import { drawMachineFeedback } from "../machine-feedback-drawing";
import { drawMachineMotion } from "../machine-motion-drawing";
import {
  buildingSpatialRenderModel,
  isSpecializedExtractor,
  type BuildingRenderCatalog
} from "../building-spatial-render-model";
import {
  drawPrecisionSplitterActivity
} from "../precision-splitter-activity-drawing";
import {
  drawFootprintSelection
} from "../specialized-extractor-geometry";
import {
  interpolatedBeltItemProgress,
  type MovingMaterialPresentation
} from "../material-item-projection";
import type {
  MovingMaterialItemDrawCommand
} from "../material-item-layer";

export function drawBuildingActivityLayer(
  graphics: Graphics,
  buildings: readonly BuildingSnapshot[],
  catalog: BuildingRenderCatalog,
  selectedPosition: GridPosition | null,
  reducedMotion: boolean,
  beltTopology: ReadonlyMap<
    string,
    BeltTopologySegment
  > = projectBeltTopology(buildings),
  beltRenderMode: BeltRenderMode = "continuous-v1",
  shouldDrawProgrammaticItem: (itemId: ItemId) => boolean =
    () => true,
  itemPresentation?: MovingMaterialPresentation,
  projectedItemsByInstanceId?: ReadonlyMap<
    number,
    MovingMaterialItemDrawCommand
  >
): void {
  graphics.clear();
  for (const building of buildings) {
    const spatial = buildingSpatialRenderModel(
      building,
      catalog
    );
    const centerX = building.position.x * CELL_SIZE;
    const centerY = building.position.y * CELL_SIZE;
    const selected =
      selectedPosition !== null &&
      spatial.footprint.some((position) =>
        containsCell(selectedPosition, position)
      );
    const beltSegment =
      building.kind === "belt"
        ? beltTopologyAt(
            beltTopology,
            building.position
          )
        : null;
    if (building.kind === "splitter") {
      drawPrecisionSplitterActivity(
        graphics,
        building,
        centerX,
        centerY,
        {
          reducedMotion,
          selected,
          drawItem:
            building.item === null ||
            shouldDrawProgrammaticItem(building.item.itemId)
        }
      );
    } else {
      drawMachineMotion(
        graphics,
        building,
        centerX,
        centerY,
        reducedMotion
      );
    }
    if (
      building.kind === "belt" &&
      beltSegment &&
      beltRenderMode === "continuous-v1"
    ) {
      drawConveyorFlowArrows(
        graphics,
        centerX,
        centerY,
        beltSegment,
        {
          presentationTimeSeconds:
            itemPresentation?.presentationTimeSeconds ?? 0,
          simulationPaused:
            itemPresentation?.simulationPaused ?? true,
          reducedMotion:
            itemPresentation?.reducedMotion ?? reducedMotion
        }
      );
    }
    if (building.kind !== "splitter") {
      const output = currentBuildingOutput(building);
      if (output && shouldDrawProgrammaticItem(output.itemId)) {
        const projected = projectedItemsByInstanceId?.get(output.id);
        const presentedProgress =
          projected
            ? projected.progress * 1_000
            : building.kind === "belt" && itemPresentation
            ? interpolatedBeltItemProgress(
                output.progress,
                itemPresentation
              )
            : output.progress;
        const itemProgress = clamp(
          presentedProgress / 1_000,
          0,
            1
        );
        if (
          projected?.position
        ) {
          drawItemAt(
            graphics,
            projected.position[0],
            projected.position[1],
            output.itemId
          );
        } else if (
          beltSegment &&
          beltRenderMode === "continuous-v1"
        ) {
          const point = beltItemLocalPosition(
            beltSegment,
            itemProgress
          );
          drawItemAt(
            graphics,
            centerX + point.x,
            centerY + point.y,
            output.itemId
          );
        } else {
          drawMovingItem(
            graphics,
            centerX,
            centerY,
            building.direction,
            itemProgress,
            output.itemId
          );
        }
      }
    }
    if (selected && spatial.footprint.length > 1) {
      drawFootprintSelection(
        graphics,
        spatial.footprint,
        spatial.anchor
      );
    }
    if (
      building.kind === "belt" &&
      beltRenderMode === "continuous-v1"
    ) {
      if (beltSegment) {
        drawConnectedBeltFeedback(
          graphics,
          centerX,
          centerY,
          beltSegment,
          {
            selected,
            state: building.diagnostic.state
          }
        );
      }
    } else if (
      building.kind !== "splitter" &&
      (
        building.kind !== "belt" ||
        selected ||
        isAlertState(building.diagnostic.state)
      )
    ) {
      drawMachineFeedback(
        graphics,
        centerX,
        centerY,
        building.direction,
        {
          hasInput:
            building.kind === "tuner" ||
            (
              building.kind === "belt" &&
              beltRenderMode === "cell-v0"
            ),
          hasOutput: true,
          selected,
          state: building.diagnostic.state,
          progressPermille: building.diagnostic.progressPermille,
          drawSelectionFrame: spatial.footprint.length === 1
        }
      );
    }
  }
}

function isAlertState(state: BuildingDiagnostic["state"]): boolean {
  return (
    state === "blocked-output" ||
    state === "disconnected-output" ||
    state === "invalid-input"
  );
}

function containsCell(a: GridPosition, b: GridPosition): boolean {
  return a.x === b.x && a.y === b.y;
}

function clamp(
  value: number,
  minimum: number,
  maximum: number
): number {
  return Math.min(Math.max(value, minimum), maximum);
}
