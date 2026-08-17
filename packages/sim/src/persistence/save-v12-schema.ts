import type {
  AchievementCatalog,
  AchievementState
} from "../domain/achievement-model";
import type { CivilizationDefinitionPort } from "../domain/civilization-definition";
import type { HeadquartersStockpileState } from "../domain/headquarters-stockpile-model";
import type { SimulationContent } from "../domain/simulation-model";
import type {
  TechnologyResearchCatalog,
  TechnologyResearchState,
  TechnologyResearchTimingState
} from "../domain/technology-model";
import { validateAchievementState } from "../systems/achievement-state";
import { validateHeadquartersStockpileState } from "../systems/headquarters-stockpile-state";
import {
  validateTechnologyResearchState,
  validateTechnologyResearchTimingState
} from "../systems/technology-state";
import type { SaveGameV8 } from "./save-v8-schema";
import { validateSaveGameV8 } from "./save-v8-validation";
import type { SaveGameV11 } from "./save-v11-schema";
import { validateSaveGameV12 } from "./save-v12-validation";

export const TIMED_RESEARCH_SAVE_SCHEMA_VERSION = 12 as const;

export type SaveGameV12 = Omit<SaveGameV11, "schemaVersion"> & {
  readonly schemaVersion: typeof TIMED_RESEARCH_SAVE_SCHEMA_VERSION;
  readonly technologyResearchTiming: TechnologyResearchTimingState;
};

export function createSaveGameV12(
  saveV8Value: SaveGameV8,
  technologyResearchValue: TechnologyResearchState,
  timingValue: TechnologyResearchTimingState,
  achievementStateValue: AchievementState,
  headquartersStockpileValue: HeadquartersStockpileState,
  definition: CivilizationDefinitionPort,
  content: SimulationContent,
  technologyCatalog: TechnologyResearchCatalog,
  achievementCatalog: AchievementCatalog
): SaveGameV12 {
  const saveV8 = validateSaveGameV8(saveV8Value, definition, content);
  const technologyResearch = validateTechnologyResearchState(
    technologyResearchValue,
    technologyCatalog
  );
  const technologyResearchTiming = validateTechnologyResearchTimingState(
    timingValue,
    technologyCatalog,
    technologyResearch
  );
  const achievementState = validateAchievementState(
    achievementStateValue,
    achievementCatalog
  );
  const headquartersStockpile = validateHeadquartersStockpileState(
    headquartersStockpileValue,
    content.itemIds
  );
  return validateSaveGameV12({
    ...saveV8,
    schemaVersion: TIMED_RESEARCH_SAVE_SCHEMA_VERSION,
    technologyCatalogVersion: technologyCatalog.version,
    technologyResearch,
    achievementCatalogVersion: achievementCatalog.version,
    achievementState,
    headquartersStockpile,
    technologyResearchTiming
  }, definition, content, technologyCatalog, achievementCatalog);
}
