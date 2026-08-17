import type { AchievementCatalog } from "../domain/achievement-model";
import type { CivilizationDefinitionPort } from "../domain/civilization-definition";
import type { HeadquartersStockpileState } from "../domain/headquarters-stockpile-model";
import type { SimulationContent } from "../domain/simulation-model";
import type { TechnologyResearchCatalog } from "../domain/technology-model";
import { validateHeadquartersStockpileState } from "../systems/headquarters-stockpile-state";
import { validateSaveGameV10 } from "./save-v10-validation";
import type { SaveGameV10 } from "./save-v10-schema";
import { validateSaveGameV11 } from "./save-v11-validation";

export const STOCKPILE_SAVE_SCHEMA_VERSION = 11 as const;

export type SaveGameV11 = Omit<SaveGameV10, "schemaVersion"> & {
  readonly schemaVersion: typeof STOCKPILE_SAVE_SCHEMA_VERSION;
  readonly headquartersStockpile: HeadquartersStockpileState;
};

export function createSaveGameV11(
  saveV10Value: SaveGameV10,
  headquartersStockpileValue: HeadquartersStockpileState,
  definition: CivilizationDefinitionPort,
  content: SimulationContent,
  technologyCatalog: TechnologyResearchCatalog,
  achievementCatalog: AchievementCatalog
): SaveGameV11 {
  const saveV10 = validateSaveGameV10(
    saveV10Value,
    definition,
    content,
    technologyCatalog,
    achievementCatalog
  );
  const headquartersStockpile = validateHeadquartersStockpileState(
    headquartersStockpileValue,
    content.itemIds
  );
  return validateSaveGameV11({
    ...saveV10,
    schemaVersion: STOCKPILE_SAVE_SCHEMA_VERSION,
    headquartersStockpile
  }, definition, content, technologyCatalog, achievementCatalog);
}
