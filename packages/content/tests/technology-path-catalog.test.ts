import { describe, expect, it } from "vitest";
import {
  FIRESEED_TECHNOLOGY_COST_PROGRESSION_V1_SHA256,
  TECHNOLOGY_CURRENT_EXECUTABLE_V2_SHA256,
  TECHNOLOGY_BRANCH_TAXONOMY_V3_SHA256,
  TECHNOLOGY_ERA_BRANCH_POLICY_V3,
  TECHNOLOGY_PATH_CATALOG,
  TECHNOLOGY_RESEARCH_CATALOG,
  technologyPathNode,
  validateTechnologyPathCatalog
} from "../src";

describe("technology path authority with taxonomy v3", () => {
  it("publishes the frozen 189 node, seven era, six branch roadmap", () => {
    expect(TECHNOLOGY_PATH_CATALOG.authoritySha256).toBe(
      TECHNOLOGY_BRANCH_TAXONOMY_V3_SHA256
    );
    expect(TECHNOLOGY_PATH_CATALOG.costAuthoritySha256).toBe(
      FIRESEED_TECHNOLOGY_COST_PROGRESSION_V1_SHA256
    );
    expect(TECHNOLOGY_PATH_CATALOG.authorityId).toBe(
      "technology-branch-taxonomy.v3"
    );
    expect(TECHNOLOGY_PATH_CATALOG.nodes).toHaveLength(189);
    expect(TECHNOLOGY_PATH_CATALOG.deterministicOrder.era).toHaveLength(7);
    expect(TECHNOLOGY_PATH_CATALOG.deterministicOrder.branch).toEqual([
      "gathering",
      "construction",
      "materials",
      "logistics",
      "research",
      "combat"
    ]);
    expect(
      TECHNOLOGY_PATH_CATALOG.nodes.some(
        (node) =>
          node.eraId.includes("interstellar") ||
          node.technologyId.includes("interstellar")
      )
    ).toBe(false);
    expect(
      TECHNOLOGY_PATH_CATALOG.nodes.map((node) => node.deterministicOrder)
    ).toEqual(Array.from({ length: 189 }, (_, index) => index));
    expect(TECHNOLOGY_ERA_BRANCH_POLICY_V3.branchIdsByEra["era.fireseed"])
      .toEqual(["gathering", "construction", "materials", "logistics", "research"]);
    expect(TECHNOLOGY_ERA_BRANCH_POLICY_V3.branchIdsByEra["era.starseed"])
      .toEqual(["gathering", "construction", "materials", "logistics", "research", "combat"]);
    expect(
      TECHNOLOGY_PATH_CATALOG.nodes.some(({ technologyId }) =>
        technologyId.startsWith("technology.fireseed.battle."))
    ).toBe(false);
    expect(
      TECHNOLOGY_RESEARCH_CATALOG.definitions.some(({ id }) =>
        id.startsWith("technology.fireseed.battle."))
    ).toBe(false);
    for (const eraId of TECHNOLOGY_PATH_CATALOG.deterministicOrder.era) {
      expect(TECHNOLOGY_PATH_CATALOG.nodes.filter((node) =>
        node.eraId === eraId)).toHaveLength(
          eraId === "era.fireseed" ? 21 : 28
        );
    }
    expect(
      Object.fromEntries(
        TECHNOLOGY_PATH_CATALOG.deterministicOrder.branch.map((branchId) => [
          branchId,
          TECHNOLOGY_PATH_CATALOG.nodes.filter((node) =>
            node.branchId === branchId).length
        ])
      )
    ).toEqual({
      gathering: 49,
      construction: 25,
      materials: 28,
      logistics: 24,
      research: 21,
      combat: 42
    });
    expect(technologyPathNode(
      "technology.frontier.battle.01-perimeter-inspection"
    )?.prerequisiteIds).toEqual([
      "technology.fireseed.build.07-headquarters-engineering",
      "technology.fireseed.research.07-fireseed-knowledge-compilation"
    ]);
  });

  it("composes the accepted Fireseed through Starseed executable overlays without duplicate bootstrap grants", () => {
    expect(TECHNOLOGY_CURRENT_EXECUTABLE_V2_SHA256).toBe(
      "2d82aee6b54cbeda35d6c5463faed5757856d7f80c0d85eec599b67ce0ae43d2"
    );
    expect(() =>
      validateTechnologyPathCatalog(TECHNOLOGY_PATH_CATALOG)
    ).not.toThrow();
    const executable = TECHNOLOGY_RESEARCH_CATALOG.definitions.filter(
      ({ runtimePublicationAllowed }) => runtimePublicationAllowed
    );
    expect(executable).toHaveLength(124);
    expect(executable.find(({ id }) =>
      id === "technology.fireseed.basic-construction"
    )).toMatchObject({
      authorityTier: "CURRENT-EXECUTABLE",
      branchId: "construction",
      eraId: "era.fireseed",
      materialCosts: [{ itemId: "item.wood", amount: 180 }],
      grants: {
        buildingIds: ["building.fireseed.scouting-outpost"],
        projectIds: [
          "construction-project.headquarters.fireseed-awakening"
        ]
      }
    });
    expect(executable.find(({ id }) =>
      id === "technology.fireseed.build.02-single-line-transport"
    )?.grants).toMatchObject({
      buildingIds: ["building.logistics.three-phase-splitter"],
      recipeIds: [],
      itemIds: [],
      capabilityIds: ["capability.fireseed.build.02"]
    });
    expect(executable.find(({ id }) =>
      id === "technology.fireseed.build.03-timber-structure"
    )?.grants).toMatchObject({
      buildingIds: [
        "building.fireseed.campfire",
        "building.fireseed.palisade-fence",
        "building.fireseed.torch",
        "building.logistics.four-phase-splitter"
      ],
      capabilityIds: ["capability.fireseed.build.03"]
    });
    const effectiveBuildingGrants = executable.flatMap(
      ({ grants }) => grants.buildingIds
    );
    expect(effectiveBuildingGrants).not.toContain("building.belt");
    expect(effectiveBuildingGrants).not.toContain(
      "building.processor.material-converter"
    );
    expect(
      TECHNOLOGY_PATH_CATALOG.nodes.filter(
        ({ authorityTier }) => authorityTier === "ROADMAP-VISIBLE"
      )
    ).toHaveLength(17);
    expect(
      TECHNOLOGY_PATH_CATALOG.nodes.filter(
        ({ authorityTier }) => authorityTier === "HOLD"
      )
    ).toHaveLength(48);
    expect(executable.filter(({ eraId }) => eraId === "era.frontier"))
      .toHaveLength(21);
    expect(executable.filter(({ eraId }) => eraId === "era.steam"))
      .toHaveLength(20);
    expect(executable.filter(({ eraId }) => eraId === "era.electric"))
      .toHaveLength(19);
    expect(executable.filter(({ eraId }) => eraId === "era.automation"))
      .toHaveLength(18);
    expect(executable.filter(({ eraId }) => eraId === "era.planetary"))
      .toHaveLength(18);
    expect(executable.filter(({ eraId }) => eraId === "era.starseed"))
      .toHaveLength(20);
    expect(executable.find(({ id }) =>
      id === "technology.frontier.gather.01-surface-prospecting"
    )?.grants).toMatchObject({
      buildingIds: ["building.extractor.surface-mine"],
      itemIds: ["item.iron-ore"]
    });
    expect(
      technologyPathNode("technology.fireseed.basic-construction")
    ).toBeTruthy();
  });

  it("fails closed when publication authority is widened", () => {
    const candidate = structuredClone(
      TECHNOLOGY_PATH_CATALOG
    ) as unknown as {
      nodes: Array<{ runtimePublicationAllowed: boolean }>;
    };
    const blocked = candidate.nodes.find(
      ({ runtimePublicationAllowed }) => !runtimePublicationAllowed
    );
    if (!blocked) throw new Error("Overlay lacks a blocked node");
    const counts = candidate as unknown as {
      authorityTierCounts: {
        "CURRENT-EXECUTABLE": number;
        "ROADMAP-VISIBLE": number;
        HOLD: number;
      };
      nodes: Array<{
        authorityTier: "CURRENT-EXECUTABLE" | "ROADMAP-VISIBLE" | "HOLD";
        runtimePublicationAllowed: boolean;
      }>;
    };
    const widened = counts.nodes.find(
      ({ runtimePublicationAllowed, authorityTier }) =>
        !runtimePublicationAllowed && authorityTier !== "CURRENT-EXECUTABLE"
    );
    if (!widened) throw new Error("Overlay lacks a widened node");
    widened.runtimePublicationAllowed = true;
    expect(() =>
      validateTechnologyPathCatalog(candidate as never)
    ).toThrow(
      "publication"
    );
  });
});
