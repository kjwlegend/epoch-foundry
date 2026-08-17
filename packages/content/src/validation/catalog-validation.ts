import {
  validateBuildingBehaviorContract,
  validateBuildingSpatialContract
} from "@fluxloom/sim";
import type { ContentCatalog } from "../content-model";
import { validateBuildCatalog } from "./build-catalog-validation";
import { validateExtractionCatalog } from "./extraction-catalog-validation";

const STABLE_ID = /^[a-z][a-z0-9]*(?:[.-][a-z0-9]+)+$/;

export function validateContentCatalog(
  catalog: ContentCatalog
): void {
  const items = uniqueIds(catalog.items, "item");
  const resourceNodes = uniqueIds(
    catalog.resourceNodes,
    "resource node"
  );
  const buildings = uniqueIds(catalog.buildings, "building");
  const recipes = uniqueIds(catalog.recipes, "recipe");
  const objectives = uniqueIds(catalog.objectives, "objective");
  const unlocks = uniqueIds(catalog.unlocks, "unlock");
  uniqueIds(catalog.tutorialSteps, "tutorial step");
  const assetIds = new Set(catalog.assetIds);
  const initiallyUnlockedContentIds = new Set(
    catalog.initiallyUnlockedContentIds
  );
  if (
    initiallyUnlockedContentIds.size !==
    catalog.initiallyUnlockedContentIds.length
  ) {
    throw new Error(
      "initiallyUnlockedContentIds contains duplicate IDs"
    );
  }
  for (const building of catalog.buildings) {
    validateBuildingBehaviorContract(building, building.id);
    validateBuildingSpatialContract(building, building.id);
  }
  for (const item of catalog.items) {
    if (item.iconAssetId) requireAsset(assetIds, item.iconAssetId, item.id);
    if (item.worldAssetId) requireAsset(assetIds, item.worldAssetId, item.id);
  }
  validateExtractionCatalog(
    catalog,
    items,
    buildings,
    assetIds
  );
  validateResourceDistribution(catalog, resourceNodes);
  for (const building of catalog.buildings) {
    if (
      building.placeable !==
      (building.runtimeKind !== "hub")
    ) {
      throw new Error(
        `${building.id}.placeable is inconsistent with runtimeKind ${building.runtimeKind}`
      );
    }
    if (building.assetSetId) {
      requireAsset(
        assetIds,
        building.assetSetId,
        `${building.id}.assetSetId`
      );
    }
    if (building.placeable && (!building.buildCost || building.buildCost.length === 0)) {
      throw new Error(`${building.id}.buildCost must be a non-empty exact cost`);
    }
    if (building.buildCost) {
      validateStacks(
        building.buildCost,
        items,
        `${building.id}.buildCost`
      );
    }
    if (building.id === "building.hub") {
      const dispatch = building.ports.find(
        ({ id }) => id === "output.dispatch"
      );
      if (
        dispatch?.kind !== "output" ||
        dispatch.side !== "right" ||
        dispatch.offset.right !== 2 ||
        dispatch.offset.back !== 0
      ) {
        throw new Error(
          "building.hub requires canonical output.dispatch at local (2,0)"
        );
      }
    }
    for (const recipeId of building.supportedRecipeIds) {
      requireReference(
        recipes,
        recipeId,
        `${building.id}.supportedRecipeIds`
      );
    }
    if (
      [building.unlockId, building.unlockTechnologyId, building.unlockEraId]
        .filter(Boolean).length > 1
    ) {
      throw new Error(`${building.id} has multiple unlock authorities`);
    }
    if (
      building.unlockTechnologyId &&
      initiallyUnlockedContentIds.has(building.id)
    ) {
      throw new Error(
        `${building.id}.unlockTechnologyId and initiallyUnlockedContentIds define multiple acquisition paths`
      );
    }
    if (building.unlockId) {
      requireReference(
        unlocks,
        building.unlockId,
        `${building.id}.unlockId`
      );
      if (initiallyUnlockedContentIds.has(building.id)) {
        throw new Error(
          `${building.id}.unlockId and initiallyUnlockedContentIds define multiple acquisition paths`
        );
      }
      const unlock = catalog.unlocks.find(
        (candidate) => candidate.id === building.unlockId
      );
      if (!unlock?.grantedContentIds.includes(building.id)) {
        throw new Error(
          `${building.unlockId} does not grant ${building.id}`
        );
      }
    } else if (
      building.placeable &&
      !initiallyUnlockedContentIds.has(building.id) &&
      !building.unlockTechnologyId &&
      !building.unlockEraId
    ) {
      throw new Error(
        `${building.id} is placeable without an initial unlock`
      );
    }
    const portIds = new Set<string>();
    for (const [portIndex, port] of building.ports.entries()) {
      if (portIds.has(port.id)) {
        throw new Error(
          `${building.id}.ports duplicates ${port.id}`
        );
      }
      portIds.add(port.id);
      for (const [itemIndex, itemId] of
        port.acceptsItemIds.entries()) {
        requireReference(
          items,
          itemId,
          `${building.id}.ports[${portIndex}].acceptsItemIds[${itemIndex}]`
        );
      }
    }
  }
  for (const recipe of catalog.recipes) {
    if (
      !Number.isInteger(recipe.durationTicks) ||
      recipe.durationTicks <= 0
    ) {
      throw new Error(`${recipe.id}.durationTicks is invalid`);
    }
    validateStacks(recipe.input, items, `${recipe.id}.input`);
    validateStacks(recipe.output, items, `${recipe.id}.output`);
    for (const buildingId of recipe.processorBuildingIds) {
      requireReference(buildings, buildingId, recipe.id);
      const processor = catalog.buildings.find(
        (building) => building.id === buildingId
      );
      if (!processor) continue;
      if (
        processor.runtimeKind !== "tuner" ||
        !processor.placeable
      ) {
        throw new Error(
          `${recipe.id} processor ${processor.id} is not placeable`
        );
      }
      if (!processor.supportedRecipeIds.includes(recipe.id)) {
        throw new Error(
          `${processor.id} does not support ${recipe.id}`
        );
      }
      validateRecipePorts(processor, recipe);
    }
  }
  for (const objective of catalog.objectives) {
    requireReference(items, objective.itemId, objective.id);
    if (
      objective.kind === "delivery.total" &&
      (!Number.isInteger(objective.amount) ||
        objective.amount <= 0)
    ) {
      throw new Error(`${objective.id}.amount is invalid`);
    }
    if (
      objective.kind === "delivery.sustained-rate" &&
      (objective.perMinute <= 0 ||
        objective.durationTicks <= 0 ||
        objective.graceTicks < 0)
    ) {
      throw new Error(`${objective.id} sustained rule is invalid`);
    }
  }
  for (const unlock of catalog.unlocks) {
    requireReference(
      objectives,
      unlock.afterObjectiveId,
      unlock.id
    );
    for (const contentId of unlock.grantedContentIds) {
      const grantedBuilding = catalog.buildings.find(
        (building) => building.id === contentId
      );
      if (grantedBuilding?.runtimeKind === "hub") {
        throw new Error(`${unlock.id} must not grant the hub`);
      }
      if (
        grantedBuilding &&
        grantedBuilding.unlockId !== unlock.id
      ) {
        throw new Error(
          `${unlock.id} is not the unlock owner for ${grantedBuilding.id}`
        );
      }
      if (
        !buildings.has(contentId) &&
        !items.has(contentId) &&
        !contentId.startsWith("tech.")
      ) {
        throw new Error(
          `${unlock.id} references unknown content ${contentId}`
        );
      }
    }
  }
  for (const [index, contentId] of
    catalog.initiallyUnlockedContentIds.entries()) {
    if (
      !items.has(contentId) &&
      !buildings.has(contentId) &&
      !recipes.has(contentId) &&
      !contentId.startsWith("tech.")
    ) {
      throw new Error(
        `initiallyUnlockedContentIds[${index}] references unknown ID ${contentId}`
      );
    }
    const building = catalog.buildings.find(
      (candidate) => candidate.id === contentId
    );
    if (building?.runtimeKind === "hub") {
      throw new Error(
        "initiallyUnlockedContentIds must not grant the hub"
      );
    }
  }
  for (const tutorial of catalog.tutorialSteps) {
    const completion = tutorial.completion;
    if (completion.kind === "none") continue;
    if (completion.kind === "building.count") {
      requireReference(
        buildings,
        completion.buildingId,
        tutorial.id
      );
      const building = catalog.buildings.find(
        (candidate) => candidate.id === completion.buildingId
      );
      if (
        !Number.isInteger(completion.amount) ||
        completion.amount <= 0 ||
        !building?.placeable
      ) {
        throw new Error(
          `${tutorial.id} has invalid building completion`
        );
      }
    } else if (completion.kind === "delivery.total") {
      requireReference(items, completion.itemId, tutorial.id);
      if (
        !Number.isInteger(completion.amount) ||
        completion.amount <= 0
      ) {
        throw new Error(
          `${tutorial.id} has invalid delivery amount`
        );
      }
    } else if (completion.kind === "content.unlocked") {
      if (
        !items.has(completion.contentId) &&
        !buildings.has(completion.contentId)
      ) {
        throw new Error(
          `${tutorial.id} references unknown content ${completion.contentId}`
        );
      }
    } else if (
      completion.kind === "objective.completed"
    ) {
      requireReference(
        objectives,
        completion.objectiveId,
        tutorial.id
      );
    } else if (completion.kind === "tutorial.fact") {
      const fact = completion.fact;
      if (
        fact.type === "building.selected" ||
        fact.type === "building.inspected"
      ) {
        requireReference(
          buildings,
          fact.buildingId,
          `${tutorial.id}.completion.fact`
        );
        const building = catalog.buildings.find(
          (candidate) => candidate.id === fact.buildingId
        );
        if (
          fact.type === "building.selected" &&
          !building?.placeable
        ) {
          throw new Error(
            `${tutorial.id} cannot select a non-placeable building`
          );
        }
      } else if (fact.type === "recipe.inspected") {
        requireReference(
          recipes,
          fact.recipeId,
          `${tutorial.id}.completion.fact`
        );
      }
    }
  }
  validateBuildCatalog(catalog);
}

