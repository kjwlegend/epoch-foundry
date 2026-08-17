import type {
  TechnologyContributionState,
  TechnologyGateSnapshot,
  TechnologyId,
  TechnologyItemStack,
  TechnologyNodeSnapshot,
  TechnologyPauseReason,
  TechnologyResearchCatalog,
  TechnologyResearchDefinition,
  TechnologyResearchSnapshot,
  TechnologyResearchState,
  TechnologyResearchTimingState
} from "../domain/technology-model";
import {
  isExecutableTechnology,
  validateTechnologyResearchCatalog
} from "./technology-catalog-validation";
import {
  createTechnologyResearchTimingState,
  validateTechnologyResearchState,
  validateTechnologyResearchTimingState
} from "./technology-state";

export function technologyResearchSnapshot(
  stateValue: TechnologyResearchState,
  catalogValue: TechnologyResearchCatalog,
  gates: TechnologyGateSnapshot,
  timingValue?: TechnologyResearchTimingState
): TechnologyResearchSnapshot {
  const catalog = validateTechnologyResearchCatalog(catalogValue);
  const state = validateTechnologyResearchState(stateValue, catalog);
  const timing = validateTechnologyResearchTimingState(
    timingValue ?? createTechnologyResearchTimingState(catalog, state),
    catalog,
    state
  );
  const completed = new Set(state.completedTechnologyIds);
  const contributions = new Map(
    state.contributions.map((entry) => [entry.technologyId, entry])
  );
  return Object.freeze({
    catalogVersion: catalog.version,
    activeTechnologyId: timing.activeTechnologyId,
    queueTechnologyIds: timing.queueTechnologyIds,
    completedTechnologyIds: state.completedTechnologyIds,
    nodes: Object.freeze(
      catalog.definitions.map((definition) =>
        nodeSnapshot(
          definition,
          state,
          timing,
          gates,
          completed,
          contributions,
          catalog
        )
      )
    )
  });
}

export function technologyEffectiveGrants(
  stateValue: TechnologyResearchState,
  catalogValue: TechnologyResearchCatalog
) {
  const catalog = validateTechnologyResearchCatalog(catalogValue);
  const state = validateTechnologyResearchState(stateValue, catalog);
  const completed = new Set(state.completedTechnologyIds);
  const keys = [
    "buildingIds",
    "recipeIds",
    "itemIds",
    "capabilityIds",
    "projectIds",
    "objectiveIds",
    "settlementIds"
  ] as const;
  return Object.freeze(
    Object.fromEntries(
      keys.map((key) => [
        key,
        Object.freeze(
          [
            ...new Set(
              catalog.definitions
                .filter((definition) => completed.has(definition.id))
                .flatMap((definition) => definition.grants[key])
            )
          ].sort(compareAscii)
        )
      ])
    )
  );
}

export function technologyIsGranted(
  state: TechnologyResearchState,
  catalog: TechnologyResearchCatalog,
  grantId: string
): boolean {
  const grants = technologyEffectiveGrants(state, catalog);
  return Object.values(grants).some((ids) => ids.includes(grantId));
}

export function technologyAvailabilityFailure(
  definition: TechnologyResearchDefinition,
  completed: ReadonlySet<TechnologyId>,
  gates: TechnologyGateSnapshot,
  catalog?: TechnologyResearchCatalog
): "technology-not-executable" | "era-required" | "prerequisite-required" | null {
  if (!isExecutableTechnology(definition)) return "technology-not-executable";
  if (!technologyEraIsResearchable(definition, gates, catalog)) {
    return "era-required";
  }
  if (
    definition.prerequisiteIds.some(
      (prerequisiteId) => !completed.has(prerequisiteId)
    )
  ) {
    return "prerequisite-required";
  }
  return null;
}

