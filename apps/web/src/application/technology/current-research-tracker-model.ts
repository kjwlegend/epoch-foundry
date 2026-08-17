import type {
  TechnologyBranchId,
  TechnologyNodeSnapshot,
  TechnologyPauseReason,
  TechnologyResearchNodeState,
  TechnologyResearchSnapshot
} from "@fluxloom/sim";

export type CurrentResearchState = Extract<TechnologyResearchNodeState,
  | "selected"
  | "queued"
  | "researching"
  | "paused">;

export type CurrentResearchPauseReason = TechnologyPauseReason;

export type CurrentResearchSnapshot = Pick<TechnologyResearchSnapshot,
  | "catalogVersion"
  | "activeTechnologyId"
  | "queueTechnologyIds"
  | "completedTechnologyIds"
  | "nodes">;

export interface CurrentResearchTechnologyPresentation {
  readonly technologyId: string;
  readonly name: string;
  readonly branchId: TechnologyBranchId;
}

export interface CurrentResearchItemPresentation {
  readonly itemId: string;
  readonly name: string;
  readonly iconAssetId: string | null;
}

export interface CurrentResearchTrackerCost {
  readonly itemId: string;
  readonly name: string;
  readonly iconAssetId: string | null;
  readonly required: number;
  readonly legacyConsumed: number;
  readonly reserved: number;
  readonly missing: number;
  readonly satisfied: number;
}

export interface AvailableCurrentResearchTrackerModel {
  readonly status: "available";
  readonly technologyId: string;
  readonly technologyName: string;
  readonly branchId: CurrentResearchTechnologyPresentation["branchId"];
  readonly durationTicks: number;
  readonly elapsedTicks: number;
  readonly remainingTicks: number;
  readonly remainingLabel: string;
  readonly progressPermille: number;
  readonly researchState: CurrentResearchState;
  readonly pauseReason: CurrentResearchPauseReason | null;
  readonly costs: readonly CurrentResearchTrackerCost[];
}

export interface UnavailableCurrentResearchTrackerModel {
  readonly status: "unavailable";
  readonly reason:
    | "active-node-missing"
    | "research-timing-inconsistent"
    | "research-presentation-unavailable"
    | "research-cost-inconsistent";
}

export type CurrentResearchTrackerModel =
  | AvailableCurrentResearchTrackerModel
  | UnavailableCurrentResearchTrackerModel;

export function projectCurrentResearchTracker(input: {
  readonly snapshot: CurrentResearchSnapshot;
  readonly ticksPerSecond: number;
  readonly technologies: readonly CurrentResearchTechnologyPresentation[];
  readonly items: readonly CurrentResearchItemPresentation[];
}): CurrentResearchTrackerModel | null {
  return projectCurrentResearchTrackers(input)[0] ?? null;
}

export function projectCurrentResearchTrackers(input: {
  readonly snapshot: CurrentResearchSnapshot;
  readonly ticksPerSecond: number;
  readonly technologies: readonly CurrentResearchTechnologyPresentation[];
  readonly items: readonly CurrentResearchItemPresentation[];
}): readonly CurrentResearchTrackerModel[] {
  const scheduledTechnologyIds = [
    ...(input.snapshot.activeTechnologyId === null
      ? []
      : [input.snapshot.activeTechnologyId]),
    ...input.snapshot.queueTechnologyIds
  ];
  if (scheduledTechnologyIds.length === 0) return Object.freeze([]);

  return Object.freeze(scheduledTechnologyIds.map((technologyId) =>
    projectScheduledTechnology(input, technologyId)
  ));
}

