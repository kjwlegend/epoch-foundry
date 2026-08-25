import {
  CURRENT_ADVANCED_ERA_TRANSITIONS,
  MVP_CIVILIZATION_DEFINITION
} from "@fluxloom/content";
import type {
  TechnologyBranchId,
  TechnologyNodeSnapshot,
  TechnologyPauseReason,
  TechnologyResearchNodeState,
  TechnologyResearchSnapshot
} from "@fluxloom/sim";
import type {
  TechnologyAuthorityNode,
  TechnologyPathAuthority
} from "./technology-path-authority";
import type {
  TechnologyNodeStatus,
  TechnologyTreeNode
} from "./technology-tree-model";

const EMPTY_ARRAY: readonly never[] = Object.freeze([]);
const AUTHORITY_NODE_INDEX = new WeakMap<
  TechnologyPathAuthority,
  ReadonlyMap<string, TechnologyAuthorityNode>
>();
const CIVILIZATION_GUIDANCE_TECHNOLOGY_IDS = Object.freeze([
  ...new Set([
    MVP_CIVILIZATION_DEFINITION.transition.requiredTechnologyId,
    ...CURRENT_ADVANCED_ERA_TRANSITIONS.flatMap((transition) =>
      transition.automaticFacts.flatMap((fact) =>
        fact.kind === "technology.completed" ? [fact.technologyId] : []
      )
    )
  ])
]);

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

  const itemById = new Map(input.items.map((item) => [item.itemId, item]));

  return Object.freeze(scheduledTechnologyIds.map((technologyId) =>
    projectScheduledTechnology(input, technologyId, itemById)
  ));
}

/**
 * Projects only the small set of technology facts consumed by civilization
 * guidance while the full technology tree is closed. Labels and status still
 * come from the public Content authority and the current Sim research query;
 * layout, costs, grants and graph geometry are intentionally not rebuilt.
 */
export function projectCivilizationGuidanceTechnologyNodes(input: {
  readonly authority: TechnologyPathAuthority;
  readonly research: CurrentResearchSnapshot | null;
}): readonly TechnologyTreeNode[] {
  const authorityById = authorityNodeIndex(input.authority);
  return Object.freeze(CIVILIZATION_GUIDANCE_TECHNOLOGY_IDS.flatMap(
    (technologyId) => {
      const authorityNode = authorityById.get(technologyId);
      if (!authorityNode) return [];
      const researchNode = input.research?.nodes.find(
        (node) => node.technologyId === technologyId
      ) ?? null;
      return [guidanceTechnologyNode(authorityNode, researchNode)];
    }
  ));
}

function projectScheduledTechnology(
  input: {
    readonly snapshot: CurrentResearchSnapshot;
    readonly ticksPerSecond: number;
    readonly technologies: readonly CurrentResearchTechnologyPresentation[];
    readonly items: readonly CurrentResearchItemPresentation[];
  },
  technologyId: string,
  itemById: ReadonlyMap<string, CurrentResearchItemPresentation>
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

function authorityNodeIndex(
  authority: TechnologyPathAuthority
): ReadonlyMap<string, TechnologyAuthorityNode> {
  const cached = AUTHORITY_NODE_INDEX.get(authority);
  if (cached) return cached;
  const index = new Map(authority.nodes.map((node) => [node.technologyId, node]));
  AUTHORITY_NODE_INDEX.set(authority, index);
  return index;
}

function guidanceTechnologyNode(
  authorityNode: TechnologyAuthorityNode,
  researchNode: TechnologyNodeSnapshot | null
): TechnologyTreeNode {
  const isCurrent = authorityNode.authorityTier === "CURRENT-EXECUTABLE" &&
    authorityNode.runtimePublicationAllowed;
  const status: TechnologyNodeStatus = !isCurrent
    ? authorityNode.authorityTier === "HOLD" ? "hold" : "roadmap"
    : researchNode === null
      ? "blocked"
      : researchNode.status === "active" ? "researching" : researchNode.status;
  const totalCost = authorityNode.materialCosts.reduce(
    (sum, cost) => sum + cost.amount,
    0
  );
  const remainingCost = researchNode?.remainingCosts.reduce(
    (sum, cost) => sum + cost.amount,
    0
  ) ?? totalCost;
  return Object.freeze({
    id: authorityNode.technologyId,
    domainId: isCurrent ? authorityNode.technologyId : null,
    kind: "technology",
    branchId: authorityNode.branchId,
    eraId: authorityNode.eraId,
    tier: authorityNode.tier,
    localizationKey: authorityNode.localizationKey,
    labelKey: null,
    labelZhCN: authorityNode.labelZhCN,
    labelEn: authorityNode.labelEn,
    descriptionKey: null,
    descriptionZhCN: authorityNode.playerProblemZhCN,
    revealConditionZhCN: authorityNode.revealConditionZhCN,
    authorityTier: authorityNode.authorityTier,
    runtimePublicationAllowed: authorityNode.runtimePublicationAllowed,
    blockers: authorityNode.blockers,
    status,
    researchState: researchNode?.researchState ?? null,
    statusReason: technologyStatusReason(status, researchNode),
    prerequisiteIds: authorityNode.prerequisiteIds,
    cost: EMPTY_ARRAY,
    grants: authorityNode.grants,
    grantPresentation: EMPTY_ARRAY,
    progress: isCurrent && researchNode !== null
      ? {
          status: "available" as const,
          current: totalCost - remainingCost,
          goal: totalCost,
          reason: null
        }
      : {
          status: "unavailable" as const,
          current: 0,
          goal: totalCost,
          reason: status === "hold"
            ? "hold-not-runtime"
            : status === "roadmap"
              ? "roadmap-not-implemented"
              : "research-query-unavailable"
        },
    x: 0,
    y: 0,
    researchCommandAvailable: false,
    pauseCommandAvailable: false
  });
}

function technologyStatusReason(
  status: TechnologyNodeStatus,
  researchNode: TechnologyNodeSnapshot | null
): string {
  if (status === "completed") return "objective-completed";
  if (status === "researching") return "research-query-active";
  if (status === "available") return "research-query-available";
  if (status === "roadmap") return "roadmap-not-implemented";
  if (status === "hold") return "hold-not-runtime";
  return researchNode?.blockedReason ?? "research-query-unavailable";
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
