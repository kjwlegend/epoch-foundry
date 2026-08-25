import type {
  BuildingDefinitionId,
  BuildingRuntimeKind,
  Direction,
  GridPosition,
  ItemState,
  SimItemStackDefinition,
  RecipeId,
  ResourceNodeId
} from "./simulation-model";

export interface SpatialConflictDetails {
  readonly position: GridPosition;
}

export interface ExtractionPlacementDetails {
  readonly footprint: readonly GridPosition[];
  readonly actualSources: readonly {
    readonly position: GridPosition;
    readonly resourceNodeId: ResourceNodeId;
  }[];
  readonly supportedResourceNodeIds: readonly ResourceNodeId[];
}

export type PlacementFailure =
  | {
      readonly ok: false;
      readonly reason:
        | "invalid-position"
        | "invalid-direction"
        | "unknown-building"
        | "not-placeable"
        | "locked";
    }
  | {
      readonly ok: false;
      readonly reason:
        | "occupied"
        | "hub"
        | "scenario.out-of-bounds"
        | "unexplored-area";
      readonly details: SpatialConflictDetails;
    }
  | {
      readonly ok: false;
      readonly reason:
        | "extractor-needs-resource"
        | "extractor-wrong-resource"
        | "extractor-mixed-resources"
        | "extractor-needs-single-source";
      readonly details: ExtractionPlacementDetails;
    }
  | {
      readonly ok: false;
      readonly reason: "insufficient-stock";
      readonly details: {
        readonly missingItems: readonly SimItemStackDefinition[];
      };
    };

export type PlacementResult =
  | {
      readonly ok: true;
      readonly buildingId: BuildingDefinitionId;
      readonly runtimeKind: BuildingRuntimeKind;
    }
  | PlacementFailure;

export type BuildingRotationCheckResult =
  | {
      readonly ok: true;
      readonly buildingId: BuildingDefinitionId;
      readonly position: GridPosition;
      readonly from: Direction;
      readonly to: Direction;
    }
  | PlacementFailure
  | {
      readonly ok: false;
      readonly reason: "building-not-found";
    };

export type BuildingRemovalResult =
  | {
      readonly ok: true;
      readonly buildingId: BuildingDefinitionId;
      readonly position: GridPosition;
      readonly heldItems: readonly ItemState[];
    }
  | {
      readonly ok: false;
      readonly reason:
        | "invalid-position"
        | "building-not-found"
        | "building-not-empty";
    };

export type BuildingRecipeSelectionResult =
  | {
      readonly ok: true;
      readonly buildingId: BuildingDefinitionId;
      readonly position: GridPosition;
      readonly recipeId: RecipeId;
    }
  | {
      readonly ok: false;
      readonly reason:
        | "invalid-position"
        | "building-not-found"
        | "not-processor"
        | "unsupported-recipe"
        | "recipe-locked"
        | "processor-busy";
    };
