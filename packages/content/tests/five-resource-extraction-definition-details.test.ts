import { describe, expect, it } from "vitest";
import {
  resolveBuildingFootprint,
  resolveBuildingOutputTarget
} from "@fluxloom/sim";
import {
  CONTENT_CATALOG,
  FIVE_RESOURCE_EXTRACTION_MESSAGES,
  SIMULATION_CONTENT
} from "../src";

describe("Fireseed extraction definition details", () => {
  it("rotates the 1x2 flint footprint and front output deterministically", () => {
    const extractor = SIMULATION_CONTENT.buildings.find(
      ({ id }) => id === "building.fireseed.extractor-flint"
    );
    if (!extractor) throw new Error("Missing flint extractor");
    const anchor = { x: -1, y: 8 };
    expect(([0, 1, 2, 3] as const).map((direction) => ({
      footprint: resolveBuildingFootprint(extractor, anchor, direction),
      output: resolveBuildingOutputTarget(extractor, anchor, direction)
    }))).toEqual([
      {
        footprint: [{ x: -1, y: 8 }, { x: -1, y: 9 }],
        output: { x: -1, y: 7 }
      },
      {
        footprint: [{ x: -1, y: 8 }, { x: -2, y: 8 }],
        output: { x: 0, y: 8 }
      },
      {
        footprint: [{ x: -1, y: 8 }, { x: -1, y: 7 }],
        output: { x: -1, y: 9 }
      },
      {
        footprint: [{ x: -1, y: 8 }, { x: 0, y: 8 }],
        output: { x: -2, y: 8 }
      }
    ]);
  });

  it("registers exact published resource assets and bilingual keys", () => {
    const requiredAssets = [
      "asset.world.resource-node.fireseed.fiber-grass",
      "asset.world.resource-node.fireseed.fiber-grass.contact-shadow",
      "asset.world.resource-node.fireseed.fiber-grass.compact-icon",
      "asset.world.resource-node.fireseed.river-clay",
      "asset.world.resource-node.fireseed.river-clay.contact-shadow",
      "asset.world.resource-node.fireseed.river-clay.compact-icon",
      "asset.world.resource-node.fireseed.flint",
      "asset.world.resource-node.fireseed.flint.contact-shadow",
      "asset.world.resource-node.fireseed.flint.compact-icon",
      "asset.world.resource-node.fireseed.moss-gel",
      "asset.world.resource-node.fireseed.moss-gel.contact-shadow",
      "asset.world.resource-node.fireseed.moss-gel.compact-icon",
      "asset.world.resource-node.fireseed.salt-crystal",
      "asset.world.resource-node.fireseed.salt-crystal.contact-shadow",
      "asset.world.resource-node.fireseed.salt-crystal.compact-icon",
      "asset.item.fireseed.fiber-grass.icon",
      "asset.item.fireseed.fiber-grass.world",
      "asset.item.fireseed.river-clay.icon",
      "asset.item.fireseed.river-clay.world",
      "asset.item.fireseed.flint.icon",
      "asset.item.fireseed.flint.world",
      "asset.item.fireseed.moss-gel.icon",
      "asset.item.fireseed.moss-gel.world",
      "asset.item.fireseed.salt-crystal.icon",
      "asset.item.fireseed.salt-crystal.world",
      "asset.building.fireseed.torch",
      "asset.building.fireseed.campfire"
    ];
    expect(requiredAssets.filter((assetId) =>
      !CONTENT_CATALOG.assetIds.includes(assetId as never)
    )).toEqual([]);

    const keys = CONTENT_CATALOG.buildings
      .filter(({ id }) =>
        id === "building.extractor.forestry" ||
        id.startsWith("building.fireseed.extractor-")
      )
      .flatMap(({ nameKey, descriptionKey }) => [nameKey, descriptionKey]);
    for (const messages of Object.values(FIVE_RESOURCE_EXTRACTION_MESSAGES)) {
      expect(keys.filter((key) => !Object.hasOwn(messages, key))).toEqual([]);
    }
  });
});
