import type { CivilizationDefinitionPort } from "../domain/civilization-definition";
import type { SimulationContent } from "../domain/simulation-model";
import type { TechnologyResearchCatalog } from "../domain/technology-model";
import { ProtectedV7SaveError } from "./save-v8-validation";
import { isRecord } from "./save-value-validation";
import { migrateSaveGameV8ToV9 } from "./save-v9-migration";
import type { SaveGameV9 } from "./save-v9-schema";
import {
  InvalidSaveGameV9Error,
  UnsupportedNewerSaveGameV9Error,
  validateSaveGameV9
} from "./save-v9-validation";

export class SaveGameV8MigrationRequiredError extends Error {
  constructor(readonly rawBytes: string) {
    super("SaveGame V8 requires explicit migration before V9 load/write");
    this.name = "SaveGameV8MigrationRequiredError";
  }
}

export function encodeSaveGameV9(
  value: SaveGameV9,
  definition: CivilizationDefinitionPort,
  content: SimulationContent,
  catalog: TechnologyResearchCatalog
): string {
  return JSON.stringify(
    validateSaveGameV9(value, definition, content, catalog)
  );
}

export function decodeSaveGameV9(
  serialized: string,
  definition: CivilizationDefinitionPort,
  content: SimulationContent,
  catalog: TechnologyResearchCatalog
): SaveGameV9 {
  const value = parseSerializedSave(serialized);
  if (value.schemaVersion === 7) throw new ProtectedV7SaveError(serialized);
  if (value.schemaVersion === 8) {
    throw new SaveGameV8MigrationRequiredError(serialized);
  }
  if (
    typeof value.schemaVersion === "number" &&
    Number.isSafeInteger(value.schemaVersion) &&
    value.schemaVersion > 9
  ) {
    throw new UnsupportedNewerSaveGameV9Error(
      value.schemaVersion,
      serialized
    );
  }
  try {
    return validateSaveGameV9(value, definition, content, catalog);
  } catch (error) {
    if (error instanceof UnsupportedNewerSaveGameV9Error) throw error;
    throw new InvalidSaveGameV9Error(
      error instanceof Error ? error.message : "Invalid SaveGame V9",
      serialized
    );
  }
}

export function decodeOrMigrateSaveGameV9(
  serialized: string,
  definition: CivilizationDefinitionPort,
  content: SimulationContent,
  catalog: TechnologyResearchCatalog
): {
  readonly save: SaveGameV9;
  readonly migratedFromSchemaVersion: 8 | null;
  readonly protectedRawBytes: string;
} {
  const value = parseSerializedSave(serialized);
  if (value.schemaVersion === 8) {
    return {
      save: migrateSaveGameV8ToV9(serialized, definition, content, catalog),
      migratedFromSchemaVersion: 8,
      protectedRawBytes: serialized
    };
  }
  return {
    save: decodeSaveGameV9(serialized, definition, content, catalog),
    migratedFromSchemaVersion: null,
    protectedRawBytes: serialized
  };
}

function parseSerializedSave(serialized: string): Record<string, unknown> {
  if (typeof serialized !== "string") {
    throw new InvalidSaveGameV9Error(
      "Serialized SaveGame V9 must be text",
      null
    );
  }
  try {
    const value: unknown = JSON.parse(serialized);
    if (!isRecord(value)) throw new Error("SaveGame must be an object");
    return value;
  } catch (error) {
    throw new InvalidSaveGameV9Error(
      error instanceof Error ? error.message : "SaveGame is not valid JSON",
      serialized
    );
  }
}
