import type { CivilizationEraTransitionDefinition } from "@fluxloom/sim";
import type {
  EraContentSlice,
  EraExternalReferences
} from "./era-content-slice";

const STABLE_ID = /^[a-z][a-z0-9]*(?:[.-][a-z0-9]+)+$/;

type ReferenceFamily = keyof EraExternalReferences;
type ReferencePublication = "runtime" | "withheld";
type ReferenceState = Readonly<{
  local: Readonly<Record<ReferenceFamily, ReadonlySet<string>>>;
  localRuntimeTechnologyIds: ReadonlySet<string>;
  external: Readonly<Record<ReferenceFamily, ReadonlySet<string>>>;
  deferred: Readonly<Record<ReferenceFamily, ReadonlySet<string>>>;
  usedExternal: Readonly<Record<ReferenceFamily, Set<string>>>;
  usedRuntimeExternal: Readonly<Record<ReferenceFamily, Set<string>>>;
  usedWithheldExternal: Readonly<Record<ReferenceFamily, Set<string>>>;
}>;

export function validateEraSlice(slice: EraContentSlice): EraContentSlice {
  if (!slice || typeof slice !== "object") {
    throw new Error("Era content slice is required");
  }
  const state = createReferenceState(slice);
  validateTransition(slice, state);
  validateResourceNodes(slice, state);
  validateBuildings(slice, state);
  validateRecipes(slice, state);
  validateTechnologies(slice, state);
  validateBuildCatalog(slice, state);
  validateWorldSlice(slice);
  rejectUnusedExternalReferences(state);
  return slice;
}

function createReferenceState(slice: EraContentSlice): ReferenceState {
  if (
    slice.referenceManifest.contract !== "era-cross-reference-manifest-v1" ||
    slice.referenceManifest.references !== slice.externalReferences
  ) {
    throw new Error(
      `${slice.era.id} cross-era reference manifest is not the compatibility authority`
    );
  }
  const local = {
    itemIds: uniqueIds(slice.items.map(({ id }) => id), "era items"),
    resourceNodeIds: uniqueIds(
      slice.resourceNodes.map(({ id }) => id),
      "era resource nodes"
    ),
    buildingIds: uniqueIds(
      slice.buildings.map(({ id }) => id),
      "era buildings"
    ),
    recipeIds: uniqueIds(slice.recipes.map(({ id }) => id), "era recipes"),
    technologyIds: uniqueIds(
      slice.technologies.pathNodes.map(({ technologyId }) => technologyId),
      "era technologies"
    ),
    buildCatalogCategoryIds: uniqueIds(
      slice.buildCatalog.categories.map(({ id }) => id),
      "era build catalog categories"
    ),
    buildCatalogGroupIds: uniqueIds(
      slice.buildCatalog.groups.map(({ id }) => id),
      "era build catalog groups"
    )
  } satisfies Record<ReferenceFamily, ReadonlySet<string>>;
  const localRuntimeTechnologyIds = new Set(
    slice.technologies.pathNodes
      .filter(({ runtimePublicationAllowed }) => runtimePublicationAllowed)
      .map(({ technologyId }) => technologyId)
  );
  const external = Object.fromEntries(
    Object.entries(slice.externalReferences).map(([family, ids]) => [
      family,
      uniqueIds(ids, `external ${family}`)
    ])
  ) as unknown as Record<ReferenceFamily, ReadonlySet<string>>;
  const deferred = Object.fromEntries(
    Object.entries(
      slice.referenceManifest.deferredByPublicationBoundary
    ).map(([family, ids]) => [
      family,
      uniqueIds(ids, `deferred external ${family}`)
    ])
  ) as unknown as Record<ReferenceFamily, ReadonlySet<string>>;
  const createUsage = () => Object.fromEntries(
    Object.keys(local).map((family) => [family, new Set<string>()])
  ) as unknown as Record<ReferenceFamily, Set<string>>;
  const usedExternal = createUsage();
  const usedRuntimeExternal = createUsage();
  const usedWithheldExternal = createUsage();

  for (const family of Object.keys(local) as ReferenceFamily[]) {
    for (const id of external[family]) {
      if (local[family].has(id)) {
        throw new Error(`External ${family} repeats local ID ${id}`);
      }
    }
    for (const id of deferred[family]) {
      if (!external[family].has(id)) {
        throw new Error(`Deferred external ${family} is undeclared: ${id}`);
      }
    }
  }
  if (!/^era\.[a-z0-9][a-z0-9-]*$/.test(slice.era.id)) {
    throw new Error(`Era slice contains invalid era ID ${slice.era.id}`);
  }
  if (!Number.isSafeInteger(slice.era.order) || slice.era.order < 0) {
    throw new Error(`Era slice contains invalid order for ${slice.era.id}`);
  }
  return {
    local,
    localRuntimeTechnologyIds,
    external,
    deferred,
    usedExternal,
    usedRuntimeExternal,
    usedWithheldExternal
  };
}

