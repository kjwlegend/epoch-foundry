import type { AchievementCatalog } from "../domain/achievement-model";
import type { CivilizationDefinitionPort } from "../domain/civilization-definition";
import type { SimulationContent } from "../domain/simulation-model";
import type { TechnologyResearchCatalog } from "../domain/technology-model";
import { isRecord } from "./save-value-validation";
import { migrateSaveGameV10ToV11 } from "./save-v11-migration";
import type { SaveGameV11 } from "./save-v11-schema";
import {
  InvalidSaveGameV11Error,
  UnsupportedNewerSaveGameV11Error,
  validateSaveGameV11
} from "./save-v11-validation";

export function encodeSaveGameV11(
  value: SaveGameV11,
  definition: CivilizationDefinitionPort,
  content: SimulationContent,
  technologyCatalog: TechnologyResearchCatalog,
  achievementCatalog: AchievementCatalog
): string {
  return JSON.stringify(validateSaveGameV11(
    value,
    definition,
    content,
    technologyCatalog,
    achievementCatalog
  ));
}

export function decodeSaveGameV11(
  serialized: string,
  definition: CivilizationDefinitionPort,
  content: SimulationContent,
  technologyCatalog: TechnologyResearchCatalog,
  achievementCatalog: AchievementCatalog
): SaveGameV11 {
  const value = parse(serialized);
  if (typeof value.schemaVersion === "number" && value.schemaVersion > 11) {
    throw new UnsupportedNewerSaveGameV11Error(value.schemaVersion, serialized);
  }
  if (value.schemaVersion === 10) {
    throw new InvalidSaveGameV11Error(
      "SaveGame V10 requires explicit V11 migration",
      serialized
    );
  }
  try {
    return validateSaveGameV11(
      value,
      definition,
      content,
      technologyCatalog,
      achievementCatalog
    );
  } catch (error) {
    if (error instanceof UnsupportedNewerSaveGameV11Error) throw error;
    throw new InvalidSaveGameV11Error(
      error instanceof Error ? error.message : "Invalid SaveGame V11",
      serialized
    );
  }
}

export function decodeOrMigrateSaveGameV11(
  serialized: string,
  definition: CivilizationDefinitionPort,
  content: SimulationContent,
  technologyCatalog: TechnologyResearchCatalog,
  achievementCatalog: AchievementCatalog
): {
  readonly save: SaveGameV11;
  readonly migratedFromSchemaVersion: 10 | null;
  readonly protectedRawBytes: string;
} {
  const value = parse(serialized);
  if (value.schemaVersion === 10) {
    return {
      save: migrateSaveGameV10ToV11(
        serialized,
        definition,
        content,
        technologyCatalog,
        achievementCatalog
      ),
      migratedFromSchemaVersion: 10,
      protectedRawBytes: serialized
    };
  }
  return {
    save: decodeSaveGameV11(
      serialized,
      definition,
      content,
      technologyCatalog,
      achievementCatalog
    ),
    migratedFromSchemaVersion: null,
    protectedRawBytes: serialized
  };
}

function parse(serialized: string): Record<string, unknown> {
  if (typeof serialized !== "string") {
    throw new InvalidSaveGameV11Error(
      "Serialized SaveGame V11 must be text",
      null
    );
  }
  try {
    const value: unknown = JSON.parse(serialized);
    if (!isRecord(value)) throw new Error("SaveGame must be an object");
    return value;
  } catch (error) {
    throw new InvalidSaveGameV11Error(
      error instanceof Error ? error.message : "SaveGame is not valid JSON",
      serialized
    );
  }
}
