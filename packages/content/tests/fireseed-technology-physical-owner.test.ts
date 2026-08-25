import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as publicApi from "../src";
import {
  CONTENT_CATALOG,
  CURRENT_ERA_CATALOG,
  SIMULATION_CONTENT
} from "../src/catalog";
import {
  FIRESEED_CURRENT_SPEED_EFFECTS,
  FIRESEED_CURRENT_SPEED_EFFECTS_CATALOG_VERSION,
  FIRESEED_CURRENT_SPEED_EFFECTS_V1_SHA256,
  FIRESEED_CURRENT_TECHNOLOGY_COSTS,
  FIRESEED_CURRENT_TECHNOLOGY_IDS,
  FIRESEED_TECHNOLOGY_COST_CATALOG_VERSION,
  FIRESEED_TECHNOLOGY_COST_PROGRESSION_V1_SHA256,
  FIRESEED_TECHNOLOGY_DEFINITIONS,
  fireseedCurrentTechnologyCosts
} from "../src/eras/fireseed/technology-current-executable";
import { FIRESEED_TECHNOLOGY_PATH_NODES } from "../src/eras/fireseed/technology-path-authority";
import { FIRESEED_ERA_TECHNOLOGIES } from "../src/eras/fireseed/technologies";
import {
  CURRENT_PLAYER_CIVILIZATION_DEFINITION as MVP_CIVILIZATION_DEFINITION
} from "../src/runtime/current-player-content";
import {
  CURRENT_PLAYER_SIMULATION_TECHNOLOGY_OPTIONS as MVP_SIMULATION_TECHNOLOGY_OPTIONS
} from "../src/bridges/current-simulation-options";
import { RETIRED_FIRESEED_COMBAT_TECHNOLOGY_IDS } from "../src/technologies/technology-branch-taxonomy-v3";
import { TECHNOLOGY_PATH_AUTHORITY_V1 } from "../src/technologies/technology-path-authority-v1";
import {
  TECHNOLOGY_PATH_CATALOG,
  TECHNOLOGY_RESEARCH_CATALOG
} from "../src/technologies/technology-path-catalog";

