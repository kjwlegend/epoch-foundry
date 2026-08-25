import { describe, expect, it } from "vitest";
import {
  compileSimulationContent,
  validateSimulationContent
} from "@fluxloom/sim";
import {
  CONTENT_CATALOG,
  FIVE_RESOURCE_NODES,
  SIMULATION_CONTENT,
  validateContentCatalog
} from "../src";

const EXTRACTOR_IDS = [
  "building.extractor",
  "building.fireseed.extractor-river-clay",
  "building.fireseed.extractor-flint",
  "building.fireseed.extractor-moss-gel",
  "building.fireseed.extractor-salt-crystal",
  "building.extractor.forestry"
] as const;

describe("active Fireseed extraction content within the Frontier catalog", () => {
  it("publishes one current finite catalog and projected ruleset", () => {
    expect(() => validateContentCatalog(CONTENT_CATALOG)).not.toThrow();
    expect(() => validateSimulationContent(SIMULATION_CONTENT)).not.toThrow();
    expect(CONTENT_CATALOG.contentVersion).toBe(
      "materials.8.4.0-fireseed-frontier-steam-electric-automation-planetary-starseed-headquarters-awakening"
    );
    expect(SIMULATION_CONTENT.contentVersion).toBe(
      "materials.8.4.0-fireseed-frontier-steam-electric-automation-planetary-starseed-headquarters-awakening"
    );
    expect(SIMULATION_CONTENT.resourceNodes).toHaveLength(42);
    expect(compileSimulationContent(SIMULATION_CONTENT)
      .buildingDefinitionById.has("building.extractor.surface-mine"))
      .toBe(true);
  });

  it("defines the exact current extractor footprints and technology gates", () => {
    expect(EXTRACTOR_IDS.map((id) => {
      const building = CONTENT_CATALOG.buildings.find(
        (candidate) => candidate.id === id
      );
      if (!building) throw new Error(`Missing ${id}`);
      return [
        building.id,
        building.footprint.length,
        building.extractionCoverage?.sourceCells,
        building.unlockTechnologyId ?? null
      ];
    })).toEqual([
      ["building.extractor", 1, "anchor", null],
      ["building.fireseed.extractor-river-clay", 1, "anchor",
        "technology.fireseed.gather.02-hand-sampling"],
      ["building.fireseed.extractor-flint", 2, "footprint",
        "technology.fireseed.gather.03-forestry"],
      ["building.fireseed.extractor-moss-gel", 2, "footprint",
        "technology.fireseed.gather.04-shallow-extraction"],
      ["building.fireseed.extractor-salt-crystal", 4, "footprint",
        "technology.fireseed.gather.05-resource-marking"],
      ["building.extractor.forestry", 4, "footprint",
        "technology.fireseed.gather.04-shallow-extraction"]
    ]);
  });

  it("binds specialized extractors to their exact published asset sets", () => {
    expect(EXTRACTOR_IDS.slice(1, 5).map((id) => {
      const building = CONTENT_CATALOG.buildings.find(
        (candidate) => candidate.id === id
      );
      if (!building) throw new Error(`Missing ${id}`);
      return [building.id, building.assetSetId];
    })).toEqual([
      ["building.fireseed.extractor-river-clay",
        "asset.building.fireseed.extractor-river-clay"],
      ["building.fireseed.extractor-flint",
        "asset.building.fireseed.extractor-flint"],
      ["building.fireseed.extractor-moss-gel",
        "asset.building.fireseed.extractor-moss-gel"],
      ["building.fireseed.extractor-salt-crystal",
        "asset.building.fireseed.extractor-salt-crystal"]
    ]);
  });

  it("binds each resource to an explicit profile without generic ore inference", () => {
    expect(FIVE_RESOURCE_NODES.flatMap((node) =>
      node.extractionProfiles.map((profile) => [
        node.id,
        profile.buildingId,
        profile.intervalTicks,
        profile.outputAmount
      ])
    )).toEqual([
      ["resource-node.forest", "building.extractor", 80, 2],
      ["resource-node.forest", "building.extractor.forestry", 60, 3],
      ["resource-node.fireseed.fiber-grass", "building.extractor", 80, 2],
      ["resource-node.fireseed.river-clay",
        "building.fireseed.extractor-river-clay", 60, 1],
      ["resource-node.fireseed.flint",
        "building.fireseed.extractor-flint", 70, 1],
      ["resource-node.fireseed.moss-gel",
        "building.fireseed.extractor-moss-gel", 100, 2],
      ["resource-node.fireseed.salt-crystal",
        "building.fireseed.extractor-salt-crystal", 120, 1]
    ]);
  });
});
