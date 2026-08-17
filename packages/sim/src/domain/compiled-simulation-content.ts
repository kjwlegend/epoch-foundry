import type {
  BuildingDefinitionId,
  ItemId,
  ResourceExtractionProfile,
  ResourceNodeId,
  SimBuildingDefinition,
  SimRecipeDefinition,
  SimItemStackDefinition,
  SimResourceNodeDefinition,
  SimulationContent
} from "./simulation-model";

export interface CompiledSimulationContent {
  readonly buildingDefinitionById: ReadonlyMap<
    BuildingDefinitionId,
    SimBuildingDefinition
  >;
  readonly processorRecipeByBuildingId: ReadonlyMap<
    BuildingDefinitionId,
    CompiledSimRecipeDefinition
  >;
  readonly processorRecipesByBuildingId: ReadonlyMap<
    BuildingDefinitionId,
    readonly CompiledSimRecipeDefinition[]
  >;
  readonly recipeById: ReadonlyMap<
    string,
    CompiledSimRecipeDefinition
  >;
  readonly resourceNodeById: ReadonlyMap<
    ResourceNodeId,
    SimResourceNodeDefinition
  >;
  readonly extractionProfileByResourceNodeAndBuildingId:
    ReadonlyMap<string, ResourceExtractionProfile>;
}

export interface CompiledSimRecipeDefinition
  extends SimRecipeDefinition {
  readonly input: readonly SimItemStackDefinition[];
  readonly output: readonly SimItemStackDefinition[];
}

export function findSimBuildingDefinition(
  compiled: CompiledSimulationContent,
  buildingId: BuildingDefinitionId
): SimBuildingDefinition | null {
  return compiled.buildingDefinitionById.get(buildingId) ?? null;
}

export function requireSimBuildingDefinition(
  compiled: CompiledSimulationContent,
  buildingId: BuildingDefinitionId,
  path: string
): SimBuildingDefinition {
  const definition = findSimBuildingDefinition(compiled, buildingId);
  if (!definition) {
    throw new Error(`${path} references unknown building ${buildingId}`);
  }
  return definition;
}

export function findProcessorRecipe(
  compiled: CompiledSimulationContent,
  buildingId: BuildingDefinitionId
): CompiledSimRecipeDefinition | null {
  return (
    compiled.processorRecipeByBuildingId.get(buildingId) ?? null
  );
}

export function findProcessorRecipes(
  compiled: CompiledSimulationContent,
  buildingId: BuildingDefinitionId
): readonly CompiledSimRecipeDefinition[] {
  return compiled.processorRecipesByBuildingId.get(buildingId) ?? [];
}

export function findProcessorRecipeById(
  compiled: CompiledSimulationContent,
  buildingId: BuildingDefinitionId,
  recipeId: string
): CompiledSimRecipeDefinition | null {
  const recipe = compiled.recipeById.get(recipeId);
  return recipe?.processorBuildingIds.includes(buildingId)
    ? recipe
    : null;
}

export function findSimResourceNodeDefinition(
  compiled: CompiledSimulationContent,
  resourceNodeId: ResourceNodeId
): SimResourceNodeDefinition | null {
  return compiled.resourceNodeById.get(resourceNodeId) ?? null;
}

export function requireSimResourceNodeDefinition(
  compiled: CompiledSimulationContent,
  resourceNodeId: ResourceNodeId,
  path: string
): SimResourceNodeDefinition {
  const definition = findSimResourceNodeDefinition(
    compiled,
    resourceNodeId
  );
  if (!definition) {
    throw new Error(
      `${path} references unknown resource node ${resourceNodeId}`
    );
  }
  return definition;
}

export function findResourceExtractionProfile(
  compiled: CompiledSimulationContent,
  resourceNodeId: ResourceNodeId,
  buildingId: BuildingDefinitionId
): ResourceExtractionProfile | null {
  return (
    compiled.extractionProfileByResourceNodeAndBuildingId.get(
      createResourceExtractionProfileKey(resourceNodeId, buildingId)
    ) ?? null
  );
}

export function requireResourceExtractionProfile(
  compiled: CompiledSimulationContent,
  resourceNodeId: ResourceNodeId,
  buildingId: BuildingDefinitionId,
  path: string
): ResourceExtractionProfile {
  const profile = findResourceExtractionProfile(
    compiled,
    resourceNodeId,
    buildingId
  );
  if (!profile) {
    throw new Error(
      `${path} has no extraction profile for ${buildingId}`
    );
  }
  return profile;
}

export function requireKnownItemId(
  content: Pick<SimulationContent, "itemIds">,
  itemId: ItemId,
  path: string
): ItemId {
  if (!content.itemIds.includes(itemId)) {
    throw new Error(`${path} references unknown item ${itemId}`);
  }
  return itemId;
}

export function createResourceExtractionProfileKey(
  resourceNodeId: ResourceNodeId,
  buildingId: BuildingDefinitionId
): string {
  return `${resourceNodeId}\u0000${buildingId}`;
}
