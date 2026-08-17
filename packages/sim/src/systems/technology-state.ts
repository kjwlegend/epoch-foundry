import type {
  TechnologyContributionState,
  TechnologyId,
  TechnologyResearchCatalog,
  TechnologyResearchRun,
  TechnologyResearchState,
  TechnologyResearchTimingState
} from "../domain/technology-model";
import {
  isExecutableTechnology,
  validateTechnologyResearchCatalog
} from "./technology-catalog-validation";

export interface CreateTechnologyResearchStateOptions {
  readonly completedTechnologyIds?: readonly TechnologyId[];
  readonly nextEventId?: number;
}

export function createTechnologyResearchState(
  catalogValue: TechnologyResearchCatalog,
  options: CreateTechnologyResearchStateOptions = {}
): TechnologyResearchState {
  const catalog = validateTechnologyResearchCatalog(catalogValue);
  const completed = [...(options.completedTechnologyIds ?? [])].sort(compareAscii);
  const completedSet = new Set(completed);
  const byId = new Map(catalog.definitions.map((definition) => [definition.id, definition]));
  const contributions = completed.map((technologyId) => {
    const definition = byId.get(technologyId);
    if (!definition || !isExecutableTechnology(definition)) {
      throw new Error(`Cannot initialize unknown executable technology ${technologyId}`);
    }
    return Object.freeze({
      technologyId,
      items: Object.freeze(definition.materialCosts.map((stack) => ({ ...stack })))
    });
  });
  const selectedTechnologyId = completedSet.has(catalog.initialSelectedTechnologyId)
    ? null
    : catalog.initialSelectedTechnologyId;
  return validateTechnologyResearchState(
    {
      selectedTechnologyId,
      contributions,
      completedTechnologyIds: completed,
      acceptedDeliveryIds: [],
      nextEventId: options.nextEventId ?? 1
    },
    catalog
  );
}

export function createTechnologyResearchTimingState(
  catalogValue: TechnologyResearchCatalog,
  researchStateValue: TechnologyResearchState
): TechnologyResearchTimingState {
  const catalog = validateTechnologyResearchCatalog(catalogValue);
  const researchState = validateTechnologyResearchState(
    researchStateValue,
    catalog
  );
  const selectedTechnologyId = researchState.selectedTechnologyId;
  const selectedDefinition = selectedTechnologyId
    ? catalog.definitions.find(({ id }) => id === selectedTechnologyId)
    : null;
  return validateTechnologyResearchTimingState(
    {
      catalogVersion: catalog.version,
      activeTechnologyId: selectedTechnologyId,
      queueTechnologyIds: [],
      runs:
        selectedTechnologyId && selectedDefinition?.durationTicks
          ? [{
              technologyId: selectedTechnologyId,
              reservationId: null,
              durationTicksAtStart: selectedDefinition.durationTicks,
              elapsedTicks: 0,
              runState: "selected"
            }]
          : []
    },
    catalog,
    researchState
  );
}

export function validateTechnologyResearchTimingState(
  value: TechnologyResearchTimingState,
  catalogValue: TechnologyResearchCatalog,
  researchStateValue: TechnologyResearchState
): TechnologyResearchTimingState {
  const catalog = validateTechnologyResearchCatalog(catalogValue);
  const researchState = validateTechnologyResearchState(
    researchStateValue,
    catalog
  );
  if (
    !value ||
    typeof value !== "object" ||
    value.catalogVersion !== catalog.version ||
    !Array.isArray(value.queueTechnologyIds) ||
    !Array.isArray(value.runs)
  ) {
    throw new Error("Technology research timing state is invalid");
  }
  const byId = new Map(catalog.definitions.map((entry) => [entry.id, entry]));
  const completed = new Set(researchState.completedTechnologyIds);
  const queueTechnologyIds = value.queueTechnologyIds.map((technologyId) => {
    const definition = byId.get(technologyId);
    if (!definition || !isExecutableTechnology(definition) || completed.has(technologyId)) {
      throw new Error(`Technology queue references invalid ${technologyId}`);
    }
    return technologyId;
  });
  if (new Set(queueTechnologyIds).size !== queueTechnologyIds.length) {
    throw new Error("Technology queue contains duplicate IDs");
  }
  const runs = value.runs.map((run) =>
    validateTimingRun(run, byId, completed)
  ).sort((first, second) =>
    compareAscii(first.technologyId, second.technologyId)
  );
  if (new Set(runs.map(({ technologyId }) => technologyId)).size !== runs.length) {
    throw new Error("Technology timing state repeats a run");
  }
  const activeTechnologyId = value.activeTechnologyId;
  if (activeTechnologyId !== researchState.selectedTechnologyId) {
    throw new Error("Technology active timing and selected research differ");
  }
  if (activeTechnologyId !== null) {
    const activeRun = runs.find(({ technologyId }) => technologyId === activeTechnologyId);
    if (!activeRun || activeRun.runState === "paused") {
      throw new Error("Technology active run is invalid");
    }
    if (queueTechnologyIds.includes(activeTechnologyId)) {
      throw new Error("Active technology cannot also be queued");
    }
  }
  for (const run of runs) {
    const queued = queueTechnologyIds.includes(run.technologyId);
    if ((run.runState === "paused") !== queued) {
      throw new Error(`Technology ${run.technologyId} paused/queue state differs`);
    }
  }
  return Object.freeze({
    catalogVersion: catalog.version,
    activeTechnologyId,
    queueTechnologyIds: Object.freeze([...queueTechnologyIds]),
    runs: Object.freeze(runs)
  });
}

