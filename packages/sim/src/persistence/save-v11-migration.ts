import type { AchievementCatalog } from "../domain/achievement-model";
import type { CivilizationDefinitionPort } from "../domain/civilization-definition";
import type { HeadquartersStockpileState } from "../domain/headquarters-stockpile-model";
import type { SimulationContent } from "../domain/simulation-model";
import type { TechnologyResearchCatalog } from "../domain/technology-model";
import { createHeadquartersStockpileState } from "../systems/headquarters-stockpile-state";
import { decodeSaveGameV10 } from "./save-v10-codec";
import { createSaveGameV11, type SaveGameV11 } from "./save-v11-schema";

export function migrateSaveGameV10ToV11(
  rawV10: string,
  definition: CivilizationDefinitionPort,
  content: SimulationContent,
  technologyCatalog: TechnologyResearchCatalog,
  achievementCatalog: AchievementCatalog
): SaveGameV11 {
  const saveV10 = decodeSaveGameV10(
    rawV10,
    definition,
    content,
    technologyCatalog,
    achievementCatalog
  );
  const empty = createHeadquartersStockpileState(content.itemIds);
  const migrated: HeadquartersStockpileState = {
    ...empty,
    cumulativeDeliveredByItem: { ...saveV10.deliveredByItem },
    openingHistoricalDeliveredByItem: { ...saveV10.deliveredByItem },
    bootstrapTokens: empty.bootstrapTokens.map((token) => ({
      ...token,
      issued: 0,
      available: 0
    }))
  };
  return createSaveGameV11(
    saveV10,
    migrated,
    definition,
    content,
    technologyCatalog,
    achievementCatalog
  );
}