export function catalogLocalizationKeys(
  catalog: ContentCatalog
): readonly string[] {
  return [
    ...catalog.items.flatMap((item) => [
      item.nameKey,
      item.descriptionKey
    ]),
    ...catalog.resourceNodes.flatMap((resourceNode) => [
      resourceNode.nameKey,
      resourceNode.descriptionKey
    ]),
    ...catalog.buildCatalogCategories.map(
      (category) => category.nameKey
    ),
    ...catalog.buildCatalogGroups.map((group) => group.nameKey),
    ...catalog.buildings.flatMap((building) => [
      building.nameKey,
      building.descriptionKey,
      ...(building.loreNameKey ? [building.loreNameKey] : [])
    ]),
    ...catalog.recipes.map((recipe) => recipe.nameKey),
    ...catalog.objectives.flatMap((objective) => [
      objective.titleKey,
      objective.descriptionKey,
      objective.progressKey
    ]),
    ...catalog.tutorialSteps.flatMap((tutorial) => [
      tutorial.instructionKey,
      ...tutorial.hintKeys
    ])
  ].sort();
}

function validateResourceDistribution(
  catalog: ContentCatalog,
  resourceNodeIds: ReadonlySet<string>
): void {
  const distribution = catalog.resourceDistribution;
  if (
    !Number.isInteger(distribution.version) ||
    distribution.version <= 0
  ) {
    throw new Error(
      "resourceDistribution.version is invalid"
    );
  }
  if (
    !Number.isInteger(distribution.exclusionRadius) ||
    distribution.exclusionRadius < 0
  ) {
    throw new Error(
      "resourceDistribution.exclusionRadius is invalid"
    );
  }
  if (
    !Number.isInteger(distribution.densityModulo) ||
    distribution.densityModulo <= 0
  ) {
    throw new Error(
      "resourceDistribution.densityModulo is invalid"
    );
  }
  const positions = new Set<string>();
  for (const [index, placement] of
    distribution.fixedPlacements.entries()) {
    const owner = `resourceDistribution.fixedPlacements[${index}]`;
    requireReference(
      resourceNodeIds,
      placement.resourceNodeId,
      owner
    );
    if (
      !Number.isInteger(placement.position.x) ||
      !Number.isInteger(placement.position.y)
    ) {
      throw new Error(`${owner}.position is invalid`);
    }
    const key = `${placement.position.x},${placement.position.y}`;
    if (positions.has(key)) {
      throw new Error(
        `resourceDistribution.fixedPlacements duplicates ${key}`
      );
    }
    positions.add(key);
  }
  const generatedIds = new Set<string>();
  for (const resourceNodeId of
    distribution.generatedResourceNodeIds) {
    requireReference(
      resourceNodeIds,
      resourceNodeId,
      "resourceDistribution.generatedResourceNodeIds"
    );
    if (generatedIds.has(resourceNodeId)) {
      throw new Error(
        `resourceDistribution.generatedResourceNodeIds duplicates ${resourceNodeId}`
      );
    }
    generatedIds.add(resourceNodeId);
  }
  let previousMaxRadius = -1;
  for (const [index, band] of (
    distribution.radialBands ?? []
  ).entries()) {
    const owner = `resourceDistribution.radialBands[${index}]`;
    if (
      !Number.isInteger(band.minRadius) ||
      !Number.isInteger(band.maxRadius) ||
      !Number.isInteger(band.densityModulo) ||
      band.minRadius < 0 ||
      band.maxRadius < band.minRadius ||
      band.minRadius <= previousMaxRadius ||
      band.densityModulo <= 0 ||
      band.resourceNodeIds.length === 0
    ) {
      throw new Error(`${owner} is invalid`);
    }
    for (const resourceNodeId of band.resourceNodeIds) {
      requireReference(resourceNodeIds, resourceNodeId, owner);
    }
    previousMaxRadius = band.maxRadius;
  }

  if (distribution.version === 4 && !distribution.farField) {
    throw new Error(
      `resourceDistribution.farField is required for version ${distribution.version}`
    );
  }
  if (distribution.version >= 5) {
    validateFiniteDistribution(distribution);
  }
  const farField = distribution.farField;
  if (!farField) return;
  const owner = "resourceDistribution.farField";
  if (
    !Number.isSafeInteger(farField.startRadius) ||
    farField.startRadius < 0
  ) {
    throw new Error(`${owner}.startRadius is invalid`);
  }
  if (
    !Number.isSafeInteger(farField.blendWidth) ||
    farField.blendWidth <= 0
  ) {
    throw new Error(`${owner}.blendWidth is invalid`);
  }
  if (
    !Number.isSafeInteger(farField.macroSize) ||
    farField.macroSize < 8 ||
    farField.macroSize > 256
  ) {
    throw new Error(`${owner}.macroSize is invalid`);
  }
  if (
    !Number.isSafeInteger(farField.generationVersion) ||
    farField.generationVersion <= 0
  ) {
    throw new Error(`${owner}.generationVersion is invalid`);
  }
  if (
    !Number.isSafeInteger(
      farField.startRadius + farField.blendWidth
    )
  ) {
    throw new Error(`${owner}.blend range is invalid`);
  }
  if (
    !Array.isArray(farField.resourceNodeIds) ||
    farField.resourceNodeIds.length === 0
  ) {
    throw new Error(`${owner}.resourceNodeIds is empty`);
  }
  const farFieldIds = new Set<string>();
  for (const [index, resourceNodeId] of
    farField.resourceNodeIds.entries()) {
    requireReference(
      resourceNodeIds,
      resourceNodeId,
      `${owner}.resourceNodeIds[${index}]`
    );
    if (farFieldIds.has(resourceNodeId)) {
      throw new Error(
        `${owner}.resourceNodeIds duplicates ${resourceNodeId}`
      );
    }
    farFieldIds.add(resourceNodeId);
  }
}