export function validateTechnologyResearchState(
  value: TechnologyResearchState,
  catalogValue: TechnologyResearchCatalog
): TechnologyResearchState {
  const catalog = validateTechnologyResearchCatalog(catalogValue);
  if (
    !value ||
    typeof value !== "object" ||
    !Number.isSafeInteger(value.nextEventId) ||
    value.nextEventId <= 0 ||
    !Array.isArray(value.contributions) ||
    !Array.isArray(value.completedTechnologyIds) ||
    !Array.isArray(value.acceptedDeliveryIds)
  ) {
    throw new Error("Technology research state is invalid");
  }
  const byId = new Map(catalog.definitions.map((definition) => [definition.id, definition]));
  const completedTechnologyIds = validateSortedUnique(
    value.completedTechnologyIds,
    "completed technologies"
  ) as TechnologyId[];
  const completedSet = new Set(completedTechnologyIds);
  for (const technologyId of completedTechnologyIds) {
    const definition = byId.get(technologyId);
    if (!definition || !isExecutableTechnology(definition)) {
      throw new Error(`Completed technology ${technologyId} is not executable`);
    }
  }
  if (value.selectedTechnologyId !== null) {
    const selected = byId.get(value.selectedTechnologyId);
    if (!selected || !isExecutableTechnology(selected)) {
      throw new Error("Selected technology is not executable");
    }
    if (completedSet.has(selected.id)) {
      throw new Error("Completed technology cannot remain selected");
    }
  }

  const contributions = value.contributions.map((entry) =>
    validateContribution(entry, byId, completedSet)
  );
  contributions.sort((first, second) =>
    compareAscii(first.technologyId, second.technologyId)
  );
  if (
    new Set(contributions.map(({ technologyId }) => technologyId)).size !==
    contributions.length
  ) {
    throw new Error("Technology state repeats a contribution ledger");
  }
  for (const technologyId of completedTechnologyIds) {
    if (!contributions.some((entry) => entry.technologyId === technologyId)) {
      throw new Error(`Completed technology ${technologyId} lacks its contribution ledger`);
    }
  }
  const acceptedDeliveryIds = validateSortedUnique(
    value.acceptedDeliveryIds,
    "accepted technology deliveries"
  );
  return Object.freeze({
    selectedTechnologyId: value.selectedTechnologyId,
    contributions: Object.freeze(contributions),
    completedTechnologyIds: Object.freeze(completedTechnologyIds),
    acceptedDeliveryIds: Object.freeze(acceptedDeliveryIds),
    nextEventId: value.nextEventId
  });
}

function validateContribution(
  value: TechnologyContributionState,
  byId: ReadonlyMap<TechnologyId, TechnologyResearchCatalog["definitions"][number]>,
  completed: ReadonlySet<TechnologyId>
): TechnologyContributionState {
  if (!value || typeof value !== "object" || !Array.isArray(value.items)) {
    throw new Error("Technology contribution ledger is invalid");
  }
  const definition = byId.get(value.technologyId);
  if (!definition || !isExecutableTechnology(definition)) {
    throw new Error(`Technology contribution target ${value.technologyId} is not executable`);
  }
  const costByItem = new Map(
    definition.materialCosts.map((stack) => [stack.itemId, stack.amount])
  );
  const items = value.items.map((stack) => {
    const required = costByItem.get(stack.itemId);
    if (
      required === undefined ||
      !Number.isSafeInteger(stack.amount) ||
      stack.amount <= 0 ||
      stack.amount > required
    ) {
      throw new Error(`${value.technologyId} contains an invalid contribution`);
    }
    return Object.freeze({ itemId: stack.itemId, amount: stack.amount });
  });
  items.sort((first, second) => compareAscii(first.itemId, second.itemId));
  if (new Set(items.map(({ itemId }) => itemId)).size !== items.length) {
    throw new Error(`${value.technologyId} repeats a contributed item`);
  }
  if (
    completed.has(value.technologyId) &&
    definition.materialCosts.some(
      (cost) =>
        items.find((item) => item.itemId === cost.itemId)?.amount !== cost.amount
    )
  ) {
    throw new Error(`Completed technology ${value.technologyId} is not fully funded`);
  }
  return Object.freeze({
    technologyId: value.technologyId,
    items: Object.freeze(items)
  });
}

function validateTimingRun(
  value: TechnologyResearchRun,
  byId: ReadonlyMap<TechnologyId, TechnologyResearchCatalog["definitions"][number]>,
  completed: ReadonlySet<TechnologyId>
): TechnologyResearchRun {
  const definition = byId.get(value.technologyId);
  if (
    !definition ||
    !isExecutableTechnology(definition) ||
    completed.has(value.technologyId) ||
    definition.durationTicks === null ||
    value.durationTicksAtStart !== definition.durationTicks ||
    !Number.isSafeInteger(value.elapsedTicks) ||
    value.elapsedTicks < 0 ||
    value.elapsedTicks >= value.durationTicksAtStart ||
    !["selected", "researching", "paused"].includes(value.runState) ||
    (value.reservationId !== null &&
      (typeof value.reservationId !== "string" || value.reservationId.length === 0))
  ) {
    throw new Error(`Technology run ${value.technologyId} is invalid`);
  }
  return Object.freeze({ ...value });
}

function validateSortedUnique(value: readonly string[], label: string): string[] {
  const result = value.map((entry) => {
    if (typeof entry !== "string" || entry.length === 0) {
      throw new Error(`${label} contains an invalid ID`);
    }
    return entry;
  });
  if (new Set(result).size !== result.length) {
    throw new Error(`${label} contains duplicate IDs`);
  }
  const sorted = [...result].sort(compareAscii);
  if (sorted.some((entry, index) => entry !== result[index])) {
    throw new Error(`${label} must use stable ASCII order`);
  }
  return sorted;
}

function compareAscii(first: string, second: string): number {
  return first < second ? -1 : first > second ? 1 : 0;
}
