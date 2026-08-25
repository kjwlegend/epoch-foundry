import {
  MVP_CIVILIZATION_DEFINITION,
  type ContentCatalog
} from "@fluxloom/content";
import type {
  CivilizationSnapshot,
  CivilizationAdvancedEraTransitionSnapshot,
  SimulationSummarySnapshot,
  TechnologyBranchId,
  TechnologyEraId,
  TechnologyId,
  TechnologyResearchSnapshot
} from "@fluxloom/sim";
import type {
  RuntimeHeadquartersStockpileView
} from "../stockpile/headquarters-stockpile-view";
import {
  type TechnologyAuthorityGrantSet,
  type TechnologyAuthorityTier,
  type TechnologyPathAuthority
} from "./technology-path-authority";

export type TechnologyNodeStatus =
  | "completed"
  | "researching"
  | "available"
  | "blocked"
  | "roadmap"
  | "hold";

export interface TechnologyTreeEra {
  readonly id: TechnologyEraId;
  readonly labelZhCN: string;
  readonly index: number;
  readonly state: "completed" | "active" | "locked" | "roadmap";
}

export interface TechnologyTreeBranch {
  readonly id: TechnologyBranchId;
  readonly labelZhCN: string;
  readonly descriptionKey: string;
  readonly y: number;
}

export interface TechnologyTreeProgress {
  readonly status: "available" | "unavailable";
  readonly current: number;
  readonly goal: number;
  readonly reason: string | null;
}

export interface TechnologyTreeNode {
  readonly id: string;
  readonly domainId: string | null;
  readonly kind: "technology" | "necessary-build" | "era-gate";
  readonly branchId: TechnologyBranchId;
  readonly eraId: TechnologyEraId;
  readonly tier: number | null;
  readonly localizationKey: string | null;
  readonly labelKey: string | null;
  readonly labelZhCN: string;
  readonly labelEn: string | null;
  readonly descriptionKey: string | null;
  readonly descriptionZhCN: string;
  readonly revealConditionZhCN: string | null;
  readonly authorityTier: TechnologyAuthorityTier | null;
  readonly runtimePublicationAllowed: boolean;
  readonly blockers: readonly string[];
  readonly status: TechnologyNodeStatus;
  readonly researchState:
    | TechnologyResearchSnapshot["nodes"][number]["researchState"]
    | null;
  readonly statusReason: string;
  readonly prerequisiteIds: readonly string[];
  readonly cost: readonly {
    readonly itemId: string;
    readonly itemNameKey: string | null;
    readonly itemIconAssetId: string | null;
    readonly current: number;
    readonly amount: number;
    readonly requiredEquipment: readonly TechnologyEquipmentPresentation[];
  }[];
  readonly grants: TechnologyAuthorityGrantSet;
  readonly grantPresentation: readonly TechnologyGrantPresentation[];
  readonly progress: TechnologyTreeProgress;
  readonly x: number;
  readonly y: number;
  readonly researchCommandAvailable: boolean;
  readonly pauseCommandAvailable: boolean;
}

export interface TechnologyGrantPresentation {
  readonly category: keyof TechnologyAuthorityGrantSet;
  readonly id: string;
  readonly nameKey: string | null;
  readonly fallbackLabelKey: string;
  readonly itemIconAssetId: string | null;
  readonly buildingAssetSetId: string | null;
  readonly requiredEquipment: readonly TechnologyEquipmentPresentation[];
}

export interface TechnologyEquipmentPresentation {
  readonly buildingId: string;
  readonly nameKey: string | null;
  readonly assetSetId: string | null;
}

export interface TechnologyTreeEdge {
  readonly id: string;
  readonly fromId: string;
  readonly toId: string;
  readonly kind: "normal" | "necessary";
}

