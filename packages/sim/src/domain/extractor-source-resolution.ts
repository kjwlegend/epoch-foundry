import {
  evaluateExtractionCoverage
} from "./extraction-coverage-evaluation";
import {
  resolveBuildingSpatialLayout
} from "./building-spatial-layout";
import type {
  ExtractionSourceState,
  ExtractorBuilding,
  GridPosition,
  ResourceExtractionProfile,
  SimResourceNodeDefinition,
  SimulationContent
} from "./simulation-model";
import {
  requireResourceExtractionProfile,
  requireSimBuildingDefinition,
  requireSimResourceNodeDefinition,
  type CompiledSimulationContent
} from "./simulation-content";
import {
  comparePositions,
  positionKey,
  resourceAt
} from "../world/world-query";

export interface ResolvedExtractorSource {
  readonly position: GridPosition;
  readonly resourceNode: SimResourceNodeDefinition;
  readonly profile: ResourceExtractionProfile;
}

export interface ResolvedExtractorRuntimeSource
  extends ResolvedExtractorSource {
  readonly state: ExtractionSourceState;
}

export function resolveExtractorSources(
  building: ExtractorBuilding,
  seed: number,
  content: SimulationContent,
  compiledContent: CompiledSimulationContent
): readonly ResolvedExtractorSource[] {
  const context = `extractor.${positionKey(building.position)}`;
  const definition = requireSimBuildingDefinition(
    compiledContent,
    building.buildingId,
    context
  );
  const layout = resolveBuildingSpatialLayout(
    definition,
    building.position,
    building.direction
  );
  if (!layout.ok) {
    throw new Error(
      `Extractor at ${positionKey(
        building.position
      )} resolves unsafe coordinate ${positionKey(layout.position)}`
    );
  }
  const coverage = evaluateExtractionCoverage(
    definition,
    layout.layout,
    seed,
    content,
    compiledContent
  );
  if (!coverage.ok) {
    if (
      coverage.reason === "extractor-needs-resource" &&
      coverage.actualSources.length === 0
    ) {
      throw new Error(
        `Extractor at ${positionKey(
          building.position
        )} has no resource node`
      );
    }
    throw new Error(
      `Extractor at ${positionKey(
        building.position
      )} has invalid coverage: ${coverage.reason}`
    );
  }
  return coverage.sources.map((source) => ({
    position: { ...source.position },
    resourceNode: requireSimResourceNodeDefinition(
      compiledContent,
      source.resourceNodeId,
      context
    ),
    profile: requireResourceExtractionProfile(
      compiledContent,
      source.resourceNodeId,
      building.buildingId,
      context
    )
  }));
}

export function resolveExtractorRuntimeSources(
  building: ExtractorBuilding,
  seed: number,
  content: SimulationContent,
  compiledContent: CompiledSimulationContent
): readonly ResolvedExtractorRuntimeSource[] {
  const context = `extractor.${positionKey(building.position)}`;
  if (building.sourceStates.length === 0) {
    throw new Error(
      `Extractor at ${positionKey(
        building.position
      )} has no bound resource source`
    );
  }

  return building.sourceStates.map((state, index) => {
    const previous = building.sourceStates[index - 1];
    if (
      previous &&
      comparePositions(previous.position, state.position) >= 0
    ) {
      throw new Error(
        `Extractor at ${positionKey(
          building.position
        )} sourceStates must preserve unique y-x order`
      );
    }
    const resourceNodeId = resourceAt(
      state.position,
      seed,
      content
    );
    if (!resourceNodeId) {
      throw new Error(
        `Extractor at ${positionKey(
          building.position
        )} has no resource node at bound source ${positionKey(
          state.position
        )}`
      );
    }
    return {
      position: { ...state.position },
      resourceNode: requireSimResourceNodeDefinition(
        compiledContent,
        resourceNodeId,
        context
      ),
      profile: requireResourceExtractionProfile(
        compiledContent,
        resourceNodeId,
        building.buildingId,
        context
      ),
      state
    };
  });
}
