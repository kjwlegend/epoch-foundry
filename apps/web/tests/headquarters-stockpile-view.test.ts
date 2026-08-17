import {
  CONTENT_CATALOG
} from "@fluxloom/content";
import type {
  BuildingDefinitionId,
  ItemId
} from "@fluxloom/sim";
import { describe, expect, it } from "vitest";
import {
  UNAVAILABLE_HEADQUARTERS_STOCKPILE_VIEW,
  projectBuildFunding,
  projectStockpileItem,
  type RuntimeHeadquartersStockpileView
} from "../src/application/stockpile/headquarters-stockpile-view";

describe("headquarters stockpile Web projection", () => {
  it("fails closed without a public stockpile query and never accepts delivery history", () => {
    const wood = projectStockpileItem(
      "item.wood",
      CONTENT_CATALOG,
      UNAVAILABLE_HEADQUARTERS_STOCKPILE_VIEW
    );

    expect(wood.available).toEqual({
      status: "unavailable",
      reason: "stockpile-query-unavailable"
    });
    expect(wood).not.toHaveProperty("delivered");
    expect(wood).not.toHaveProperty("deliveredByItem");
  });

  it("uses available rather than on-hand or cumulative delivery for shortages", () => {
    const definition = building("building.belt", [
      { itemId: "item.wood", amount: 4 }
    ]);
    const funding = projectBuildFunding(
      definition,
      true,
      CONTENT_CATALOG,
      stockpile({
        balances: [{
          itemId: "item.wood",
          cumulativeDelivered: 100,
          onHand: 9,
          available: 3,
          reserved: 6
        }]
      })
    );

    expect(funding.status).toBe("insufficient-stock");
    expect(funding.payable).toBe(false);
    expect(funding.lines[0]).toMatchObject({
      required: 4,
      onHand: { status: "available", value: 9 },
      available: { status: "available", value: 3 },
      reserved: { status: "available", value: 6 },
      shortage: { status: "available", value: 1 }
    });
  });

  it("renders an authoritative bootstrap entitlement as free without mutating stock", () => {
    const definition = building("building.belt", [
      { itemId: "item.wood", amount: 1 }
    ]);
    const view = stockpile({
      balances: [{
        itemId: "item.wood",
        cumulativeDelivered: 0,
        onHand: 0,
        available: 0,
        reserved: 0
      }],
      bootstrapEntitlements: [{
        buildingId: "building.belt",
        remaining: 7
      }]
    });
    const funding = projectBuildFunding(
      definition,
      true,
      CONTENT_CATALOG,
      view
    );

    expect(funding).toMatchObject({
      status: "bootstrap",
      payable: true,
      chargedThisPlacement: false,
      bootstrapRemaining: 7
    });
    expect(view.balances[0]).toEqual({
      itemId: "item.wood",
      cumulativeDelivered: 0,
      onHand: 0,
      available: 0,
      reserved: 0
    });
  });

  it("keeps technology lock separate from affordability", () => {
    const funding = projectBuildFunding(
      building("building.belt", [
        { itemId: "item.wood", amount: 1 }
      ]),
      false,
      CONTENT_CATALOG,
      stockpile({
        balances: [{
          itemId: "item.wood",
          cumulativeDelivered: 99,
          onHand: 99,
          available: 99,
          reserved: 0
        }]
      })
    );

    expect(funding.status).toBe("technology-locked");
    expect(funding.payable).toBe(false);
    expect(funding.lines[0]?.shortage).toEqual({
      status: "available",
      value: 0
    });
  });

  it("keeps a missing public Content cost visibly unavailable", () => {
    const funding = projectBuildFunding(
      building("building.belt", undefined),
      true,
      CONTENT_CATALOG,
      stockpile({ balances: [] })
    );

    expect(funding).toEqual({
      status: "unavailable",
      payable: false,
      chargedThisPlacement: false,
      bootstrapRemaining: 0,
      lines: [],
      reason: "content-build-cost-unavailable"
    });
  });
});

function building(
  id: BuildingDefinitionId,
  buildCost:
    | readonly { readonly itemId: ItemId; readonly amount: number }[]
    | undefined
) {
  return buildCost ? { id, buildCost } : { id };
}

function stockpile({
  balances,
  bootstrapEntitlements = []
}: {
  readonly balances:
    RuntimeHeadquartersStockpileView["balances"];
  readonly bootstrapEntitlements?:
    RuntimeHeadquartersStockpileView["bootstrapEntitlements"];
}): Extract<RuntimeHeadquartersStockpileView, { status: "available" }> {
  return {
    status: "available",
    reason: null,
    revision: 12,
    balances,
    reservations: { status: "available", value: [] },
    recentTransactions: { status: "available", value: [] },
    bootstrapEntitlements,
    capacity: { status: "unavailable", reason: "uncapped-v1" }
  };
}
