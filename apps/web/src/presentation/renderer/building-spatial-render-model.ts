import {
  resolveBuildingSpatialLayout,
  type BuildingDefinitionId,
  type BuildingSnapshot,
  type Direction,
  type GridPosition,
  type ResolvedBuildingPortTarget,
  type ResolvedBuildingSpatialLayout
} from "@fluxloom/sim";

export interface BuildingRenderDefinition {
  readonly id: BuildingDefinitionId;
  readonly footprint: readonly {
    readonly right: number;
    readonly back: number;
  }[];
  readonly ports: readonly {
    readonly id: string;
    readonly kind: "input" | "output";
    readonly side: "front" | "back" | "left" | "right" | "all";
    readonly offset: {
      readonly right: number;
      readonly back: number;
    };
  }[];
  readonly stats: {
    readonly outputQueueCapacity?: number;
    readonly progressPerTick?: number;
  };
}

export interface BuildingRenderCatalog {
  readonly buildings: readonly BuildingRenderDefinition[];
}

export interface BuildingSpatialRenderModel {
  readonly buildingId: BuildingDefinitionId;
  readonly direction: Direction;
  readonly anchor: GridPosition;
  readonly footprint: readonly GridPosition[];
  readonly portTargets: readonly ResolvedBuildingPortTarget[];
  readonly outputTarget: GridPosition | null;
  readonly sourcePositions: readonly GridPosition[];
  readonly outputQueueCapacity: number | null;
}

export function maximumBuildingAnchorReach(
  catalog: BuildingRenderCatalog
): number {
  return catalog.buildings.reduce(
    (maximum, definition) =>
      Math.max(
        maximum,
        ...definition.footprint.map((offset) =>
          Math.max(Math.abs(offset.right), Math.abs(offset.back))
        )
      ),
    0
  );
}

const SPECIALIZED_EXTRACTOR_IDS = new Set<BuildingDefinitionId>([
  "building.extractor.forestry",
  "building.extractor.surface-mine"
]);

export function buildingSpatialRenderModel(
  building: BuildingSnapshot,
  catalog: BuildingRenderCatalog
): BuildingSpatialRenderModel {
  const { definition, layout } = requiredSpatialLayout(
    building.buildingId,
    building.position,
    building.direction,
    catalog
  );
  return {
    buildingId: building.buildingId,
    direction: building.direction,
    anchor: layout.anchor,
    footprint: layout.footprint,
    portTargets: layout.portTargets,
    outputTarget: layout.outputTarget,
    sourcePositions:
      building.kind === "extractor"
        ? building.sourceStates.map(({ position }) => ({
            ...position
          }))
        : [],
    outputQueueCapacity:
      definition.stats.outputQueueCapacity ?? null
  };
}

export function buildingFootprintCells(
  building: BuildingSnapshot,
  catalog: BuildingRenderCatalog
): readonly GridPosition[] {
  return buildingSpatialRenderModel(building, catalog).footprint;
}

export function isSpecializedExtractor(
  building: Pick<BuildingSnapshot, "buildingId" | "kind">
): boolean {
  return (
    building.kind === "extractor" &&
    SPECIALIZED_EXTRACTOR_IDS.has(building.buildingId)
  );
}

function requiredSpatialLayout(
  buildingId: BuildingDefinitionId,
  position: GridPosition,
  direction: Direction,
  catalog: BuildingRenderCatalog
): {
  readonly definition: BuildingRenderDefinition;
  readonly layout: ResolvedBuildingSpatialLayout;
} {
  const definition = catalog.buildings.find(
    (candidate) => candidate.id === buildingId
  );
  if (!definition) {
    throw new Error(`Missing building definition ${buildingId}`);
  }
  const result = resolveBuildingSpatialLayout(
    definition,
    position,
    direction
  );
  if (!result.ok) {
    throw new Error(
      `Unsafe render layout ${buildingId} at ${result.position.x},${result.position.y}`
    );
  }
  return {
    definition,
    layout: result.layout
  };
}
