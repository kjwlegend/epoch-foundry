import type { AchievementCatalog } from "../domain/achievement-model";
import type { CivilizationDefinitionPort } from "../domain/civilization-definition";
import type { HeadquartersReservationSnapshot } from "../domain/headquarters-stockpile-model";
import type { SimulationContent } from "../domain/simulation-model";
import type {
  TechnologyItemStack,
  TechnologyResearchCatalog
} from "../domain/technology-model";
import { validateAchievementState } from "../systems/achievement-state";
import {
  HeadquartersStockpileAuthority,
  validateHeadquartersStockpileState
} from "../systems/headquarters-stockpile-state";
import {
  validateTechnologyResearchState,
  validateTechnologyResearchTimingState
} from "../systems/technology-state";
import { V8_FIELDS } from "./save-v8-header-validation";
import { validateSaveGameV8 } from "./save-v8-validation";
import { validateTechnologyBuildingGrants } from "./save-v9-schema";
import { isRecord, requireExactFields } from "./save-value-validation";
import {
  TIMED_RESEARCH_SAVE_SCHEMA_VERSION,
  type SaveGameV12
} from "./save-v12-schema";

export class InvalidSaveGameV12Error extends Error {
  constructor(message: string, readonly rawBytes: string | null = null) {
    super(message);
    this.name = "InvalidSaveGameV12Error";
  }
}

export class UnsupportedNewerSaveGameV12Error extends Error {
  constructor(readonly schemaVersion: number, readonly rawBytes: string) {
    super(`SaveGame schema ${schemaVersion} is newer than supported V12`);
    this.name = "UnsupportedNewerSaveGameV12Error";
  }
}

export const V12_FIELDS = [
  ...V8_FIELDS,
  "technologyCatalogVersion",
  "technologyResearch",
  "achievementCatalogVersion",
  "achievementState",
  "headquartersStockpile",
  "technologyResearchTiming"
] as const;

export function validateSaveGameV12(
  value: unknown,
  definition: CivilizationDefinitionPort,
  content: SimulationContent,
  technologyCatalog: TechnologyResearchCatalog,
  achievementCatalog: AchievementCatalog
): SaveGameV12 {
  try {
    if (!isRecord(value)) throw new Error("SaveGame V12 must be an object");
    requireExactFields(value, V12_FIELDS, "saveV12");
    if (value.schemaVersion !== TIMED_RESEARCH_SAVE_SCHEMA_VERSION) {
      throw new Error("Unsupported SaveGame V12 schema");
    }
    if (value.technologyCatalogVersion !== technologyCatalog.version) {
      throw new Error("Unsupported SaveGame V12 technology catalog version");
    }
    if (value.achievementCatalogVersion !== achievementCatalog.version) {
      throw new Error("Unsupported SaveGame V12 achievement catalog version");
    }
    const saveV8 = validateSaveGameV8(
      Object.fromEntries(V8_FIELDS.map((field) => [
        field,
        field === "schemaVersion" ? 8 : value[field]
      ])),
      definition,
      content
    );
    const technologyResearch = validateTechnologyResearchState(
      value.technologyResearch as never,
      technologyCatalog
    );
    validateTechnologyBuildingGrants(
      saveV8,
      technologyResearch,
      technologyCatalog,
      content
    );
    const achievementState = validateAchievementState(
      value.achievementState as never,
      achievementCatalog
    );
    if (achievementState.activationTick > saveV8.tick) {
      throw new Error("Achievement activation tick exceeds save tick");
    }
    const headquartersStockpile = validateHeadquartersStockpileState(
      value.headquartersStockpile as never,
      content.itemIds
    );
    validateStockpileReferences(
      headquartersStockpile,
      saveV8,
      definition,
      content,
      technologyCatalog
    );
    const technologyResearchTiming = validateTechnologyResearchTimingState(
      value.technologyResearchTiming as never,
      technologyCatalog,
      technologyResearch
    );
    validateTimingReservations(
      technologyResearchTiming,
      technologyResearch,
      technologyCatalog,
      new HeadquartersStockpileAuthority(
        content.itemIds,
        headquartersStockpile
      ).reservations()
    );
    return {
      ...saveV8,
      schemaVersion: TIMED_RESEARCH_SAVE_SCHEMA_VERSION,
      technologyCatalogVersion: technologyCatalog.version,
      technologyResearch,
      achievementCatalogVersion: achievementCatalog.version,
      achievementState,
      headquartersStockpile,
      technologyResearchTiming
    };
  } catch (error) {
    if (error instanceof InvalidSaveGameV12Error) throw error;
    throw new InvalidSaveGameV12Error(
      error instanceof Error ? error.message : "Invalid SaveGame V12"
    );
  }
}

