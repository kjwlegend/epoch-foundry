import { describe, expect, it } from "vitest";
import type { SimulationContent } from "../src/domain/simulation-model";
import { DeliveryStatisticsRing } from "../src/systems/delivery-statistics";

const CONTENT = {
  itemIds: ["item.wood", "item.wood-plank"]
} as unknown as SimulationContent;

describe("DeliveryStatisticsRing", () => {
  it("retains canonical record order while clones isolate the active bucket", () => {
    const original = DeliveryStatisticsRing.fromRecords([
      { tick: 3, itemId: "item.wood" },
      { tick: 3, itemId: "item.wood-plank" }
    ], 3);
    const draft = original.clone();
    draft.advanceTo(4);
    draft.record(4, "item.wood");

    expect(original.records()).toEqual([
      { tick: 3, itemId: "item.wood" },
      { tick: 3, itemId: "item.wood-plank" }
    ]);
    expect(draft.records()).toEqual([
      { tick: 3, itemId: "item.wood" },
      { tick: 3, itemId: "item.wood-plank" },
      { tick: 4, itemId: "item.wood" }
    ]);
    expect(draft.rates(CONTENT)).toEqual({
      "item.wood": 6,
      "item.wood-plank": 3
    });
  });

  it("expires the reused tick bucket without scanning the record history", () => {
    const ring = DeliveryStatisticsRing.fromRecords([
      { tick: 1, itemId: "item.wood" },
      { tick: 2, itemId: "item.wood-plank" }
    ], 2);
    ring.advanceTo(401);
    ring.record(401, "item.wood-plank");

    expect(ring.records()).toEqual([
      { tick: 2, itemId: "item.wood-plank" },
      { tick: 401, itemId: "item.wood-plank" }
    ]);
    expect(ring.rates(CONTENT)).toEqual({
      "item.wood": 0,
      "item.wood-plank": 6
    });
  });
});