export interface TechnologyTreeModel {
  readonly status: "available";
  readonly revision: string;
  readonly authorityId: TechnologyPathAuthority["authorityId"];
  readonly packetIsNotRuntimeUnlockAuthority: true;
  readonly activeEraId: TechnologyEraId;
  readonly eras: readonly TechnologyTreeEra[];
  readonly branches: readonly TechnologyTreeBranch[];
  readonly branchIdsByEra: Readonly<
    Record<TechnologyEraId, readonly TechnologyBranchId[]>
  >;
  readonly nodes: readonly TechnologyTreeNode[];
  readonly edges: readonly TechnologyTreeEdge[];
  readonly selectedNodeId: string;
  readonly authorityNodeCount: number;
  readonly authorityTierCounts: Readonly<Record<TechnologyAuthorityTier, number>>;
  readonly completedExecutableCount: number;
  readonly executableCount: number;
  readonly graphWidth: number;
  readonly graphHeight: number;
  readonly research: {
    readonly status: "available";
    readonly catalogVersion: string;
  } | {
    readonly status: "unavailable";
    readonly reason: "research-query-unavailable";
  };
  readonly researchCommand: {
    readonly status: "available";
  } | {
    readonly status: "unavailable";
    readonly reason: "research-query-unavailable";
  };
}

export type TechnologyResearchReadModel = Pick<TechnologyResearchSnapshot,
  | "catalogVersion"
  | "activeTechnologyId"
  | "queueTechnologyIds"
  | "completedTechnologyIds"
  | "nodes">;

export const TECHNOLOGY_ERA_WIDTH = 1120;
const NODE_START_X = 196;
const NODE_STEP_X = 112;
const BRANCH_START_Y = 116;
const BRANCH_STEP_Y = 114;
const EMPTY_GRANTS: TechnologyAuthorityGrantSet = Object.freeze({
  buildingIds: Object.freeze([]),
  recipeIds: Object.freeze([]),
  itemIds: Object.freeze([]),
  capabilityIds: Object.freeze([]),
  projectIds: Object.freeze([]),
  objectiveIds: Object.freeze([]),
  settlementIds: Object.freeze([])
});

