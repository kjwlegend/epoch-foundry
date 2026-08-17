import {
  CONTENT_CATALOG,
  SIMULATION_CONTENT,
  TECHNOLOGY_PATH_CATALOG,
  TECHNOLOGY_RESEARCH_CATALOG,
  type ContentCatalog
} from "@fluxloom/content";
import {
  Simulation,
  type BuildingDefinitionId
} from "@fluxloom/sim";
import { describe, expect, it } from "vitest";
import {
  BUILD_CATALOG_SHORTCUTS
} from "../src/application/controllers/build-catalog-shortcuts";
import {
  buildableEntriesInCategory,
  projectBuildCatalog,
  resolveBuildCatalogShortcut
} from "../src/application/controllers/build-catalog-projection";
import type {
  RuntimeHeadquartersStockpileView
} from "../src/application/stockpile/headquarters-stockpile-view";

describe("two-level build catalog projection", () => {
  it("shows only Fireseed groups while keeping technology-locked Fireseed cards visible", () => {
    const projection = productionProjection();
    const groups = projection.categories.flatMap(
      (category) => category.groups
    );

    expect(
      projection.categories.map((category) => category.id)
    ).toEqual([
      "build-category.gathering",
      "build-category.logistics",
      "build-category.production",
      "build-category.facilities",
      "build-category.combat"
    ]);
    expect(
      new Set(groups.map((group) => group.id))
    ).toEqual(
      new Set([
      "build-group.gathering.general",
      "build-group.gathering.forestry",
      "build-group.logistics.transport",
      "build-group.logistics.distribution",
      "build-group.production.conversion",
      "build-group.facilities.lighting",
      "build-group.combat.perimeter"
    ]));

    const distribution = findGroup(
      projection,
      "build-group.logistics.distribution"
    );
    expect(distribution).toMatchObject({
      empty: false,
      entries: [
        { buildingId: "building.logistics.three-phase-splitter" },
        { buildingId: "building.logistics.four-phase-splitter" }
      ]
    });
    expect(flattenEntries(projection)).toHaveLength(14);
    expect(flattenEntries(projection)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          buildingId: "building.fireseed.extractor-river-clay",
          availability: "locked",
          selectable: false
        })
      ])
    );
    expect(
      flattenEntries(projection).some(({ buildingId }) =>
        buildingId.startsWith("building.frontier.") ||
        buildingId.startsWith("building.steam.")
      )
    ).toBe(false);
  });

  it("adds the active era cumulatively without exposing later eras", () => {
    const frontier = productionProjection("era.frontier");
    const frontierIds = flattenEntries(frontier).map(
      ({ buildingId }) => buildingId
    );
    expect(frontierIds).toHaveLength(31);
    expect(frontierIds).toContain("building.fireseed.campfire");
    expect(frontierIds).toContain("building.frontier.ore-smelter");
    expect(frontierIds.some((id) => id.startsWith("building.steam.")))
      .toBe(false);

    const starseed = productionProjection("era.starseed");
    expect(flattenEntries(starseed)).toHaveLength(
      CONTENT_CATALOG.buildCatalogEntries.length
    );
  });

  it("stable-sorts equal order values by declaration order without changing explicit shortcuts", () => {
    const catalog: ContentCatalog = {
      ...CONTENT_CATALOG,
      buildCatalogCategories:
        CONTENT_CATALOG.buildCatalogCategories
          .map((category) =>
            category.id === "build-category.gathering" ||
            category.id === "build-category.logistics"
              ? { ...category, order: 10 }
              : category
          )
          .toReversed(),
      buildCatalogGroups: [
        {
          ...catalogGroup("build-group.logistics.distribution"),
          order: 10
        },
        {
          ...catalogGroup("build-group.logistics.transport"),
          order: 10
        },
        ...CONTENT_CATALOG.buildCatalogGroups.filter(
          (group) =>
            group.id !==
              "build-group.logistics.distribution" &&
            group.id !== "build-group.logistics.transport"
        )
      ],
      buildCatalogEntries: [
        {
          ...catalogEntry("building.extractor"),
          groupId: "build-group.logistics.distribution",
          order: 10
        },
        {
          ...catalogEntry("building.belt"),
          groupId: "build-group.logistics.distribution",
          order: 10
        },
        ...CONTENT_CATALOG.buildCatalogEntries.filter(
          (entry) =>
            entry.buildingId !== "building.extractor" &&
            entry.buildingId !== "building.belt"
        )
      ]
    };
    const projection = projectBuildCatalog({
      ...eraScope(),
      catalog,
      unlockedContentIds: [
        "building.belt",
        "building.extractor"
      ]
    });

    expect(
      projection.categories.slice(0, 2).map(({ id }) => id)
    ).toEqual([
      "build-category.logistics",
      "build-category.gathering"
    ]);
    const logistics = projection.categories[0];
    expect(logistics?.groups.map(({ id }) => id)).toEqual([
      "build-group.logistics.distribution"
    ]);
    const distribution = logistics?.groups[0];
    expect(
      distribution?.entries.map(
        ({ buildingId, hotkey }) => ({
          buildingId,
          hotkey
        })
      )
    ).toEqual([
      {
        buildingId: "building.extractor",
        hotkey: "2"
      },
      {
        buildingId: "building.belt",
        hotkey: "1"
      },
      {
        buildingId: "building.logistics.three-phase-splitter",
        hotkey: null
      },
      {
        buildingId: "building.logistics.four-phase-splitter",
        hotkey: null
      }
    ]);
    expect(
      resolveBuildCatalogShortcut(projection, "1")?.buildingId
    ).toBe("building.belt");
    expect(
      resolveBuildCatalogShortcut(projection, "2")?.buildingId
    ).toBe("building.extractor");
  });

  it("projects exact Content cost against authoritative available stock and bootstrap tokens", () => {
    const projection = projectBuildCatalog({
      ...eraScope(),
      catalog: CONTENT_CATALOG,
      unlockedContentIds: ["building.belt"],
      headquartersStockpile: stockpile()
    });
    const belt = flattenEntries(projection).find(
      (entry) => entry.buildingId === "building.belt"
    );

    expect(belt?.funding).toMatchObject({
      status: "bootstrap",
      payable: true,
      chargedThisPlacement: false,
      bootstrapRemaining: 8,
      lines: [{
        itemId: "item.wood",
        required: 1,
        onHand: { status: "available", value: 0 },
        available: { status: "available", value: 0 },
        reserved: { status: "available", value: 0 },
        shortage: { status: "available", value: 1 }
      }]
    });
  });

  it("omits hidden entries, exposes preview facts without selection, and keeps domain unlock authoritative", () => {
    const catalog: ContentCatalog = {
      ...CONTENT_CATALOG,
      buildCatalogEntries:
        CONTENT_CATALOG.buildCatalogEntries.map((entry) => {
          if (entry.buildingId === "building.extractor") {
            return { ...entry, revealPolicy: "hidden" };
          }
          if (
            entry.buildingId ===
            "building.extractor.forestry"
          ) {
            return { ...entry, revealPolicy: "preview" };
          }
          return entry;
        })
    };
    const projection = projectBuildCatalog({
      ...eraScope(),
      catalog,
      unlockedContentIds: [
        "building.belt",
        "building.extractor",
        "building.extractor.forestry"
      ],
      shortcuts: [
        ...BUILD_CATALOG_SHORTCUTS,
        {
          key: "8",
          buildingId: "building.fireseed.extractor-river-clay"
        }
      ]
    });

    expect(
      flattenEntries(projection).map(
        (entry) => entry.buildingId
      )
    ).not.toContain("building.extractor");
    expect(findGroup(projection, "build-group.gathering.general").entries)
      .toEqual(expect.arrayContaining([
        expect.objectContaining({
          buildingId: "building.fireseed.extractor-river-clay",
          availability: "locked",
          selectable: false,
          visualStatus: "ready"
        })
      ]));

    const preview = flattenEntries(projection).find(
      (entry) =>
        entry.buildingId ===
        "building.extractor.forestry"
    );
    expect(preview).toMatchObject({
      revealPolicy: "preview",
      availability: "preview",
      domainUnlocked: true,
      selectable: false,
      hotkey: "3",
      nameKey: "content.building.extractor.forestry.name",
      runtimeKind: "extractor",
      unlockSource: null
    });
    expect(preview?.ports.length).toBeGreaterThan(0);
    expect(
      resolveBuildCatalogShortcut(projection, "3")
    ).toBeNull();

    const locked = flattenEntries(projection).find(
      (entry) =>
        entry.buildingId ===
        "building.fireseed.extractor-river-clay"
    );
    expect(locked).toMatchObject({
      revealPolicy: "visible",
      availability: "locked",
      domainUnlocked: false,
      selectable: false,
      hotkey: "8"
    });
    expect(
      resolveBuildCatalogShortcut(projection, "8")
    ).toBeNull();
  });

  it("flattens a category to current buildable entries for ordinary V5 play", () => {
    const projection = projectBuildCatalog({
      ...eraScope(),
      catalog: CONTENT_CATALOG,
      unlockedContentIds: ["building.belt", "building.extractor"]
    });
    const gathering = projection.categories.find(
      (category) => category.id === "build-category.gathering"
    );
    expect(gathering).toBeDefined();
    expect(buildableEntriesInCategory(gathering!)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          buildingId: "building.extractor",
          selectable: true
        })
      ])
    );
    expect(
      buildableEntriesInCategory(gathering!).some(
        (entry) => entry.buildingId === "building.extractor.forestry"
      )
    ).toBe(false);
  });

  it("never publishes the HOLD settlement depot as a buildable entry", () => {
    const projection = projectBuildCatalog({
      ...eraScope("era.starseed"),
      catalog: CONTENT_CATALOG,
      unlockedContentIds: CONTENT_CATALOG.buildings.map(
        ({ id }) => id
      )
    });

    expect(
      CONTENT_CATALOG.buildCatalogEntries.some(
        ({ buildingId }) =>
          buildingId === "building.frontier.settlement-depot"
      )
    ).toBe(false);
    expect(
      flattenEntries(projection).some(
        ({ buildingId }) =>
          buildingId === "building.frontier.settlement-depot"
      )
    ).toBe(false);
  });

  it("fails with a diagnostic error when rendered content lacks a placeable building", () => {
    const catalog: ContentCatalog = {
      ...CONTENT_CATALOG,
      buildings: CONTENT_CATALOG.buildings.filter(
        (building) => building.id !== "building.belt"
      )
    };

    expect(() =>
      projectBuildCatalog({
        ...eraScope(),
        catalog,
        unlockedContentIds: []
      })
    ).toThrow(
      "Cannot project build catalog entry building.belt: missing placeable building definition"
    );
  });
});