function validateTransition(
  slice: EraContentSlice,
  state: ReferenceState
): void {
  const transition = slice.transition;
  if (transition === null) {
    if (slice.era.previousEraId !== null) {
      throw new Error(`${slice.era.id} is missing its incoming transition`);
    }
    return;
  }
  const definition = transition.definition;
  if (
    definition.toEraId !== slice.era.id ||
    definition.fromEraId !== slice.era.previousEraId
  ) {
    throw new Error(`${slice.era.id} incoming transition is inconsistent`);
  }
  if (transition.contract === "civilization-primary") {
    for (const technologyId of primaryTechnologyIds(transition.definition)) {
      requireReference(state, "technologyIds", technologyId, "transition");
    }
    return;
  }
  const advanced = transition.definition;
  for (const fact of advanced.automaticFacts) {
    if (fact.kind === "technology.completed") {
      requireReference(
        state,
        "technologyIds",
        fact.technologyId,
        advanced.transitionId
      );
    } else if (fact.kind === "building.placed") {
      requireReference(
        state,
        "buildingIds",
        fact.buildingId,
        advanced.transitionId
      );
    } else {
      requireReference(
        state,
        "itemIds",
        fact.itemId,
        advanced.transitionId
      );
    }
  }
  for (const buildingId of advanced.commitGrants.buildingIds) {
    requireReference(
      state,
      "buildingIds",
      buildingId,
      advanced.transitionId
    );
  }
  for (const resourceNodeId of advanced.commitGrants.revealedResourceNodeIds) {
    requireReference(
      state,
      "resourceNodeIds",
      resourceNodeId,
      advanced.transitionId
    );
  }
  requireReference(
    state,
    "technologyIds",
    advanced.commitGrants.initialSelectedTechnologyId,
    advanced.transitionId
  );
}

function primaryTechnologyIds(
  definition: CivilizationEraTransitionDefinition
): readonly string[] {
  return definition.requiredTechnologyIds ?? [definition.requiredTechnologyId];
}

function validateResourceNodes(
  slice: EraContentSlice,
  state: ReferenceState
): void {
  for (const resourceNode of slice.resourceNodes) {
    requireReference(
      state,
      "itemIds",
      resourceNode.outputItemId,
      resourceNode.id
    );
    for (const profile of resourceNode.extractionProfiles) {
      requireReference(
        state,
        "buildingIds",
        profile.buildingId,
        resourceNode.id
      );
    }
    for (const technologyId of [
      resourceNode.revealTechnologyId,
      resourceNode.unlockTechnologyId
    ]) {
      if (technologyId) {
        requireReference(state, "technologyIds", technologyId, resourceNode.id);
      }
    }
  }
}

function validateBuildings(
  slice: EraContentSlice,
  state: ReferenceState
): void {
  for (const building of slice.buildings) {
    for (const port of building.ports) {
      for (const itemId of port.acceptsItemIds) {
        requireReference(state, "itemIds", itemId, building.id);
      }
    }
    for (const stack of building.buildCost ?? []) {
      requireReference(state, "itemIds", stack.itemId, building.id);
    }
    for (const recipeId of building.supportedRecipeIds) {
      requireReference(state, "recipeIds", recipeId, building.id);
    }
    if (building.unlockTechnologyId) {
      requireReference(
        state,
        "technologyIds",
        building.unlockTechnologyId,
        building.id
      );
    }
  }
}

function validateRecipes(
  slice: EraContentSlice,
  state: ReferenceState
): void {
  for (const recipe of slice.recipes) {
    for (const stack of [...recipe.input, ...recipe.output]) {
      requireReference(state, "itemIds", stack.itemId, recipe.id);
    }
    for (const buildingId of recipe.processorBuildingIds) {
      requireReference(state, "buildingIds", buildingId, recipe.id);
    }
  }
}