export function projectTechnologyTree(input: {
  readonly authority: TechnologyPathAuthority;
  readonly researchCatalogVersion: string;
  readonly research: TechnologyResearchReadModel | null;
  readonly catalog: ContentCatalog;
  readonly summary: SimulationSummarySnapshot;
  readonly civilization: CivilizationSnapshot | null;
  readonly advancedTransition?: CivilizationAdvancedEraTransitionSnapshot | null;
  readonly headquartersStockpile?: RuntimeHeadquartersStockpileView;
}): TechnologyTreeModel {
  const { authority } = input;
  const branchYById = new Map(authority.branchIds.map(
    (branchId, index) => [
      branchId,
      BRANCH_START_Y + index * BRANCH_STEP_Y
    ] as const
  ));
  if (input.research !== null &&
    (input.research.catalogVersion !== input.researchCatalogVersion ||
      input.research.nodes.length !== authority.nodes.length)) {
    throw new Error("Technology research revision does not match Content authority");
  }
  const researchById = input.research === null
    ? null
    : new Map<TechnologyId, TechnologyResearchSnapshot["nodes"][number]>(
        input.research.nodes.map((node) =>
          [node.technologyId, node] as const
        )
      );
  if (researchById !== null &&
    (researchById.size !== authority.nodes.length ||
      authority.nodes.some((node) => !researchById.has(node.technologyId)))) {
    throw new Error("Technology research query is incomplete");
  }
  const presentation = contentPresentation(input.catalog);
  const visibleAuthorityNodes = authority.nodes.filter(
    (node) => node.eraId !== "era.fireseed" || (
      node.authorityTier === "CURRENT-EXECUTABLE" &&
      node.runtimePublicationAllowed
    )
  );
  const visibleTierCounts: Record<TechnologyAuthorityTier, number> = {
    "CURRENT-EXECUTABLE": 0,
    "ROADMAP-VISIBLE": 0,
    HOLD: 0
  };
  for (const node of visibleAuthorityNodes) {
    visibleTierCounts[node.authorityTier] += 1;
  }
  const visibleTechnologyIds = new Set(
    visibleAuthorityNodes.map((node) => node.technologyId)
  );
  const executableFireseedTechnologyIds = visibleAuthorityNodes
    .filter((node) =>
      node.eraId === "era.fireseed" &&
      node.authorityTier === "CURRENT-EXECUTABLE" &&
      node.runtimePublicationAllowed
    )
    .map((node) => node.technologyId);
  const nodes: TechnologyTreeNode[] = visibleAuthorityNodes.map(
    (authorityNode) => {
      const isCurrent =
        authorityNode.authorityTier === "CURRENT-EXECUTABLE" &&
        authorityNode.runtimePublicationAllowed;
      const researchNode = researchById?.get(authorityNode.technologyId) ?? null;
      if (researchNode !== null &&
        authorityNode.authorityTier === "ROADMAP-VISIBLE" &&
        (researchNode.status !== "blocked" ||
          researchNode.blockedReason !== "roadmap-visible")) {
        throw new Error(`Roadmap technology query is inconsistent: ${authorityNode.technologyId}`);
      }
      if (researchNode !== null && authorityNode.authorityTier === "HOLD" &&
        (researchNode.status !== "blocked" || researchNode.blockedReason !== "hold")) {
        throw new Error(`HOLD technology query is inconsistent: ${authorityNode.technologyId}`);
      }
      const status: TechnologyNodeStatus = !isCurrent
        ? authorityNode.authorityTier === "HOLD" ? "hold" : "roadmap"
        : researchNode === null
          ? "blocked"
          : researchNode.status === "active" ? "researching" : researchNode.status;
      const totalCost = authorityNode.materialCosts.reduce((sum, cost) =>
        sum + cost.amount, 0);
      const remainingCost = researchNode?.remainingCosts.reduce((sum, cost) =>
        sum + cost.amount, 0) ?? totalCost;
      const remainingByItem = new Map(
        researchNode?.remainingCosts.map((cost) => [cost.itemId, cost.amount]) ?? []
      );
      const eraIndex = authority.eraIds.indexOf(authorityNode.eraId);
      return Object.freeze({
        id: authorityNode.technologyId,
        domainId: isCurrent ? authorityNode.technologyId : null,
        kind: "technology" as const,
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
        statusReason: status === "completed"
          ? "objective-completed"
          : status === "researching"
            ? "research-query-active"
            : status === "available"
              ? "research-query-available"
            : status === "roadmap"
              ? "roadmap-not-implemented"
              : status === "hold"
                ? "hold-not-runtime"
                : researchNode === null
                  ? "research-query-unavailable"
                  : researchNode.blockedReason ?? "research-query-blocked",
        prerequisiteIds: authorityNode.prerequisiteIds,
        cost: Object.freeze(authorityNode.materialCosts.map((cost) =>
          Object.freeze({
            ...cost,
            itemNameKey: presentation.names.get(cost.itemId) ?? null,
            itemIconAssetId:
              presentation.itemIconAssetIds.get(cost.itemId) ?? null,
            current: Math.max(0, cost.amount - (remainingByItem.get(cost.itemId) ?? 0)),
            requiredEquipment:
              presentation.equipmentByItemId.get(cost.itemId) ?? Object.freeze([])
          }))),
        grants: authorityNode.grants,
        grantPresentation: presentGrants(authorityNode.grants, presentation),
        progress: !isCurrent
          ? unavailableProgress(status === "hold"
            ? "hold-not-runtime"
            : "roadmap-not-implemented", 0)
          : researchNode === null
            ? unavailableProgress("research-query-unavailable", totalCost)
            : availableProgress(totalCost - remainingCost, totalCost),
        x: eraIndex * TECHNOLOGY_ERA_WIDTH + NODE_START_X +
          (authorityNode.tier - 1) * NODE_STEP_X,
        y: branchY(branchYById, authorityNode.branchId),
        researchCommandAvailable: Boolean(
          isCurrent &&
          (researchNode?.researchState === "available" ||
            researchNode?.researchState === "paused") &&
          authorityNode.runtimePublicationAllowed
        ),
        pauseCommandAvailable: Boolean(
          isCurrent &&
          researchNode?.status === "active" &&
          (researchNode.researchState === "selected" ||
            researchNode.researchState === "researching")
        )
      });
    }
  );
  const edges: TechnologyTreeEdge[] = visibleAuthorityNodes
    .flatMap((node) => node.prerequisiteIds
      .filter((prerequisiteId) => visibleTechnologyIds.has(prerequisiteId))
      .map((prerequisiteId) =>
        edge(prerequisiteId, node.technologyId, "normal")));

  const civilization = input.civilization;
  const completedTechnologyIds = new Set(
    input.research?.completedTechnologyIds ?? []
  );
  const fireseedTechnologyComplete =
    executableFireseedTechnologyIds.length > 0 &&
    executableFireseedTechnologyIds.every((technologyId) =>
      completedTechnologyIds.has(technologyId)
    );
  const headquartersComplete = civilization?.requirements.headquartersAwakened === true;
  const outpostComplete = civilization?.requirements.settlementOutpost === true;
  const frontierComplete = civilization?.activeEraId === "era.frontier";
  const stockpileBalanceByItemId = new Map(
    input.headquartersStockpile?.status === "available"
      ? input.headquartersStockpile.balances.map((balance) =>
          [balance.itemId as string, balance.available] as const
        )
      : []
  );
  const headquartersCost = MVP_CIVILIZATION_DEFINITION.headquarters.project.cost
    .map((cost) => Object.freeze({
      ...cost,
      itemNameKey: presentation.names.get(cost.itemId) ?? null,
      itemIconAssetId: presentation.itemIconAssetIds.get(cost.itemId) ?? null,
      current: stockpileBalanceByItemId.get(cost.itemId) ?? 0,
      requiredEquipment:
        presentation.equipmentByItemId.get(cost.itemId) ?? Object.freeze([])
    }));
  const headquartersCostGoal = headquartersCost.reduce(
    (total, cost) => total + cost.amount,
    0
  );
  const headquartersCostCurrent = headquartersCost.reduce(
    (total, cost) => total + Math.min(cost.current, cost.amount),
    0
  );
  const headquartersNode = necessaryNode({
    id: "necessary-build.headquarters.fireseed-awakening",
    labelKey: "ui.technology.node.headquarters",
    descriptionKey: "ui.technology.node.headquarters.description",
    status: headquartersComplete
      ? "completed"
      : fireseedTechnologyComplete
        ? "available"
        : "blocked",
    reason: headquartersComplete
      ? "construction-completed"
      : fireseedTechnologyComplete
        ? "construction-authority-available"
        : "technology-required",
    prerequisiteIds: executableFireseedTechnologyIds,
    cost: headquartersCost,
    progress: input.headquartersStockpile?.status === "available"
      ? availableProgress(headquartersCostCurrent, headquartersCostGoal)
      : unavailableProgress(
          input.headquartersStockpile?.reason ??
            "stockpile-query-unavailable",
          headquartersCostGoal
        ),
    x: 812,
    y: branchY(branchYById, "construction") + 70
  });
  const outpostProject = civilization?.settlement?.project ?? null;
  const outpostCost = MVP_CIVILIZATION_DEFINITION.settlement.project.cost
    .map((cost) => {
      const contributed = outpostProject?.contributedItems.find(
        ({ itemId }) => itemId === cost.itemId
      )?.amount ?? 0;
      return Object.freeze({
        ...cost,
        itemNameKey: presentation.names.get(cost.itemId) ?? null,
        itemIconAssetId: presentation.itemIconAssetIds.get(cost.itemId) ?? null,
        current: Math.min(cost.amount, contributed),
        requiredEquipment:
          presentation.equipmentByItemId.get(cost.itemId) ?? Object.freeze([])
      });
    });
  const outpostCostGoal = outpostCost.reduce(
    (total, cost) => total + cost.amount,
    0
  );
  const outpostCostCurrent = outpostCost.reduce(
    (total, cost) => total + Math.min(cost.current, cost.amount),
    0
  );
  const outpostProjectActive = outpostProject !== null &&
    outpostProject.status !== "completed";
  const outpostNode = necessaryNode({
    id: "necessary-build.outpost",
    labelKey: "ui.technology.node.outpost",
    descriptionKey: "ui.technology.node.outpost.description",
    status: outpostComplete
      ? "completed"
      : outpostProjectActive
        ? "researching"
        : headquartersComplete
          ? "available"
          : "blocked",
    reason: outpostComplete
      ? "construction-completed"
      : outpostProjectActive
        ? "construction-in-progress"
      : headquartersComplete
        ? "construction-authority-available"
        : "headquarters-required",
    prerequisiteIds: [headquartersNode.id],
    cost: outpostCost,
    progress: outpostProjectActive && outpostProject?.status === "constructing"
      ? availableProgress(
          outpostProject.progressTicks,
          outpostProject.completionTicks
        )
      : availableProgress(outpostCostCurrent, outpostCostGoal),
    x: 956,
    y: branchY(branchYById, "construction") + 70
  });
  nodes.push(headquartersNode, outpostNode);
  edges.push(...executableFireseedTechnologyIds.map((technologyId) =>
    edge(technologyId, headquartersNode.id, "necessary")
  ));
  edges.push(edge(headquartersNode.id, outpostNode.id, "necessary"));

  for (let eraIndex = 0; eraIndex < authority.eraIds.length;
    eraIndex += 1) {
    const eraId = authority.eraIds[eraIndex]!;
    const eraNodes = visibleAuthorityNodes.filter((node) =>
      node.eraId === eraId);
    const isFireseed = eraId === "era.fireseed";
    const activeAdvancedTransition = input.advancedTransition?.fromEraId === eraId
      ? input.advancedTransition
      : null;
    const eraAlreadyCompleted = input.civilization !== null &&
      authority.eraIds.indexOf(input.civilization.activeEraId) > eraIndex;
    const gate = eraGate({
      id: isFireseed ? "era-gate.fireseed-frontier" : `era-gate.${eraId}`,
      eraId,
      labelKey: isFireseed ? "ui.technology.gate.frontier" : "ui.technology.gate.roadmap",
      status: isFireseed
        ? frontierComplete
          ? "completed"
          : civilization?.requirements.ready === true ? "available" : "blocked"
        : eraAlreadyCompleted
          ? "completed"
          : activeAdvancedTransition
            ? activeAdvancedTransition.ready ? "available" : "blocked"
        : "roadmap",
      reason: isFireseed
        ? frontierComplete
          ? "era-transition-completed"
          : civilization?.requirements.ready === true
            ? "era-transition-ready"
            : "era-requirements-incomplete"
        : eraAlreadyCompleted
          ? "era-transition-completed"
          : activeAdvancedTransition
            ? activeAdvancedTransition.ready
              ? "era-transition-ready"
              : "era-requirements-incomplete"
            : "roadmap-not-implemented",
      prerequisites: isFireseed
        ? executableFireseedTechnologyIds
        : eraNodes.filter(({ tier }) => tier === 7).map(({ technologyId }) => technologyId),
      x: eraIndex * TECHNOLOGY_ERA_WIDTH + 972,
      y: 34
    });
    nodes.push(gate);
    for (const prerequisiteId of gate.prerequisiteIds) {
      edges.push(edge(
        prerequisiteId,
        gate.id,
        "normal"
      ));
    }
  }

  const activeEraId = authority.eraIds.find(
    (eraId) => eraId === civilization?.activeEraId
  ) ?? "era.fireseed";
  const activeEraIndex = authority.eraIds.indexOf(activeEraId);
  const eraLabelById = new Map(authority.nodes.map((node) =>
    [node.eraId, node.eraLabelZhCN]));
  const eras = authority.eraIds.map((id, index): TechnologyTreeEra =>
    Object.freeze({
      id,
      labelZhCN: eraLabelById.get(id) ?? id,
      index,
      state: index < activeEraIndex
        ? "completed"
        : index === activeEraIndex
          ? "active"
          : index <= 1 ? "locked" : "roadmap"
    }));

  const defaultSelectedNodeId =
    nodes.find((node) =>
      node.kind === "technology" &&
      node.eraId === activeEraId &&
      node.researchState === "available"
    )?.id ??
    nodes.find((node) =>
      node.kind === "technology" && node.eraId === activeEraId
    )?.id ??
    nodes[0]!.id;

  return Object.freeze({
    status: "available" as const,
    revision: `${input.summary.seed}:${input.summary.tick}:${input.catalog.contentVersion}:` +
      `${civilization?.tick ?? "civilization-unavailable"}:` +
      `${authority.authorityId}:` +
      `${input.research?.catalogVersion ?? "research-query-unavailable"}`,
    authorityId: authority.authorityId,
    packetIsNotRuntimeUnlockAuthority: authority.packetIsNotRuntimeUnlockAuthority,
    activeEraId,
    eras: Object.freeze(eras),
    branches: createBranches(authority),
    branchIdsByEra: authority.branchIdsByEra,
    nodes: Object.freeze(nodes),
    edges: Object.freeze(edges),
    selectedNodeId: input.research?.activeTechnologyId ??
      defaultSelectedNodeId,
    authorityNodeCount: visibleAuthorityNodes.length,
    authorityTierCounts: Object.freeze(visibleTierCounts),
    completedExecutableCount: nodes.filter((node) =>
      node.kind === "technology" &&
      node.authorityTier === "CURRENT-EXECUTABLE" &&
      node.runtimePublicationAllowed &&
      node.status === "completed").length,
    executableCount: visibleAuthorityNodes.filter((node) =>
      node.authorityTier === "CURRENT-EXECUTABLE" &&
      node.runtimePublicationAllowed).length,
    graphWidth: TECHNOLOGY_ERA_WIDTH * authority.eraIds.length,
    graphHeight: 820,
    research: input.research === null
      ? Object.freeze({
          status: "unavailable" as const,
          reason: "research-query-unavailable" as const
        })
      : Object.freeze({
          status: "available" as const,
          catalogVersion: input.research.catalogVersion
        }),
    researchCommand: input.research === null
      ? Object.freeze({
          status: "unavailable" as const,
          reason: "research-query-unavailable" as const
        })
      : Object.freeze({ status: "available" as const })
  });
}

