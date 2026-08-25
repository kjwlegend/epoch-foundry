import { describe, expect, it } from "vitest";
import {
  CONTENT_CATALOG,
  TECHNOLOGY_PATH_CATALOG,
  TECHNOLOGY_RESEARCH_CATALOG
} from "@fluxloom/content";
import type { CivilizationSnapshot, SimulationSummarySnapshot } from "@fluxloom/sim";
import type { TechnologyId, TechnologyItemStack } from "@fluxloom/sim";
import {
  projectTechnologyTree,
  type TechnologyResearchReadModel
} from "../src/application/technology/technology-tree-model";
import type {
  RuntimeHeadquartersStockpileView
} from "../src/application/stockpile/headquarters-stockpile-view";
import { parseTechnologyPathAuthority } from
  "../src/application/technology/technology-path-authority";

const authority = parseTechnologyPathAuthority(TECHNOLOGY_PATH_CATALOG);
const researchCatalogVersion = TECHNOLOGY_RESEARCH_CATALOG.version;
const visibleAuthorityNodes = authority.nodes.filter((node) =>
  node.eraId !== "era.fireseed" ||
  (node.authorityTier === "CURRENT-EXECUTABLE" &&
    node.runtimePublicationAllowed)
);
const visibleTierCounts = visibleAuthorityNodes.reduce((counts, node) => {
  counts[node.authorityTier] += 1;
  return counts;
}, {
  "CURRENT-EXECUTABLE": 0,
  "ROADMAP-VISIBLE": 0,
  HOLD: 0
});

