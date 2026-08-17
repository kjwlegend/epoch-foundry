import type { AchievementCatalog, AchievementState } from "../domain/achievement-model";
import type { CivilizationDefinitionPort } from "../domain/civilization-definition";
import type { SimulationContent } from "../domain/simulation-model";
import type { TechnologyResearchCatalog } from "../domain/technology-model";
import { validateAchievementState } from "../systems/achievement-state";
import { validateSaveGameV9 } from "./save-v9-validation";
import type { SaveGameV9 } from "./save-v9-schema";
import { validateSaveGameV10 } from "./save-v10-validation";

export const ACHIEVEMENT_SAVE_SCHEMA_VERSION = 10 as const;

export type SaveGameV10 = Omit<SaveGameV9, "schemaVersion"> & {
  readonly schemaVersion: typeof ACHIEVEMENT_SAVE_SCHEMA_VERSION;
  readonly achievementCatalogVersion: AchievementCatalog["version"];
  readonly achievementState: AchievementState;
};

export function createSaveGameV10(
  saveV9Value: SaveGameV9,
  achievementStateValue: AchievementState,
  achievementCatalog: AchievementCatalog,
  definition: CivilizationDefinitionPort,
  content: SimulationContent,
  technologyCatalog: TechnologyResearchCatalog
): SaveGameV10 {
  const saveV9 = validateSaveGameV9(saveV9Value, definition, content, technologyCatalog);
  const achievementState = validateAchievementState(achievementStateValue, achievementCatalog);
  return validateSaveGameV10({
    ...saveV9,
    schemaVersion: ACHIEVEMENT_SAVE_SCHEMA_VERSION,
    achievementCatalogVersion: achievementCatalog.version,
    achievementState
  }, definition, content, technologyCatalog, achievementCatalog);
}
