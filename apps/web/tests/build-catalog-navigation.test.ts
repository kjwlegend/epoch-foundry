import {
  CONTENT_CATALOG,
  SIMULATION_CONTENT,
  TECHNOLOGY_PATH_CATALOG,
  TECHNOLOGY_RESEARCH_CATALOG,
  type BuildCatalogCategoryId,
  type BuildCatalogGroupId
} from "@fluxloom/content";
import { Simulation } from "@fluxloom/sim";
import { describe, expect, it } from "vitest";
import {
  CLOSED_BUILD_CATALOG_STATE,
  transitionBuildCatalogNavigation,
  type BuildCatalogNavigationAction,
  type BuildCatalogNavigationState
} from "../src/application/controllers/build-catalog-navigation";
import {
  projectBuildCatalogNavigation
} from "../src/application/controllers/build-catalog-navigation-view";
import {
  projectBuildCatalog
} from "../src/application/controllers/build-catalog-projection";

const projection = projectBuildCatalog({
  catalog: CONTENT_CATALOG,
  activeEraId: "era.fireseed",
  eraOrder: TECHNOLOGY_PATH_CATALOG.deterministicOrder.era,
  technologyDefinitions: TECHNOLOGY_RESEARCH_CATALOG.definitions,
  unlockedContentIds: new Simulation(
    undefined,
    SIMULATION_CONTENT
  ).summarySnapshot().progression.unlockedContentIds
});

describe("build catalog navigation state machine", () => {
  it("opens directly on gathering entries, then switches categories without an all-categories step", () => {
    let state = CLOSED_BUILD_CATALOG_STATE;
    expect(projectBuildCatalogNavigation(state, projection)).toEqual({
      level: "closed",
      breadcrumbs: []
    });

    state = transition(state, { type: "open" });
    const gatheringEntries = projectBuildCatalogNavigation(
      state,
      projection
    );
    expect(gatheringEntries).toMatchObject({
      level: "entries",
      category: { id: "build-category.gathering" },
      group: { id: "build-group.gathering.general" },
      breadcrumbs: [
        {
          level: "groups",
          categoryId: "build-category.gathering",
          current: false
        },
        {
          level: "entries",
          groupId: "build-group.gathering.general",
          current: true
        }
      ]
    });
    expect(gatheringEntries.level === "entries"
      ? gatheringEntries.entries.map(({ buildingId }) => buildingId)
      : []).toEqual([
      "building.extractor",
      "building.fireseed.extractor-river-clay",
      "building.fireseed.extractor-flint",
      "building.fireseed.extractor-moss-gel",
      "building.fireseed.extractor-salt-crystal"
    ]);

    state = transition(state, {
      type: "select-category",
      categoryId: "build-category.logistics"
    });
    const logisticsEntries = projectBuildCatalogNavigation(
      state,
      projection
    );
    expect(logisticsEntries).toMatchObject({
      level: "entries",
      category: { id: "build-category.logistics" },
      group: { id: "build-group.logistics.transport" },
      entries: [{ buildingId: "building.belt" }],
      breadcrumbs: [
        {
          level: "groups",
          categoryId: "build-category.logistics",
          current: false
        },
        {
          level: "entries",
          groupId: "build-group.logistics.transport",
          current: true
        }
      ]
    });

    state = transition(state, {
      type: "select-group",
      groupId: "build-group.logistics.distribution"
    });
    const entries = projectBuildCatalogNavigation(
      state,
      projection
    );
    expect(entries).toMatchObject({
      level: "entries",
      category: { id: "build-category.logistics" },
      group: {
        id: "build-group.logistics.distribution",
        empty: false
      },
      entries: [
        {
          buildingId: "building.logistics.three-phase-splitter",
          availability: "locked",
          selectable: false
        },
        {
          buildingId: "building.logistics.four-phase-splitter",
          availability: "locked",
          selectable: false
        }
      ],
      breadcrumbs: [
        {
          level: "groups",
          categoryId: "build-category.logistics",
          current: false
        },
        {
          level: "entries",
          groupId: "build-group.logistics.distribution",
          current: true
        }
      ]
    });
    expect(
      entries.breadcrumbs.filter(
        (breadcrumb) => breadcrumb.current
      )
    ).toHaveLength(1);
  });

  it("applies back and Escape through entries, then closes from the category", () => {
    let state: BuildCatalogNavigationState = {
      level: "entries",
      categoryId: "build-category.gathering",
      groupId: "build-group.gathering.forestry"
    };

    state = transition(state, { type: "back" });
    expect(state).toEqual({
      level: "groups",
      categoryId: "build-category.gathering"
    });
    state = transition(state, { type: "escape" });
    expect(state).toEqual({ level: "closed" });
    expect(transition(state, { type: "escape" })).toBe(state);
  });

  it("rejects dead navigation targets and normalizes stale paths to the nearest valid parent", () => {
    const categories: BuildCatalogNavigationState = {
      level: "categories"
    };
    expect(
      transition(categories, {
        type: "select-category",
        categoryId:
          "build-category.missing" as BuildCatalogCategoryId
      })
    ).toBe(categories);

    const logistics: BuildCatalogNavigationState = {
      level: "groups",
      categoryId: "build-category.logistics"
    };
    expect(
      transition(logistics, {
        type: "select-group",
        groupId: "build-group.gathering.forestry"
      })
    ).toBe(logistics);
    expect(
      transition(logistics, {
        type: "select-group",
        groupId:
          "build-group.missing" as BuildCatalogGroupId
      })
    ).toBe(logistics);

    expect(
      projectBuildCatalogNavigation(
        {
          level: "entries",
          categoryId: "build-category.logistics",
          groupId:
            "build-group.missing" as BuildCatalogGroupId
        },
        projection
      )
    ).toMatchObject({
      level: "groups",
      category: { id: "build-category.logistics" }
    });
    expect(
      projectBuildCatalogNavigation(
        {
          level: "groups",
          categoryId:
            "build-category.missing" as BuildCatalogCategoryId
        },
        projection
      )
    ).toMatchObject({ level: "categories" });
  });

  it("keeps open idempotent, supports breadcrumb category navigation, and closes explicitly", () => {
    const entries: BuildCatalogNavigationState = {
      level: "entries",
      categoryId: "build-category.gathering",
      groupId: "build-group.gathering.forestry"
    };
    expect(transition(entries, { type: "open" })).toBe(entries);

    const productionEntries = transition(entries, {
      type: "select-category",
      categoryId: "build-category.production"
    });
    expect(productionEntries).toEqual({
      level: "entries",
      categoryId: "build-category.production",
      groupId: "build-group.production.conversion"
    });
    expect(transition(productionEntries, { type: "close" })).toBe(
      CLOSED_BUILD_CATALOG_STATE
    );
  });
});

function transition(
  state: BuildCatalogNavigationState,
  action: BuildCatalogNavigationAction
): BuildCatalogNavigationState {
  return transitionBuildCatalogNavigation(
    state,
    action,
    projection
  );
}
