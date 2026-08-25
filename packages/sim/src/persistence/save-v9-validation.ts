import {
  civilizationTransitionTechnologyIds,
  type CivilizationDefinitionPort
} from "../domain/civilization-definition";
import type { SimulationContent } from "../domain/simulation-model";
import type { TechnologyResearchCatalog } from "../domain/technology-model";
import { validateTechnologyResearchState } from "../systems/technology-state";
import { V8_FIELDS } from "./save-v8-header-validation";
import type { SaveGameV8 } from "./save-v8-schema";
import { validateSaveGameV8 } from "./save-v8-validation";
import { isRecord, requireExactFields } from "./save-value-validation";
import {
  TECHNOLOGY_SAVE_SCHEMA_VERSION,
  validateTechnologyBuildingGrants,
  type SaveGameV9
} from "./save-v9-schema";

export class InvalidSaveGameV9Error extends Error {
  constructor(
    message: string,
    readonly rawBytes: string | null = null
  ) {
    super(message);
    this.name = "InvalidSaveGameV9Error";
  }
}

export class UnsupportedNewerSaveGameV9Error extends Error {
  constructor(
    readonly schemaVersion: number,
    readonly rawBytes: string
  ) {
    super(`SaveGame schema ${schemaVersion} is newer than supported V9`);
    this.name = "UnsupportedNewerSaveGameV9Error";
  }
}

export const V9_FIELDS = [
  ...V8_FIELDS,
  "technologyCatalogVersion",
  "technologyResearch"
] as const;

export function validateSaveGameV9(
  value: unknown,
  definition: CivilizationDefinitionPort,
  content: SimulationContent,
  catalog: TechnologyResearchCatalog
): SaveGameV9 {
  try {
    if (!isRecord(value)) throw new Error("SaveGame V9 must be an object");
    requireExactFields(value, V9_FIELDS, "saveV9");
    if (value.schemaVersion !== TECHNOLOGY_SAVE_SCHEMA_VERSION) {
      throw new Error("Unsupported SaveGame V9 schema");
    }
    if (value.technologyCatalogVersion !== catalog.version) {
      throw new Error("Unsupported SaveGame V9 technology catalog version");
    }
    const technologyResearch = validateTechnologyResearchState(
      value.technologyResearch as never,
      catalog
    );
    const saveV8 = validateSaveGameV8(
      Object.fromEntries(
        V8_FIELDS.map((field) => [
          field,
          field === "schemaVersion" ? 8 : value[field]
        ])
      ),
      definition,
      content
    );
    const transitionTechnologyIds = new Set(
      civilizationTransitionTechnologyIds(definition)
    );
    if (
      JSON.stringify(saveV8.completedTechnologyIds) !==
      JSON.stringify(
        technologyResearch.completedTechnologyIds.filter(
          (technologyId) => transitionTechnologyIds.has(technologyId)
        )
      )
    ) {
      throw new Error(
        "SaveGame V9 civilization and research technology facts differ"
      );
    }
    validateTechnologyBuildingGrants(
      saveV8,
      technologyResearch,
      catalog,
      content
    );
    return {
      ...(saveV8 as SaveGameV8),
      schemaVersion: TECHNOLOGY_SAVE_SCHEMA_VERSION,
      technologyCatalogVersion: catalog.version,
      technologyResearch
    };
  } catch (error) {
    if (error instanceof InvalidSaveGameV9Error) throw error;
    throw new InvalidSaveGameV9Error(
      error instanceof Error ? error.message : "Invalid SaveGame V9"
    );
  }
}
