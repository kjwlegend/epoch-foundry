import type {
  BuildingDefinitionId,
  ItemId,
  ResourceExtractionProfile,
  ResourceNodeId,
  SimBuildingDefinition,
  SimResourceNodeDefinition,
  SimulationContent
} from "./simulation-model";
import { RESOURCE_SOURCE_BEHAVIOR_IDS } from "./resource-source-behaviors";
import { createResourceExtractionProfileKey } from "./compiled-simulation-content";
import {
  validateExtractionCoverageProfileCompleteness,
  validateExtractionProfileContract
} from "./extraction-profile-contract";
import {
  requireItem,
  requireNonNegativeInteger,
  requirePositiveInteger,
  requireRegisteredBuilding,
  requireResourceNode,
  STABLE_RESOURCE_NODE_ID
} from "./content-validation-rules";

const STABLE_EXTRACTION_GROUP_ID =
  /^extraction-group\.[a-z0-9]+(?:[.-][a-z0-9]+)*$/;

export interface ValidatedResourceNodes {
  readonly ids: ReadonlySet<ResourceNodeId>;
  readonly definitionsById: ReadonlyMap<
    ResourceNodeId,
    SimResourceNodeDefinition
  >;
  readonly extractionProfilesByKey: ReadonlyMap<
    string,
    ResourceExtractionProfile
  >;
}

export function validateResourceNodes(
  content: SimulationContent,
  itemIds: ReadonlySet<ItemId>,
  buildings: ReadonlyMap<
    BuildingDefinitionId,
    SimBuildingDefinition
  >
): ValidatedResourceNodes {
  const resourceNodeIds = new Set<ResourceNodeId>();
  const resourceNodeById = new Map<
    ResourceNodeId,
    SimResourceNodeDefinition
  >();
  const extractionProfilesByKey = new Map<
    string,
    ResourceExtractionProfile
  >();
  const profiledExtractorIds =
    new Set<BuildingDefinitionId>();
  const registeredBehaviors = new Set<string>(
    RESOURCE_SOURCE_BEHAVIOR_IDS
  );
  for (const [index, definition] of content.resourceNodes.entries()) {
    const path = `simulation.resourceNodes[${index}](${definition.id})`;
    if (!STABLE_RESOURCE_NODE_ID.test(definition.id)) {
      throw new Error(`${path}.id has invalid ID ${definition.id}`);
    }
    if (resourceNodeIds.has(definition.id)) {
      throw new Error(
        `simulation.resourceNodes duplicates ${definition.id}`
      );
    }
    resourceNodeIds.add(definition.id);
    resourceNodeById.set(definition.id, definition);
    requireItem(
      itemIds,
      definition.outputItemId,
      `${definition.id}.outputItemId`
    );
    if (!registeredBehaviors.has(definition.behavior)) {
      throw new Error(
        `${definition.id}.behavior has unknown behavior ${definition.behavior}`
      );
    }
    if (
      !STABLE_EXTRACTION_GROUP_ID.test(
        definition.extractionGroupId
      )
    ) {
      throw new Error(
        `${path}.extractionGroupId has invalid ID ${definition.extractionGroupId}`
      );
    }
    if (definition.extractionProfiles.length === 0) {
      throw new Error(
        `${definition.id}.extractionProfiles must not be empty`
      );
    }
    const buildingIds = new Set<string>();
    for (const [profileIndex, profile] of
      definition.extractionProfiles.entries()) {
      const profilePath =
        `${definition.id}.extractionProfiles[${profileIndex}]`;
      const building = requireRegisteredBuilding(
        buildings,
        profile.buildingId,
        `${profilePath}.buildingId`
      );
      if (
        building.runtimeKind !== "extractor" ||
        !building.placeable
      ) {
        throw new Error(
          `${profilePath}.buildingId is not a placeable extractor`
        );
      }
      if (buildingIds.has(profile.buildingId)) {
        throw new Error(
          `${definition.id}.extractionProfiles duplicates ${profile.buildingId}`
        );
      }
      buildingIds.add(profile.buildingId);
      profiledExtractorIds.add(building.id);
      extractionProfilesByKey.set(
        createResourceExtractionProfileKey(
          definition.id,
          profile.buildingId
        ),
        profile
      );
      requirePositiveInteger(
        profile.intervalTicks,
        `${profilePath}.intervalTicks`
      );
      requirePositiveInteger(
        profile.outputAmount,
        `${profilePath}.outputAmount`
      );
      validateExtractionProfileContract(
        definition,
        building,
        profile.outputAmount,
        profilePath
      );
    }
  }
  for (const building of buildings.values()) {
    if (
      building.placeable &&
      building.runtimeKind === "extractor" &&
      !profiledExtractorIds.has(building.id)
    ) {
      throw new Error(
        `${building.id}.extractionCoverage has no matching resourceNodes[*].extractionProfiles`
      );
    }
  }
  validateExtractionCoverageProfileCompleteness(
    [...buildings.values()],
    content.resourceNodes
  );
  if (resourceNodeIds.size === 0) {
    throw new Error("simulation.resourceNodes must not be empty");
  }
  return {
    ids: resourceNodeIds,
    definitionsById: resourceNodeById,
    extractionProfilesByKey
  };
}