function createBranches(authority: TechnologyPathAuthority): readonly TechnologyTreeBranch[] {
  return Object.freeze(authority.branchIds.map((id, index) => {
    return Object.freeze({
      id,
      labelZhCN: authority.branchLabelsById[id]["zh-CN"],
      descriptionKey: `ui.technology.branch.${id}.description`,
      y: BRANCH_START_Y + index * BRANCH_STEP_Y
    });
  }));
}

function branchY(
  positions: ReadonlyMap<TechnologyBranchId, number>,
  id: TechnologyBranchId
): number {
  const y = positions.get(id);
  if (y === undefined) throw new Error(`Technology branch is unavailable: ${id}`);
  return y;
}

function availableProgress(current: number, goal: number): TechnologyTreeProgress {
  return Object.freeze({ status: "available", current, goal, reason: null });
}

function unavailableProgress(reason: string, goal: number): TechnologyTreeProgress {
  return Object.freeze({ status: "unavailable", current: 0, goal, reason });
}

function edge(fromId: string, toId: string,
  kind: TechnologyTreeEdge["kind"]): TechnologyTreeEdge {
  return Object.freeze({ id: `${kind}:${fromId}->${toId}`, fromId, toId, kind });
}

function necessaryNode(input: {
  readonly id: string;
  readonly labelKey: string;
  readonly descriptionKey: string;
  readonly status: TechnologyNodeStatus;
  readonly reason: string;
  readonly prerequisiteIds: readonly string[];
  readonly cost?: TechnologyTreeNode["cost"];
  readonly progress?: TechnologyTreeProgress;
  readonly x: number;
  readonly y: number;
}): TechnologyTreeNode {
  return Object.freeze({
    id: input.id,
    domainId: null,
    kind: "necessary-build",
    branchId: "construction",
    eraId: "era.fireseed",
    tier: null,
    localizationKey: null,
    labelKey: input.labelKey,
    labelZhCN: "",
    labelEn: null,
    descriptionKey: input.descriptionKey,
    descriptionZhCN: "",
    revealConditionZhCN: null,
    authorityTier: null,
    runtimePublicationAllowed: false,
    blockers: Object.freeze([]),
    status: input.status,
    researchState: null,
    statusReason: input.reason,
    prerequisiteIds: Object.freeze([...input.prerequisiteIds]),
    cost: Object.freeze([...(input.cost ?? [])]),
    grants: EMPTY_GRANTS,
    grantPresentation: Object.freeze([]),
    progress: input.progress ?? unavailableProgress(
      "construction-progress-owned-by-civilization",
      0
    ),
    x: input.x,
    y: input.y,
    researchCommandAvailable: false,
    pauseCommandAvailable: false
  });
}

