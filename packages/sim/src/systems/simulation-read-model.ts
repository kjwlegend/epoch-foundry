import type {
  BuildingSnapshot,
  BuildingState,
  DeliveredByItem,
  DeliveryRecord,
  GridBounds,
  GridPosition,
  SimulationContent,
  SimulationSnapshot,
  SimulationSummarySnapshot,
  SimulationWorldSnapshot
} from "../domain/simulation-model";
import { cloneItemCounts } from "../domain/simulation-content";
import { cloneBuilding } from "../domain/building-state";
import type {
  BuildingRuntimeState,
  ProgressionRuntimeState
} from "../domain/runtime-state";
import type { SaveGame } from "../persistence/save-schema";
import {
  resourceAt,
  resourceNodesInBounds
} from "../world/world-query";
import {
  isWorldPositionRevealed,
  projectWorldExploration
} from "../world/world-exploration";
import {
  areSameGridBounds,
  isValidGridPosition,
  validateGridBounds
} from "./simulation-input-validation";
import {
  encodeSimulationState,
  projectBuildingSnapshot,
  projectSimulationSnapshot,
  projectSimulationSummary,
  projectSimulationWorldSnapshot,
  serializeSimulationState
} from "./simulation-persistence";
import type { SimulationWorldIndex } from "./simulation-world-index";
import type { TechnologyRateModifiers } from "../domain/technology-model";
import { BASE_TECHNOLOGY_RATE_MULTIPLIER_PERMILLE } from "../domain/technology-rate-effects";

export interface SimulationReadState {
  readonly seed: number;
  readonly tick: number;
  readonly fractionalTicks: number;
  readonly delivered: number;
  readonly deliveredByItem: DeliveredByItem;
  readonly nextItemId: number;
  readonly buildingsByPosition: ReadonlyMap<string, BuildingState>;
  readonly buildingRuntime: ReadonlyMap<
    string,
    BuildingRuntimeState
  >;
  readonly deliveryRecords: readonly DeliveryRecord[];
  readonly progression: ProgressionRuntimeState;
  readonly content: SimulationContent;
}

export class SimulationReadModel {
  private snapshotCache: SimulationSnapshot | null = null;
  private summarySnapshotCache: SimulationSummarySnapshot | null =
    null;
  private worldSnapshotCache: {
    readonly bounds: GridBounds;
    readonly snapshot: SimulationWorldSnapshot;
  } | null = null;
  private explorationCache: {
    readonly topologyVersion: number;
    readonly snapshot: ReturnType<typeof projectWorldExploration>;
  } | null = null;

  constructor(
    private readonly readState: () => SimulationReadState,
    private readonly worldIndex: SimulationWorldIndex,
    private readonly scenarioBounds: GridBounds | null = null,
    private readonly isTechnologyCompleted: (
      technologyId: `technology.${string}`
    ) => boolean = () => false,
    private readonly effectiveTechnologyGrantIds: () =>
      readonly string[] = () => [],
    private readonly isEraReached: (eraId: `era.${string}`) => boolean =
      () => false,
    private readonly technologyRateModifiers: () => TechnologyRateModifiers =
      () => ({
        extractionSpeedMultiplierPermille:
          BASE_TECHNOLOGY_RATE_MULTIPLIER_PERMILLE,
        beltSpeedMultiplierPermille:
          BASE_TECHNOLOGY_RATE_MULTIPLIER_PERMILLE
      })
  ) {}

  snapshot(): SimulationSnapshot {
    if (this.snapshotCache) return this.snapshotCache;
    this.snapshotCache = projectSimulationSnapshot(
      this.playerProjectionState()
    );
    return this.snapshotCache;
  }

  getBuilding(position: GridPosition): BuildingState | null {
    if (!isValidGridPosition(position)) return null;
    const building = this.worldIndex.buildingAt(position);
    return building ? cloneBuilding(building) : null;
  }

