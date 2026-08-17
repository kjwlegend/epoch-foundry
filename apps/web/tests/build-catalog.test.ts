import { CONTENT_CATALOG, SIMULATION_CONTENT } from "@fluxloom/content";
import {
  Simulation,
  type BuildingDefinitionId
} from "@fluxloom/sim";
import { describe, expect, it } from "vitest";
import {
  buildingCardFunctionFor,
  buildingCardGlyphFor,
  buildingCards,
  buildingShortcut
} from "../src/application/controllers/build-catalog";

describe("building catalog projection", () => {
  it("projects placeable production definitions in catalog order", () => {
    const snapshot = new Simulation(
      undefined,
      SIMULATION_CONTENT
    ).summarySnapshot();
    const cards = buildingCards(snapshot);

    expect(cards.map(({ buildingId }) => buildingId)).toEqual(
      CONTENT_CATALOG.buildings
        .filter(
          ({ id, placeable }) => placeable &&
            CONTENT_CATALOG.buildCatalogEntries.some(
              ({ buildingId }) => buildingId === id
            )
        )
        .map(({ id }) => id)
    );

    expect(
      cards.slice(0, 31).map(
        ({ buildingId, runtimeKind, hotkey, locked }) => ({
          buildingId,
          runtimeKind,
          hotkey,
          locked
        })
      )
    ).toEqual([
      {
        buildingId: "building.belt",
        runtimeKind: "belt",
        hotkey: "1",
        locked: false
      },
      {
        buildingId: "building.extractor",
        runtimeKind: "extractor",
        hotkey: "2",
        locked: false
      },
      {
        buildingId: "building.logistics.three-phase-splitter",
        runtimeKind: "splitter",
        hotkey: null,
        locked: true
      },
      {
        buildingId: "building.logistics.four-phase-splitter",
        runtimeKind: "splitter-four-phase",
        hotkey: null,
        locked: true
      },
      {
        buildingId: "building.fireseed.extractor-river-clay",
        runtimeKind: "extractor",
        hotkey: null,
        locked: true
      },
      {
        buildingId: "building.fireseed.extractor-flint",
        runtimeKind: "extractor",
        hotkey: null,
        locked: true
      },
      {
        buildingId: "building.fireseed.extractor-moss-gel",
        runtimeKind: "extractor",
        hotkey: null,
        locked: true
      },
      {
        buildingId: "building.fireseed.extractor-salt-crystal",
        runtimeKind: "extractor",
        hotkey: null,
        locked: true
      },
      {
        buildingId: "building.extractor.forestry",
        runtimeKind: "extractor",
        hotkey: "3",
        locked: true
      },
      {
        buildingId: "building.processor.material-converter",
        runtimeKind: "tuner",
        hotkey: null,
        locked: false
      },
      {
        buildingId: "building.fireseed.torch",
        runtimeKind: "passive",
        hotkey: null,
        locked: true
      },
      {
        buildingId: "building.fireseed.campfire",
        runtimeKind: "passive",
        hotkey: null,
        locked: true
      },
      {
        buildingId: "building.fireseed.scouting-outpost",
        runtimeKind: "passive",
        hotkey: null,
        locked: true
      },
      {
        buildingId: "building.fireseed.palisade-fence",
        runtimeKind: "passive",
        hotkey: null,
        locked: true
      },
      {
        buildingId: "building.extractor.surface-mine",
        runtimeKind: "extractor",
        hotkey: null,
        locked: true
      },
      {
        buildingId: "building.frontier.frontier-quarry",
        runtimeKind: "extractor",
        hotkey: null,
        locked: true
      },
      {
        buildingId: "building.frontier.ore-smelter",
        runtimeKind: "tuner",
        hotkey: null,
        locked: true
      },
      {
        buildingId: "building.frontier.lime-kiln",
        runtimeKind: "tuner",
        hotkey: null,
        locked: true
      },
      {
        buildingId: "building.frontier.glassworks",
        runtimeKind: "tuner",
        hotkey: null,
        locked: true
      },
      {
        buildingId: "building.frontier.fiber-loom",
        runtimeKind: "tuner",
        hotkey: null,
        locked: true
      },
      {
        buildingId: "building.frontier.frame-assembler",
        runtimeKind: "tuner",
        hotkey: null,
        locked: true
      },
      {
        buildingId: "building.frontier.mechanical-workshop",
        runtimeKind: "tuner",
        hotkey: null,
        locked: true
      },
      {
        buildingId: "building.frontier.precision-bench",
        runtimeKind: "tuner",
        hotkey: null,
        locked: true
      },
      {
        buildingId: "building.frontier.frontier-laboratory",
        runtimeKind: "tuner",
        hotkey: null,
        locked: true
      },
      {
        buildingId: "building.frontier.roadworks-yard",
        runtimeKind: "tuner",
        hotkey: null,
        locked: true
      },
      {
        buildingId: "building.frontier.frontier-civic-hall",
        runtimeKind: "passive",
        hotkey: null,
        locked: true
      },
      {
        buildingId: "building.frontier.extractor-quartz-sand",
        runtimeKind: "extractor",
        hotkey: null,
        locked: true
      },
      {
        buildingId: "building.frontier.extractor-sulfur-clay",
        runtimeKind: "extractor",
        hotkey: null,
        locked: true
      },
      {
        buildingId: "building.frontier.extractor-hardwood",
        runtimeKind: "extractor",
        hotkey: null,
        locked: true
      },
      {
        buildingId: "building.frontier.extractor-mineral-fiber",
        runtimeKind: "extractor",
        hotkey: null,
        locked: true
      },
      {
        buildingId: "building.frontier.enclosed-lantern",
        runtimeKind: "passive",
        hotkey: null,
        locked: true
      }
    ]);
  });

  it("resolves numeric shortcuts to stable building IDs", () => {
    expect(buildingShortcut(0)).toEqual({
      type: "building",
      buildingId: "building.belt"
    });
    expect(buildingShortcut(1)).toEqual({
      type: "building",
      buildingId: "building.extractor"
    });
    expect(buildingShortcut(2)).toEqual({
      type: "building",
      buildingId: "building.extractor.forestry"
    });
    expect(buildingShortcut(3)).toBeNull();
    expect(buildingShortcut(4)).toBeNull();
    expect(buildingShortcut(5)).toBeNull();
  });

  it("keeps exact early-era silhouettes and uses published identity for later extractors", () => {
    const snapshot = new Simulation(
      undefined,
      SIMULATION_CONTENT
    ).summarySnapshot();
    const allExtractors = buildingCards(snapshot)
      .filter((card) => card.runtimeKind === "extractor")
      .map(
        ({
          buildingId,
          glyph,
          function: functionId,
          footprintLabel,
          unlockObjectiveKey
        }) => ({
          buildingId,
          glyph,
          function: functionId,
          footprintLabel,
          unlockObjectiveKey
        })
      );
    const extractors = allExtractors.slice(0, 12);

    expect(extractors).toEqual([
      {
        buildingId: "building.extractor",
        glyph: "extractor-basic",
        function: "universal-extraction",
        footprintLabel: "1×1",
        unlockObjectiveKey: null
      },
      {
        buildingId: "building.fireseed.extractor-river-clay",
        glyph: "extractor-river-clay",
        function: "river-clay-sampling",
        footprintLabel: "1×1",
        unlockObjectiveKey: null
      },
      {
        buildingId: "building.fireseed.extractor-flint",
        glyph: "extractor-flint",
        function: "flint-quarrying",
        footprintLabel: "1×2",
        unlockObjectiveKey: null
      },
      {
        buildingId: "building.fireseed.extractor-moss-gel",
        glyph: "extractor-moss-gel",
        function: "moss-gel-extraction",
        footprintLabel: "1×2",
        unlockObjectiveKey: null
      },
      {
        buildingId: "building.fireseed.extractor-salt-crystal",
        glyph: "extractor-salt-crystal",
        function: "salt-crystal-extraction",
        footprintLabel: "2×2",
        unlockObjectiveKey: null
      },
      {
        buildingId: "building.extractor.forestry",
        glyph: "extractor-forestry",
        function: "renewable-wood",
        footprintLabel: "2×2",
        unlockObjectiveKey: null
      },
      {
        buildingId: "building.extractor.surface-mine",
        glyph: "extractor-surface-mine",
        function: "surface-iron-extraction",
        footprintLabel: "1×2",
        unlockObjectiveKey: null
      },
      {
        buildingId: "building.frontier.frontier-quarry",
        glyph: "frontier-quarry",
        function: "limestone-quarrying",
        footprintLabel: "2×2",
        unlockObjectiveKey: null
      },
      {
        buildingId: "building.frontier.extractor-quartz-sand",
        glyph: "extractor-quartz-sand",
        function: "quartz-sand-extraction",
        footprintLabel: "1×1",
        unlockObjectiveKey: null
      },
      {
        buildingId: "building.frontier.extractor-sulfur-clay",
        glyph: "extractor-sulfur-clay",
        function: "sulfur-clay-extraction",
        footprintLabel: "1×2",
        unlockObjectiveKey: null
      },
      {
        buildingId: "building.frontier.extractor-hardwood",
        glyph: "extractor-hardwood",
        function: "hardwood-extraction",
        footprintLabel: "1×2",
        unlockObjectiveKey: null
      },
      {
        buildingId: "building.frontier.extractor-mineral-fiber",
        glyph: "extractor-mineral-fiber",
        function: "mineral-fiber-extraction",
        footprintLabel: "2×2",
        unlockObjectiveKey: null
      }
    ]);
    expect(new Set(extractors.map(({ glyph }) => glyph)).size).toBe(
      extractors.length
    );
    for (const extractor of allExtractors.slice(12)) {
      expect(extractor).toMatchObject({
        glyph: "published-identity",
        function: "catalog-defined"
      });
      expect(
        CONTENT_CATALOG.buildings.find(
          ({ id }) => id === extractor.buildingId
        )?.assetSetId
      ).toMatch(/^asset\.building\./);
    }
  });

  it("fails closed when a new building lacks card semantics", () => {
    const unknown =
      "building.unmapped" as BuildingDefinitionId;
    expect(() => buildingCardGlyphFor(unknown)).toThrow(
      "Missing building-card glyph for building.unmapped"
    );
    expect(() => buildingCardFunctionFor(unknown)).toThrow(
      "Missing building-card function for building.unmapped"
    );
  });
});
