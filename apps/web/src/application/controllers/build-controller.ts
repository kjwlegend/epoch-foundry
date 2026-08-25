import {
  CONTENT_CATALOG,
  type ContentCatalog
} from "@fluxloom/content";
import {
  HUB_POSITION,
  directionFromDelta,
  rotateClockwise,
  type Direction,
  type GridPosition,
  type Simulation
} from "@fluxloom/sim";
import {
  notice,
  type RuntimeNotice
} from "../runtime-notice";
import {
  buildingDefinition,
  defaultToolSelection,
  isBuildingUnlocked
} from "./build-catalog";
import {
  directionKey,
  placementErrorNotice,
  toolNotice
} from "./build-tool-notices";
import { buildPreviewAt } from "./build-preview-projection";
import { buildingPreviewSpatial } from "./build-preview-spatial";
import {
  isOperationSelection,
  type BuildPreview,
  type PlacementFailureReason,
  type DemolishAreaPreview,
  type ToolSelection
} from "./build-tool-model";

export type {
  BuildPreview,
  BuildPreviewReason,
  BuildPreviewSpatial,
  OperationTool,
  ToolSelection
} from "./build-tool-model";

export interface BuildActionResult {
  readonly changed: boolean;
  readonly message: RuntimeNotice | null;
}

export interface ContinuousPlacementResult extends BuildActionResult {
  readonly lastCell: GridPosition;
}

export interface DemolishAreaResult extends BuildActionResult {
  readonly removedCount: number;
}

export class BuildController {
  private selectedToolValue: ToolSelection;
  private selectedDirectionValue: Direction = 1;

  constructor(
    private readonly getSimulation: () => Simulation,
    private readonly catalog: ContentCatalog = CONTENT_CATALOG
  ) {
    this.selectedToolValue =
      defaultToolSelection(this.catalog);
  }

  get selectedTool(): ToolSelection {
    return this.selectedToolValue;
  }

  get selectedDirection(): Direction {
    return this.selectedDirectionValue;
  }

  reset(): void {
    this.selectedToolValue =
      defaultToolSelection(this.catalog);
    this.selectedDirectionValue = 1;
  }

  selectTool(tool: ToolSelection): RuntimeNotice {
    this.selectedToolValue = tool;
    if (tool.type === "building") {
      const simulation = this.getSimulation();
      const definition = buildingDefinition(
        tool.buildingId,
        this.catalog
      );
      if (definition) {
        simulation.recordTutorialAction({
          type: "building.selected",
          buildingId: tool.buildingId
        });
      }
      if (
        !isBuildingUnlocked(
          simulation.summarySnapshot(),
          tool.buildingId,
          this.catalog
        )
      ) {
        return this.selectionNotice(tool, true);
      }
    }
    return this.selectionNotice(tool);
  }

  rotateSelection(hovered: GridPosition | null): RuntimeNotice {
    this.selectedDirectionValue = rotateClockwise(
      this.selectedDirectionValue
    );
    if (this.selectedToolValue.type === "building") {
      this.getSimulation().recordTutorialAction({
        type: "building.rotated",
        buildingId: this.selectedToolValue.buildingId
      });
    }
    if (hovered) {
      this.getSimulation().setDirection(
        hovered,
        this.selectedDirectionValue
      );
    }
    return notice("notice.direction", {
      direction: directionKey(this.selectedDirectionValue)
    });
  }

  canUseToolAt(position: GridPosition): boolean {
    if (isOperationSelection(this.selectedToolValue, "pan")) {
      return true;
    }
    if (isOperationSelection(this.selectedToolValue, "inspect")) {
      const building = this.getSimulation().getBuilding(position);
      return building !== null || sameCell(position, HUB_POSITION);
    }
    return this.previewAt(position)?.allowed ?? false;
  }

  previewAt(position: GridPosition): BuildPreview | null {
    return buildPreviewAt(
      this.getSimulation(),
      this.selectedToolValue,
      this.selectedDirectionValue,
      position,
      this.catalog
    );
  }

