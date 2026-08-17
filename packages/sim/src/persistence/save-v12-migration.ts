import type { AchievementCatalog } from "../domain/achievement-model";
import type { CivilizationDefinitionPort } from "../domain/civilization-definition";
import type { SimulationContent } from "../domain/simulation-model";
import type {
  TechnologyContributionState,
  TechnologyResearchCatalog,
  TechnologyResearchRun,
  TechnologyResearchTimingState
} from "../domain/technology-model";
import { decodeSaveGameV11 } from "./save-v11-codec";
import type { SaveGameV11 } from "./save-v11-schema";
import { V8_FIELDS } from "./save-v8-header-validation";
import type { SaveGameV8 } from "./save-v8-schema";
import { createSaveGameV12, type SaveGameV12 } from "./save-v12-schema";

export function migrateSaveGameV11ToV12(
  rawV11: string,
  definition: CivilizationDefinitionPort,
  content: SimulationContent,
  technologyCatalog: TechnologyResearchCatalog,
  achievementCatalog: AchievementCatalog
): SaveGameV12 {
  const saveV11 = decodeSaveGameV11(
    rawV11,
    definition,
    content,
    technologyCatalog,
    achievementCatalog
  );
  const completed = new Set(saveV11.technologyResearch.completedTechnologyIds);
  const selectedTechnologyId = saveV11.technologyResearch.selectedTechnologyId;
  const headquartersStockpile = selectedTechnologyId !== null &&
    !saveV11.headquartersStockpile.reservations.some((reservation) =>
      reservation.purpose.kind === "technology" &&
      reservation.purpose.technologyId === selectedTechnologyId &&
      (reservation.status === "funding" || reservation.status === "funded")
    )
    ? addLegacySelectedTechnologyReservation(
        saveV11.headquartersStockpile,
        selectedTechnologyId,
        saveV11.technologyResearch.contributions,
        saveV11.tick,
        technologyCatalog
      )
    : saveV11.headquartersStockpile;
  const activeReservations = headquartersStockpile.reservations.filter(
    (reservation) =>
      reservation.purpose.kind === "technology" &&
      !completed.has(reservation.purpose.technologyId) &&
      (reservation.status === "funding" || reservation.status === "funded")
  );
  if (activeReservations.some(({ status }) => status === "funded")) {
    throw new Error(
      "V11 contains an impossible fully funded incomplete technology reservation"
    );
  }
  const queueTechnologyIds = activeReservations.flatMap((reservation) =>
    reservation.purpose.kind === "technology" &&
    reservation.purpose.technologyId !== selectedTechnologyId
      ? [reservation.purpose.technologyId]
      : []
  );
  const runs: TechnologyResearchRun[] = activeReservations.map((reservation) => {
    if (reservation.purpose.kind !== "technology") {
      throw new Error("V11 technology reservation purpose changed during migration");
    }
    const technologyId = reservation.purpose.technologyId;
    const durationTicks = technologyCatalog.definitions.find(
      ({ id }) => id === technologyId
    )?.durationTicks;
    if (!durationTicks) {
      throw new Error(`V11 technology ${technologyId} lacks duration authority`);
    }
    return {
      technologyId,
      reservationId: reservation.reservationId,
      durationTicksAtStart: durationTicks,
      elapsedTicks: 0,
      runState: technologyId === selectedTechnologyId ? "selected" : "paused"
    } satisfies TechnologyResearchRun;
  }).sort((first, second) => compareAscii(first.technologyId, second.technologyId));
  const timing: TechnologyResearchTimingState = {
    catalogVersion: technologyCatalog.version,
    activeTechnologyId: selectedTechnologyId,
    queueTechnologyIds,
    runs
  };
  const saveV8 = Object.fromEntries(V8_FIELDS.map((field) => [
    field,
    field === "schemaVersion" ? 8 : saveV11[field]
  ])) as unknown as SaveGameV8;
  return createSaveGameV12(
    saveV8,
    saveV11.technologyResearch,
    timing,
    saveV11.achievementState,
    headquartersStockpile,
    definition,
    content,
    technologyCatalog,
    achievementCatalog
  );
}

function addLegacySelectedTechnologyReservation(
  stockpile: SaveGameV11["headquartersStockpile"],
  technologyId: TechnologyResearchRun["technologyId"],
  contributions: readonly TechnologyContributionState[],
  tick: number,
  catalog: TechnologyResearchCatalog
): SaveGameV11["headquartersStockpile"] {
  const definition = catalog.definitions.find(({ id }) => id === technologyId);
  if (!definition?.durationTicks) {
    throw new Error(`V11 technology ${technologyId} lacks duration authority`);
  }
  const legacyConsumedItems = contributions.find(
    (entry) => entry.technologyId === technologyId
  )?.items ?? [];
  if (stacksCover(definition.materialCosts, legacyConsumedItems)) {
    throw new Error(
      "V11 contains an impossible fully funded incomplete selected technology"
    );
  }
  const reservationId = `reservation.v1.${stockpile.nextReservationOrdinal.toString(36)}` as const;
  return {
    ...stockpile,
    reservations: [
      ...stockpile.reservations,
      {
        reservationId,
        createdTick: tick,
        purpose: { kind: "technology", technologyId },
        requiredItems: definition.materialCosts,
        reservedItems: [],
        legacyConsumedItems,
        status: "funding"
      }
    ],
    nextReservationOrdinal: stockpile.nextReservationOrdinal + 1
  };
}

function stacksCover(
  required: readonly { readonly itemId: string; readonly amount: number }[],
  actual: readonly { readonly itemId: string; readonly amount: number }[]
): boolean {
  return required.every((requirement) =>
    (actual.find(({ itemId }) => itemId === requirement.itemId)?.amount ?? 0) >=
      requirement.amount
  );
}

function compareAscii(first: string, second: string): number {
  return first < second ? -1 : first > second ? 1 : 0;
}
