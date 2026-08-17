import type { AchievementCatalog } from "../domain/achievement-model";
import type { CivilizationDefinitionPort } from "../domain/civilization-definition";
import type { SimulationContent } from "../domain/simulation-model";
import type { TechnologyResearchCatalog } from "../domain/technology-model";
import { isRecord } from "./save-value-validation";
import { migrateSaveGameV9ToV10 } from "./save-v10-migration";
import type { SaveGameV10 } from "./save-v10-schema";
import { InvalidSaveGameV10Error, UnsupportedNewerSaveGameV10Error, validateSaveGameV10 } from "./save-v10-validation";

export function encodeSaveGameV10(value: SaveGameV10, definition: CivilizationDefinitionPort, content: SimulationContent, technologyCatalog: TechnologyResearchCatalog, achievementCatalog: AchievementCatalog): string {
  return JSON.stringify(validateSaveGameV10(value, definition, content, technologyCatalog, achievementCatalog));
}

export function decodeSaveGameV10(serialized: string, definition: CivilizationDefinitionPort, content: SimulationContent, technologyCatalog: TechnologyResearchCatalog, achievementCatalog: AchievementCatalog): SaveGameV10 {
  const value = parse(serialized);
  if (typeof value.schemaVersion === "number" && value.schemaVersion > 10) throw new UnsupportedNewerSaveGameV10Error(value.schemaVersion, serialized);
  if (value.schemaVersion === 9) throw new InvalidSaveGameV10Error("SaveGame V9 requires explicit V10 migration", serialized);
  try {
    return validateSaveGameV10(value, definition, content, technologyCatalog, achievementCatalog);
  } catch (error) {
    if (error instanceof UnsupportedNewerSaveGameV10Error) throw error;
    throw new InvalidSaveGameV10Error(error instanceof Error ? error.message : "Invalid SaveGame V10", serialized);
  }
}

export function decodeOrMigrateSaveGameV10(serialized: string, definition: CivilizationDefinitionPort, content: SimulationContent, technologyCatalog: TechnologyResearchCatalog, achievementCatalog: AchievementCatalog): {
  readonly save: SaveGameV10;
  readonly migratedFromSchemaVersion: 9 | null;
  readonly protectedRawBytes: string;
} {
  const value = parse(serialized);
  if (value.schemaVersion === 9) return {
    save: migrateSaveGameV9ToV10(serialized, definition, content, technologyCatalog, achievementCatalog),
    migratedFromSchemaVersion: 9,
    protectedRawBytes: serialized
  };
  return { save: decodeSaveGameV10(serialized, definition, content, technologyCatalog, achievementCatalog), migratedFromSchemaVersion: null, protectedRawBytes: serialized };
}

function parse(serialized: string): Record<string, unknown> {
  if (typeof serialized !== "string") throw new InvalidSaveGameV10Error("Serialized SaveGame V10 must be text", null);
  try {
    const value: unknown = JSON.parse(serialized);
    if (!isRecord(value)) throw new Error("SaveGame must be an object");
    return value;
  } catch (error) {
    throw new InvalidSaveGameV10Error(error instanceof Error ? error.message : "SaveGame is not valid JSON", serialized);
  }
}