function eraGate(input: {
  readonly id: string;
  readonly eraId: TechnologyEraId;
  readonly labelKey: string;
  readonly status: TechnologyNodeStatus;
  readonly reason: string;
  readonly prerequisites: readonly string[];
  readonly x: number;
  readonly y: number;
}): TechnologyTreeNode {
  return Object.freeze({
    id: input.id,
    domainId: null,
    kind: "era-gate",
    branchId: "construction",
    eraId: input.eraId,
    tier: null,
    localizationKey: null,
    labelKey: input.labelKey,
    labelZhCN: "",
    labelEn: null,
    descriptionKey: "ui.technology.gate.description",
    descriptionZhCN: "",
    revealConditionZhCN: null,
    authorityTier: null,
    runtimePublicationAllowed: false,
    blockers: Object.freeze([]),
    status: input.status,
    researchState: null,
    statusReason: input.reason,
    prerequisiteIds: Object.freeze([...input.prerequisites]),
    cost: Object.freeze([]),
    grants: EMPTY_GRANTS,
    grantPresentation: Object.freeze([]),
    progress: unavailableProgress(
      input.status === "roadmap"
        ? "roadmap-not-implemented"
        : "era-gate-uses-civilization-requirements",
      0
    ),
    x: input.x,
    y: input.y,
    researchCommandAvailable: false,
    pauseCommandAvailable: false
  });
}

