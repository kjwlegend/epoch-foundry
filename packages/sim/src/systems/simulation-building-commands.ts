import type {
  BuildingRemovalResult,
  BuildingRecipeSelectionResult,
  BuildingRotationCheckResult,
  PlacementResult
} from "../domain/building-command-results";
import { createPlacedBuilding } from "../domain/building-placement";
import {
  resolveBuildingPortTargets
} from "../domain/building-spatial-layout";
import {
  findProcessorRecipeById,
  findProcessorRecipes,
  requireSimBuildingDefinition
} from "../domain/simulation-content";
import { isBufferedTuner } from "../domain/buffered-processor-state";
import type { BuildingRuntimeState } from "../domain/runtime-state";
import {
  DIRECTION_VECTORS,
  type BuildingDefinitionId,
  type BuildingRuntimeKind,
  type BuildingState,
  type Direction,
  type GridPosition
} from "../domain/simulation-model";
import {
  positionKey,
  samePosition
} from "../world/world-query";
import {
  evaluateBuildingCommandPlacement,
  evaluateBuildingCommandRotation,
  resolveBuildingCommandPlacementDirection
} from "./building-command-evaluation";
import { rebuildRestoredBuildingOccupancy } from "./building-occupancy-restore";
import { createBuildingRuntimeState } from "./diagnostic-system";
import type {
  SimulationBuildingCommandContext
} from "./simulation-building-command-context";
import {
  isDirection,
  isValidGridPosition
} from "./simulation-input-validation";

export class SimulationBuildingCommands {
  constructor(
    private readonly context: SimulationBuildingCommandContext
  ) {}

  place(
    buildingId: BuildingDefinitionId,
    position: GridPosition,
    direction: Direction
  ): PlacementResult {
    if (!isValidGridPosition(position)) {
      return { ok: false, reason: "invalid-position" };
    }
    if (!isDirection(direction)) {
      return { ok: false, reason: "invalid-direction" };
    }
    const evaluation = evaluateBuildingCommandPlacement(
      this.context,
      buildingId,
      position,
      direction
    );
    if (!evaluation.ok) return evaluation.result;

    const building = createPlacedBuilding(
      evaluation.definition,
      position,
      direction,
      evaluation.sources,
      findProcessorRecipes(
        this.context.compiledContent,
        evaluation.definition.id
      ),
      findProcessorRecipes(
        this.context.compiledContent,
        evaluation.definition.id
      ).find(({ id }) => this.context.isContentUnlocked(id))?.id ?? null
    );
    const payment = this.context.payForBuilding(
      buildingId,
      position,
      evaluation.definition.buildCost ?? []
    );
    if (!payment.ok) {
      return {
        ok: false,
        reason: "insufficient-stock",
        details: { missingItems: payment.missingItems }
      };
    }
    const key = positionKey(building.position);
    this.context.buildings.set(key, building);
    this.context.buildingRuntime().set(
      key,
      createBuildingRuntimeState(
        building.position,
        this.context.currentTick(),
        initialOperatingState(building.kind)
      )
    );
    this.context.worldIndex.registerBuildingOccupancy(
      building,
      evaluation.layout.footprint
    );
    this.context.worldIndex.invalidateStructure();
    const affected = this.diagnosticAnchorsForTopology(
      building,
      evaluation.layout.footprint
    );
    this.clearDerivedSplitterDiagnostics(
      affected,
      building,
      evaluation.layout.footprint
    );
    this.context.refreshDiagnostics(affected);
    this.context.invalidateSnapshot();
    this.context.emit({
      type: "building.placed",
      buildingId: building.buildingId,
      position: { ...building.position },
      direction
    });
    this.context.publishStockpileEvents(payment.events);
    return evaluation.result;
  }

  checkPlacement(
    buildingId: BuildingDefinitionId,
    position: GridPosition,
    direction?: Direction
  ): PlacementResult {
    if (!isValidGridPosition(position)) {
      return { ok: false, reason: "invalid-position" };
    }
    const resolvedDirection =
      resolveBuildingCommandPlacementDirection(
        this.context,
        buildingId,
        direction
      );
    if (
      resolvedDirection === null ||
      !isDirection(resolvedDirection)
    ) {
      return { ok: false, reason: "invalid-direction" };
    }
    const evaluation = evaluateBuildingCommandPlacement(
      this.context,
      buildingId,
      position,
      resolvedDirection
    );
    if (!evaluation.ok) return evaluation.result;
    const affordability = this.context.buildingAffordability(
      buildingId,
      evaluation.definition.buildCost ?? []
    );
    return affordability.affordable
      ? evaluation.result
      : {
          ok: false,
          reason: "insufficient-stock",
          details: { missingItems: affordability.missingItems }
        };
  }

