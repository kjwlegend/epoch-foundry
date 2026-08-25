import { describe, expect, it } from "vitest";
import { Simulation } from "../src";
import {
  HeadquartersStockpileAuthority,
  createHeadquartersStockpileState
} from "../src/systems/headquarters-stockpile-state";
import {
  BRIDGE_SIMULATION_CONTENT,
  CIVILIZATION_BRIDGE_DEFINITION,
  createBridgeOptions
} from "./fixtures/civilization-bridge-definition";
import {
  advanceUntil,
  placeBridgeWoodAndConverterRoutes
} from "./fixtures/civilization-bridge-route";

const WOOD = "item.wood" as const;
const PLANK = "item.wood-plank" as const;

describe("headquarters stockpile authority", () => {
  it("separates cumulative delivery, on-hand, reservations and consumption", () => {
    const stockpile = new HeadquartersStockpileAuthority([WOOD, PLANK]);
    stockpile.receive(WOOD, 10, 1);
    const reserved = stockpile.ensureReservation(
      {
        kind: "technology",
        technologyId: "technology.fireseed.basic-construction"
      },
      [{ itemId: WOOD, amount: 6 }],
      1
    );

    expect(reserved.value).toMatchObject({
      status: "funded",
      reservedItems: [{ itemId: WOOD, amount: 6 }]
    });
    expect(stockpile.snapshot().items[0]).toMatchObject({
      itemId: WOOD,
      cumulativeDelivered: 10,
      onHand: 10,
      available: 4,
      reserved: 6
    });
    expect(stockpile.affordability(
      "building.extractor",
      [{ itemId: WOOD, amount: 5 }]
    )).toMatchObject({
      affordable: true,
      bootstrapTokenAvailable: true
    });

    const consumed = stockpile.consumeReservation(
      reserved.value.reservationId,
      2
    );
    expect(consumed.ok).toBe(true);
    expect(stockpile.snapshot().items[0]).toMatchObject({
      cumulativeDelivered: 10,
      onHand: 4,
      available: 4,
      reserved: 0,
      consumed: 6
    });
  });

  it("requires real wood for the lumber mill and ignores legacy free entitlements", () => {
    const fresh = new HeadquartersStockpileAuthority([WOOD]);
    expect(fresh.snapshot().bootstrapTokens).not.toContainEqual(
      expect.objectContaining({
        buildingId: "building.processor.material-converter"
      })
    );
    expect(fresh.payForBuilding(
      "building.processor.material-converter",
      { x: 4, y: 4 },
      [{ itemId: WOOD, amount: 6 }],
      0
    )).toEqual({
      ok: false,
      missingItems: [{ itemId: WOOD, amount: 6 }]
    });

    fresh.receive(WOOD, 6, 1);
    expect(fresh.payForBuilding(
      "building.processor.material-converter",
      { x: 4, y: 4 },
      [{ itemId: WOOD, amount: 6 }],
      1
    )).toMatchObject({
      ok: true,
      value: { funding: "stockpile" }
    });
    expect(fresh.snapshot().items[0]).toMatchObject({
      cumulativeDelivered: 6,
      onHand: 0,
      available: 0,
      consumed: 6
    });

    const currentState = createHeadquartersStockpileState([WOOD]);
    const restoredLegacy = new HeadquartersStockpileAuthority([WOOD], {
      ...currentState,
      bootstrapTokens: [
        ...currentState.bootstrapTokens,
        {
          buildingId: "building.processor.material-converter",
          issued: 1,
          available: 1
        }
      ]
    });
    expect(restoredLegacy.snapshot().bootstrapTokens).not.toContainEqual(
      expect.objectContaining({
        buildingId: "building.processor.material-converter"
      })
    );
    expect(restoredLegacy.affordability(
      "building.processor.material-converter",
      [{ itemId: WOOD, amount: 6 }]
    )).toMatchObject({
      affordable: false,
      bootstrapTokenAvailable: false,
      missingItems: [{ itemId: WOOD, amount: 6 }]
    });
  });

  it("does not retain terminal placement reservations as build history grows", () => {
    const stockpile = new HeadquartersStockpileAuthority([WOOD]);
    stockpile.receive(WOOD, 2_000, 1);

    for (let index = 0; index < 2_000; index += 1) {
      expect(stockpile.payForBuilding(
        "building.processor.material-converter",
        { x: index, y: 12 },
        [{ itemId: WOOD, amount: 1 }],
        2
      )).toMatchObject({ ok: true, value: { funding: "stockpile" } });
    }

    expect(stockpile.reservations()).toEqual([]);
    expect(stockpile.snapshot().items[0]).toMatchObject({
      onHand: 0,
      available: 0,
      reserved: 0,
      consumed: 2_000
    });
  });

  it("prevents double spending and releases only active reserved stock", () => {
    const stockpile = new HeadquartersStockpileAuthority([WOOD]);
    stockpile.receive(WOOD, 6, 1);
    const first = stockpile.ensureReservation(
      { kind: "headquarters-upgrade", upgradeId: "upgrade.test.first" },
      [{ itemId: WOOD, amount: 6 }],
      1
    );
    const second = stockpile.ensureReservation(
      { kind: "headquarters-upgrade", upgradeId: "upgrade.test.second" },
      [{ itemId: WOOD, amount: 6 }],
      1
    );
    expect(first.value.status).toBe("funded");
    expect(second.value.status).toBe("funding");
    expect(stockpile.snapshot().items[0]?.available).toBe(0);

    const cancelled = stockpile.cancelReservation(
      first.value.reservationId,
      2
    );
    expect(cancelled.ok).toBe(true);
    expect(stockpile.reservations().find(
      ({ reservationId }) => reservationId === second.value.reservationId
    )?.status).toBe("funded");
    expect(stockpile.snapshot().items[0]).toMatchObject({
      onHand: 6,
      available: 0,
      reserved: 6
    });
  });

  it("uses finite bootstrap tokens and never refunds paid demolition", () => {
    const stockpile = new HeadquartersStockpileAuthority([WOOD]);
    const positions = Array.from({ length: 8 }, (_, index) => ({ x: index, y: 10 }));
    for (const position of positions) {
      expect(stockpile.payForBuilding(
        "building.belt",
        position,
        [{ itemId: WOOD, amount: 1 }],
        0
      )).toMatchObject({ ok: true, value: { funding: "bootstrap-token" } });
    }
    expect(stockpile.payForBuilding(
      "building.belt",
      { x: 8, y: 10 },
      [{ itemId: WOOD, amount: 1 }],
      0
    )).toEqual({
      ok: false,
      missingItems: [{ itemId: WOOD, amount: 1 }]
    });
    expect(stockpile.releaseBootstrapTokenForRemovedBuilding(
      "building.belt",
      positions[0]!
    )).toBe(true);
    expect(stockpile.snapshot().bootstrapTokens.find(
      ({ buildingId }) => buildingId === "building.belt"
    )?.available).toBe(1);

    stockpile.receive(WOOD, 1, 1);
    expect(stockpile.payForBuilding(
      "building.belt",
      { x: 9, y: 10 },
      [{ itemId: WOOD, amount: 1 }],
      1
    )).toMatchObject({ ok: true, value: { funding: "bootstrap-token" } });
    expect(stockpile.payForBuilding(
      "building.belt",
      { x: 10, y: 10 },
      [{ itemId: WOOD, amount: 1 }],
      1
    )).toMatchObject({ ok: true, value: { funding: "stockpile" } });
    expect(stockpile.releaseBootstrapTokenForRemovedBuilding(
      "building.belt",
      { x: 10, y: 10 }
    )).toBe(false);
    expect(stockpile.snapshot().items[0]).toMatchObject({
      cumulativeDelivered: 1,
      onHand: 0,
      consumed: 1
    });
  });

  it("keeps a blocked finite dispatch fully reserved and cancels only its remainder", () => {
    const stockpile = new HeadquartersStockpileAuthority([WOOD, PLANK]);
    stockpile.receive(PLANK, 2, 1);
    const created = stockpile.createDispatchOrder(
      "supply-target.test.outpost",
      [{ itemId: PLANK, amount: 2 }],
      1
    );
    expect(created).toMatchObject({
      ok: true,
      order: { status: "funded" }
    });
    if (!created.ok) throw new Error("dispatch setup failed");

    // Merely scheduling a blocked output never debits or spawns an item.
    expect(stockpile.nextDispatchCandidate()).toMatchObject({
      orderId: created.order.orderId,
      itemId: PLANK
    });
    expect(stockpile.snapshot().items.find(({ itemId }) => itemId === PLANK))
      .toMatchObject({ onHand: 2, available: 0, reserved: 2, dispatched: 0 });

    expect(stockpile.recordDispatchAcceptance(
      created.order.orderId,
      PLANK,
      2
    )).toMatchObject({ ok: true, value: { status: "dispatching" } });
    expect(stockpile.snapshot().items.find(({ itemId }) => itemId === PLANK))
      .toMatchObject({ onHand: 1, available: 0, reserved: 1, dispatched: 1 });

    expect(stockpile.cancelDispatchOrder(
      created.order.orderId,
      3
    )).toMatchObject({ ok: true, order: { status: "cancelled" } });
    expect(stockpile.snapshot().items.find(({ itemId }) => itemId === PLANK))
      .toMatchObject({ onHand: 1, available: 1, reserved: 0, dispatched: 1 });
  });

  it("consumes a funded HQ project reservation through a mutable draft and preserves conservation", () => {
    const simulation = new Simulation(
      44,
      BRIDGE_SIMULATION_CONTENT,
      createBridgeOptions()
    );
    placeBridgeWoodAndConverterRoutes(simulation);
    advanceUntil(
      simulation,
      () => Boolean(
        simulation.civilizationSnapshot()?.completedTechnologyIds.length
      ),
      "declared wood objective mapping"
    );
    const projectId =
      CIVILIZATION_BRIDGE_DEFINITION.headquarters.project.projectId;
    expect(simulation.authorizeCivilizationConstruction(projectId)?.ok)
      .toBe(true);

    advanceUntil(
      simulation,
      () => simulation.civilizationSnapshot()?.headquarters.levelId ===
        "headquarters-level.fireseed-awakened",
      "HQ project funded from stockpile"
    );

    expect(simulation.headquartersReservationSnapshots().find(
      (reservation) =>
        reservation.purpose.kind === "civilization-project" &&
        reservation.purpose.projectId === projectId
    )).toMatchObject({
      status: "completed",
      missingItems: []
    });
    for (const item of simulation.headquartersStockpileSnapshot().items) {
      expect(
        item.onHand + item.consumed + item.dispatched,
        `fresh-save conservation for ${item.itemId}`
      ).toBe(item.cumulativeDelivered);
    }

    expect(simulation.authorizeCivilizationConstruction(
      CIVILIZATION_BRIDGE_DEFINITION.settlement.project.projectId
    )?.ok).toBe(true);
    expect(simulation.headquartersReservationSnapshots().some(
      (reservation) =>
        reservation.purpose.kind === "civilization-project" &&
        reservation.purpose.projectId ===
          CIVILIZATION_BRIDGE_DEFINITION.settlement.project.projectId
    )).toBe(false);
    expect(() => simulation.tickSteps(1)).not.toThrow();
  });
});