export function validateResourceDistribution(
  content: SimulationContent,
  resourceNodeIds: ReadonlySet<string>
): void {
  const distribution = content.resourceDistribution;
  requirePositiveInteger(
    distribution.version,
    "simulation.resourceDistribution.version"
  );
  requireNonNegativeInteger(
    distribution.exclusionRadius,
    "simulation.resourceDistribution.exclusionRadius"
  );
  requirePositiveInteger(
    distribution.densityModulo,
    "simulation.resourceDistribution.densityModulo"
  );
  if (distribution.version >= 5) {
    const bounds = distribution.worldBounds;
    if (
      !bounds || bounds.minX !== -50 || bounds.maxX !== 49 ||
      bounds.minY !== -50 || bounds.maxY !== 49 ||
      distribution.farField !== undefined ||
      distribution.generatedClusterSize !== 2
    ) {
      throw new Error(
        "simulation.resourceDistribution v5 must be finite 100x100 with 2x2 patches"
      );
    }
  }

  const fixedPositions = new Set<string>();
  for (const [index, placement] of
    distribution.fixedPlacements.entries()) {
    const path =
      `simulation.resourceDistribution.fixedPlacements[${index}]`;
    if (
      !Number.isSafeInteger(placement.position.x) ||
      !Number.isSafeInteger(placement.position.y)
    ) {
      throw new Error(`${path}.position must use integer coordinates`);
    }
    const key = `${placement.position.x},${placement.position.y}`;
    if (key === "0,0") {
      throw new Error(`${path}.position overlaps the hub`);
    }
    if (fixedPositions.has(key)) {
      throw new Error(
        `simulation.resourceDistribution.fixedPlacements duplicates ${key}`
      );
    }
    fixedPositions.add(key);
    requireResourceNode(
      resourceNodeIds,
      placement.resourceNodeId,
      `${path}.resourceNodeId`
    );
  }

  const generatedIds = new Set<string>();
  for (const [index, resourceNodeId] of
    distribution.generatedResourceNodeIds.entries()) {
    requireResourceNode(
      resourceNodeIds,
      resourceNodeId,
      `simulation.resourceDistribution.generatedResourceNodeIds[${index}]`
    );
    if (generatedIds.has(resourceNodeId)) {
      throw new Error(
        `simulation.resourceDistribution.generatedResourceNodeIds duplicates ${resourceNodeId}`
      );
    }
    generatedIds.add(resourceNodeId);
  }
  let previousMaxRadius = -1;
  for (const [index, band] of (
    distribution.radialBands ?? []
  ).entries()) {
    const path =
      `simulation.resourceDistribution.radialBands[${index}]`;
    requireNonNegativeInteger(
      band.minRadius,
      `${path}.minRadius`
    );
    requireNonNegativeInteger(
      band.maxRadius,
      `${path}.maxRadius`
    );
    requirePositiveInteger(
      band.densityModulo,
      `${path}.densityModulo`
    );
    if (
      band.minRadius > band.maxRadius ||
      band.minRadius <= previousMaxRadius
    ) {
      throw new Error(`${path} overlaps or has invalid bounds`);
    }
    if (band.resourceNodeIds.length === 0) {
      throw new Error(`${path}.resourceNodeIds must not be empty`);
    }
    for (const [nodeIndex, resourceNodeId] of
      band.resourceNodeIds.entries()) {
      requireResourceNode(
        resourceNodeIds,
        resourceNodeId,
        `${path}.resourceNodeIds[${nodeIndex}]`
      );
    }
    previousMaxRadius = band.maxRadius;
  }

  if (distribution.version === 4 && !distribution.farField) {
    throw new Error(
      `simulation.resourceDistribution.farField is required for version ${distribution.version}`
    );
  }
  const farField = distribution.farField;
  if (!farField) return;
  const farFieldPath = "simulation.resourceDistribution.farField";
  if (
    !Number.isSafeInteger(farField.startRadius) ||
    farField.startRadius < 0
  ) {
    throw new Error(
      `${farFieldPath}.startRadius must be a non-negative integer`
    );
  }
  if (
    !Number.isSafeInteger(farField.blendWidth) ||
    farField.blendWidth <= 0
  ) {
    throw new Error(
      `${farFieldPath}.blendWidth must be a positive integer`
    );
  }
  if (
    !Number.isSafeInteger(farField.macroSize) ||
    farField.macroSize < 8 ||
    farField.macroSize > 256
  ) {
    throw new Error(
      `${farFieldPath}.macroSize must be an integer between 8 and 256`
    );
  }
  if (
    !Number.isSafeInteger(farField.generationVersion) ||
    farField.generationVersion <= 0
  ) {
    throw new Error(
      `${farFieldPath}.generationVersion must be a positive integer`
    );
  }
  if (
    !Number.isSafeInteger(
      farField.startRadius + farField.blendWidth
    )
  ) {
    throw new Error(
      `${farFieldPath}.startRadius + blendWidth exceeds the safe integer range`
    );
  }
  if (
    !Array.isArray(farField.resourceNodeIds) ||
    farField.resourceNodeIds.length === 0
  ) {
    throw new Error(
      `${farFieldPath}.resourceNodeIds must not be empty`
    );
  }
  const farFieldResourceNodeIds = new Set<string>();
  for (const [index, resourceNodeId] of
    farField.resourceNodeIds.entries()) {
    requireResourceNode(
      resourceNodeIds,
      resourceNodeId,
      `${farFieldPath}.resourceNodeIds[${index}]`
    );
    if (farFieldResourceNodeIds.has(resourceNodeId)) {
      throw new Error(
        `${farFieldPath}.resourceNodeIds duplicates ${resourceNodeId}`
      );
    }
    farFieldResourceNodeIds.add(resourceNodeId);
  }
}