  checkRotation(
    position: GridPosition,
    direction: Direction
  ): BuildingRotationCheckResult {
    if (!isValidGridPosition(position)) {
      return { ok: false, reason: "invalid-position" };
    }
    if (!isDirection(direction)) {
      return { ok: false, reason: "invalid-direction" };
    }
    const checked = evaluateBuildingCommandRotation(
      this.context,
      position,
      direction
    );
    if (!checked.building) {
      return { ok: false, reason: "building-not-found" };
    }
    if (!checked.evaluation.ok) {
      return checked.evaluation.result;
    }
    return {
      ok: true,
      buildingId: checked.building.buildingId,
      position: { ...checked.building.position },
      from: checked.building.direction,
      to: direction
    };
  }

  setDirection(
    position: GridPosition,
    direction: Direction
  ): boolean {
    if (
      !isValidGridPosition(position) ||
      !isDirection(direction)
    ) {
      return false;
    }
    const checked = evaluateBuildingCommandRotation(
      this.context,
      position,
      direction
    );
    if (!checked.evaluation.ok || !checked.building) return false;
    const building = checked.building;
    const from = building.direction;
    if (from === direction) return true;

    const previousFootprint =
      this.context.worldIndex.occupiedCells(
        positionKey(building.position)
      );
    const affectedBefore = this.diagnosticAnchorsForTopology(
      building,
      previousFootprint
    );
    this.context.worldIndex.replaceBuildingOccupancy(
      building,
      checked.evaluation.layout.footprint
    );
    building.direction = direction;
    const runtime = this.requiredRuntime(building.position);
    runtime.lastRejection = null;
    runtime.blockedTicks = 0;
    delete runtime.recentSplitterBranchAttempts;
    this.context.emit({
      type: "building.rotated",
      buildingId: building.buildingId,
      position: { ...building.position },
      from,
      to: direction
    });
    this.context.worldIndex.invalidateDirections();
    const affected = mergePositions(
      affectedBefore,
      this.diagnosticAnchorsForTopology(
        building,
        checked.evaluation.layout.footprint
      )
    );
    this.clearDerivedSplitterDiagnostics(
      affected,
      building,
      mergePositions(
        previousFootprint,
        checked.evaluation.layout.footprint
      )
    );
    this.context.refreshDiagnostics(affected);
    this.context.invalidateSnapshot();
    return true;
  }

  selectRecipe(
    position: GridPosition,
    recipeId: string
  ): BuildingRecipeSelectionResult {
    if (!isValidGridPosition(position)) {
      return { ok: false, reason: "invalid-position" };
    }
    const building = this.context.worldIndex.buildingAt(position);
    if (!building) {
      return { ok: false, reason: "building-not-found" };
    }
    if (building.kind !== "tuner" || !isBufferedTuner(building)) {
      return { ok: false, reason: "not-processor" };
    }
    const recipe = findProcessorRecipeById(
      this.context.compiledContent,
      building.buildingId,
      recipeId
    );
    if (!recipe) {
      return { ok: false, reason: "unsupported-recipe" };
    }
    if (!this.context.isContentUnlocked(recipe.id)) {
      return { ok: false, reason: "recipe-locked" };
    }
    if (building.selectedRecipeId === recipe.id) {
      return {
        ok: true,
        buildingId: building.buildingId,
        position: { ...building.position },
        recipeId: recipe.id
      };
    }
    if (
      building.activeRecipeId ||
      building.inputBuffer.length > 0 ||
      building.activeInputItems.length > 0 ||
      building.outputQueue.length > 0
    ) {
      return { ok: false, reason: "processor-busy" };
    }
    building.selectedRecipeId = recipe.id;
    this.context.emit({
      type: "recipe.selected",
      buildingId: building.buildingId,
      recipeId: recipe.id,
      position: { ...building.position }
    });
    this.context.refreshDiagnostics([building.position]);
    this.context.invalidateSnapshot();
    return {
      ok: true,
      buildingId: building.buildingId,
      position: { ...building.position },
      recipeId: recipe.id
    };
  }

  remove(position: GridPosition): boolean {
    return this.removeWithResult(position).ok;
  }

