import type { AchievementCatalog } from "../domain/achievement-model";
import type { CivilizationDefinitionPort } from "../domain/civilization-definition";
import type { SimulationContent } from "../domain/simulation-model";
import type { TechnologyResearchCatalog } from "../domain/technology-model";
import { validateHeadquartersStockpileState } from "../systems/headquarters-stockpile-state";
import { isRecord, requireExactFields } from "./save-value-validation";
import { V10_FIELDS, validateSaveGameV10 } from "./save-v10-validation";
import { STOCKPILE_SAVE_SCHEMA_VERSION, type SaveGameV11 } from "./save-v11-schema";

export class InvalidSaveGameV11Error extends Error {
  constructor(message: string, readonly rawBytes: string | null = null) {
    super(message);
    this.name = "InvalidSaveGameV11Error";
  }
}

export class UnsupportedNewerSaveGameV11Error extends Error {
  constructor(readonly schemaVersion: number, readonly rawBytes: string) {
    super(`SaveGame schema ${schemaVersion} is newer than supported V11`);
    this.name = "UnsupportedNewerSaveGameV11Error";
  }
}

export const V11_FIELDS = [
  ...V10_FIELDS,
  "headquartersStockpile"
] as const;

export function validateSaveGameV11(
  value: unknown,
  definition: CivilizationDefinitionPort,
  content: SimulationContent,
  technologyCatalog: TechnologyResearchCatalog,
  achievementCatalog: AchievementCatalog
): SaveGameV11 {
  try {
    if (!isRecord(value)) throw new Error("SaveGame V11 must be an object");
    requireExactFields(value, V11_FIELDS, "saveV11");
    if (value.schemaVersion !== STOCKPILE_SAVE_SCHEMA_VERSION) {
      throw new Error("Unsupported SaveGame V11 schema");
    }
    const saveV10 = validateSaveGameV10(
      Object.fromEntries(V10_FIELDS.map((field) => [
        field,
        field === "schemaVersion" ? 10 : value[field]
      ])),
      definition,
      content,
      technologyCatalog,
      achievementCatalog
    );
    const headquartersStockpile = validateHeadquartersStockpileState(
      value.headquartersStockpile as never,
      content.itemIds
    );
    const knownTechnologyIds = new Set(
      technologyCatalog.definitions.map(({ id }) => id)
    );
    const knownProjectIds = new Set([
      definition.headquarters.project.projectId,
      definition.settlement.project.projectId
    ]);
    const knownTargetIds = new Set([
      definition.headquarters.project.targetId,
      definition.settlement.project.targetId,
      definition.settlement.sustainedSupply.targetId
    ]);
    const knownBuildingIds = new Set(content.buildings.map(({ id }) => id));
    for (const reservation of headquartersStockpile.reservations) {
      const purpose = reservation.purpose;
      if (purpose.kind === "technology" && !knownTechnologyIds.has(purpose.technologyId)) {
        throw new Error(`${reservation.reservationId} references unknown technology`);
      }
      if (purpose.kind === "civilization-project" && !knownProjectIds.has(purpose.projectId as never)) {
        throw new Error(`${reservation.reservationId} references unknown civilization project`);
      }
      if (purpose.kind === "headquarters-upgrade") {
        throw new Error(`${reservation.reservationId} references an unavailable headquarters upgrade`);
      }
      if (purpose.kind === "building-placement" && !knownBuildingIds.has(purpose.buildingId)) {
        throw new Error(`${reservation.reservationId} references unknown building content`);
      }
    }
    for (const order of headquartersStockpile.dispatchOrders) {
      if (!knownTargetIds.has(order.targetId as never)) {
        throw new Error(`${order.orderId} references unknown dispatch target`);
      }
    }
    for (const provenance of headquartersStockpile.bootstrapBuildingProvenance) {
      if (!saveV10.buildings.some((building) =>
        building.buildingId === provenance.buildingId &&
        building.position.x === provenance.position.x &&
        building.position.y === provenance.position.y
      )) {
        throw new Error("Bootstrap provenance does not reference a placed building");
      }
    }
    for (const itemId of content.itemIds) {
      if (
        headquartersStockpile.cumulativeDeliveredByItem[itemId] !==
        saveV10.deliveredByItem[itemId]
      ) {
        throw new Error(
          `Stockpile cumulative delivery differs from deliveredByItem for ${itemId}`
        );
      }
    }
    return {
      ...saveV10,
      schemaVersion: STOCKPILE_SAVE_SCHEMA_VERSION,
      headquartersStockpile
    };
  } catch (error) {
    if (error instanceof InvalidSaveGameV11Error) throw error;
    throw new InvalidSaveGameV11Error(
      error instanceof Error ? error.message : "Invalid SaveGame V11"
    );
  }
}
