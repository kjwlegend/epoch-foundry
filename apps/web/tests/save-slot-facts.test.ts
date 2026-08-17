import { describe, expect, it } from "vitest";
import { saveFactsFromSnapshots } from "../src/application/session/save-slot-facts";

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
});
