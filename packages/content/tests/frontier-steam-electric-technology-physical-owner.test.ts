import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as publicApi from "../src";
import {
  CONTENT_CATALOG,
  CURRENT_ERA_CATALOG,
  SIMULATION_CONTENT
} from "../src/catalog";
import { CURRENT_ERA_TRANSITION_GRAPH } from "../src/civilization/current-era-transitions";
import { AUTOMATION_ERA_CONTENT_SLICE } from "../src/eras/automation";
import { ELECTRIC_ERA_CONTENT_SLICE } from "../src/eras/electric";
import {
  ELECTRIC_CURRENT_EXECUTABLE_SHA256,
  ELECTRIC_INITIAL_SELECTED_TECHNOLOGY_ID,
  ELECTRIC_TECHNOLOGY_DEFINITIONS
} from "../src/eras/electric/technology-current-executable";
import { ELECTRIC_TECHNOLOGY_PATH_NODES } from "../src/eras/electric/technology-path-authority";
import { ELECTRIC_ERA_TECHNOLOGIES } from "../src/eras/electric/technologies";
import { FRONTIER_ERA_CONTENT_SLICE } from "../src/eras/frontier";
import {
  FIRESEED_FRONTIER_CURRENT_EXECUTABLE_V1_SHA256,
  FRONTIER_INITIAL_SELECTED_TECHNOLOGY_ID,
  FRONTIER_TECHNOLOGY_DEFINITIONS
} from "../src/eras/frontier/technology-current-executable";
import { FRONTIER_TECHNOLOGY_PATH_NODES } from "../src/eras/frontier/technology-path-authority";
import { FRONTIER_ERA_TECHNOLOGIES } from "../src/eras/frontier/technologies";
import { STEAM_ERA_CONTENT_SLICE } from "../src/eras/steam";
import {
  STEAM_CURRENT_EXECUTABLE_REPAIR_SHA256,
  STEAM_CURRENT_EXECUTABLE_SHA256,
  STEAM_INITIAL_SELECTED_TECHNOLOGY_ID,
  STEAM_TECHNOLOGY_DEFINITIONS
} from "../src/eras/steam/technology-current-executable";
import { STEAM_TECHNOLOGY_PATH_NODES } from "../src/eras/steam/technology-path-authority";
import { STEAM_ERA_TECHNOLOGIES } from "../src/eras/steam/technologies";
import { STEAM_RECIPES } from "../src/eras/steam/recipes";
import { TECHNOLOGY_PATH_AUTHORITY_V1 } from "../src/technologies/technology-path-authority-v1";
import {
  TECHNOLOGY_PATH_CATALOG,
  TECHNOLOGY_RESEARCH_CATALOG
} from "../src/technologies/technology-path-catalog";

const ERA_CASES = [
  {
    era: "frontier",
    firstOrder: 28,
    raw: FRONTIER_TECHNOLOGY_PATH_NODES,
    definitions: FRONTIER_TECHNOLOGY_DEFINITIONS,
    technologies: FRONTIER_ERA_TECHNOLOGIES,
    counts: [21, 0, 7],
    hashes: {
      raw: "3cebb6783ddf41df17a9c7c4fa8b4217df9f4bb18718b032bd3301746f988e06",
      owner: "ba8d2217620786b9b21aa8a726a9f8d64a9661562bba228e5b29a8e8a4fd464b",
      path: "05fb1e348cb83ec66e905a60bfbc3c07b13a99403f4eeb3ca5e7d0745fd5df92",
      research: "acc49387526d1e48989bdece9d962b71399647aba9edf21fa8bd600774bb897f",
      era: "4034b7a9aa8c03adddef43d9c1e71447c90d9c205a5a7ee2ee874609290a77af"
    }
  },
  {
    era: "steam",
    firstOrder: 56,
    raw: STEAM_TECHNOLOGY_PATH_NODES,
    definitions: STEAM_TECHNOLOGY_DEFINITIONS,
    technologies: STEAM_ERA_TECHNOLOGIES,
    counts: [20, 1, 7],
    hashes: {
      raw: "1de98f1f6337cbd4fff3b246560efc06723707a8da368a236bec97f98e83e63b",
      owner: "c13344e9032ffc39ef799e4ef0bc176af54c243ac89b60c90fb28f24c29efd41",
      path: "cba2174fa5d4479ed4e32569eb636f748d941dd4b870fb0be3460583cd9904b0",
      research: "d589400f9b6bad24e3b94d2d39c27c3f8478b98657757264bf9cc763fcb049dc",
      era: "4b85bf33c5c4e01698de6acdd6a8d17f0685742772302488aec63508f7138567"
    }
  },
  {
    era: "electric",
    firstOrder: 84,
    raw: ELECTRIC_TECHNOLOGY_PATH_NODES,
    definitions: ELECTRIC_TECHNOLOGY_DEFINITIONS,
    technologies: ELECTRIC_ERA_TECHNOLOGIES,
    counts: [19, 1, 8],
    hashes: {
      raw: "a5dd8493a32994c519ee8fb43bc37f96a0f0a9f8adff76ab47e5b5f775497225",
      owner: "2575f2d756eefa294279b59330da438ca4edd0ceffe35000c09cf4479fab4950",
      path: "fcf7e8f728a8a15f2218cdab05b492b0f5f15502737252430f4c326776ddfc89",
      research: "4893cc2f0afa82cb9642e7f72953cd90d235ddda9421c636120a6762892d2cde",
      era: "fb0350f0db2ac7c455594d901d73500ada2335b8c9138ee1b513224a6822be90"
    }
  }
] as const;

