import type { SimulationContent } from "../domain/simulation-model";
import {
  CURRENT_SAVE_SCHEMA_VERSION,
  type SaveGame
} from "./save-schema";
import { validateSave } from "./save-validation";

export class UnsupportedOlderSaveError extends Error {
  constructor(readonly schemaVersion: number) {
    super(
      `Fluxloom save schema ${schemaVersion} is older than supported schema ${CURRENT_SAVE_SCHEMA_VERSION}`
    );
    this.name = "UnsupportedOlderSaveError";
  }
}

export class UnsupportedNewerSaveError extends Error {
  constructor(readonly schemaVersion: number) {
    super(
      `Fluxloom save schema ${schemaVersion} is newer than supported schema ${CURRENT_SAVE_SCHEMA_VERSION}`
    );
    this.name = "UnsupportedNewerSaveError";
  }
}

export function encodeSave(save: SaveGame): string {
  return JSON.stringify(save);
}

export function decodeSave(
  serialized: string,
  content: SimulationContent
): SaveGame {
  const value: unknown = JSON.parse(serialized);
  if (!isRecord(value)) {
    throw new Error("Unsupported Fluxloom save version");
  }

  const schemaVersion = value.schemaVersion;
  if (
    typeof schemaVersion !== "number" ||
    !Number.isSafeInteger(schemaVersion)
  ) {
    throw new Error("Unsupported Fluxloom save version");
  }
  if (schemaVersion < CURRENT_SAVE_SCHEMA_VERSION) {
    throw new UnsupportedOlderSaveError(schemaVersion);
  }
  if (schemaVersion > CURRENT_SAVE_SCHEMA_VERSION) {
    throw new UnsupportedNewerSaveError(schemaVersion);
  }

  const validated = validateSave(value, content);
  return {
    schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
    contentVersion: content.contentVersion,
    rulesetVersion: content.rulesetVersion,
    ...validated
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
