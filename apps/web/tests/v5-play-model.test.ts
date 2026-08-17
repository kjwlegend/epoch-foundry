import {
  CONTENT_CATALOG,
  FIVE_RESOURCE_ITEMS,
  FRONTIER_ITEM_IDS
} from "@fluxloom/content";
import { describe, expect, it } from "vitest";
import {
  createV5PlayModel,
  V5_PRODUCTION_MATERIALS
} from "../src/ui/v5/v5-play-model";
import type {
  RuntimeHeadquartersStockpileView
} from "../src/application/stockpile/headquarters-stockpile-view";

describe("V5 production rail", () => {
  it("projects both eras through exact published item icons", () => {
    const expected = [
      ...FIVE_RESOURCE_ITEMS.slice(0, 6),
      ...FRONTIER_ITEM_IDS.slice(0, 6).map((itemId) =>
        CONTENT_CATALOG.items.find(({ id }) => id === itemId)!
      )
    ];
    expect(V5_PRODUCTION_MATERIALS.map(({ id }) => id)).toEqual(
      expected.map(({ id }) => id)
    );
    expect(
      V5_PRODUCTION_MATERIALS.map(({ iconAssetId }) => iconAssetId)
    ).toEqual(
      expected.map(({ iconAssetId }) => iconAssetId)
    );
  });

  it("keeps the compact six-slot rail aligned to the queried era", () => {
    const frontier = createV5PlayModel(stockpile(), {
      status: "available",
      scenario: {
        scenarioId: "scenario.test",
        scenarioVersion: 1,
        seed: 1,
        playableBounds: { minX: -50, maxX: 49, minY: -50, maxY: 49 },
        boundaryFeedback: null
      },
      civilization: { activeEraId: "era.frontier" } as never,
      requirements: { requirements: [], ready: false },
      authorizationReady: false,
      targetEraId: null
    });
    expect(frontier.production.map(({ id }) => id)).toEqual(
      FRONTIER_ITEM_IDS.slice(0, 6)
    );
  });

  it("shows authoritative available and reserved balances instead of cumulative delivery", () => {
    const model = createV5PlayModel(stockpile({
      "item.wood": { onHand: 12, available: 7, reserved: 5 }
    }), {
      status: "unavailable",
      reason: "test"
    });

    expect(model.production[0]).toMatchObject({
      id: "item.wood",
      onHand: { status: "available", value: 12 },
      available: { status: "available", value: 7 },
      reserved: { status: "available", value: 5 }
    });
    expect(model.production[0]).not.toHaveProperty("delivered");
    expect(model.production[0]).not.toHaveProperty("ratePerMinute");
  });
});

function stockpile(
  values: Readonly<Record<string, {
    readonly onHand: number;
    readonly available: number;
    readonly reserved: number;
  }>> = {}
): Extract<RuntimeHeadquartersStockpileView, { status: "available" }> {
  return {
    status: "available",
    reason: null,
    revision: 1,
    balances: CONTENT_CATALOG.items.map(({ id }) => ({
      itemId: id,
      cumulativeDelivered: 0,
      onHand: values[id]?.onHand ?? 0,
      available: values[id]?.available ?? 0,
      reserved: values[id]?.reserved ?? 0
    })),
    reservations: { status: "available", value: [] },
    recentTransactions: { status: "available", value: [] },
    bootstrapEntitlements: [],
    capacity: { status: "unavailable", reason: "uncapped-v1" }
  };
}