function validateTimingReservations(
  timing: SaveGameV12["technologyResearchTiming"],
  research: SaveGameV12["technologyResearch"],
  catalog: TechnologyResearchCatalog,
  reservations: readonly HeadquartersReservationSnapshot[]
): void {
  for (const run of timing.runs) {
    if (run.reservationId === null) {
      throw new Error(`${run.technologyId} timed run lacks reservationId`);
    }
    const matches = reservations.filter(
      ({ reservationId }) => reservationId === run.reservationId
    );
    const reservation = matches[0];
    if (
      matches.length !== 1 ||
      !reservation ||
      reservation.purpose.kind !== "technology" ||
      reservation.purpose.technologyId !== run.technologyId ||
      !["funding", "funded"].includes(reservation.status)
    ) {
      throw new Error(`${run.technologyId} timed run reservation is invalid`);
    }
    const definition = catalog.definitions.find(({ id }) => id === run.technologyId)!;
    const legacy = research.contributions.find(
      ({ technologyId }) => technologyId === run.technologyId
    )?.items ?? [];
    const funded = stacksExactlyEqual(
      definition.materialCosts,
      mergeStacks(legacy, reservation.reservedItems as TechnologyItemStack[])
    );
    if (run.runState === "researching" && !funded) {
      throw new Error(`${run.technologyId} researching run is not funded`);
    }
    if (run.runState === "selected" && funded) {
      throw new Error(`${run.technologyId} funded run did not start`);
    }
  }
}

function validateStockpileReferences(
  stockpile: SaveGameV12["headquartersStockpile"],
  saveV8: ReturnType<typeof validateSaveGameV8>,
  definition: CivilizationDefinitionPort,
  content: SimulationContent,
  technologyCatalog: TechnologyResearchCatalog
): void {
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
  for (const reservation of stockpile.reservations) {
    const purpose = reservation.purpose;
    if (purpose.kind === "technology" && !knownTechnologyIds.has(purpose.technologyId)) {
      throw new Error(`${reservation.reservationId} references unknown technology`);
    }
    if (purpose.kind === "civilization-project" &&
        !knownProjectIds.has(purpose.projectId as never)) {
      throw new Error(`${reservation.reservationId} references unknown civilization project`);
    }
    if (purpose.kind === "headquarters-upgrade") {
      throw new Error(`${reservation.reservationId} references unavailable HQ upgrade`);
    }
    if (purpose.kind === "building-placement" &&
        !knownBuildingIds.has(purpose.buildingId)) {
      throw new Error(`${reservation.reservationId} references unknown building`);
    }
  }
  for (const order of stockpile.dispatchOrders) {
    if (!knownTargetIds.has(order.targetId as never)) {
      throw new Error(`${order.orderId} references unknown dispatch target`);
    }
  }
  for (const provenance of stockpile.bootstrapBuildingProvenance) {
    if (!saveV8.buildings.some((building) =>
      building.buildingId === provenance.buildingId &&
      building.position.x === provenance.position.x &&
      building.position.y === provenance.position.y
    )) {
      throw new Error("Bootstrap provenance does not reference a building");
    }
  }
  for (const itemId of content.itemIds) {
    if (stockpile.cumulativeDeliveredByItem[itemId] !== saveV8.deliveredByItem[itemId]) {
      throw new Error(`Stockpile cumulative differs for ${itemId}`);
    }
  }
}

function mergeStacks(
  first: readonly TechnologyItemStack[],
  second: readonly TechnologyItemStack[]
): TechnologyItemStack[] {
  const amounts = new Map<string, number>();
  for (const stack of [...first, ...second]) {
    amounts.set(stack.itemId, (amounts.get(stack.itemId) ?? 0) + stack.amount);
  }
  return [...amounts].map(([itemId, amount]) => ({
    itemId: itemId as `item.${string}`,
    amount
  })).sort((a, b) => compareAscii(a.itemId, b.itemId));
}

function stacksExactlyEqual(
  required: readonly TechnologyItemStack[],
  actual: readonly TechnologyItemStack[]
): boolean {
  return JSON.stringify([...required].sort((a, b) => compareAscii(a.itemId, b.itemId))) ===
    JSON.stringify([...actual].sort((a, b) => compareAscii(a.itemId, b.itemId)));
}

function compareAscii(first: string, second: string): number {
  return first < second ? -1 : first > second ? 1 : 0;
}
