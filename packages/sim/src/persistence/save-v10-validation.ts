import type { AchievementCatalog } from "../domain/achievement-model";
import type { CivilizationDefinitionPort } from "../domain/civilization-definition";
import type { SimulationContent } from "../domain/simulation-model";
import type { TechnologyResearchCatalog } from "../domain/technology-model";
import { validateAchievementState } from "../systems/achievement-state";
import { isRecord, requireExactFields } from "./save-value-validation";
import { V9_FIELDS, validateSaveGameV9 } from "./save-v9-validation";
import { ACHIEVEMENT_SAVE_SCHEMA_VERSION, type SaveGameV10 } from "./save-v10-schema";

export class InvalidSaveGameV10Error extends Error {
  constructor(message: string, readonly rawBytes: string | null = null) {
    super(message);
    this.name = "InvalidSaveGameV10Error";
  }
}

export class UnsupportedNewerSaveGameV10Error extends Error {
  constructor(readonly schemaVersion: number, readonly rawBytes: string) {
    super(`SaveGame schema ${schemaVersion} is newer than supported V10`);
    this.name = "UnsupportedNewerSaveGameV10Error";
  }
}

export const V10_FIELDS = [
  ...V9_FIELDS,
  "achievementCatalogVersion",
  "achievementState"
] as const;

export function validateSaveGameV10(
  value: unknown,
  definition: CivilizationDefinitionPort,
  content: SimulationContent,
  technologyCatalog: TechnologyResearchCatalog,
  achievementCatalog: AchievementCatalog
): SaveGameV10 {
  try {
    if (!isRecord(value)) throw new Error("SaveGame V10 must be an object");
    requireExactFields(value, V10_FIELDS, "saveV10");
    if (value.schemaVersion !== ACHIEVEMENT_SAVE_SCHEMA_VERSION) throw new Error("Unsupported SaveGame V10 schema");
    if (value.achievementCatalogVersion !== achievementCatalog.version) throw new Error("Unsupported achievement catalog version");
    const achievementState = validateAchievementState(value.achievementState as never, achievementCatalog);
    const saveV9 = validateSaveGameV9(
      Object.fromEntries(V9_FIELDS.map((field) => [field, field === "schemaVersion" ? 9 : value[field]])),
      definition,
      content,
      technologyCatalog
    );
    if (achievementState.activationTick > saveV9.tick) throw new Error("Achievement activation tick exceeds save tick");
    return {
      ...saveV9,
      schemaVersion: ACHIEVEMENT_SAVE_SCHEMA_VERSION,
      achievementCatalogVersion: achievementCatalog.version,
      achievementState
    };
  } catch (error) {
    if (error instanceof InvalidSaveGameV10Error) throw error;
    throw new InvalidSaveGameV10Error(error instanceof Error ? error.message : "Invalid SaveGame V10");
  }
}
