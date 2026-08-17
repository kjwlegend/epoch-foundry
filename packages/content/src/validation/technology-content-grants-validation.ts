import type { TechnologyResearchCatalog } from "@fluxloom/sim";
import type { ContentCatalog } from "../content-model";

export function validateTechnologyContentGrants(
  content: ContentCatalog,
  technologies: TechnologyResearchCatalog
): void {
  const buildingIds = new Set(content.buildings.map(({ id }) => id));
  const recipeIds = new Set(content.recipes.map(({ id }) => id));
  const itemIds = new Set(content.items.map(({ id }) => id));
  const technologyById = new Map(
    technologies.definitions.map((definition) => [definition.id, definition])
  );

  for (const definition of technologies.definitions) {
    if (!definition.runtimePublicationAllowed) continue;
    validateReferences(
      definition.id,
      "materialCosts",
      definition.materialCosts.map(({ itemId }) => itemId),
      itemIds
    );
    validateReferences(definition.id, "buildingIds", definition.grants.buildingIds, buildingIds);
    validateReferences(definition.id, "recipeIds", definition.grants.recipeIds, recipeIds);
    validateReferences(definition.id, "itemIds", definition.grants.itemIds, itemIds);
  }

  const initiallyUnlocked = new Set(content.initiallyUnlockedContentIds);
  for (const building of content.buildings) {
    if (
      !building.placeable ||
      initiallyUnlocked.has(building.id) ||
      building.unlockEraId
    ) continue;
    if (!building.unlockTechnologyId) {
      throw new Error(`${building.id} has no technology unlock authority`);
    }
    const owner = technologyById.get(building.unlockTechnologyId);
    if (
      !owner?.runtimePublicationAllowed ||
      !owner.grants.buildingIds.includes(building.id)
    ) {
      throw new Error(
        `${building.id} is not granted by ${building.unlockTechnologyId}`
      );
    }
  }

  for (const recipe of content.recipes) {
    if (initiallyUnlocked.has(recipe.id)) continue;
    const owners = technologies.definitions.filter(
      (definition) =>
        definition.runtimePublicationAllowed &&
        definition.grants.recipeIds.includes(recipe.id)
    );
    if (owners.length !== 1) {
      throw new Error(`${recipe.id} requires exactly one executable technology grant`);
    }
  }
}

function validateReferences(
  technologyId: string,
  key: string,
  values: readonly string[],
  known: ReadonlySet<string>
): void {
  for (const value of values) {
    if (!known.has(value)) {
      throw new Error(`${technologyId}.${key} references unknown ${value}`);
    }
  }
}