  getResourceNode(position: GridPosition) {
    if (!isValidGridPosition(position)) return null;
    if (this.scenarioBounds && !positionInside(position, this.scenarioBounds)) {
      return null;
    }
    const state = this.readState();
    const exploration = this.explorationSnapshot();
    if (!isWorldPositionRevealed(position, exploration)) return null;
    const resourceNodeId = resourceAt(
      position,
      state.seed,
      state.content
    );
    if (!resourceNodeId) return null;
    const definition = state.content.resourceNodes.find(
      ({ id }) => id === resourceNodeId
    );
    if (!definition) return null;
    const visible = this.resourceNodeVisible(definition);
    return visible
      ? {
          position: { ...position },
          resourceNodeId,
          extractionUnlocked: this.resourceNodeExtractionUnlocked(definition)
        }
      : null;
  }

  summarySnapshot(): SimulationSummarySnapshot {
    if (this.summarySnapshotCache) {
      return this.summarySnapshotCache;
    }
    this.summarySnapshotCache = projectSimulationSummary(
      this.playerProjectionState()
    );
    return this.summarySnapshotCache;
  }

  buildingSnapshot(
    position: GridPosition
  ): BuildingSnapshot | null {
    if (!isValidGridPosition(position)) return null;
    const state = this.readState();
    const building = this.worldIndex.buildingAt(position);
    return building
      ? projectBuildingSnapshot(building, {
          seed: state.seed,
          tick: state.tick,
          buildingRuntime: state.buildingRuntime,
          content: state.content,
          technologyRateModifiers: this.technologyRateModifiers(),
          buildingAt: (target) =>
            this.worldIndex.buildingAt(target)
        })
      : null;
  }

  worldSnapshot(bounds: GridBounds): SimulationWorldSnapshot {
    validateGridBounds(bounds);
    if (
      this.worldSnapshotCache &&
      areSameGridBounds(this.worldSnapshotCache.bounds, bounds)
    ) {
      return this.worldSnapshotCache.snapshot;
    }
    const state = this.readState();
    const exploration = this.explorationSnapshot();
    const queryBounds = this.scenarioBounds
      ? intersectBounds(bounds, this.scenarioBounds)
      : bounds;
    const snapshot = projectSimulationWorldSnapshot({
      seed: state.seed,
      tick: state.tick,
      delivered: state.delivered,
      topologyVersion: this.worldIndex.topologyVersion,
      tutorialStepId: state.progression.tutorialStepId,
      exploration,
      resourceNodes: (queryBounds
        ? resourceNodesInBounds(queryBounds, state.seed, state.content)
        : []).flatMap((resourceNode) => {
        const definition = state.content.resourceNodes.find(
          ({ id }) => id === resourceNode.resourceNodeId
        );
        if (!definition) return [];
        const visible = this.resourceNodeVisible(definition) &&
          isWorldPositionRevealed(resourceNode.position, exploration);
        return visible ? [{
          ...resourceNode,
          extractionUnlocked: this.resourceNodeExtractionUnlocked(definition)
        }] : [];
      }),
      buildings: queryBounds
        ? this.worldIndex.buildingsInBounds(queryBounds)
        : [],
      buildingRuntime: state.buildingRuntime,
      content: state.content,
      technologyRateModifiers: this.technologyRateModifiers(),
      buildingAt: (position) =>
        this.worldIndex.buildingAt(position)
    });
    this.worldSnapshotCache = {
      bounds: { ...bounds },
      snapshot
    };
    return snapshot;
  }

  toSave(): SaveGame {
    return serializeSimulationState(this.projectionState());
  }

  serializeSave(): string {
    return encodeSimulationState(this.projectionState(false));
  }

  invalidate(): void {
    this.snapshotCache = null;
    this.summarySnapshotCache = null;
    this.worldSnapshotCache = null;
  }

