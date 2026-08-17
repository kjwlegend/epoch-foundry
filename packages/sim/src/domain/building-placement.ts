import {
  type BuildingState,
  type Direction,
  type GridBounds,
  type GridPosition,
  type ResourceNodeId,
  type SimBuildingDefinition,
  type SimulationContent
} from "./simulation-model";
import type {
  PlacementFailure,
  PlacementResult
} from "./building-command-results";
import {
  resolveBuildingSpatialLayout,
  type ResolvedBuildingSpatialLayout
} from "./building-spatial-layout";
import {
  evaluateExtractionCoverage,
  type ExtractionSourceBinding
} from "./extraction-coverage-evaluation";
import type { CompiledSimulationContent } from "./simulation-content";
import type { CompiledSimRecipeDefinition } from "./compiled-simulation-content";
import { normalizePosition } from "./building-state";
import {
  isHubFootprintPosition,
  isPositionInsideBounds,
  type HubSpatialAuthority
} from "./hub-spatial-authority";

export type BuildingPlacementEvaluation =
  | {
      readonly ok: true;
      readonly result: Extract<PlacementResult, { readonly ok: true }>;
      readonly definition: SimBuildingDefinition;
      readonly layout: ResolvedBuildingSpatialLayout;
      readonly sources: readonly ExtractionSourceBinding[];
      readonly supportedResourceNodeIds: readonly ResourceNodeId[];
    }
  | {
      readonly ok: false;
      readonly result: PlacementFailure;
    };

export function evaluateBuildingPlacement(
  definition: SimBuildingDefinition | null,
  position: GridPosition,
  direction: Direction,
  seed: number,
  contentUnlocked: boolean,
  content: SimulationContent,
  compiledContent: CompiledSimulationContent,
  firstConflict: (
    footprint: readonly GridPosition[]
  ) => GridPosition | null,
  spatialPolicy: {
    readonly bounds: GridBounds | null;
    readonly hub: HubSpatialAuthority;
  }
): BuildingPlacementEvaluation {
  if (!definition) {
    return failure("unknown-building");
  }
  if (
    !definition.placeable ||
    definition.runtimeKind === "hub"
  ) {
    return failure("not-placeable");
  }
  if (!contentUnlocked) {
    return failure("locked");
  }
  const spatial = resolveBuildingSpatialLayout(
    definition,
    position,
    direction
  );
  if (!spatial.ok) {
    return failure("invalid-position");
  }
  const outOfBounds = firstOutOfBoundsCell(
    spatial.layout,
    spatialPolicy.bounds
  );
  if (outOfBounds) {
    return {
      ok: false,
      result: {
        ok: false,
        reason: "scenario.out-of-bounds",
        details: { position: { ...outOfBounds } }
      }
    };
  }
  const hubCell = spatial.layout.footprint.find((cell) =>
    isHubFootprintPosition(cell, spatialPolicy.hub)
  );
  if (hubCell) {
    return {
      ok: false,
      result: {
        ok: false,
        reason: "hub",
        details: { position: { ...hubCell } }
      }
    };
  }
  const occupiedCell = firstConflict(spatial.layout.footprint);
  if (occupiedCell) {
    return {
      ok: false,
      result: {
        ok: false,
        reason: "occupied",
        details: { position: { ...occupiedCell } }
      }
    };
  }
  const coverage = evaluateExtractionCoverage(
    definition,
    spatial.layout,
    seed,
    content,
    compiledContent
  );
  if (!coverage.ok) {
    return {
      ok: false,
      result: {
        ok: false,
        reason: coverage.reason,
        details: {
          footprint: coverage.footprint,
          actualSources: coverage.actualSources,
          supportedResourceNodeIds:
            coverage.supportedResourceNodeIds
        }
      }
    };
  }
  return {
    ok: true,
    result: {
      ok: true,
      buildingId: definition.id,
      runtimeKind: definition.runtimeKind
    },
    definition,
    layout: spatial.layout,
    sources: coverage.sources,
    supportedResourceNodeIds:
      coverage.supportedResourceNodeIds
  };
}

function firstOutOfBoundsCell(
  layout: ResolvedBuildingSpatialLayout,
  bounds: GridBounds | null
): GridPosition | null {
  if (!bounds) return null;
  for (const cell of layout.footprint) {
    if (!isPositionInsideBounds(cell, bounds)) return { ...cell };
  }
  for (const port of layout.portTargets) {
    if (!isPositionInsideBounds(port.position, bounds)) {
      return { ...port.position };
    }
  }
  return null;
}

function failure(
  reason: Extract<
    PlacementFailure,
    {
      readonly reason:
        | "invalid-position"
        | "invalid-direction"
        | "unknown-building"
        | "not-placeable"
        | "locked";
    }
  >["reason"]
): BuildingPlacementEvaluation {
  return {
    ok: false,
    result: {
      ok: false,
      reason
    }
  };
}

export function createPlacedBuilding(
  definition: SimBuildingDefinition,
  position: GridPosition,
  direction: Direction,
  sources: readonly ExtractionSourceBinding[] = [],
  recipes: readonly CompiledSimRecipeDefinition[] = [],
  initialRecipeId: string | null = recipes[0]?.id ?? null
): BuildingState {
  if (
    !definition.placeable ||
    definition.runtimeKind === "hub"
  ) {
    throw new Error(
      `Cannot create non-placeable building ${definition.id}`
    );
  }
  const normalizedPosition = normalizePosition(position);
  const kind = definition.runtimeKind;
  const base = {
    buildingId: definition.id,
    position: normalizedPosition,
    direction
  };
  if (kind === "belt") {
    return {
      ...base,
      kind,
      item: null
    };
  }
  if (kind === "extractor") {
    return {
      ...base,
      kind,
      sourceStates: sources.map((source) => ({
        position: { ...source.position },
        cycleTicks: 0
      })),
      outputQueue: []
    };
  }
  if (kind === "splitter") {
    return {
      ...base,
      kind,
      item: null,
      nextOutputPortId: "output.left"
    };
  }
  if (kind === "splitter-four-phase") {
    return {
      ...base,
      kind,
      inputLeftItem: null,
      inputRightItem: null,
      nextPreferredInputPortId: "input.left",
      distributionPhaseIndex: 0
    };
  }
  if (kind === "passive") {
    return {
      ...base,
      kind,
      item: null
    };
  }
  if (requiresBufferedProcessor(recipes)) {
    return {
      ...base,
      kind,
      item: null,
      processingTicks: 0,
      selectedRecipeId: initialRecipeId,
      activeRecipeId: null,
      inputBuffer: [],
      activeInputItems: [],
      outputQueue: []
    };
  }
  return {
    ...base,
    kind,
    item: null,
    processingTicks: 0
  };
}

function requiresBufferedProcessor(
  recipes: readonly CompiledSimRecipeDefinition[]
): boolean {
  return recipes.length > 1 || recipes.some(
    (recipe) =>
      recipe.input.length !== 1 ||
      recipe.output.length !== 1 ||
      recipe.input[0]?.amount !== 1 ||
      recipe.output[0]?.amount !== 1
  );
}
