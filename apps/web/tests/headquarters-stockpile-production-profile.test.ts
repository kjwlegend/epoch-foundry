import {
  CONTENT_CATALOG,
  TECHNOLOGY_PATH_CATALOG,
  TECHNOLOGY_RESEARCH_CATALOG
} from "@fluxloom/content";
import { describe, expect, it } from "vitest";
import {
  projectBuildCatalog,
  type BuildCatalogEntryView
} from "../src/application/controllers/build-catalog-projection";
import {
  MVP_V10_SIMULATION_PROFILE,
  MVP_V11_SIMULATION_PROFILE
} from "../src/application/session/save-exchange";
import {
  readHeadquartersStockpileView
} from "../src/application/stockpile/headquarters-stockpile-runtime-adapter";
import type {
  RuntimeHeadquartersStockpileView
} from "../src/application/stockpile/headquarters-stockpile-view";

describe("production stockpile session composition", () => {
  it("uses the same fresh V11 authority for catalog funding and placement", () => {
    const simulation = MVP_V11_SIMULATION_PROFILE.createSimulation();
    const snapshot = simulation.summarySnapshot();
    const stockpile = readHeadquartersStockpileView(simulation, snapshot.tick);
    const entry = extractorEntry(snapshot.progression.unlockedContentIds, stockpile);
    const affordability = simulation.buildingAffordabilitySnapshot(
      "building.extractor"
    );

    expect(entry.funding).toMatchObject({
      status: "bootstrap",
      payable: true,
      bootstrapRemaining: 1
    });
    expect(affordability).toMatchObject({
      affordable: true,
      bootstrapTokenAvailable: true,
      missingItems: []
    });

    const position = simulation.worldSnapshot({
      minX: -50,
      maxX: 49,
      minY: -50,
      maxY: 49
    }).resourceNodes
      .filter((node) => node.resourceNodeId === "resource-node.forest")
      .map((node) => node.position)
      .find((candidate) => simulation.checkBuildingPlacement(
        "building.extractor",
        candidate,
        0
      ).ok);
    expect(position).toBeDefined();
    if (!position) return;

    expect(simulation.placeBuilding("building.extractor", position, 0).ok)
      .toBe(true);
    expect(simulation.headquartersStockpileSnapshot().bootstrapTokens)
      .toContainEqual({
        buildingId: "building.extractor",
        issued: 1,
        available: 0
      });

    const serialized = MVP_V11_SIMULATION_PROFILE.serializeSimulation(
      simulation
    );
    const restored = MVP_V11_SIMULATION_PROFILE.simulationFromSerialized(
      serialized
    );
    expect(restored.headquartersStockpileSnapshot().bootstrapTokens)
      .toContainEqual({
        buildingId: "building.extractor",
        issued: 1,
        available: 0
      });
  });

  it("shows a migrated V10 session with zero bootstrap as insufficient, never available", () => {
    const oldSimulation = MVP_V10_SIMULATION_PROFILE.createSimulation();
    const restored = MVP_V11_SIMULATION_PROFILE.simulationFromSerialized(
      MVP_V10_SIMULATION_PROFILE.serializeSimulation(oldSimulation)
    );
    const snapshot = restored.summarySnapshot();
    const stockpile = readHeadquartersStockpileView(restored, snapshot.tick);
    const entry = extractorEntry(snapshot.progression.unlockedContentIds, stockpile);

    expect(stockpile.bootstrapEntitlements).toContainEqual({
      buildingId: "building.extractor",
      remaining: 0
    });
    expect(entry.availability).toBe("available");
    expect(entry.funding).toMatchObject({
      status: "insufficient-stock",
      payable: false,
      bootstrapRemaining: 0
    });
    expect(entry.funding.lines).toContainEqual(expect.objectContaining({
      itemId: "item.wood",
      required: 4,
      available: { status: "available", value: 0 },
      shortage: { status: "available", value: 4 }
    }));
  });
});

function extractorEntry(
  unlockedContentIds: readonly string[],
  headquartersStockpile: RuntimeHeadquartersStockpileView
): BuildCatalogEntryView {
  const entry = projectBuildCatalog({
    catalog: CONTENT_CATALOG,
    activeEraId: "era.fireseed",
    eraOrder: TECHNOLOGY_PATH_CATALOG.deterministicOrder.era,
    technologyDefinitions: TECHNOLOGY_RESEARCH_CATALOG.definitions,
    unlockedContentIds,
    headquartersStockpile
  }).categories
    .flatMap((category) => category.groups)
    .flatMap((group) => group.entries)
    .find((candidate) => candidate.buildingId === "building.extractor");
  if (!entry) throw new Error("Missing basic extractor catalog entry");
  return entry;
}
