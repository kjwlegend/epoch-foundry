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
import { parseTechnologyPathAuthority } from
  "../src/application/technology/technology-path-authority";

const authority = parseTechnologyPathAuthority(TECHNOLOGY_PATH_CATALOG);
const researchCatalogVersion = TECHNOLOGY_RESEARCH_CATALOG.version;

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
    expect(authorityNodes).toHaveLength(authority.nodes.length);
    expect(new Set(authorityNodes.map((node) => node.id))).toHaveLength(
      authority.nodes.length
    );
    expect(model.authorityTierCounts).toEqual(authority.tierCounts);
    expect(authorityNodes.filter((node) => node.status === "researching"))
      .toEqual([expect.objectContaining({
        id: "technology.fireseed.basic-construction",
        domainId: "technology.fireseed.basic-construction",
        labelZhCN: "营地构筑",
        authorityTier: "CURRENT-EXECUTABLE",
        runtimePublicationAllowed: true,
        researchCommandAvailable: false,
        cost: [{
          itemId: "item.wood",
          itemNameKey: "content.item.wood.name",
          itemIconAssetId: "asset.item.wood.icon",
          current: 2,
          amount: 6,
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
      .toHaveLength(authority.tierCounts["ROADMAP-VISIBLE"]);
    expect(authorityNodes.filter((node) => node.status === "hold"))
      .toHaveLength(authority.tierCounts.HOLD);
    expect(authorityNodes.filter((node) => node.runtimePublicationAllowed))
      .toHaveLength(authority.tierCounts["CURRENT-EXECUTABLE"]);
    expect(model.executableCount).toBe(
      authority.tierCounts["CURRENT-EXECUTABLE"]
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
      authority.tierCounts["CURRENT-EXECUTABLE"]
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
    expect(authorityNodes).toHaveLength(authority.nodes.length);
    expect(model.research).toEqual({
      status: "unavailable",
      reason: "research-query-unavailable"
    });
    expect(model.selectedNodeId).toBe("technology.fireseed.basic-construction");
    expect(authorityNodes.find((node) =>
      node.id === "technology.fireseed.basic-construction")).toMatchObject({
      status: "blocked",
      statusReason: "research-query-unavailable",
      progress: {
        status: "unavailable",
        current: 0,
        goal: 6,
        reason: "research-query-unavailable"
      }
    });
    expect(authorityNodes.filter((node) => node.status === "roadmap"))
      .toHaveLength(authority.tierCounts["ROADMAP-VISIBLE"]);
    expect(authorityNodes.filter((node) => node.status === "hold"))
      .toHaveLength(authority.tierCounts.HOLD);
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
      node.eraId === "era.fireseed")).toHaveLength(21);
    expect(model.nodes.filter((node) => node.kind === "technology" &&
      node.eraId === "era.fireseed" && node.branchId === "combat"))
      .toHaveLength(0);
    for (const era of model.eras.filter(({ id }) => id !== "era.fireseed")) {
      expect(model.nodes.filter((node) => node.kind === "technology" &&
        node.eraId === era.id)).toHaveLength(28);
      expect(model.branchIdsByEra[era.id]).toHaveLength(6);
    }
    expect(model.authorityNodeCount).toBe(189);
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
        amount: 8,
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
        amount: 6,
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
  });
});

function research({
  currentStatus = "active"
}: {
  readonly currentStatus?: "active" | "completed" | "available";
} = {}): TechnologyResearchReadModel {
  return {
    catalogVersion: researchCatalogVersion,
    activeTechnologyId: currentStatus === "active"
      ? "technology.fireseed.basic-construction"
      : null,
    queueTechnologyIds: [],
    completedTechnologyIds: currentStatus === "completed"
      ? ["technology.fireseed.basic-construction"]
      : [],
    nodes: authority.nodes.map((node) => {
      const current = node.authorityTier === "CURRENT-EXECUTABLE";
      const isBasic = node.technologyId ===
        "technology.fireseed.basic-construction";
      const isGather01 = node.technologyId ===
        "technology.fireseed.gather.01-habitat-reading";
      const status = !current
        ? "blocked" as const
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
        ? isBasic && currentStatus === "completed"
          ? []
          : isBasic && currentStatus === "active"
            ? [{ itemId: "item.wood" as const, amount: 4 }]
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
          : isBasic && currentStatus === "active"
            ? "selected" as const
            : currentStatus === "completed"
              ? "completed" as const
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
