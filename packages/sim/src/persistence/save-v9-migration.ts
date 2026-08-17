import type { CivilizationDefinitionPort } from "../domain/civilization-definition";
import type { SimulationContent } from "../domain/simulation-model";
import type { TechnologyResearchCatalog } from "../domain/technology-model";
import { createTechnologyResearchState } from "../systems/technology-state";
import { decodeSaveGameV8 } from "./save-v8-codec";
import { createSaveGameV9, type SaveGameV9 } from "./save-v9-schema";

export function migrateSaveGameV8ToV9(
  rawV8: string,
  definition: CivilizationDefinitionPort,
  content: SimulationContent,
  catalog: TechnologyResearchCatalog
): SaveGameV9 {
  const saveV8 = decodeSaveGameV8(rawV8, definition, content);
  const technologyResearch = createTechnologyResearchState(catalog, {
    completedTechnologyIds: saveV8.completedTechnologyIds,
    nextEventId: saveV8.nextEventId
  });
  return createSaveGameV9(
    saveV8,
    technologyResearch,
    catalog,
    definition,
    content
  );
}