describe("Fireseed technology physical ownership", () => {
  it("makes the era owner hold all 28 raw path nodes by identity", () => {
    const rootFireseedNodes = TECHNOLOGY_PATH_AUTHORITY_V1.nodes.filter(
      ({ eraId }) => eraId === "era.fireseed"
    );

    expect(FIRESEED_TECHNOLOGY_PATH_NODES).toHaveLength(28);
    expect(rootFireseedNodes).toHaveLength(28);
    expect(
      rootFireseedNodes.every(
        (node, index) => node === FIRESEED_TECHNOLOGY_PATH_NODES[index]
      )
    ).toBe(true);
    expect(
      FIRESEED_TECHNOLOGY_PATH_NODES.map(
        ({ deterministicOrder }) => deterministicOrder
      )
    ).toEqual(Array.from({ length: 28 }, (_, index) => index));

    const rawCombatIds = FIRESEED_TECHNOLOGY_PATH_NODES
      .filter(({ branchId }) => branchId === "combat")
      .map(({ technologyId }) => technologyId);
    expect(rawCombatIds).toEqual(RETIRED_FIRESEED_COMBAT_TECHNOLOGY_IDS);
    expect(hash(FIRESEED_TECHNOLOGY_PATH_NODES)).toBe(
      "e71d789c848237cb8023c7a036ebf0c5789302dc39be259b298e41a729820448"
    );
  });

  it("owns the eight CURRENT definitions, costs, durations, and grants", () => {
    expect(FIRESEED_TECHNOLOGY_DEFINITIONS).toHaveLength(8);
    expect(FIRESEED_CURRENT_TECHNOLOGY_COSTS).toHaveLength(8);
    expect(FIRESEED_CURRENT_TECHNOLOGY_IDS).toEqual(
      FIRESEED_TECHNOLOGY_DEFINITIONS.map(({ id }) => id)
    );

    const rootDefinitions = TECHNOLOGY_RESEARCH_CATALOG.definitions.filter(
      ({ eraId, authorityTier }) =>
        eraId === "era.fireseed" &&
        authorityTier === "CURRENT-EXECUTABLE"
    );
    expect(rootDefinitions).toHaveLength(8);
    for (const [index, ownerDefinition] of
      FIRESEED_TECHNOLOGY_DEFINITIONS.entries()) {
      const rootDefinition = rootDefinitions[index];
      expect(rootDefinition?.id).toBe(ownerDefinition.id);
      expect(rootDefinition?.materialCosts).toBe(
        ownerDefinition.materialCosts
      );
      expect(rootDefinition?.grants).toBe(ownerDefinition.grants);
      expect(rootDefinition?.durationTicks).toBe(
        ownerDefinition.durationTicks
      );
      expect(fireseedCurrentTechnologyCosts(ownerDefinition.id)).toBe(
        ownerDefinition.materialCosts
      );
    }

    const construction = FIRESEED_TECHNOLOGY_DEFINITIONS.find(
      ({ id }) => id === "technology.fireseed.basic-construction"
    );
    expect(construction?.grants.buildingIds).toContain(
      "building.fireseed.scouting-outpost"
    );
    expect(construction?.grants.projectIds).toContain(
      "construction-project.headquarters.fireseed-awakening"
    );
    expect(MVP_CIVILIZATION_DEFINITION.transition.requiredTechnologyIds).toBe(
      FIRESEED_CURRENT_TECHNOLOGY_IDS
    );

    expect(hash(FIRESEED_TECHNOLOGY_DEFINITIONS)).toBe(
      "63a06b656b70f164a0ee3dca7f540434c5fae232cea844752e31db02727ca071"
    );
    expect(hash(rootDefinitions)).toBe(
      "e7c874d6351473aabf1a7d3ed5cdc931b670b2d2bec747c1ed07574b211573da"
    );
    expect(hash(FIRESEED_CURRENT_TECHNOLOGY_COSTS)).toBe(
      "eafaff8db97511c75bb74d3e0b6bf340ecae54418596d77e283ab5e5ef27479a"
    );
  });

  it("keeps the accepted Outpost-early tuple and speed-effect identity", () => {
    expect(FIRESEED_CURRENT_SPEED_EFFECTS_CATALOG_VERSION).toBe(
      "technology-path.current-executable.seven-era-taxonomy-v3-fireseed-cost-progression-speed-effects-outpost-early-v2"
    );
    expect(FIRESEED_CURRENT_SPEED_EFFECTS_V1_SHA256).toBe(
      "7950db58e25faa6ba789e8e42746d19a8b4fa1e5fce413ba41c2e47d3f362fb9"
    );
    expect(FIRESEED_TECHNOLOGY_COST_CATALOG_VERSION).toBe(
      "technology-path.current-executable.seven-era-taxonomy-v3-fireseed-cost-progression-v1"
    );
    expect(FIRESEED_TECHNOLOGY_COST_PROGRESSION_V1_SHA256).toBe(
      "085b705901d4881441574e505f51ed0360b09fd4d7618ece50ef8bdf1838376d"
    );
    expect(TECHNOLOGY_RESEARCH_CATALOG.version).toBe(
      FIRESEED_CURRENT_SPEED_EFFECTS_CATALOG_VERSION
    );
    expect(MVP_SIMULATION_TECHNOLOGY_OPTIONS.rateEffects).toBe(
      FIRESEED_CURRENT_SPEED_EFFECTS
    );
    expect(hash(FIRESEED_CURRENT_SPEED_EFFECTS)).toBe(
      "86fae4a85eb34bb085444957a0971b860d50fecf18cc4570b8617b37cf2d243f"
    );
  });

  it("preserves CURRENT, ROADMAP, HOLD, and retired publication boundaries", () => {
    const boundary = FIRESEED_ERA_TECHNOLOGIES.publicationBoundary;
    expect(FIRESEED_ERA_TECHNOLOGIES.pathNodes).toHaveLength(21);
    expect([
      boundary.currentExecutableTechnologyIds.length,
      boundary.roadmapVisibleTechnologyIds.length,
      boundary.holdTechnologyIds.length,
      boundary.runtimePublishedTechnologyIds.length,
      boundary.runtimeWithheldTechnologyIds.length,
      RETIRED_FIRESEED_COMBAT_TECHNOLOGY_IDS.length
    ]).toEqual([8, 13, 0, 8, 13, 7]);
    expect(boundary.currentExecutableTechnologyIds).toEqual(
      FIRESEED_CURRENT_TECHNOLOGY_IDS
    );
    expect(
      FIRESEED_ERA_TECHNOLOGIES.pathNodes.some(({ technologyId }) =>
        (RETIRED_FIRESEED_COMBAT_TECHNOLOGY_IDS as readonly string[])
          .includes(technologyId)
      )
    ).toBe(false);
  });

  it("keeps stable public API exports on the owner objects", () => {
    expect(publicApi.FIRESEED_CURRENT_TECHNOLOGY_COSTS).toBe(
      FIRESEED_CURRENT_TECHNOLOGY_COSTS
    );
    expect(publicApi.FIRESEED_CURRENT_TECHNOLOGY_IDS).toBe(
      FIRESEED_CURRENT_TECHNOLOGY_IDS
    );
    expect(publicApi.fireseedCurrentTechnologyCosts).toBe(
      fireseedCurrentTechnologyCosts
    );
    expect(publicApi.FIRESEED_CURRENT_SPEED_EFFECTS).toBe(
      FIRESEED_CURRENT_SPEED_EFFECTS
    );
  });

  it("keeps root technology and simulation bytes unchanged", () => {
    expect({
      technologyPath: hash(TECHNOLOGY_PATH_CATALOG),
      technologyResearch: hash(TECHNOLOGY_RESEARCH_CATALOG),
      fireseedEra: hash(FIRESEED_ERA_TECHNOLOGIES),
      currentEraCatalog: hash(CURRENT_ERA_CATALOG),
      contentCatalog: hash(CONTENT_CATALOG),
      simulationContent: hash(SIMULATION_CONTENT)
    }).toEqual({
      technologyPath: "67561095d3c612eab996ad93ff623a9a183b1b084212ca5eab45d25b2f74b56a",
      technologyResearch: "38c49aa28d499f05ae2b1e01d8cafd66584c7e4d63e214ef68aa2872efc7deed",
      fireseedEra: "cd53589f4392c57da5407428cd20d1f44fb78c1a1ca767e20782d1b5fa5e1e8b",
      currentEraCatalog: "d0f70eb99ea44da45d88a200feeeffab3d811416471da7111f9cd29c34406d16",
      contentCatalog: "4e1766188a94588cbba442a64ddbcc1b69b75f52c937258efff7d024d7077c07",
      simulationContent: "c97d479ae0f2d417d5f854bbd218bb27555f71fd3eb4a271355f3f94cb407bc6"
    });
  });

  it("leaves roots as composers without Fireseed factories or back-references", () => {
    const authoritySource = source(
      "../src/technologies/technology-path-authority-v1.ts"
    );
    const catalogSource = source(
      "../src/technologies/technology-path-catalog.ts"
    );
    const rawOwnerSource = source(
      "../src/eras/fireseed/technology-path-authority.ts"
    );
    const executableOwnerSource = source(
      "../src/eras/fireseed/technology-current-executable.ts"
    );

    expect(authoritySource).toContain(
      'from "../eras/fireseed/technology-path-authority"'
    );
    expect(authoritySource).toContain("...FIRESEED_TECHNOLOGY_PATH_NODES");
    expect(authoritySource).not.toContain(
      '"technologyId": "technology.fireseed.'
    );
    expect(catalogSource).toContain(
      'from "../eras/fireseed/technology-current-executable"'
    );
    expect(catalogSource).toContain("...FIRESEED_TECHNOLOGY_DEFINITIONS");
    expect(catalogSource).not.toContain("fireseedCurrentExecutableDefinitions");
    expect(catalogSource).not.toContain(
      'from "./fireseed-technology-cost-progression-v1"'
    );
    expect(catalogSource).not.toContain(
      'from "./fireseed-current-speed-effects-v1"'
    );
    expect(rawOwnerSource).not.toContain("technology-path-authority-v1");
    expect(executableOwnerSource).not.toContain("technology-path-catalog");
    expect(executableOwnerSource).not.toContain(
      "fireseed-technology-cost-progression-v1"
    );
    expect(executableOwnerSource).not.toContain(
      "fireseed-current-speed-effects-v1"
    );
  });
});

function source(path: string): string {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

function hash(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}