  useTool(position: GridPosition): BuildActionResult {
    if (isOperationSelection(this.selectedToolValue, "pan")) {
      return { changed: false, message: null };
    }
    if (isOperationSelection(this.selectedToolValue, "inspect")) {
      return { changed: false, message: null };
    }

    const simulation = this.getSimulation();
    if (
      isOperationSelection(this.selectedToolValue, "demolish")
    ) {
      return simulation.removeBuilding(position)
        ? { changed: true, message: notice("notice.build.demolished") }
        : {
            changed: false,
            message: notice("notice.preview.demolish-empty")
          };
    }
    if (this.selectedToolValue.type !== "building") {
      return { changed: false, message: null };
    }

    const buildingId = this.selectedToolValue.buildingId;
    const definition = buildingDefinition(
      buildingId,
      this.catalog
    );
    if (definition?.runtimeKind === "belt") {
      const existing = simulation.getBuilding(position);
      if (existing?.kind === "belt") {
        if (!simulation.isContentUnlocked(buildingId)) {
          return {
            changed: false,
            message: placementErrorNotice("locked")
          };
        }
        simulation.setDirection(position, this.selectedDirectionValue);
        return { changed: true, message: null };
      }
    }

    const result = simulation.placeBuilding(
      buildingId,
      position,
      this.selectedDirectionValue
    );
    if (!result.ok) {
      return {
        changed: false,
        message: placementErrorNotice(result.reason)
      };
    }

    return {
      changed: true,
      message: notice("notice.build.placed", {
        building: buildingNameKey(buildingId, this.catalog)
      })
    };
  }

  previewDemolishArea(
    start: GridPosition,
    end: GridPosition
  ): DemolishAreaPreview | null {
    if (
      !isOperationSelection(this.selectedToolValue, "demolish")
    ) {
      return null;
    }
    return {
      start: { ...start },
      end: { ...end },
      targets: this.demolitionTargets(start, end).map(
        ({ spatial }) => spatial
      )
    };
  }

  demolishArea(
    start: GridPosition,
    end: GridPosition
  ): DemolishAreaResult {
    if (
      !isOperationSelection(this.selectedToolValue, "demolish")
    ) {
      return { changed: false, message: null, removedCount: 0 };
    }
    const simulation = this.getSimulation();
    let removedCount = 0;
    for (const { position } of this.demolitionTargets(start, end)) {
      if (simulation.removeBuilding(position)) removedCount += 1;
    }
    return removedCount > 0
      ? {
          changed: true,
          message: notice("notice.build.demolished-many", {
            count: removedCount
          }),
          removedCount
        }
      : {
          changed: false,
          message: notice("notice.preview.demolish-empty"),
          removedCount: 0
        };
  }

  extendContinuousPlacement(
    start: GridPosition,
    target: GridPosition
  ): ContinuousPlacementResult {
    const simulation = this.getSimulation();
    const buildingId = this.selectedContinuousPlacementBuildingId();
    if (!buildingId) {
      return {
        lastCell: start,
        changed: false,
        message: null
      };
    }
    if (!simulation.isContentUnlocked(buildingId)) {
      return {
        lastCell: start,
        changed: false,
        message: placementErrorNotice("locked")
      };
    }
    const definition = buildingDefinition(buildingId, this.catalog);
    return definition?.runtimeKind === "belt"
      ? this.extendBeltLine(start, target, buildingId)
      : this.extendPassiveLine(start, target, buildingId);
  }

  isContinuousPlacementBuilding(position: GridPosition): boolean {
    const selectedId = this.selectedContinuousPlacementBuildingId();
    return selectedId !== null &&
      this.getSimulation().getBuilding(position)?.buildingId === selectedId;
  }

  isContinuousPlacementSelection(): boolean {
    return this.selectedContinuousPlacementBuildingId() !== null;
  }

  private extendBeltLine(
    start: GridPosition,
    target: GridPosition,
    beltBuildingId: Extract<
      ToolSelection,
      { type: "building" }
    >["buildingId"]
  ): ContinuousPlacementResult {
    const simulation = this.getSimulation();
    let current = start;
    let safety = 0;
    let changed = false;
    let stoppedAtObstacle = false;
    let stoppedReason: PlacementFailureReason | null = null;
    let connectedToHub = false;

    while (!sameCell(current, target) && safety < 128) {
      const currentBuilding = simulation.getBuilding(current);
      if (currentBuilding?.kind !== "belt") break;

      safety += 1;
      const dx = target.x - current.x;
      const dy = target.y - current.y;
      const stepX = Math.abs(dx) >= Math.abs(dy) ? Math.sign(dx) : 0;
      const stepY = stepX === 0 ? Math.sign(dy) : 0;
      const next = {
        x: current.x + stepX,
        y: current.y + stepY
      };
      const direction = directionFromDelta(stepX, stepY);
      if (direction === null) break;

      simulation.setDirection(current, direction);
      changed = true;
      const existing = simulation.getBuilding(next);
      if (sameCell(next, HUB_POSITION)) {
        connectedToHub = true;
        current = next;
        break;
      }
      if (!existing) {
        const placement = simulation.placeBuilding(
          beltBuildingId,
          next,
          direction
        );
        if (!placement.ok) {
          stoppedReason = placement.reason;
          break;
        }
      } else if (existing.kind === "belt") {
        simulation.setDirection(next, direction);
      } else {
        stoppedAtObstacle = true;
        break;
      }
      this.selectedDirectionValue = direction;
      current = next;
    }

    if (changed) {
      simulation.recordTutorialAction({
        type: "belt.dragged",
        buildingId: beltBuildingId
      });
    }

    return {
      lastCell: current,
      changed,
      message: stoppedReason
        ? placementErrorNotice(stoppedReason)
        : changed
          ? stoppedAtObstacle
          ? notice("notice.belt.obstacle")
          : connectedToHub
            ? notice("notice.belt.hub")
            : notice("notice.belt.extended")
        : null
    };
  }