function validateFiniteDistribution(
  distribution: ContentCatalog["resourceDistribution"]
): void {
  const bounds = distribution.worldBounds;
  if (
    !bounds ||
    bounds.minX !== -50 || bounds.maxX !== 49 ||
    bounds.minY !== -50 || bounds.maxY !== 49 ||
    distribution.farField !== undefined ||
    distribution.generatedClusterSize !== 2
  ) {
    throw new Error("resourceDistribution v5 must be finite 100x100 with 2x2 patches");
  }
  for (const placement of distribution.fixedPlacements) {
    if (
      placement.position.x < bounds.minX || placement.position.x > bounds.maxX ||
      placement.position.y < bounds.minY || placement.position.y > bounds.maxY
    ) {
      throw new Error("resourceDistribution fixed placement is outside finite bounds");
    }
  }
}

function uniqueIds(
  definitions: readonly { readonly id: string }[],
  label: string
): Set<string> {
  const ids = new Set<string>();
  for (const definition of definitions) {
    if (!STABLE_ID.test(definition.id)) {
      throw new Error(`${label} ID is invalid: ${definition.id}`);
    }
    if (ids.has(definition.id)) {
      throw new Error(`Duplicate ${label} ID: ${definition.id}`);
    }
    ids.add(definition.id);
  }
  return ids;
}