  removeWithResult(position: GridPosition): BuildingRemovalResult {
    if (!isValidGridPosition(position)) {
      return { ok: false, reason: "invalid-position" };
    }
    const building = this.context.worldIndex.buildingAt(position);
    if (!building) {
      return { ok: false, reason: "building-not-found" };
    }
    const heldItems = heldItemsForRemoval(building);
    if (heldItems.length > 0) {
      return { ok: false, reason: "building-not-empty" };
    }
    const key = positionKey(building.position);
    const footprint =
      this.context.worldIndex.occupiedCells(key);
    const affected = this.diagnosticAnchorsForTopology(
      building,
      footprint
    );
    this.context.worldIndex.unregisterBuildingOccupancy(building);
    if (!this.context.buildings.delete(key)) {
      throw new Error(`Missing building at anchor ${key}`);
    }
    this.context.buildingRuntime().delete(key);
    this.context.worldIndex.invalidateStructure();
    this.context.emit({
      type: "building.removed",
      buildingId: building.buildingId,
      position: { ...building.position }
    });
    this.clearDerivedSplitterDiagnostics(
      affected,
      building,
      footprint
    );
    this.context.refreshDiagnostics(affected);
    this.context.invalidateSnapshot();
    this.context.releaseBootstrapTokenForRemovedBuilding(
      building.buildingId,
      building.position
    );
    return {
      ok: true,
      buildingId: building.buildingId,
      position: { ...building.position },
      heldItems
    };
  }

  rebuildOccupancy(): void {
    rebuildRestoredBuildingOccupancy(
      this.context.buildings,
      this.context.compiledContent,
      this.context.worldIndex
    );
  }

  private requiredRuntime(
    position: GridPosition
  ): BuildingRuntimeState {
    const runtime = this.context
      .buildingRuntime()
      .get(positionKey(position));
    if (!runtime) {
      throw new Error(
        `Missing building runtime at ${positionKey(position)}`
      );
    }
    return runtime;
  }

  private diagnosticAnchorsForTopology(
    changed: BuildingState,
    footprint: readonly GridPosition[]
  ): readonly GridPosition[] {
    const anchors = new Map<string, GridPosition>();
    const add = (building: BuildingState | null): void => {
      if (!building) return;
      anchors.set(
        positionKey(building.position),
        { ...building.position }
      );
    };
    add(changed);
    for (const target of this.outputTargets(changed)) {
      add(this.context.worldIndex.buildingAt(target));
    }

    for (const cell of footprint) {
      for (const direction of DIRECTIONS) {
        const vector = DIRECTION_VECTORS[direction];
        const candidate =
          this.context.worldIndex.buildingAt({
            x: cell.x - vector.x,
            y: cell.y - vector.y
          });
        if (
          candidate &&
          this.outputTargets(candidate).some((target) =>
            samePosition(target, cell)
          )
        ) {
          add(candidate);
        }
      }
    }
    return [...anchors.values()];
  }

  private outputTargets(
    building: BuildingState
  ): readonly GridPosition[] {
    const definition = requireSimBuildingDefinition(
      this.context.compiledContent,
      building.buildingId,
      "building-command.diagnostic-topology"
    );
    return resolveBuildingPortTargets(
      definition,
      building.position,
      building.direction
    )
      .filter((port) => port.kind === "output")
      .map((port) => port.position);
  }

  private clearDerivedSplitterDiagnostics(
    positions: readonly GridPosition[],
    changed: BuildingState,
    changedCells: readonly GridPosition[]
  ): void {
    for (const position of positions) {
      const building =
        this.context.worldIndex.buildingAt(position);
      if (
        !building ||
        (building.kind !== "splitter" &&
          building.kind !== "splitter-four-phase")
      ) continue;
      const isChangedBuilding = samePosition(
        building.position,
        changed.position
      );
      const outputChanged = this.outputTargets(building).some(
        (target) =>
          changedCells.some((cell) =>
            samePosition(target, cell)
          )
      );
      if (!isChangedBuilding && !outputChanged) continue;
      const runtime = this.requiredRuntime(building.position);
      delete runtime.recentSplitterBranchAttempts;
    }
  }
}

function heldItemsForRemoval(building: BuildingState) {
  const items = building.kind === "extractor"
    ? building.outputQueue
    : building.kind === "tuner" && isBufferedTuner(building)
      ? [
          ...building.inputBuffer,
          ...building.activeInputItems,
          ...building.outputQueue
        ]
    : building.kind === "splitter-four-phase"
      ? [building.inputLeftItem, building.inputRightItem]
      : [building.item];
  return items
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .map((item) => ({ ...item }));
}

const DIRECTIONS = [0, 1, 2, 3] as const;

function mergePositions(
  first: readonly GridPosition[],
  second: readonly GridPosition[]
): readonly GridPosition[] {
  const positions = new Map<string, GridPosition>();
  for (const position of [...first, ...second]) {
    positions.set(positionKey(position), { ...position });
  }
  return [...positions.values()];
}

function initialOperatingState(kind: BuildingRuntimeKind) {
  if (kind === "passive") return "ready" as const;
  if (kind === "extractor") return "collecting" as const;
  if (
    kind === "tuner" ||
    kind === "splitter" ||
    kind === "splitter-four-phase"
  ) {
    return "waiting-input" as const;
  }
  return "ready" as const;
}
