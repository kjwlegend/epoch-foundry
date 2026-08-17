import type { CivilizationDefinitionPort } from "../domain/civilization-definition";
import type { SimulationContent } from "../domain/simulation-model";
import type { SaveGameV8 } from "./save-v8-schema";
import {
  InvalidSaveGameV8Error,
  ProtectedV7SaveError,
  UnsupportedNewerSaveGameV8Error,
  validateSaveGameV8,
  validateSaveGameV8State,
  type ValidatedSaveGameV8
} from "./save-v8-validation";

export function encodeSaveGameV8(
  value: SaveGameV8,
  definition: CivilizationDefinitionPort,
  content: SimulationContent
): string {
  const validated = validateSaveGameV8(value, definition, content);
  return JSON.stringify(validated);
}

export function decodeSaveGameV8(
  serialized: string,
  definition: CivilizationDefinitionPort,
  content: SimulationContent
): SaveGameV8 {
  if (typeof serialized !== "string") throw new InvalidSaveGameV8Error("Serialized SaveGame V8 must be text");
  let value: unknown;
  try {
    value = JSON.parse(serialized) as unknown;
  } catch {
    throw new InvalidSaveGameV8Error(
      "Serialized SaveGame V8 is not valid JSON",
      serialized
    );
  }
  if (!isRecord(value)) throw new InvalidSaveGameV8Error(
    "Serialized SaveGame V8 must contain an object",
    serialized
  );
  if (value.schemaVersion === 7) throw new ProtectedV7SaveError(serialized);
  if (typeof value.schemaVersion === "number" && Number.isSafeInteger(value.schemaVersion) && value.schemaVersion > 8) {
    throw new UnsupportedNewerSaveGameV8Error(value.schemaVersion);
  }
  try {
    return validateSaveGameV8(value, definition, content);
  } catch (error) {
    if (error instanceof ProtectedV7SaveError ||
        error instanceof UnsupportedNewerSaveGameV8Error) {
      throw error;
    }
    throw new InvalidSaveGameV8Error(
      error instanceof Error ? error.message : "Invalid SaveGame V8",
      serialized
    );
  }
}

export function decodeSaveGameV8State(
  serialized: string,
  definition: CivilizationDefinitionPort,
  content: SimulationContent
): ValidatedSaveGameV8 {
  const value = decodeSaveGameV8(serialized, definition, content);
  const state = validateSaveGameV8State(value, definition, content).civilizationState;
  return { save: value, civilizationState: state };
}

export function classifySaveGameV8(
  serialized: string,
  definition: CivilizationDefinitionPort,
  content: SimulationContent
): "v7-protected" | "v8-valid" {
  decodeSaveGameV8(serialized, definition, content);
  return "v8-valid";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