function validateTechnologies(
  slice: EraContentSlice,
  state: ReferenceState
): void {
  const researchIds = uniqueIds(
    slice.technologies.researchDefinitions.map(({ id }) => id),
    "era research definitions"
  );
  if (!sameIds(state.local.technologyIds, researchIds)) {
    throw new Error(`${slice.era.id} technology path/research IDs differ`);
  }
  const researchById = new Map(
    slice.technologies.researchDefinitions.map((definition) => [
      definition.id,
      definition
    ])
  );
  for (const node of slice.technologies.pathNodes) {
    const publication: ReferencePublication = node.runtimePublicationAllowed
      ? "runtime"
      : "withheld";
    if (node.eraId !== slice.era.id) {
      throw new Error(`${node.technologyId} belongs to ${node.eraId}`);
    }
    if (
      node.authorityTier !== "CURRENT-EXECUTABLE" &&
      node.runtimePublicationAllowed
    ) {
      throw new Error(`${node.technologyId} cannot publish from ${node.authorityTier}`);
    }
    const research = researchById.get(node.technologyId);
    if (
      !research ||
      research.eraId !== node.eraId ||
      research.authorityTier !== node.authorityTier ||
      research.runtimePublicationAllowed !== node.runtimePublicationAllowed ||
      JSON.stringify(research.prerequisiteIds) !==
        JSON.stringify(node.prerequisiteIds) ||
      JSON.stringify(research.materialCosts) !==
        JSON.stringify(node.materialCosts) ||
      JSON.stringify(research.grants) !== JSON.stringify(node.grants)
    ) {
      throw new Error(`${node.technologyId} path/research definitions differ`);
    }
    for (const technologyId of node.prerequisiteIds) {
      requireReference(
        state,
        "technologyIds",
        technologyId,
        node.technologyId,
        publication
      );
    }
    for (const stack of node.materialCosts) {
      requireReference(
        state,
        "itemIds",
        stack.itemId,
        node.technologyId,
        publication
      );
    }
    for (const itemId of node.grants.itemIds) {
      requireReference(
        state,
        "itemIds",
        itemId,
        node.technologyId,
        publication
      );
    }
    for (const buildingId of node.grants.buildingIds) {
      requireReference(
        state,
        "buildingIds",
        buildingId,
        node.technologyId,
        publication
      );
    }
    for (const recipeId of node.grants.recipeIds) {
      requireReference(
        state,
        "recipeIds",
        recipeId,
        node.technologyId,
        publication
      );
    }
  }
  validateTechnologyPublicationBoundary(slice);
}

function validateTechnologyPublicationBoundary(slice: EraContentSlice): void {
  const boundary = slice.technologies.publicationBoundary;
  if (boundary.contract !== "technology-current-hold-v1") {
    throw new Error(`${slice.era.id} technology publication contract differs`);
  }
  const nodes = slice.technologies.pathNodes;
  const expected = {
    currentExecutableTechnologyIds: nodes
      .filter(({ authorityTier }) => authorityTier === "CURRENT-EXECUTABLE")
      .map(({ technologyId }) => technologyId),
    roadmapVisibleTechnologyIds: nodes
      .filter(({ authorityTier }) => authorityTier === "ROADMAP-VISIBLE")
      .map(({ technologyId }) => technologyId),
    holdTechnologyIds: nodes
      .filter(({ authorityTier }) => authorityTier === "HOLD")
      .map(({ technologyId }) => technologyId),
    runtimePublishedTechnologyIds: nodes
      .filter(({ runtimePublicationAllowed }) => runtimePublicationAllowed)
      .map(({ technologyId }) => technologyId),
    runtimeWithheldTechnologyIds: nodes
      .filter(({ runtimePublicationAllowed }) => !runtimePublicationAllowed)
      .map(({ technologyId }) => technologyId)
  };
  for (const key of Object.keys(expected) as (keyof typeof expected)[]) {
    if (JSON.stringify(boundary[key]) !== JSON.stringify(expected[key])) {
      throw new Error(`${slice.era.id} technology publication boundary differs`);
    }
  }
  if (
    JSON.stringify(boundary.runtimePublishedTechnologyIds) !==
    JSON.stringify(boundary.currentExecutableTechnologyIds)
  ) {
    throw new Error(`${slice.era.id} publishes non-CURRENT technology`);
  }
}