describe("technology tree read model", () => {
  it("projects the complete root-public graph and exact Frontier executable/HOLD states", () => {
    const model = projectTechnologyTree({
      authority,
      researchCatalogVersion,
      research: research(),
      catalog: CONTENT_CATALOG,
      summary: summary(),
      civilization: null
    });
    const authorityNodes = model.nodes.filter((node) => node.kind === "technology");
    expect(authorityNodes).toHaveLength(visibleAuthorityNodes.length);
    expect(new Set(authorityNodes.map((node) => node.id))).toHaveLength(
      visibleAuthorityNodes.length
    );
    expect(model.authorityTierCounts).toEqual(visibleTierCounts);
    expect(authorityNodes.filter((node) => node.status === "researching"))
      .toEqual([expect.objectContaining({
        id: "technology.fireseed.basic-construction",
        domainId: "technology.fireseed.basic-construction",
        labelZhCN: "营地构筑",
        authorityTier: "CURRENT-EXECUTABLE",
        runtimePublicationAllowed: true,
        researchCommandAvailable: false,
        pauseCommandAvailable: true,
        cost: [{
          itemId: "item.wood",
          itemNameKey: "content.item.wood.name",
          itemIconAssetId: "asset.item.wood.icon",
          current: 2,
          amount: 180,
          requiredEquipment: [{
            buildingId: "building.extractor",
            nameKey: "content.building.extractor.name",
            assetSetId: "asset.building.extractor.basic"
          }, {
            buildingId: "building.extractor.forestry",
            nameKey: "content.building.extractor.forestry.name",
            assetSetId: "asset.building.extractor.forestry"
          }]
        }]
      })]);
    expect(authorityNodes.filter((node) => node.status === "roadmap"))
      .toHaveLength(visibleTierCounts["ROADMAP-VISIBLE"]);
    expect(authorityNodes.filter((node) => node.status === "hold"))
      .toHaveLength(visibleTierCounts.HOLD);
    expect(authorityNodes.filter((node) => node.runtimePublicationAllowed))
      .toHaveLength(visibleTierCounts["CURRENT-EXECUTABLE"]);
    expect(model.executableCount).toBe(
      visibleTierCounts["CURRENT-EXECUTABLE"]
    );
    const frontier = authorityNodes.filter(
      ({ eraId }) => eraId === "era.frontier"
    );
    expect(frontier.filter(
      ({ authorityTier }) =>
        authorityTier === "CURRENT-EXECUTABLE"
    )).toHaveLength(21);
    expect(frontier.filter(
      ({ authorityTier }) => authorityTier === "HOLD"
    )).toHaveLength(7);
    expect(model.researchCommand).toEqual({ status: "available" });
    expect(authorityNodes.filter((node) => node.researchCommandAvailable)
      .map((node) => node.id)).toEqual([
      "technology.fireseed.gather.01-habitat-reading"
    ]);
  });

  it("enables selection only for an available current-executable node", () => {
    const model = projectTechnologyTree({
      authority,
      researchCatalogVersion,
      research: research({ currentStatus: "available" }),
      catalog: CONTENT_CATALOG,
      summary: summary(),
      civilization: null
    });
    expect(model.nodes.filter((node) => node.researchCommandAvailable)
      .map((node) => node.id)).toEqual([
      "technology.fireseed.gather.01-habitat-reading",
      "technology.fireseed.basic-construction"
    ]);
    expect(model.nodes.filter((node) =>
      node.authorityTier !== "CURRENT-EXECUTABLE" &&
      node.researchCommandAvailable)).toEqual([]);
  });

  it("projects every public current-executable node without a single-node Web allowlist", () => {
    const model = projectTechnologyTree({
      authority,
      researchCatalogVersion,
      research: research(),
      catalog: CONTENT_CATALOG,
      summary: summary(),
      civilization: null
    });

    const executable = model.nodes.filter((node) =>
      node.kind === "technology" &&
      node.authorityTier === "CURRENT-EXECUTABLE");
    expect(executable).toHaveLength(
      visibleTierCounts["CURRENT-EXECUTABLE"]
    );
    expect(executable.every((node) =>
      node.domainId === node.id && node.runtimePublicationAllowed)).toBe(true);
  });

  it("keeps the complete Content graph visible while the Sim research query seam is unavailable", () => {
    const model = projectTechnologyTree({
      authority,
      researchCatalogVersion,
      research: null,
      catalog: CONTENT_CATALOG,
      summary: summary(),
      civilization: null
    });
    const authorityNodes = model.nodes.filter((node) => node.kind === "technology");
    expect(authorityNodes).toHaveLength(visibleAuthorityNodes.length);
    expect(model.research).toEqual({
      status: "unavailable",
      reason: "research-query-unavailable"
    });
    expect(model.selectedNodeId).toBe(
      "technology.fireseed.gather.01-habitat-reading"
    );
    expect(authorityNodes.find((node) =>
      node.id === "technology.fireseed.basic-construction")).toMatchObject({
      status: "blocked",
      statusReason: "research-query-unavailable",
      progress: {
        status: "unavailable",
        current: 0,
        goal: 180,
        reason: "research-query-unavailable"
      }
    });
    expect(authorityNodes.filter((node) => node.status === "roadmap"))
      .toHaveLength(visibleTierCounts["ROADMAP-VISIBLE"]);
    expect(authorityNodes.filter((node) => node.status === "hold"))
      .toHaveLength(visibleTierCounts.HOLD);
  });

  it("uses public v3 era branch policy without rendering retired Fireseed combat", () => {
    const model = projectTechnologyTree({
      authority,
      researchCatalogVersion,
      research: research(),
      catalog: CONTENT_CATALOG,
      summary: summary(),
      civilization: null
    });
    expect(model.eras.map(({ id }) => id)).toEqual([
      "era.fireseed", "era.frontier", "era.steam", "era.electric",
      "era.automation", "era.planetary", "era.starseed"
    ]);
    expect(model.eras.some(({ id }) => id === "era.interstellar")).toBe(false);
    expect(model.branches.map(({ id }) => id)).toEqual([
      "gathering", "construction", "materials", "logistics", "research", "combat"
    ]);
    expect(model.branchIdsByEra["era.fireseed"]).toEqual([
      "gathering", "construction", "materials", "logistics", "research"
    ]);
    expect(model.branchIdsByEra["era.frontier"]).toEqual([
      "gathering", "construction", "materials", "logistics", "research", "combat"
    ]);
    expect(model.nodes.filter((node) => node.kind === "technology" &&
      node.eraId === "era.fireseed")).toHaveLength(8);
    expect(model.nodes.filter((node) => node.kind === "technology" &&
      node.eraId === "era.fireseed" && node.branchId === "combat"))
      .toHaveLength(0);
    for (const era of model.eras.filter(({ id }) => id !== "era.fireseed")) {
      expect(model.nodes.filter((node) => node.kind === "technology" &&
        node.eraId === era.id)).toHaveLength(28);
      expect(model.branchIdsByEra[era.id]).toHaveLength(6);
    }
    expect(model.authorityNodeCount).toBe(visibleAuthorityNodes.length);
    expect(model.nodes.filter((node) => node.kind === "era-gate"))
      .toHaveLength(7);
  });

  it("projects every frozen prerequisite and preserves actual costs, grants, tier and labels", () => {
    const model = projectTechnologyTree({
      authority,
      researchCatalogVersion,
      research: research(),
      catalog: CONTENT_CATALOG,
      summary: summary(),
      civilization: null
    });
    const current = model.nodes.find((node) =>
      node.id === "technology.fireseed.gather.02-hand-sampling");
    expect(current).toMatchObject({
      labelZhCN: "手工取样",
      labelEn: null,
      localizationKey: "content.technology.fireseed.gather.02-hand-sampling.name",
      authorityTier: "CURRENT-EXECUTABLE",
      tier: 2,
      prerequisiteIds: ["technology.fireseed.gather.01-habitat-reading"],
      runtimePublicationAllowed: true
    });
    expect(current?.cost).toEqual([
      {
        itemId: "item.wood",
        itemNameKey: "content.item.wood.name",
        itemIconAssetId: "asset.item.wood.icon",
        current: 0,
        amount: 240,
        requiredEquipment: [{
          buildingId: "building.extractor",
          nameKey: "content.building.extractor.name",
          assetSetId: "asset.building.extractor.basic"
        }, {
          buildingId: "building.extractor.forestry",
          nameKey: "content.building.extractor.forestry.name",
          assetSetId: "asset.building.extractor.forestry"
        }]
      },
      {
        itemId: "item.fireseed.fiber-grass",
        itemNameKey: "content.item.fireseed.fiber-grass.name",
        itemIconAssetId: "asset.item.fireseed.fiber-grass.icon",
        current: 0,
        amount: 240,
        requiredEquipment: [{
          buildingId: "building.extractor",
          nameKey: "content.building.extractor.name",
          assetSetId: "asset.building.extractor.basic"
        }]
      }
    ]);
    expect(current?.grants.buildingIds)
      .toEqual(["building.fireseed.extractor-river-clay"]);
    expect(current?.grantPresentation).toContainEqual({
      category: "buildingIds",
      id: "building.fireseed.extractor-river-clay",
      nameKey: "content.building.fireseed.extractor-river-clay.name",
      fallbackLabelKey: "ui.technology.grant-fallback.buildingIds",
      itemIconAssetId: null,
      buildingAssetSetId: "asset.building.fireseed.extractor-river-clay",
      requiredEquipment: []
    });
    expect(model.edges).toContainEqual({
      id: "normal:technology.fireseed.gather.01-habitat-reading->technology.fireseed.gather.02-hand-sampling",
      fromId: "technology.fireseed.gather.01-habitat-reading",
      toId: "technology.fireseed.gather.02-hand-sampling",
      kind: "normal"
    });
  });

  it("is deterministic when public Content arrays arrive in a different order", () => {
    const first = projectTechnologyTree({
      authority,
      researchCatalogVersion,
      research: research(),
      catalog: CONTENT_CATALOG,
      summary: summary(),
      civilization: null
    });
    const shuffled = projectTechnologyTree({
      authority,
      researchCatalogVersion,
      research: research(),
      catalog: {
        ...CONTENT_CATALOG,
        objectives: [...CONTENT_CATALOG.objectives].reverse(),
        unlocks: [...CONTENT_CATALOG.unlocks].reverse(),
        items: [...CONTENT_CATALOG.items].reverse()
      },
      summary: summary(),
      civilization: null
    });
    expect(shuffled.nodes).toEqual(first.nodes);
    expect(shuffled.edges).toEqual(first.edges);
  });

  it("projects necessary construction and the Frontier gate from civilization facts", () => {
    const civilization = {
      tick: 12,
      activeEraId: "era.fireseed",
      completedTechnologyIds: ["technology.fireseed.basic-construction"],
      requirements: {
        technologyCompleted: true,
        headquartersAwakened: true,
        settlementOutpost: false,
        supplyQualified: false,
        ready: false
      }
    } as unknown as CivilizationSnapshot;
    const model = projectTechnologyTree({
      authority,
      researchCatalogVersion,
      research: research({ currentStatus: "completed" }),
      catalog: CONTENT_CATALOG,
      summary: summary(),
      civilization
    });
    expect(model.nodes.find((node) => node.id ===
      "necessary-build.headquarters.fireseed-awakening")?.status).toBe("completed");
    expect(model.nodes.find((node) => node.id === "necessary-build.outpost")?.status)
      .toBe("available");
    expect(model.nodes.find((node) => node.id === "era-gate.fireseed-frontier")?.status)
      .toBe("blocked");
    expect(model.edges.some((edge) => edge.kind === "necessary")).toBe(true);

    const activeProject = projectTechnologyTree({
      authority,
      researchCatalogVersion,
      research: research({ currentStatus: "completed" }),
      catalog: CONTENT_CATALOG,
      summary: summary(),
      civilization: {
        ...civilization,
        settlement: {
          project: {
            projectId: "construction-project.settlement.mvp-outpost-01",
            targetId: "supply-target.settlement.mvp-outpost-01",
            status: "waiting-materials",
            cost: [{ itemId: "item.wood-plank", amount: 6 }],
            contributedItems: [{ itemId: "item.wood-plank", amount: 1 }],
            progressTicks: 0,
            completionTicks: 60
          }
        }
      } as unknown as CivilizationSnapshot,
      headquartersStockpile: {
        ...stockpile(0),
        balances: []
      }
    });
    expect(activeProject.nodes.find((node) =>
      node.id === "necessary-build.outpost")).toMatchObject({
      status: "researching",
      statusReason: "construction-in-progress",
      cost: [{ itemId: "item.wood-plank", current: 1, amount: 6 }],
      progress: { status: "available", current: 1, goal: 6 }
    });
  });

  it("keeps headquarters awakening in the tree until every Fireseed technology is complete and shows six authoritative costs", () => {
    const fireseedTechnologyIds = visibleAuthorityNodes
      .filter((node) => node.eraId === "era.fireseed")
      .map((node) => node.technologyId as TechnologyId);
    const civilization = {
      tick: 12,
      activeEraId: "era.fireseed",
      requirements: {
        technologyCompleted: true,
        headquartersAwakened: false,
        settlementOutpost: false,
        supplyQualified: false,
        ready: false
      }
    } as unknown as CivilizationSnapshot;
    const blocked = projectTechnologyTree({
      authority,
      researchCatalogVersion,
      research: research({ currentStatus: "completed" }),
      catalog: CONTENT_CATALOG,
      summary: summary(),
      civilization,
      headquartersStockpile: stockpile(250)
    });
    expect(blocked.nodes.find((node) => node.id ===
      "necessary-build.headquarters.fireseed-awakening")?.status).toBe(
      "blocked"
    );

    const available = projectTechnologyTree({
      authority,
      researchCatalogVersion,
      research: research({
        currentStatus: "available",
        completedTechnologyIds: fireseedTechnologyIds
      }),
      catalog: CONTENT_CATALOG,
      summary: summary(),
      civilization,
      headquartersStockpile: stockpile(250)
    });
    const headquarters = available.nodes.find((node) => node.id ===
      "necessary-build.headquarters.fireseed-awakening");
    expect(headquarters).toMatchObject({
      status: "available",
      prerequisiteIds: fireseedTechnologyIds,
      progress: { status: "available", current: 1_500, goal: 6_000 }
    });
    expect(headquarters?.cost.map(({ itemId, amount, current }) => ({
      itemId,
      amount,
      current
    }))).toEqual([
      { itemId: "item.wood", amount: 1_000, current: 250 },
      { itemId: "item.fireseed.fiber-grass", amount: 1_000, current: 250 },
      { itemId: "item.fireseed.river-clay", amount: 1_000, current: 250 },
      { itemId: "item.fireseed.flint", amount: 1_000, current: 250 },
      { itemId: "item.fireseed.moss-gel", amount: 1_000, current: 250 },
      { itemId: "item.fireseed.salt-crystal", amount: 1_000, current: 250 }
    ]);
  });
});