function productionProjection(
  activeEraId: `era.${string}` = "era.fireseed"
) {
  const snapshot = new Simulation(
    undefined,
    SIMULATION_CONTENT
  ).summarySnapshot();
  return projectBuildCatalog({
    ...eraScope(activeEraId),
    catalog: CONTENT_CATALOG,
    unlockedContentIds:
      snapshot.progression.unlockedContentIds
  });
}

function eraScope(activeEraId: `era.${string}` = "era.fireseed") {
  return {
    activeEraId,
    eraOrder: TECHNOLOGY_PATH_CATALOG.deterministicOrder.era,
    technologyDefinitions: TECHNOLOGY_RESEARCH_CATALOG.definitions
  };
}

function catalogGroup(
  groupId: ContentCatalog["buildCatalogGroups"][number]["id"]
) {
  const group = CONTENT_CATALOG.buildCatalogGroups.find(
    (candidate) => candidate.id === groupId
  );
  if (!group) throw new Error(`Missing test group ${groupId}`);
  return group;
}

function catalogEntry(buildingId: BuildingDefinitionId) {
  const entry = CONTENT_CATALOG.buildCatalogEntries.find(
    (candidate) => candidate.buildingId === buildingId
  );
  if (!entry) {
    throw new Error(`Missing test entry ${buildingId}`);
  }
  return entry;
}

function flattenEntries(
  projection: ReturnType<typeof projectBuildCatalog>
) {
  return projection.categories.flatMap((category) =>
    category.groups.flatMap((group) => group.entries)
  );
}

function findGroup(
  projection: ReturnType<typeof projectBuildCatalog>,
  groupId: ContentCatalog["buildCatalogGroups"][number]["id"]
) {
  const group = projection.categories
    .flatMap((category) => category.groups)
    .find((candidate) => candidate.id === groupId);
  if (!group) throw new Error(`Missing projected group ${groupId}`);
  return group;
}

function stockpile(): Extract<
  RuntimeHeadquartersStockpileView,
  { status: "available" }
> {
  return {
    status: "available",
    reason: null,
    revision: 1,
    balances: CONTENT_CATALOG.items.map(({ id }) => ({
      itemId: id,
      cumulativeDelivered: 0,
      onHand: 0,
      available: 0,
      reserved: 0
    })),
    reservations: { status: "available", value: [] },
    recentTransactions: {
      status: "unavailable",
      reason: "stockpile-query-unavailable"
    },
    bootstrapEntitlements: [{
      buildingId: "building.belt",
      remaining: 8
    }],
    capacity: { status: "unavailable", reason: "uncapped-v1" }
  };
}