function validateBuildCatalog(
  slice: EraContentSlice,
  state: ReferenceState
): void {
  const entryOrders = new Set<string>();
  for (const group of slice.buildCatalog.groups) {
    requireReference(
      state,
      "buildCatalogCategoryIds",
      group.categoryId,
      group.id
    );
  }
  for (const entry of slice.buildCatalog.entries) {
    requireReference(
      state,
      "buildingIds",
      entry.buildingId,
      "build catalog entry"
    );
    requireReference(
      state,
      "buildCatalogGroupIds",
      entry.groupId,
      entry.buildingId
    );
    if (!Number.isSafeInteger(entry.order) || entry.order < 0) {
      throw new Error(`${entry.buildingId} has invalid build catalog order`);
    }
    const orderKey = `${entry.groupId}:${entry.order}`;
    if (entryOrders.has(orderKey)) {
      throw new Error(`Build catalog duplicates order ${orderKey}`);
    }
    entryOrders.add(orderKey);
  }
}

function validateWorldSlice(slice: EraContentSlice): void {
  const localResourceNodeIds = new Set(
    slice.resourceNodes.map(({ id }) => id)
  );
  const worldResourceNodeIds = uniqueIds(
    slice.worldSlice.resourceNodeIds,
    "era world resource nodes"
  );
  if (!sameIds(localResourceNodeIds, worldResourceNodeIds)) {
    throw new Error(`${slice.era.id} world/resource node IDs differ`);
  }
  const positions = new Set<string>();
  for (const placement of slice.worldSlice.fixedPlacements) {
    requireWorldResource(worldResourceNodeIds, placement.resourceNodeId);
    if (
      !Number.isSafeInteger(placement.position.x) ||
      !Number.isSafeInteger(placement.position.y)
    ) {
      throw new Error(`${slice.era.id} world placement is invalid`);
    }
    const position = `${placement.position.x},${placement.position.y}`;
    if (positions.has(position)) {
      throw new Error(`${slice.era.id} world placement duplicates ${position}`);
    }
    positions.add(position);
  }
  for (const resourceNodeId of slice.worldSlice.generatedResourceNodeIds) {
    requireWorldResource(worldResourceNodeIds, resourceNodeId);
  }
  for (const band of slice.worldSlice.radialBands) {
    for (const resourceNodeId of band.resourceNodeIds) {
      requireWorldResource(worldResourceNodeIds, resourceNodeId);
    }
  }
  for (const resourceNodeId of slice.worldSlice.farField?.resourceNodeIds ?? []) {
    requireWorldResource(worldResourceNodeIds, resourceNodeId);
  }
}

function requireWorldResource(
  known: ReadonlySet<string>,
  resourceNodeId: string
): void {
  if (!known.has(resourceNodeId)) {
    throw new Error(`Era world slice references unknown ${resourceNodeId}`);
  }
}

function requireReference(
  state: ReferenceState,
  family: ReferenceFamily,
  id: string,
  owner: string,
  publication: ReferencePublication = "runtime"
): void {
  if (state.local[family].has(id)) {
    if (
      family === "technologyIds" &&
      publication === "runtime" &&
      !state.localRuntimeTechnologyIds.has(id)
    ) {
      throw new Error(`${owner} references non-runtime technology ID ${id}`);
    }
    return;
  }
  if (state.external[family].has(id)) {
    state.usedExternal[family].add(id);
    if (publication === "runtime") {
      state.usedRuntimeExternal[family].add(id);
    } else {
      state.usedWithheldExternal[family].add(id);
    }
    return;
  }
  throw new Error(`${owner} references undeclared ${family} ID ${id}`);
}

function rejectUnusedExternalReferences(state: ReferenceState): void {
  for (const family of Object.keys(state.external) as ReferenceFamily[]) {
    for (const id of state.external[family]) {
      if (!state.usedExternal[family].has(id)) {
        throw new Error(`External ${family} contains unused ID ${id}`);
      }
      const shouldBeDeferred =
        state.usedWithheldExternal[family].has(id) &&
        !state.usedRuntimeExternal[family].has(id);
      if (state.deferred[family].has(id) !== shouldBeDeferred) {
        throw new Error(
          `External ${family} publication boundary differs for ${id}`
        );
      }
    }
  }
}

function uniqueIds(ids: readonly string[], label: string): ReadonlySet<string> {
  const unique = new Set<string>();
  for (const id of ids) {
    if (!STABLE_ID.test(id)) throw new Error(`${label} contains invalid ID ${id}`);
    if (unique.has(id)) throw new Error(`${label} duplicates ${id}`);
    unique.add(id);
  }
  return unique;
}

function sameIds(
  left: ReadonlySet<string>,
  right: ReadonlySet<string>
): boolean {
  return left.size === right.size && [...left].every((id) => right.has(id));
}
