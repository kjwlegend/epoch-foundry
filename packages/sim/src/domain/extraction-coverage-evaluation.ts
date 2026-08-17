import type {
  BuildingDefinitionId,
  ExtractionGroupId,
  GridPosition,
  ResourceNodeId,
  SimBuildingDefinition,
  SimulationContent
} from "./simulation-model";
import {
  findResourceExtractionProfile,
  findSimResourceNodeDefinition,
  type CompiledSimulationContent
} from "./simulation-content";
import type { ResolvedBuildingSpatialLayout } from "./building-spatial-layout";
import {
  comparePositions,
  resourceAt
} from "../world/world-query";

export interface ExtractionSourceBinding {
  readonly position: GridPosition;
  readonly resourceNodeId: ResourceNodeId;
}

export type ExtractionCoverageFailureReason =
  | "extractor-needs-resource"
  | "extractor-wrong-resource"
  | "extractor-mixed-resources"
  | "extractor-needs-single-source";

export type ExtractionCoverageEvaluation =
  | {
      readonly ok: true;
      readonly sources: readonly ExtractionSourceBinding[];
      readonly supportedResourceNodeIds: readonly ResourceNodeId[];
    }
  | {
      readonly ok: false;
      readonly reason: ExtractionCoverageFailureReason;
      readonly footprint: readonly GridPosition[];
      readonly actualSources: readonly ExtractionSourceBinding[];
      readonly supportedResourceNodeIds: readonly ResourceNodeId[];
    };

export function evaluateExtractionCoverage(
  definition: Pick<
    SimBuildingDefinition,
    "id" | "runtimeKind" | "extractionCoverage"
  >,
  layout: Pick<
    ResolvedBuildingSpatialLayout,
    "anchor" | "footprint"
  >,
  seed: number,
  content: SimulationContent,
  compiledContent: CompiledSimulationContent
): ExtractionCoverageEvaluation {
  const coverage = definition.extractionCoverage;
  if (definition.runtimeKind !== "extractor") {
    return {
      ok: true,
      sources: [],
      supportedResourceNodeIds: []
    };
  }
  if (!coverage) {
    throw new Error(
      `Extractor ${definition.id} has no extraction coverage`
    );
  }

  const supportedResourceNodeIds = supportedResourceNodes(
    definition.id,
    coverage.supportedGroupIds,
    content,
    compiledContent
  );
  const candidateCells =
    coverage.sourceCells === "anchor"
      ? [layout.anchor]
      : layout.footprint;
  const actualSources = collectResourceSources(
    candidateCells,
    seed,
    content
  );
  const failureContext = {
    footprint: layout.footprint.map((position) => ({
      ...position
    })),
    actualSources,
    supportedResourceNodeIds
  } as const;

  if (actualSources.length === 0) {
    return {
      ok: false,
      reason: "extractor-needs-resource",
      ...failureContext
    };
  }
  if (actualSources.length > coverage.maxSources) {
    return {
      ok: false,
      reason: "extractor-needs-single-source",
      ...failureContext
    };
  }

  const supportedIds = new Set<ResourceNodeId>(
    supportedResourceNodeIds
  );
  if (
    actualSources.some(
      (source) => !supportedIds.has(source.resourceNodeId)
    )
  ) {
    return {
      ok: false,
      reason: "extractor-wrong-resource",
      ...failureContext
    };
  }
  if (actualSources.length < coverage.minSources) {
    return {
      ok: false,
      reason: "extractor-needs-resource",
      ...failureContext
    };
  }
  if (
    coverage.requireSameResourceNodeId &&
    new Set(
      actualSources.map((source) => source.resourceNodeId)
    ).size > 1
  ) {
    return {
      ok: false,
      reason: "extractor-mixed-resources",
      ...failureContext
    };
  }

  return {
    ok: true,
    sources: actualSources,
    supportedResourceNodeIds
  };
}

function collectResourceSources(
  positions: readonly GridPosition[],
  seed: number,
  content: SimulationContent
): ExtractionSourceBinding[] {
  const sources: ExtractionSourceBinding[] = [];
  for (const position of positions) {
    const resourceNodeId = resourceAt(position, seed, content);
    if (!resourceNodeId) continue;
    sources.push({
      position: { ...position },
      resourceNodeId
    });
  }
  return sources.sort((first, second) =>
    comparePositions(first.position, second.position)
  );
}

function supportedResourceNodes(
  buildingId: BuildingDefinitionId,
  supportedGroupIds: readonly ExtractionGroupId[],
  content: SimulationContent,
  compiledContent: CompiledSimulationContent
): ResourceNodeId[] {
  const supportedGroups = new Set(supportedGroupIds);
  return content.resourceNodes
    .filter((resourceNode) => {
      const compiledNode = findSimResourceNodeDefinition(
        compiledContent,
        resourceNode.id
      );
      return (
        compiledNode !== null &&
        supportedGroups.has(compiledNode.extractionGroupId) &&
        findResourceExtractionProfile(
          compiledContent,
          compiledNode.id,
          buildingId
        ) !== null
      );
    })
    .map((resourceNode) => resourceNode.id)
    .sort();
}