interface TechnologyContentPresentation {
  readonly names: ReadonlyMap<string, string>;
  readonly itemIconAssetIds: ReadonlyMap<string, string>;
  readonly buildingAssetSetIds: ReadonlyMap<string, string>;
  readonly recipeOutputIconAssetIds: ReadonlyMap<string, string>;
  readonly equipmentByItemId:
    ReadonlyMap<string, readonly TechnologyEquipmentPresentation[]>;
  readonly equipmentByRecipeId:
    ReadonlyMap<string, readonly TechnologyEquipmentPresentation[]>;
}

const TECHNOLOGY_CONTENT_PRESENTATION_CACHE =
  new WeakMap<object, TechnologyContentPresentation>();

function contentPresentation(
  catalog: ContentCatalog
): TechnologyContentPresentation {
  const cached = TECHNOLOGY_CONTENT_PRESENTATION_CACHE.get(catalog);
  if (cached) return cached;
  const names = new Map<string, string>([
    ...catalog.items.map(({ id, nameKey }) => [id, nameKey] as const),
    ...catalog.buildings.map(({ id, nameKey }) => [id, nameKey] as const),
    ...catalog.recipes.map(({ id, nameKey }) => [id, nameKey] as const),
    ...catalog.objectives.map(({ id, titleKey }) => [id, titleKey] as const)
  ]);
  const itemIconAssetIds = new Map<string, string>();
  for (const item of catalog.items) {
    if (item.iconAssetId) itemIconAssetIds.set(item.id, item.iconAssetId);
  }
  const buildingAssetSetIds = new Map<string, string>();
  for (const building of catalog.buildings) {
    if (building.assetSetId) {
      buildingAssetSetIds.set(building.id, building.assetSetId);
    }
  }
  const buildingById = new Map(catalog.buildings.map((building) =>
    [building.id as string, building] as const));
  const equipmentIdsByItemId = new Map<string, Set<string>>();
  const equipmentIdsByRecipeId = new Map<string, Set<string>>();
  const recipeOutputIconAssetIds = new Map<string, string>();
  const addEquipment = (itemId: string, buildingId: string) => {
    const ids = equipmentIdsByItemId.get(itemId) ?? new Set<string>();
    ids.add(buildingId);
    equipmentIdsByItemId.set(itemId, ids);
  };
  for (const node of catalog.resourceNodes) {
    for (const profile of node.extractionProfiles) {
      addEquipment(node.outputItemId, profile.buildingId);
    }
  }
  for (const recipe of catalog.recipes) {
    const processorIds = new Set<string>(recipe.processorBuildingIds);
    equipmentIdsByRecipeId.set(recipe.id, processorIds);
    for (const output of recipe.output) {
      for (const buildingId of processorIds) {
        addEquipment(output.itemId, buildingId);
      }
      const iconAssetId = itemIconAssetIds.get(output.itemId);
      if (iconAssetId && !recipeOutputIconAssetIds.has(recipe.id)) {
        recipeOutputIconAssetIds.set(recipe.id, iconAssetId);
      }
    }
  }
  const presentEquipment = (
    ids: ReadonlySet<string>
  ): readonly TechnologyEquipmentPresentation[] => Object.freeze(
    [...ids].sort(asciiCompare).map((buildingId) => {
      const building = buildingById.get(buildingId);
      return Object.freeze({
        buildingId,
        nameKey: building?.nameKey ?? null,
        assetSetId: building?.assetSetId ?? null
      });
    })
  );
  const equipmentByItemId = new Map<string, readonly TechnologyEquipmentPresentation[]>(
    [...equipmentIdsByItemId.entries()].map(([itemId, ids]) =>
      [itemId, presentEquipment(ids)] as const)
  );
  const equipmentByRecipeId = new Map<string, readonly TechnologyEquipmentPresentation[]>(
    [...equipmentIdsByRecipeId.entries()].map(([recipeId, ids]) =>
      [recipeId, presentEquipment(ids)] as const)
  );
  const value = Object.freeze({
    names,
    itemIconAssetIds,
    buildingAssetSetIds,
    recipeOutputIconAssetIds,
    equipmentByItemId,
    equipmentByRecipeId
  });
  TECHNOLOGY_CONTENT_PRESENTATION_CACHE.set(catalog, value);
  return value;
}