function research({
  currentStatus = "active",
  completedTechnologyIds
}: {
  readonly currentStatus?: "active" | "completed" | "available";
  readonly completedTechnologyIds?: readonly TechnologyId[];
} = {}): TechnologyResearchReadModel {
  const completed = completedTechnologyIds ?? (
    currentStatus === "completed"
      ? ["technology.fireseed.basic-construction" as TechnologyId]
      : []
  );
  const completedSet = new Set(completed);
  return {
    catalogVersion: researchCatalogVersion,
    activeTechnologyId: currentStatus === "active" &&
      !completedSet.has("technology.fireseed.basic-construction")
      ? "technology.fireseed.basic-construction"
      : null,
    queueTechnologyIds: [],
    completedTechnologyIds: completed,
    nodes: authority.nodes.map((node) => {
      const current = node.authorityTier === "CURRENT-EXECUTABLE";
      const isBasic = node.technologyId ===
        "technology.fireseed.basic-construction";
      const isGather01 = node.technologyId ===
        "technology.fireseed.gather.01-habitat-reading";
      const status = !current
        ? "blocked" as const
        : completedSet.has(node.technologyId)
          ? "completed" as const
        : isBasic
          ? currentStatus
          : isGather01
            ? "available" as const
            : "blocked" as const;
      const durationTicks = TECHNOLOGY_RESEARCH_CATALOG.definitions.find(
        ({ id }) => id === node.technologyId
      )?.durationTicks ?? null;
      const contributions = isBasic && currentStatus === "active"
        ? [{ itemId: "item.wood" as const, amount: 2 }]
        : [];
      const remainingCosts = current
        ? completedSet.has(node.technologyId)
          ? []
          : isBasic && currentStatus === "active"
            ? [{
                itemId: "item.wood" as const,
                amount: Math.max(0, node.materialCosts[0]!.amount - 2)
              }]
            : node.materialCosts as readonly TechnologyItemStack[]
        : node.materialCosts as readonly TechnologyItemStack[];
      return {
        technologyId: node.technologyId as TechnologyId,
        status,
        blockedReason: current
          ? status === "blocked" ? "prerequisite-required" as const : null
          : node.authorityTier === "HOLD" ? "hold" as const : "roadmap-visible" as const,
        contributions,
        remainingCosts,
        durationTicks,
        elapsedTicks: 0,
        remainingTicks: durationTicks,
        progressPermille: durationTicks === null ? null : 0,
        researchState: !current
          ? "blocked" as const
          : completedSet.has(node.technologyId)
            ? "completed" as const
          : isBasic && currentStatus === "active"
            ? "selected" as const
            : status === "available" ? "available" as const : "blocked" as const,
        pauseReason: !current
          ? node.authorityTier === "HOLD" ? "hold" as const : "roadmap-visible" as const
          : isBasic && currentStatus === "active"
            ? "awaiting-materials" as const
            : status === "blocked" ? "prerequisite-required" as const : null,
        reservationId: null,
        requiredCosts: node.materialCosts,
        legacyConsumedCosts: contributions,
        reservedCosts: [],
        missingCosts: remainingCosts
      };
    })
  };
}