  explorationSnapshot(): ReturnType<typeof projectWorldExploration> {
    if (this.explorationCache?.topologyVersion === this.worldIndex.topologyVersion) {
      return this.explorationCache.snapshot;
    }
    const state = this.readState();
    const snapshot = projectWorldExploration(
      state.content.buildings,
      this.worldIndex.orderedBuildings(),
      this.scenarioBounds
    );
    this.explorationCache = {
      topologyVersion: this.worldIndex.topologyVersion,
      snapshot
    };
    return snapshot;
  }

  private resourceNodeVisible(
    definition: SimulationContent["resourceNodes"][number]
  ): boolean {
    if (definition.revealEraId && this.isEraReached(definition.revealEraId)) {
      return true;
    }
    if (
      definition.bootstrapPolicy ===
        "revealed-and-extractable-after-era-transition"
    ) {
      return Boolean(
        definition.unlockEraId && this.isEraReached(definition.unlockEraId)
      );
    }
    return !definition.bootstrapPolicy ||
      definition.bootstrapPolicy !==
        "hidden-until-reveal-locked-until-technology" ||
      Boolean(
        definition.revealTechnologyId &&
          this.isTechnologyCompleted(definition.revealTechnologyId)
      );
  }

  private resourceNodeExtractionUnlocked(
    definition: SimulationContent["resourceNodes"][number]
  ): boolean {
    if (
      definition.bootstrapPolicy ===
        "revealed-and-extractable-after-era-transition"
    ) {
      return Boolean(
        definition.unlockEraId && this.isEraReached(definition.unlockEraId)
      );
    }
    return !definition.bootstrapPolicy ||
      definition.bootstrapPolicy === "visible-and-extractable-at-new-game" ||
      Boolean(
        definition.unlockTechnologyId &&
          this.isTechnologyCompleted(definition.unlockTechnologyId)
      );
  }

  private projectionState(cloneCounts = true) {
    const state = this.readState();
    return {
      seed: state.seed,
      tick: state.tick,
      fractionalTicks: state.fractionalTicks,
      delivered: state.delivered,
      deliveredByItem: cloneCounts
        ? cloneItemCounts(state.deliveredByItem)
        : state.deliveredByItem,
      nextItemId: state.nextItemId,
      buildings: this.worldIndex.orderedBuildings(),
      buildingCounts: this.worldIndex.buildingCounts(),
      buildingRuntime: state.buildingRuntime,
      deliveryRecords: state.deliveryRecords,
      progression: state.progression,
      content: state.content,
      technologyRateModifiers: this.technologyRateModifiers(),
      buildingAt: (position: GridPosition) =>
        this.worldIndex.buildingAt(position)
    };
  }

  private playerProjectionState() {
    const state = this.projectionState();
    const effectiveUnlocks = new Set(
      state.progression.unlockedContentIds
    );
    for (const grantId of this.effectiveTechnologyGrantIds()) {
      effectiveUnlocks.add(grantId);
    }
    if (
      effectiveUnlocks.size ===
      state.progression.unlockedContentIds.size
    ) {
      return state;
    }
    return {
      ...state,
      progression: {
        ...state.progression,
        unlockedContentIds: effectiveUnlocks
      }
    };
  }
}

function intersectBounds(
  requested: GridBounds,
  authority: GridBounds
): GridBounds | null {
  const minX = Math.max(requested.minX, authority.minX);
  const maxX = Math.min(requested.maxX, authority.maxX);
  const minY = Math.max(requested.minY, authority.minY);
  const maxY = Math.min(requested.maxY, authority.maxY);
  if (minX <= maxX && minY <= maxY) {
    return { minX, maxX, minY, maxY };
  }
  return null;
}

function positionInside(position: GridPosition, bounds: GridBounds): boolean {
  return position.x >= bounds.minX && position.x <= bounds.maxX &&
    position.y >= bounds.minY && position.y <= bounds.maxY;
}
