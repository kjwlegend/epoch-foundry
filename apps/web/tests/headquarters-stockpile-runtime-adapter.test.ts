import { describe, expect, it } from "vitest";
import {
  readHeadquartersStockpileView
} from "../src/application/stockpile/headquarters-stockpile-runtime-adapter";

describe("headquarters stockpile Runtime adapter", () => {
  it("projects one same-revision public snapshot and sorts stable identities", () => {
    const view = readHeadquartersStockpileView({
      headquartersStockpileSnapshot: () => ({
        capacity: null,
        items: [
          { itemId: "item.wood-plank", cumulativeDelivered: 4, onHand: 3, available: 1, reserved: 2 },
          { itemId: "item.wood", cumulativeDelivered: 12, onHand: 9, available: 7, reserved: 2 }
        ],
        bootstrapTokens: [
          { buildingId: "building.belt", available: 6 }
        ]
      }),
      headquartersReservationSnapshots: () => [{
        reservationId: "reservation.v1.1",
        purpose: {
          kind: "building-placement",
          buildingId: "building.belt",
          position: { x: 2, y: 3 }
        },
        reservedItems: [{ itemId: "item.wood", amount: 1 }],
        status: "funded"
      }]
    }, 44);

    expect(view).toMatchObject({
      status: "available",
      revision: 44,
      balances: [
        { itemId: "item.wood", cumulativeDelivered: 12, available: 7, reserved: 2 },
        { itemId: "item.wood-plank", cumulativeDelivered: 4, available: 1, reserved: 2 }
      ],
      bootstrapEntitlements: [
        { buildingId: "building.belt", remaining: 6 }
      ],
      reservations: {
        status: "available",
        value: [{
          targetId: "building.belt@2,3",
          reservedByItem: [{ itemId: "item.wood", amount: 1 }]
        }]
      },
      recentTransactions: {
        status: "unavailable",
        reason: "stockpile-query-unavailable"
      },
      capacity: { status: "unavailable", reason: "uncapped-v1" }
    });
  });

  it("fails closed on a missing query, non-null capacity, or broken balance invariant", () => {
    expect(readHeadquartersStockpileView({}, 1).status).toBe("unavailable");
    expect(readHeadquartersStockpileView({
      headquartersStockpileSnapshot: () => ({
        capacity: 12 as never,
        items: [],
        bootstrapTokens: []
      })
    }, 1).status).toBe("unavailable");
    expect(readHeadquartersStockpileView({
      headquartersStockpileSnapshot: () => ({
        capacity: null,
        items: [{
          itemId: "item.wood",
          cumulativeDelivered: 2,
          onHand: 2,
          available: 2,
          reserved: 1
        }],
        bootstrapTokens: []
      })
    }, 1).status).toBe("unavailable");
  });
});