function nodeSnapshot(
  definition: TechnologyResearchDefinition,
  state: TechnologyResearchState,
  timing: TechnologyResearchTimingState,
  gates: TechnologyGateSnapshot,
  completed: ReadonlySet<TechnologyId>,
  contributionsById: ReadonlyMap<TechnologyId, TechnologyContributionState>,
  catalog: TechnologyResearchCatalog
): TechnologyNodeSnapshot {
  const legacyConsumedCosts = contributionsById.get(definition.id)?.items ?? [];
  const missingCosts = subtractStacks(definition.materialCosts, legacyConsumedCosts);
  const run = timing.runs.find(({ technologyId }) => technologyId === definition.id);
  const elapsedTicks = run?.elapsedTicks ?? 0;
  const durationTicks = definition.durationTicks;
  const remainingTicks = durationTicks === null
    ? null
    : durationTicks - elapsedTicks;
  const progressPermille = durationTicks === null
    ? null
    : Math.floor(elapsedTicks * 1000 / durationTicks);
  const common: SnapshotCommon = {
    durationTicks,
    elapsedTicks,
    remainingTicks,
    progressPermille,
    reservationId: run?.reservationId ?? null,
    requiredCosts: definition.materialCosts,
    legacyConsumedCosts,
    reservedCosts: [],
    missingCosts
  };
  if (completed.has(definition.id)) {
    const completedCommon: SnapshotCommon = {
      ...common,
      elapsedTicks: durationTicks ?? 0,
      remainingTicks: durationTicks === null ? null : 0,
      progressPermille: durationTicks === null ? null : 1000,
      reservationId: null,
      reservedCosts: [],
      missingCosts: []
    };
    return frozenNode(definition.id, "completed", null, "completed", null,
      legacyConsumedCosts, [], completedCommon);
  }
  if (timing.activeTechnologyId === definition.id) {
    const researchState = run?.runState ?? "selected";
    return frozenNode(
      definition.id,
      "active",
      null,
      researchState,
      researchState === "selected" ? "awaiting-materials" : null,
      legacyConsumedCosts,
      missingCosts,
      common
    );
  }
  if (timing.queueTechnologyIds.includes(definition.id)) {
    const paused = run?.runState === "paused";
    return frozenNode(
      definition.id,
      "available",
      null,
      paused ? "paused" : "queued",
      paused ? "player-switched" : null,
      legacyConsumedCosts,
      missingCosts,
      common
    );
  }
  if (definition.authorityTier === "ROADMAP-VISIBLE") {
    return blockedNode(definition, "roadmap-visible", legacyConsumedCosts,
      missingCosts, common);
  }
  if (definition.authorityTier === "HOLD") {
    return blockedNode(definition, "hold", legacyConsumedCosts,
      missingCosts, common);
  }
  const failure = technologyAvailabilityFailure(
    definition,
    completed,
    gates,
    catalog
  );
  const blockedReason =
    failure === "era-required"
      ? "era-required"
      : failure === "prerequisite-required"
        ? "prerequisite-required"
        : null;
  return frozenNode(
    definition.id,
    blockedReason === null ? "available" : "blocked",
    blockedReason,
    blockedReason === null ? "available" : "blocked",
    blockedReason,
    legacyConsumedCosts,
    missingCosts,
    common
  );
}

function blockedNode(
  definition: TechnologyResearchDefinition,
  reason: "roadmap-visible" | "hold",
  contributions: readonly TechnologyItemStack[],
  remainingCosts: readonly TechnologyItemStack[],
  common: SnapshotCommon
): TechnologyNodeSnapshot {
  return frozenNode(
    definition.id,
    "blocked",
    reason,
    "blocked",
    reason,
    contributions,
    remainingCosts,
    common
  );
}

interface SnapshotCommon {
  readonly durationTicks: number | null;
  readonly elapsedTicks: number;
  readonly remainingTicks: number | null;
  readonly progressPermille: number | null;
  readonly reservationId: string | null;
  readonly requiredCosts: readonly TechnologyItemStack[];
  readonly legacyConsumedCosts: readonly TechnologyItemStack[];
  readonly reservedCosts: readonly TechnologyItemStack[];
  readonly missingCosts: readonly TechnologyItemStack[];
}

function technologyEraIsResearchable(
  definition: TechnologyResearchDefinition,
  gates: TechnologyGateSnapshot,
  catalog?: TechnologyResearchCatalog
): boolean {
  if (definition.eraId === gates.activeEraId) return true;
  if (!catalog) return false;
  const eraFirstOrder = new Map<string, number>();
  for (const candidate of catalog.definitions) {
    if (!eraFirstOrder.has(candidate.eraId)) {
      eraFirstOrder.set(candidate.eraId, candidate.deterministicOrder);
    }
  }
  const activeOrder = eraFirstOrder.get(gates.activeEraId);
  const definitionOrder = eraFirstOrder.get(definition.eraId);
  return (
    activeOrder !== undefined &&
    definitionOrder !== undefined &&
    definitionOrder <= activeOrder
  );
}

function frozenNode(
  technologyId: TechnologyId,
  status: TechnologyNodeSnapshot["status"],
  blockedReason: TechnologyNodeSnapshot["blockedReason"],
  researchState: TechnologyNodeSnapshot["researchState"],
  pauseReason: TechnologyPauseReason | null,
  contributions: readonly TechnologyItemStack[],
  remainingCosts: readonly TechnologyItemStack[],
  common: SnapshotCommon
): TechnologyNodeSnapshot {
  return Object.freeze({
    technologyId,
    status,
    blockedReason,
    contributions: cloneStacks(contributions),
    remainingCosts: cloneStacks(remainingCosts),
    durationTicks: common.durationTicks,
    elapsedTicks: common.elapsedTicks,
    remainingTicks: common.remainingTicks,
    progressPermille: common.progressPermille,
    researchState,
    pauseReason,
    reservationId: common.reservationId,
    requiredCosts: cloneStacks(common.requiredCosts),
    legacyConsumedCosts: cloneStacks(common.legacyConsumedCosts),
    reservedCosts: cloneStacks(common.reservedCosts),
    missingCosts: cloneStacks(common.missingCosts)
  });
}

function subtractStacks(
  required: readonly TechnologyItemStack[],
  supplied: readonly TechnologyItemStack[]
): TechnologyItemStack[] {
  return required.flatMap((cost) => {
    const amount = cost.amount -
      (supplied.find(({ itemId }) => itemId === cost.itemId)?.amount ?? 0);
    return amount > 0 ? [{ itemId: cost.itemId, amount }] : [];
  });
}

function cloneStacks(
  stacks: readonly TechnologyItemStack[]
): readonly TechnologyItemStack[] {
  return Object.freeze(stacks.map((stack) => Object.freeze({ ...stack })));
}

function compareAscii(first: string, second: string): number {
  return first < second ? -1 : first > second ? 1 : 0;
}
