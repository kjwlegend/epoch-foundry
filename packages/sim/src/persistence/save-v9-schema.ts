import {
  civilizationTransitionTechnologyIds,
  type CivilizationDefinitionPort
} from "../domain/civilization-definition";
import type { SimulationContent } from "../domain/simulation-model";
import type {
  TechnologyResearchCatalog,
  TechnologyResearchState
} from "../domain/technology-model";
import { validateTechnologyResearchState } from "../systems/technology-state";
import type { SaveGameV8 } from "./save-v8-schema";
import { validateSaveGameV8 } from "./save-v8-validation";
import { validateSaveGameV9 } from "./save-v9-validation";
import { isBufferedTuner } from "../domain/buffered-processor-state";

export const TECHNOLOGY_SAVE_SCHEMA_VERSION = 9 as const;

export type SaveGameV9 = Omit<SaveGameV8, "schemaVersion"> & {
  readonly schemaVersion: typeof TECHNOLOGY_SAVE_SCHEMA_VERSION;
  readonly technologyCatalogVersion: string;
  readonly technologyResearch: TechnologyResearchState;
};

export function createSaveGameV9(
  saveV8Value: SaveGameV8,
  technologyStateValue: TechnologyResearchState,
  catalog: TechnologyResearchCatalog,
  definition: CivilizationDefinitionPort,
  content: SimulationContent
): SaveGameV9 {
  const saveV8 = validateSaveGameV8(saveV8Value, definition, content);
  const technologyResearch = validateTechnologyResearchState(
    technologyStateValue,
    catalog
  );
  const transitionTechnologyIds = new Set(
    civilizationTransitionTechnologyIds(definition)
  );
  if (
    JSON.stringify(saveV8.completedTechnologyIds) !==
    JSON.stringify(
      technologyResearch.completedTechnologyIds.filter(
        (technologyId) => transitionTechnologyIds.has(technologyId)
      )
    )
  ) {
    throw new Error(
      "SaveGame V9 civilization and research technology facts differ"
    );
  }
  const candidate = {
    ...saveV8,
    schemaVersion: TECHNOLOGY_SAVE_SCHEMA_VERSION,
    technologyCatalogVersion: catalog.version,
    technologyResearch
  } satisfies SaveGameV9;
  validateTechnologyBuildingGrants(candidate, technologyResearch, catalog, content);
  return validateSaveGameV9(candidate, definition, content, catalog);
}

export function validateTechnologyBuildingGrants(
  save: Pick<SaveGameV9, "buildings" | "progression">,
  technologyResearch: TechnologyResearchState,
  catalog: TechnologyResearchCatalog,
  content: SimulationContent
): void {
  const completed = new Set(technologyResearch.completedTechnologyIds);
  const granted = new Set(
    catalog.definitions
      .filter((definition) => completed.has(definition.id))
      .flatMap((definition) => definition.grants.buildingIds)
  );
  const grantedRecipes = new Set(
    catalog.definitions
      .filter((definition) => completed.has(definition.id))
      .flatMap((definition) => definition.grants.recipeIds)
  );
  const initial = new Set(content.initiallyUnlockedContentIds);
  const progression = new Set(save.progression.unlockedContentIds);
  for (const building of save.buildings) {
    const definition = content.buildings.find(({ id }) => id === building.buildingId);
    if (!definition?.unlockTechnologyId) continue;
    if (!granted.has(building.buildingId) &&
        !initial.has(building.buildingId) &&
        !progression.has(building.buildingId)) {
      throw new Error(
        `SaveGame V9 building ${building.buildingId} lacks its completed technology grant`
      );
    }
    if (building.kind === "tuner" && isBufferedTuner(building)) {
      for (const recipeId of [
        building.selectedRecipeId,
        building.activeRecipeId
      ]) {
        if (
          recipeId &&
          !grantedRecipes.has(recipeId) &&
          !initial.has(recipeId) &&
          !progression.has(recipeId)
        ) {
          throw new Error(
            `SaveGame V9 processor ${building.buildingId} selects ungranted ${recipeId}`
          );
        }
      }
    }
  }
}