function summary(): SimulationSummarySnapshot {
  return {
    seed: 9,
    tick: 4,
    delivered: 2,
    deliveredByItem: { "item.wood": 2 },
    deliveryRatePerMinute: 0,
    deliveryRatePerMinuteByItem: {},
    progression: {
      currentObjectiveId: "objective.research.wood",
      completedObjectiveIds: [],
      unlockedContentIds: ["building.belt", "building.extractor"],
      tutorialStepId: "tutorial.material.find-resource",
      currentObjective: {
        id: "objective.research.wood",
        kind: "delivery.total",
        itemId: "item.wood",
        progress: 2,
        goal: 6,
        finished: false
      }
    },
    buildingCounts: {}
  };
}

function stockpile(available: number): RuntimeHeadquartersStockpileView {
  const itemIds = [
    "item.wood",
    "item.fireseed.fiber-grass",
    "item.fireseed.river-clay",
    "item.fireseed.flint",
    "item.fireseed.moss-gel",
    "item.fireseed.salt-crystal"
  ] as const;
  return {
    status: "available",
    reason: null,
    revision: 4,
    balances: itemIds.map((itemId) => ({
      itemId,
      cumulativeDelivered: available,
      onHand: available,
      available,
      reserved: 0
    })),
    reservations: { status: "available", value: [] },
    recentTransactions: { status: "available", value: [] },
    bootstrapEntitlements: [],
    capacity: { status: "unavailable", reason: "uncapped-v1" }
  };
}
