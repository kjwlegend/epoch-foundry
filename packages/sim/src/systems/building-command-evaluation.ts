import {
  evaluateBuildingPlacement,
  type BuildingPlacementEvaluation
} from "../domain/building-placement";
import type {
  BuildingDefinitionId,
  BuildingState,
  Direction,
  GridBounds,
  GridPosition,
  SimulationContent
} from "../domain/simulation-model";
import {
  findSimBuildingDefinition,
  requireSimBuildingDefinition,
  type CompiledSimulationContent
} from "../domain/simulation-content";
import { positionKey } from "../world/world-query";
import type { SimulationWorldIndex } from "./simulation-world-index";
import type { HubSpatialAuthority } from "../domain/hub-spatial-authority";

export interface BuildingCommandEvaluationContext {
  readonly seed: number;
  readonly content: SimulationContent;
  readonly compiledContent: CompiledSimulationContent;
  readonly worldIndex: SimulationWorldIndex;
  readonly scenarioBounds: GridBounds | null;
  readonly hubSpatial: HubSpatialAuthority;
  readonly isContentUnlocked: (contentId: string) => boolean;
  readonly isResourceNodeExtractionUnlocked: (
    resourceNodeId: string
  ) => boolean;
  readonly firstUnexploredPosition: (
    footprint: readonly GridPosition[]
  ) => GridPosition | null;
}

export interface BuildingRotationEvaluation {
  readonly building: BuildingState | null;
  readonly evaluation: BuildingPlacementEvaluation;
}

export function resolveBuildingCommandPlacementDirection(
  context: Pick<
    BuildingCommandEvaluationContext,
    "compiledContent"
  >,
  buildingId: BuildingDefinitionId,
  direction?: Direction
): Direction | null {
  if (direction !== undefined && direction !== null) return direction;
  const definition = findSimBuildingDefinition(
    context.compiledContent,
    buildingId
  );
  return definition === null || definition.rotatable === false ||
    definition.footprint.length === 1
    ? 0
    : null;
}

export function evaluateBuildingCommandPlacement(
  context: BuildingCommandEvaluationContext,
  buildingId: BuildingDefinitionId,
  position: GridPosition,
  direction: Direction
): BuildingPlacementEvaluation {
  const definition = findSimBuildingDefinition(
    context.compiledContent,
    buildingId
  );
  const evaluation = evaluateBuildingPlacement(
    definition,
    position,
    direction,
    context.seed,
    definition ? context.isContentUnlocked(definition.id) : false,
    context.content,
    context.compiledContent,
    (footprint) =>
      context.worldIndex.firstOccupancyConflict(footprint),
    {
      bounds: context.scenarioBounds,
      hub: context.hubSpatial
    }
  );
  if (
    evaluation.ok &&
    evaluation.sources.some(
      ({ resourceNodeId }) =>
        !context.isResourceNodeExtractionUnlocked(resourceNodeId)
    )
  ) {
    return {
      ok: false,
      result: { ok: false, reason: "locked" }
    };
  }
  if (evaluation.ok) {
    const unexplored = context.firstUnexploredPosition(
      evaluation.layout.footprint
    );
    if (unexplored) {
      return {
        ok: false,
        result: {
          ok: false,
          reason: "unexplored-area",
          details: { position: unexplored }
        }
      };
    }
  }
  return evaluation;
}

export function evaluateBuildingCommandRotation(
  context: BuildingCommandEvaluationContext,
  position: GridPosition,
  direction: Direction
): BuildingRotationEvaluation {
  const building = context.worldIndex.buildingAt(position);
  if (!building) {
    return {
      building: null,
      evaluation: {
        ok: false,
        result: { ok: false, reason: "invalid-position" }
      }
    };
  }
  const definition = requireSimBuildingDefinition(
    context.compiledContent,
    building.buildingId,
    "checkBuildingRotation"
  );
  if (definition.rotatable === false && direction !== 0) {
    return {
      building,
      evaluation: {
        ok: false,
        result: { ok: false, reason: "invalid-direction" }
      }
    };
  }
  const anchorKey = positionKey(building.position);
  const evaluation = evaluateBuildingPlacement(
      definition,
      building.position,
      direction,
      context.seed,
      true,
      context.content,
      context.compiledContent,
      (footprint) =>
        context.worldIndex.firstOccupancyConflict(
          footprint,
          anchorKey
        ),
      {
        bounds: context.scenarioBounds,
        hub: context.hubSpatial
      }
    );
  if (
    evaluation.ok &&
    building.kind === "extractor" &&
    !sameSourcePositions(
      building.sourceStates,
      evaluation.sources
    )
  ) {
    return {
      building,
      evaluation: {
        ok: false,
        result: {
          ok: false,
          reason: "extractor-needs-resource",
          details: {
            footprint: evaluation.layout.footprint,
            actualSources: evaluation.sources,
            supportedResourceNodeIds:
              evaluation.supportedResourceNodeIds
          }
        }
      }
    };
  }
  return {
    building,
    evaluation
  };
}

function sameSourcePositions(
  current: readonly { readonly position: GridPosition }[],
  next: readonly { readonly position: GridPosition }[]
): boolean {
  return (
    current.length === next.length &&
    current.every(
      (source, index) =>
        source.position.x === next[index]?.position.x &&
        source.position.y === next[index]?.position.y
    )
  );
}