function validateStacks(
  stacks: readonly {
    readonly itemId: string;
    readonly amount: number;
  }[],
  itemIds: ReadonlySet<string>,
  path: string
): void {
  if (stacks.length === 0) throw new Error(`${path} is empty`);
  for (const stack of stacks) {
    requireReference(itemIds, stack.itemId, path);
    if (!Number.isInteger(stack.amount) || stack.amount <= 0) {
      throw new Error(`${path} has an invalid amount`);
    }
  }
}

function validateRecipePorts(
  building: ContentCatalog["buildings"][number],
  recipe: ContentCatalog["recipes"][number]
): void {
  const input = building.ports.find(
    (port) => port.kind === "input"
  );
  const output = building.ports.find(
    (port) => port.kind === "output"
  );
  if (
    !input ||
    recipe.input.some(
      (stack) => !input.acceptsItemIds.includes(stack.itemId)
    )
  ) {
    throw new Error(
      `${building.id} input port is incompatible with ${recipe.id}`
    );
  }
  if (
    !output ||
    recipe.output.some(
      (stack) => !output.acceptsItemIds.includes(stack.itemId)
    )
  ) {
    throw new Error(
      `${building.id} output port is incompatible with ${recipe.id}`
    );
  }
}

function requireReference(
  known: ReadonlySet<string>,
  id: string,
  owner: string
): void {
  if (!known.has(id)) {
    throw new Error(`${owner} references unknown ID ${id}`);
  }
}

function requireAsset(
  known: ReadonlySet<string>,
  id: string,
  owner: string
): void {
  if (!known.has(id)) {
    throw new Error(`${owner} references unknown asset ${id}`);
  }
}