function projectScheduledTechnology(
  input: {
    readonly snapshot: CurrentResearchSnapshot;
    readonly ticksPerSecond: number;
    readonly technologies: readonly CurrentResearchTechnologyPresentation[];
    readonly items: readonly CurrentResearchItemPresentation[];
  },
  technologyId: string
): CurrentResearchTrackerModel {
  const activeTechnologyId = technologyId;

  const activeNode = input.snapshot.nodes.find(
    (node) => node.technologyId === activeTechnologyId
  );
  if (!activeNode) {
    return unavailable("active-node-missing");
  }
  if (!hasValidTiming(activeNode, input.ticksPerSecond)) {
    return unavailable("research-timing-inconsistent");
  }

  const technology = input.technologies.find(
    (candidate) => candidate.technologyId === activeTechnologyId
  );
  if (!technology) {
    return unavailable("research-presentation-unavailable");
  }

  const itemById = new Map(input.items.map((item) => [item.itemId, item]));
  const reservedById = costMap(activeNode.reservedCosts);
  const missingById = costMap(activeNode.missingCosts);
  const legacyConsumedById = costMap(activeNode.legacyConsumedCosts);
  if (reservedById === null || missingById === null ||
    legacyConsumedById === null) {
    return unavailable("research-cost-inconsistent");
  }

  const requiredIds = new Set<string>();
  const costs: CurrentResearchTrackerCost[] = [];
  for (const required of activeNode.requiredCosts) {
    if (!validAmount(required.amount) || requiredIds.has(required.itemId)) {
      return unavailable("research-cost-inconsistent");
    }
    requiredIds.add(required.itemId);
    const item = itemById.get(required.itemId);
    if (!item) return unavailable("research-presentation-unavailable");
    const reserved = reservedById.get(required.itemId) ?? 0;
    const missing = missingById.get(required.itemId) ?? 0;
    const legacyConsumed = legacyConsumedById.get(required.itemId) ?? 0;
    if (legacyConsumed + reserved + missing !== required.amount) {
      return unavailable("research-cost-inconsistent");
    }
    costs.push(Object.freeze({
      itemId: required.itemId,
      name: item.name,
      iconAssetId: item.iconAssetId,
      required: required.amount,
      legacyConsumed,
      reserved,
      missing,
      satisfied: legacyConsumed + reserved
    }));
  }
  if ([
    ...reservedById.keys(),
    ...missingById.keys(),
    ...legacyConsumedById.keys()
  ].some(
    (itemId) => !requiredIds.has(itemId)
  )) {
    return unavailable("research-cost-inconsistent");
  }

  return Object.freeze({
    status: "available",
    technologyId: activeTechnologyId,
    technologyName: technology.name,
    branchId: technology.branchId,
    durationTicks: activeNode.durationTicks,
    elapsedTicks: activeNode.elapsedTicks,
    remainingTicks: activeNode.remainingTicks,
    remainingLabel: formatResearchRemainingTicks(
      activeNode.remainingTicks,
      input.ticksPerSecond
    ),
    progressPermille: activeNode.progressPermille,
    researchState: activeNode.researchState,
    pauseReason: activeNode.pauseReason,
    costs: Object.freeze(costs)
  });
}

export function formatResearchRemainingTicks(
  remainingTicks: number,
  ticksPerSecond: number
): string {
  if (!Number.isSafeInteger(remainingTicks) || remainingTicks < 0 ||
    !Number.isSafeInteger(ticksPerSecond) || ticksPerSecond <= 0) {
    throw new Error("Research remaining time requires nonnegative integer ticks");
  }
  const totalSeconds = Math.ceil(remainingTicks / ticksPerSecond);
  const hours = Math.floor(totalSeconds / 3_600);
  const minutes = Math.floor((totalSeconds % 3_600) / 60);
  const seconds = totalSeconds % 60;
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`
    : `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function hasValidTiming(
  node: TechnologyNodeSnapshot,
  ticksPerSecond: number
): node is TechnologyNodeSnapshot & {
  readonly durationTicks: number;
  readonly remainingTicks: number;
  readonly progressPermille: number;
  readonly researchState: CurrentResearchState;
} {
  if (!Number.isSafeInteger(ticksPerSecond) || ticksPerSecond <= 0 ||
    node.durationTicks === null || !Number.isSafeInteger(node.durationTicks) ||
    node.durationTicks <= 0 ||
    !Number.isSafeInteger(node.elapsedTicks) || node.elapsedTicks < 0 ||
    node.remainingTicks === null || !Number.isSafeInteger(node.remainingTicks) ||
    node.remainingTicks < 0 || node.progressPermille === null ||
    !Number.isSafeInteger(node.progressPermille) || node.progressPermille < 0 ||
    node.progressPermille > 1_000) return false;
  if (node.researchState !== "selected" && node.researchState !== "researching" &&
    node.researchState !== "paused" && node.researchState !== "queued") return false;
  if (node.elapsedTicks > node.durationTicks ||
    node.remainingTicks !== node.durationTicks - node.elapsedTicks ||
    node.progressPermille !== Math.floor(
      node.elapsedTicks * 1_000 / node.durationTicks
    )) return false;
  if (node.researchState === "researching" || node.researchState === "queued") {
    return node.pauseReason === null;
  }
  return node.pauseReason !== null;
}

function costMap(
  costs: readonly { readonly itemId: string; readonly amount: number }[]
): Map<string, number> | null {
  const result = new Map<string, number>();
  for (const cost of costs) {
    if (!validAmount(cost.amount) || result.has(cost.itemId)) return null;
    result.set(cost.itemId, cost.amount);
  }
  return result;
}

function validAmount(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 0;
}

function unavailable(
  reason: UnavailableCurrentResearchTrackerModel["reason"]
): UnavailableCurrentResearchTrackerModel {
  return Object.freeze({ status: "unavailable", reason });
}
