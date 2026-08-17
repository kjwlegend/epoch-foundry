import type { AchievementCatalog } from "../domain/achievement-model";
import type { CivilizationDefinitionPort } from "../domain/civilization-definition";
import type { SimulationContent } from "../domain/simulation-model";
import type { TechnologyResearchCatalog } from "../domain/technology-model";
import { isRecord } from "./save-value-validation";
import { migrateSaveGameV11ToV12 } from "./save-v12-migration";
import type { SaveGameV12 } from "./save-v12-schema";
import {
  InvalidSaveGameV12Error,
  UnsupportedNewerSaveGameV12Error,
  validateSaveGameV12
} from "./save-v12-validation";

export function encodeSaveGameV12(
  value: SaveGameV12,
  definition: CivilizationDefinitionPort,
  content: SimulationContent,
  technologyCatalog: TechnologyResearchCatalog,
  achievementCatalog: AchievementCatalog
): string {
  return JSON.stringify(validateSaveGameV12(
    value,
    definition,
    content,
    technologyCatalog,
    achievementCatalog
  ));
}

export function decodeSaveGameV12(
  serialized: string,
  definition: CivilizationDefinitionPort,
  content: SimulationContent,
  technologyCatalog: TechnologyResearchCatalog,
  achievementCatalog: AchievementCatalog
): SaveGameV12 {
  const value = parse(serialized);
  if (typeof value.schemaVersion === "number" && value.schemaVersion > 12) {
    throw new UnsupportedNewerSaveGameV12Error(value.schemaVersion, serialized);
  }
  if (value.schemaVersion === 11) {
    throw new InvalidSaveGameV12Error(
      "SaveGame V11 requires explicit V12 migration",
      serialized
    );
  }
  try {
    return validateSaveGameV12(
      value,
      definition,
      content,
      technologyCatalog,
      achievementCatalog
    );
  } catch (error) {
    if (error instanceof UnsupportedNewerSaveGameV12Error) throw error;
    throw new InvalidSaveGameV12Error(
      error instanceof Error ? error.message : "Invalid SaveGame V12",
      serialized
    );
  }
}

export function decodeOrMigrateSaveGameV12(
  serialized: string,
  definition: CivilizationDefinitionPort,
  content: SimulationContent,
  technologyCatalog: TechnologyResearchCatalog,
  achievementCatalog: AchievementCatalog
): {
  readonly save: SaveGameV12;
  readonly migratedFromSchemaVersion: 11 | null;
  readonly protectedRawBytes: string;
} {
  const value = parse(serialized);
  if (value.schemaVersion === 11) {
    try {
      return {
        save: migrateSaveGameV11ToV12(
          serialized,
          definition,
          content,
          technologyCatalog,
          achievementCatalog
        ),
        migratedFromSchemaVersion: 11,
        protectedRawBytes: serialized
      };
    } catch (error) {
      throw new InvalidSaveGameV12Error(
        error instanceof Error ? error.message : "Invalid V11 migration",
        serialized
      );
    }
  }
  return {
    save: decodeSaveGameV12(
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
    throw new InvalidSaveGameV12Error(
      "Serialized SaveGame V12 must be text",
      null
    );
  }
  try {
    const value: unknown = JSON.parse(serialized);
    if (!isRecord(value)) throw new Error("SaveGame must be an object");
    return value;
  } catch (error) {
    throw new InvalidSaveGameV12Error(
      error instanceof Error ? error.message : "SaveGame is not valid JSON",
      serialized
    );
  }
}
