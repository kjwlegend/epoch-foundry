import { CURRENT_ERA_IDS } from "@fluxloom/content";
import { describe, expect, it } from "vitest";
import {
  saveFactsFromSerializedCatalog,
  saveFactsFromSnapshots
} from "../src/application/session/save-slot-facts";

describe("save slot facts", () => {
  it("projects validated summaries without treating delivery totals as inventory", () => {
    const facts = saveFactsFromSnapshots(
      {
        tick: 400,
        buildingCounts: {
          "building.belt": 2,
          "building.extractor": 1
        },
        deliveredByItem: { "item.wood": 7 },
      } as never,
      { activeEraId: "era.fireseed" } as never,
      20
    );

    expect(facts).toEqual({
      durationSeconds: 20,
      buildingNodeCount: 3,
      resourceTotals: { "item.wood": 7 },
      civilizationEraId: "era.fireseed"
    });
  });

  it("reads stable catalog facts without claiming that the save can restore", () => {
    const facts = saveFactsFromSerializedCatalog(JSON.stringify({
      schemaVersion: 12,
      tick: 1_200,
      activeEraId: "era.frontier",
      buildings: [{ buildingId: "building.belt" }, {}],
      deliveredByItem: {
        "item.wood": 15,
        "item.fireseed.flint": 4
      }
    }), 20);

    expect(facts).toEqual({
      durationSeconds: 60,
      buildingNodeCount: 2,
      resourceTotals: {
        "item.wood": 15,
        "item.fireseed.flint": 4
      },
      civilizationEraId: "era.frontier"
    });
  });

  it.each(CURRENT_ERA_IDS)(
    "reads a %s save summary from the Content era registry",
    (activeEraId) => {
      const facts = saveFactsFromSerializedCatalog(JSON.stringify({
        schemaVersion: 12,
        tick: 20,
        activeEraId,
        buildings: [],
        deliveredByItem: {}
      }), 20);

      expect(facts).toMatchObject({
        durationSeconds: 1,
        civilizationEraId: activeEraId
      });
    }
  );

  it.each([
    "not-json",
    JSON.stringify({ schemaVersion: 13, tick: 0, activeEraId: "era.fireseed", buildings: [], deliveredByItem: {} }),
    JSON.stringify({ schemaVersion: 12, tick: 0, activeEraId: "era.unknown", buildings: [], deliveredByItem: {} }),
    JSON.stringify({ schemaVersion: 12, tick: 0, activeEraId: "era.fireseed", buildings: [], deliveredByItem: { "item.wood": -1 } })
  ])("fails closed for an unsafe persisted catalog projection", (serialized) => {
    expect(saveFactsFromSerializedCatalog(serialized, 20)).toBeNull();
  });
});