describe("Frontier, Steam, and Electric technology physical ownership", () => {
  it("makes each era own its 28 raw nodes in root order and identity", () => {
    for (const { era, firstOrder, raw, hashes } of ERA_CASES) {
      const rootNodes = TECHNOLOGY_PATH_AUTHORITY_V1.nodes.filter(
        ({ eraId }) => eraId === `era.${era}`
      );
      expect(raw).toHaveLength(28);
      expect(rootNodes).toHaveLength(28);
      expect(rootNodes.every((node, index) => node === raw[index])).toBe(true);
      expect(raw.map(({ deterministicOrder }) => deterministicOrder)).toEqual(
        Array.from({ length: 28 }, (_, index) => firstOrder + index)
      );
      expect(hash(raw)).toBe(hashes.raw);
    }
  });

  it("preserves executable identities, costs, durations, prerequisites, and grants", () => {
    for (const { era, definitions } of ERA_CASES) {
      const rootDefinitions = TECHNOLOGY_RESEARCH_CATALOG.definitions.filter(
        ({ eraId }) => eraId === `era.${era}`
      );
      for (const ownerDefinition of definitions) {
        const rootDefinition = rootDefinitions.find(
          ({ id }) => id === ownerDefinition.id
        );
        expect(rootDefinition?.materialCosts).toBe(
          ownerDefinition.materialCosts
        );
        expect(rootDefinition?.prerequisiteIds).toEqual(
          ownerDefinition.id ===
            "technology.frontier.battle.01-perimeter-inspection"
            ? [
                "technology.fireseed.build.07-headquarters-engineering",
                "technology.fireseed.research.07-fireseed-knowledge-compilation"
              ]
            : ownerDefinition.prerequisiteIds
        );
        expect(rootDefinition?.durationTicks).toBe(
          ownerDefinition.durationTicks
        );
        expect(rootDefinition?.grants).toBe(ownerDefinition.grants);
        expect(rootDefinition?.authorityTier).toBe(
          ownerDefinition.authorityTier
        );
      }
    }
  });

  it("preserves publication boundaries and the Electric power HOLD edge", () => {
    for (const { technologies, counts } of ERA_CASES) {
      const boundary = technologies.publicationBoundary;
      expect([
        boundary.currentExecutableTechnologyIds.length,
        boundary.roadmapVisibleTechnologyIds.length,
        boundary.holdTechnologyIds.length
      ]).toEqual(counts);
      expect(boundary.runtimePublishedTechnologyIds).toEqual(
        boundary.currentExecutableTechnologyIds
      );
      expect(boundary.runtimeWithheldTechnologyIds).toEqual([
        ...boundary.roadmapVisibleTechnologyIds,
        ...boundary.holdTechnologyIds
      ]);
    }

    expect(STEAM_ERA_TECHNOLOGIES.publicationBoundary
      .roadmapVisibleTechnologyIds).toEqual([
      "technology.steam.research.07-thermal-science-integration"
    ]);
    expect(ELECTRIC_ERA_TECHNOLOGIES.publicationBoundary
      .holdTechnologyIds).toEqual([
      "technology.electric.build.06-city-lighting",
      "technology.electric.battle.01-overcurrent-detection",
      "technology.electric.battle.02-surge-absorption",
      "technology.electric.battle.03-arc-isolation",
      "technology.electric.battle.04-sectional-shutdown",
      "technology.electric.battle.05-emergency-power",
      "technology.electric.battle.06-grid-reset",
      "technology.electric.battle.07-grid-protection-protocols"
    ]);
  });

  it("keeps integration tuples and the Steam wood-pulp repair", () => {
    expect(FIRESEED_FRONTIER_CURRENT_EXECUTABLE_V1_SHA256).toBe(
      "cf030b880d87a0f5326a4d8ce4c1ef92b15c7b7f61993ad5f70ade7ff24600f8"
    );
    expect(STEAM_CURRENT_EXECUTABLE_SHA256).toBe(
      "1353569f3b4ef532c38429381d163026ca09842b1b027171c5ecc8ef97d0bea5"
    );
    expect(STEAM_CURRENT_EXECUTABLE_REPAIR_SHA256).toBe(
      "b3f1a7055fec8cb8a07d3b99e1c69c75359aca0ed3e87c45703bb6ce36759345"
    );
    expect(ELECTRIC_CURRENT_EXECUTABLE_SHA256).toBe(
      "332fb71bbc27f4c03ea585e73fe134248ad433e1c50f7e83d39e44e0bf916b95"
    );
    expect([
      FRONTIER_INITIAL_SELECTED_TECHNOLOGY_ID,
      STEAM_INITIAL_SELECTED_TECHNOLOGY_ID,
      ELECTRIC_INITIAL_SELECTED_TECHNOLOGY_ID
    ]).toEqual([
      "technology.frontier.gather.01-surface-prospecting",
      "technology.steam.gather.01-coal-seam-mapping",
      "technology.electric.gather.01-conductive-prospecting"
    ]);
    expect(STEAM_RECIPES.find(
      ({ id }) => id === "recipe.steam.enzyme-catalyst"
    )?.input).toEqual([
      { itemId: "item.wood", amount: 2 },
      { itemId: "item.steam.hot-spring-brine", amount: 1 }
    ]);
  });

  it("keeps incoming/outgoing transitions and world/build grants closed", () => {
    expect(FRONTIER_ERA_CONTENT_SLICE.transition?.definition).toBe(
      CURRENT_ERA_TRANSITION_GRAPH.transitions[0]?.definition
    );
    expect(STEAM_ERA_CONTENT_SLICE.transition?.definition).toBe(
      CURRENT_ERA_TRANSITION_GRAPH.transitions[1]?.definition
    );
    expect(ELECTRIC_ERA_CONTENT_SLICE.transition?.definition).toBe(
      CURRENT_ERA_TRANSITION_GRAPH.transitions[2]?.definition
    );
    expect(AUTOMATION_ERA_CONTENT_SLICE.transition?.definition).toBe(
      CURRENT_ERA_TRANSITION_GRAPH.transitions[3]?.definition
    );

    const buildingIds = new Set<string>(
      CONTENT_CATALOG.buildings.map(({ id }) => id)
    );
    for (const { definitions } of ERA_CASES) {
      for (const buildingId of definitions.flatMap(
        ({ grants }) => grants.buildingIds
      )) {
        expect(buildingIds.has(buildingId), buildingId).toBe(true);
      }
    }

    const resourceNodeIds = new Set<string>(
      CONTENT_CATALOG.resourceNodes.map(({ id }) => id)
    );
    for (const eraId of ["era.frontier", "era.steam", "era.electric"] as const) {
      const transition = CURRENT_ERA_TRANSITION_GRAPH.getByFromEraId(eraId);
      expect(transition?.contract).toBe("civilization-advanced");
      if (transition?.contract !== "civilization-advanced") continue;
      for (const resourceNodeId of
        transition.definition.commitGrants.revealedResourceNodeIds) {
        expect(resourceNodeIds.has(resourceNodeId), resourceNodeId).toBe(true);
      }
    }

    expect(hash(CURRENT_ERA_TRANSITION_GRAPH.getByFromEraId(
      "era.frontier"
    )?.definition)).toBe(
      "e6104783d88bb26bbef09afbeb903bc7b480dd484b6857a32a75bb2df39f3f4b"
    );
    expect(hash(CURRENT_ERA_TRANSITION_GRAPH.getByFromEraId(
      "era.steam"
    )?.definition)).toBe(
      "8207fa2eb6870a2771db99f0acd8277f79ce365334d48f841da536f669230b3b"
    );
    expect(hash(CURRENT_ERA_TRANSITION_GRAPH.getByFromEraId(
      "era.electric"
    )?.definition)).toBe(
      "0a807d7a750a53005053cf2e3554ce2e34d526853a2a4b7a1a669f3aac251fc6"
    );
  });

  it("keeps stable public exports on the owner objects", () => {
    expect(publicApi.FRONTIER_TECHNOLOGY_DEFINITIONS).toBe(
      FRONTIER_TECHNOLOGY_DEFINITIONS
    );
    expect(publicApi.STEAM_TECHNOLOGY_DEFINITIONS).toBe(
      STEAM_TECHNOLOGY_DEFINITIONS
    );
    expect(publicApi.ELECTRIC_TECHNOLOGY_DEFINITIONS).toBe(
      ELECTRIC_TECHNOLOGY_DEFINITIONS
    );
  });

  it("preserves era projections and all root technology/content bytes", () => {
    for (const { era, technologies, hashes } of ERA_CASES) {
      const pathNodes = TECHNOLOGY_PATH_CATALOG.nodes.filter(
        ({ eraId }) => eraId === `era.${era}`
      );
      const researchDefinitions =
        TECHNOLOGY_RESEARCH_CATALOG.definitions.filter(
          ({ eraId }) => eraId === `era.${era}`
        );
      expect(hash(pathNodes)).toBe(hashes.path);
      expect(hash(researchDefinitions)).toBe(hashes.research);
      expect(hash(technologies)).toBe(hashes.era);
    }

    expect({
      technologyPath: hash(TECHNOLOGY_PATH_CATALOG),
      technologyResearch: hash(TECHNOLOGY_RESEARCH_CATALOG),
      currentEraCatalog: hash(CURRENT_ERA_CATALOG),
      contentCatalog: hash(CONTENT_CATALOG),
      simulationContent: hash(SIMULATION_CONTENT)
    }).toEqual({
      technologyPath: "67561095d3c612eab996ad93ff623a9a183b1b084212ca5eab45d25b2f74b56a",
      technologyResearch: "38c49aa28d499f05ae2b1e01d8cafd66584c7e4d63e214ef68aa2872efc7deed",
      currentEraCatalog: "d0f70eb99ea44da45d88a200feeeffab3d811416471da7111f9cd29c34406d16",
      contentCatalog: "4e1766188a94588cbba442a64ddbcc1b69b75f52c937258efff7d024d7077c07",
      simulationContent: "c97d479ae0f2d417d5f854bbd218bb27555f71fd3eb4a271355f3f94cb407bc6"
    });
  });

  it("leaves roots as composers without era factories or back-references", () => {
    const authoritySource = source(
      "../src/technologies/technology-path-authority-v1.ts"
    );
    const catalogSource = source(
      "../src/technologies/technology-path-catalog.ts"
    );
    for (const era of ["frontier", "steam", "electric"] as const) {
      expect(authoritySource).toContain(
        `from "../eras/${era}/technology-path-authority"`
      );
      expect(authoritySource).not.toContain(
        `"technologyId": "technology.${era}.`
      );
      expect(catalogSource).toContain(
        `from "../eras/${era}/technology-current-executable"`
      );
      expect(source(
        `../src/eras/${era}/technology-path-authority.ts`
      )).not.toContain("technology-path-authority-v1");
      expect(source(
        `../src/eras/${era}/technology-current-executable.ts`
      )).not.toContain("technology-path-catalog");
    }
    expect(authoritySource).toContain("...FRONTIER_TECHNOLOGY_PATH_NODES");
    expect(authoritySource).toContain("...STEAM_TECHNOLOGY_PATH_NODES");
    expect(authoritySource).toContain("...ELECTRIC_TECHNOLOGY_PATH_NODES");
    expect(catalogSource).not.toContain(
      'from "./frontier-current-executable-v1"'
    );
    expect(catalogSource).not.toContain(
      'from "./steam-current-executable-v2"'
    );
    expect(catalogSource).not.toContain(
      'from "./electric-current-executable-v1"'
    );
  });
});

function source(path: string): string {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

function hash(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}