  private extendPassiveLine(
    start: GridPosition,
    target: GridPosition,
    buildingId: Extract<
      ToolSelection,
      { type: "building" }
    >["buildingId"]
  ): ContinuousPlacementResult {
    const simulation = this.getSimulation();
    let current = start;
    let safety = 0;
    let changed = false;
    let stoppedAtObstacle = false;
    let stoppedReason: PlacementFailureReason | null = null;

    while (!sameCell(current, target) && safety < 128) {
      if (simulation.getBuilding(current)?.buildingId !== buildingId) break;
      safety += 1;
      const dx = target.x - current.x;
      const dy = target.y - current.y;
      const stepX = Math.abs(dx) >= Math.abs(dy) ? Math.sign(dx) : 0;
      const stepY = stepX === 0 ? Math.sign(dy) : 0;
      const next = {
        x: current.x + stepX,
        y: current.y + stepY
      };
      const direction = directionFromDelta(stepX, stepY);
      if (direction === null) break;
      const existing = simulation.getBuilding(next);
      if (!existing) {
        const placement = simulation.placeBuilding(
          buildingId,
          next,
          direction
        );
        if (!placement.ok) {
          stoppedReason = placement.reason;
          break;
        }
        changed = true;
      } else if (existing.buildingId !== buildingId) {
        stoppedAtObstacle = true;
        break;
      }
      this.selectedDirectionValue = direction;
      current = next;
    }

    return {
      lastCell: current,
      changed,
      message: stoppedReason
        ? placementErrorNotice(stoppedReason)
        : stoppedAtObstacle
          ? notice("notice.fence.obstacle")
          : changed
            ? notice("notice.fence.extended")
            : null
    };
  }

  private demolitionTargets(
    start: GridPosition,
    end: GridPosition
  ): readonly {
    readonly position: GridPosition;
    readonly spatial: BuildPreview["spatial"];
  }[] {
    const simulation = this.getSimulation();
    const minX = Math.min(start.x, end.x);
    const maxX = Math.max(start.x, end.x);
    const minY = Math.min(start.y, end.y);
    const maxY = Math.max(start.y, end.y);
    return simulation
      .snapshot()
      .buildings.map((building) => ({
        position: { ...building.position },
        spatial: buildingPreviewSpatial(
          simulation,
          buildingDefinition(building.buildingId, this.catalog),
          building
        )
      }))
      .filter(({ spatial }) =>
        spatial.footprint.some(
          ({ x, y }) =>
            x >= minX && x <= maxX && y >= minY && y <= maxY
        )
      )
      .sort(
        (first, second) =>
          first.position.y - second.position.y ||
          first.position.x - second.position.x
      );
  }

  private selectedContinuousPlacementBuildingId():
    | Extract<ToolSelection, { type: "building" }>["buildingId"]
    | null {
    if (this.selectedToolValue.type !== "building") return null;
    return buildingDefinition(
      this.selectedToolValue.buildingId,
      this.catalog
    )?.continuousPlacement === "orthogonal-line"
      ? this.selectedToolValue.buildingId
      : null;
  }

  private selectionNotice(
    tool: ToolSelection,
    locked = false
  ): RuntimeNotice {
    if (tool.type !== "building") {
      return toolNotice(tool, locked);
    }
    const definition = buildingDefinition(
      tool.buildingId,
      this.catalog
    );
    if (!definition) {
      return notice("notice.placement.unknown-building");
    }
    return notice(
      locked
        ? "notice.tool.building-locked"
        : "notice.tool.building",
      { building: definition.nameKey }
    );
  }
}

function sameCell(a: GridPosition, b: GridPosition): boolean {
  return a.x === b.x && a.y === b.y;
}

function buildingNameKey(
  buildingId: Extract<
    ToolSelection,
    { type: "building" }
  >["buildingId"],
  catalog: ContentCatalog
): string {
  return (
    buildingDefinition(buildingId, catalog)?.nameKey ??
    "ui.tools.unknown-building"
  );
}
