import {
  validateSimulationContent
} from "@fluxloom/sim";
import { describe, expect, it } from "vitest";
import * as PUBLIC_CONTENT from "../src";
import { CONTENT_CATALOG, SIMULATION_CONTENT } from "../src";
import { projectSimulationContent } from "../src/simulation-content-projection";
import {
  INACTIVE_PRECISION_SPLITTER_DEFINITIONS
} from "../src/target/precision-splitter-candidate";
import {
  validateInactivePrecisionSplitterCandidate
} from "../src/validation/precision-splitter-candidate-validation";

const EXPECTED_GROUP_IDS = [
  "build-group.facilities.lighting",
  "build-group.gathering.general",
  "build-group.gathering.forestry",
  "build-group.gathering.surface-mining",
  "build-group.logistics.transport",
  "build-group.logistics.distribution",
  "build-group.logistics.storage",
  "build-group.production.conversion",
  "build-group.production.assembly",
  "build-group.facilities.region",
  "build-group.facilities.recycling"
];

describe("precision splitter S1 content foundation", () => {
  it("projects a finite behavior for every current runtime kind", () => {
    expect(
      SIMULATION_CONTENT.buildings.map((building) => [
        building.id,
        building.runtimeKind,
        building.behavior
      ])
    ).toEqual([
      [
        "building.belt",
        "belt",
        "transport.single-lane"
      ],
      [
        "building.extractor",
        "extractor",
        "extract.resource"
      ],
      [
        "building.logistics.three-phase-splitter",
        "splitter",
        "transport.round-robin-splitter-v1"
      ],
      [
        "building.logistics.four-phase-splitter",
        "splitter-four-phase",
        "transport.dual-input-four-phase-splitter-v1"
      ],
      [
        "building.fireseed.extractor-river-clay",
        "extractor",
        "extract.resource"
      ],
      [
        "building.fireseed.extractor-flint",
        "extractor",
        "extract.resource"
      ],
      [
        "building.fireseed.extractor-moss-gel",
        "extractor",
        "extract.resource"
      ],
      [
        "building.fireseed.extractor-salt-crystal",
        "extractor",
        "extract.resource"
      ],
      [
        "building.extractor.forestry",
        "extractor",
        "extract.resource"
      ],
      [
        "building.processor.material-converter",
        "tuner",
        "process.recipe"
      ],
      [
        "building.fireseed.torch",
        "passive",
        "passive.presentation"
      ],
      [
        "building.fireseed.campfire",
        "passive",
        "passive.presentation"
      ],
      ["building.hub", "hub", "deliver.all"]
    ]);
    expect(() =>
      validateSimulationContent(SIMULATION_CONTENT)
    ).not.toThrow();
  });

  it("declares four categories, eleven functional groups, and one entry per current placeable", () => {
    expect(
      CONTENT_CATALOG.buildCatalogCategories.map(
        (category) => category.id
      )
    ).toEqual([
      "build-category.gathering",
      "build-category.logistics",
      "build-category.production",
      "build-category.facilities"
    ]);
    expect(
      CONTENT_CATALOG.buildCatalogGroups.map((group) => group.id)
    ).toEqual(EXPECTED_GROUP_IDS);

    const placeableIds = CONTENT_CATALOG.buildings
      .filter((building) => building.placeable)
      .map((building) => building.id)
      .sort();
    const entryIds = CONTENT_CATALOG.buildCatalogEntries
      .map((entry) => entry.buildingId)
      .sort();
    expect(entryIds).toEqual(placeableIds);
    expect(new Set(entryIds).size).toBe(entryIds.length);
    expect(entryIds).not.toContain("building.hub");

    for (const category of CONTENT_CATALOG.buildCatalogCategories) {
      const orders = CONTENT_CATALOG.buildCatalogGroups
        .filter((group) => group.categoryId === category.id)
        .map((group) => group.order);
      expect(orders).toEqual([...orders].sort((a, b) => a - b));
      expect(new Set(orders).size).toBe(orders.length);
    }
  });

  it("keeps the validated splitter rich candidate inactive and private", () => {
    expect(() =>
      validateInactivePrecisionSplitterCandidate(CONTENT_CATALOG)
    ).not.toThrow();
    const definitions =
      INACTIVE_PRECISION_SPLITTER_DEFINITIONS;
    expect(definitions.building).toMatchObject({
      id: "building.test.precision-splitter",
      runtimeKind: "splitter",
      behavior: "transport.round-robin-splitter-v1",
      footprint: [{ right: 0, back: 0 }],
      unlockId: "unlock.precision-routing",
      assetSetId:
        "asset.building.test.precision-splitter",
      stats: { progressPerTick: 145 }
    });
    expect(definitions.catalogEntry).toEqual({
      buildingId: "building.test.precision-splitter",
      groupId: "build-group.logistics.distribution",
      order: 30,
      revealPolicy: "preview"
    });
    expect(definitions.technologyId).toBe(
      "tech.precision-routing"
    );
    expect(definitions.assetPlan).toEqual({
      id: "asset.building.test.precision-splitter",
      directions: ["north", "east", "south", "west"],
      states: [
        "placement-valid",
        "placement-invalid",
        "waiting-input",
        "moving",
        "next-left",
        "next-right",
        "left-degraded",
        "right-degraded",
        "both-disconnected",
        "output-blocked",
        "wrong-input",
        "selected",
        "demolish-preview"
      ]
    });
    expect(CONTENT_CATALOG.buildings).not.toContainEqual(
      definitions.building
    );
    expect(
      CONTENT_CATALOG.unlocks.flatMap(
        (unlock) => unlock.grantedContentIds
      )
    ).not.toContain(definitions.building.id);
    expect(
      Object.keys(PUBLIC_CONTENT).filter((key) =>
        key.includes("PRECISION_SPLITTER")
      )
    ).toEqual([]);
  });

  it("allows the validated candidate in an injected headless S2 runtime without activating production content", () => {
    const definitions =
      INACTIVE_PRECISION_SPLITTER_DEFINITIONS;
    const projected = projectSimulationContent(
      {
        ...CONTENT_CATALOG,
        buildings: [
          ...CONTENT_CATALOG.buildings,
          definitions.building
        ],
        buildCatalogEntries: [
          ...CONTENT_CATALOG.buildCatalogEntries,
          definitions.catalogEntry
        ],
        unlocks: CONTENT_CATALOG.unlocks.map((unlock) =>
          unlock.id === definitions.building.unlockId
            ? {
                ...unlock,
                grantedContentIds: [
                  ...unlock.grantedContentIds,
                  definitions.building.id
                ]
              }
            : unlock
        ),
        assetIds: [
          ...CONTENT_CATALOG.assetIds,
          ...(definitions.building.assetSetId
            ? [definitions.building.assetSetId]
            : [])
        ]
      },
      "materials.1.3.0"
    );

    expect(() =>
      validateSimulationContent(projected)
    ).not.toThrow();
    expect(
      SIMULATION_CONTENT.buildings.map(({ id }) => id)
    ).not.toContain(definitions.building.id);
  });
});