function presentGrants(
  grants: TechnologyAuthorityGrantSet,
  presentation: TechnologyContentPresentation
): readonly TechnologyGrantPresentation[] {
  return Object.freeze(
    (Object.keys(grants) as (keyof TechnologyAuthorityGrantSet)[])
      .flatMap((category) => grants[category].map((id) => Object.freeze({
        category,
        id,
        nameKey: presentation.names.get(id) ?? specialGrantNameKey(id),
        fallbackLabelKey: grantFallbackLabelKey(category, id),
        itemIconAssetId: category === "itemIds"
          ? presentation.itemIconAssetIds.get(id) ?? null
          : category === "recipeIds"
            ? presentation.recipeOutputIconAssetIds.get(id) ?? null
            : null,
        buildingAssetSetId: category === "buildingIds"
          ? presentation.buildingAssetSetIds.get(id) ?? null
          : null,
        requiredEquipment: category === "recipeIds"
          ? presentation.equipmentByRecipeId.get(id) ?? Object.freeze([])
          : category === "itemIds"
            ? presentation.equipmentByItemId.get(id) ?? Object.freeze([])
            : Object.freeze([])
      })))
  );
}

function asciiCompare(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

function specialGrantNameKey(id: string): string | null {
  if (id === "construction-project.headquarters.fireseed-awakening") {
    return "ui.technology.node.headquarters";
  }
  if (id.includes("outpost")) return "ui.technology.node.outpost";
  return null;
}

function grantFallbackLabelKey(
  category: keyof TechnologyAuthorityGrantSet,
  id: string
): string {
  if (category === "capabilityIds") {
    if (id.includes(".gather.")) return "ui.technology.capability.gathering";
    if (id.includes(".build.")) return "ui.technology.capability.construction";
  }
  return `ui.technology.grant-fallback.${category}`;
}
