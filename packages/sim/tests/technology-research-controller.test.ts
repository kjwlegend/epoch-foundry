import { describe, expect, it } from "vitest";
import {
  createTechnologyResearchState,
  technologyEffectiveGrants,
  type TechnologyResearchCatalog
} from "../src";
import { TechnologyResearchController } from "../src/systems/technology-commands";

const BASIC = "technology.fireseed.basic-construction" as const;
const SECOND = "technology.fireseed.gathering.second" as const;
const ROADMAP = "technology.fireseed.research.roadmap" as const;
const CATALOG: TechnologyResearchCatalog = {
  version: "technology-test.v1",
  initialSelectedTechnologyId: BASIC,
  definitions: [
    {
      id: BASIC,
      deterministicOrder: 0,
      eraId: "era.fireseed",
      branchId: "construction",
      tier: 1,
      prerequisiteIds: [],
      materialCosts: [{ itemId: "item.wood", amount: 6 }],
      durationTicks: 1200,
      grants: {
        buildingIds: [],
        recipeIds: [],
        itemIds: [],
        capabilityIds: [],
        projectIds: ["construction-project.headquarters.fireseed-awakening"],
        objectiveIds: [],
        settlementIds: []
      },
      authorityTier: "CURRENT-EXECUTABLE",
      runtimePublicationAllowed: true
    },
    {
      id: ROADMAP,
      deterministicOrder: 1,
      eraId: "era.fireseed",
      branchId: "research",
      tier: 2,
      prerequisiteIds: [BASIC],
      materialCosts: [{ itemId: "item.iron-ore", amount: 1 }],
      durationTicks: null,
      grants: {
        buildingIds: [], recipeIds: [], itemIds: [], capabilityIds: [],
        projectIds: [], objectiveIds: [], settlementIds: []
      },
      authorityTier: "ROADMAP-VISIBLE",
      runtimePublicationAllowed: false
    },
    {
      id: SECOND,
      deterministicOrder: 2,
      eraId: "era.fireseed",
      branchId: "gathering",
      tier: 1,
      prerequisiteIds: [],
      materialCosts: [{ itemId: "item.iron-ore", amount: 3 }],
      durationTicks: 600,
      grants: {
        buildingIds: [], recipeIds: [], itemIds: [], capabilityIds: [],
        projectIds: [], objectiveIds: [], settlementIds: []
      },
      authorityTier: "CURRENT-EXECUTABLE",
      runtimePublicationAllowed: true
    }
  ]
};
const GATES = { activeEraId: "era.fireseed" as const };

describe("technology research authority", () => {
  it("selects only executable nodes and reports roadmap truthfully blocked", () => {
    const controller = new TechnologyResearchController(
      CATALOG,
      createTechnologyResearchState(CATALOG)
    );
    expect(controller.snapshot(GATES).nodes).toEqual([
      expect.objectContaining({ technologyId: BASIC, status: "available" }),
      expect.objectContaining({
        technologyId: ROADMAP,
        status: "blocked",
        blockedReason: "roadmap-visible"
      }),
      expect.objectContaining({ technologyId: SECOND, status: "available" })
    ]);
    const before = controller.state();
    const result = controller.execute(
      { type: "technology.select", technologyId: ROADMAP },
      10,
      GATES
    );
    expect(result).toMatchObject({
      ok: false,
      reason: "technology-not-executable",
      events: []
    });
    expect(controller.state()).toBe(before);
  });

  it("switches primary research without losing per-node contributions", () => {
    const controller = new TechnologyResearchController(
      CATALOG,
      createTechnologyResearchState(CATALOG)
    );
    expect(controller.execute(
      { type: "technology.select", technologyId: BASIC },
      19,
      GATES
    ).ok).toBe(true);
    controller.acceptTechnologyDelivery(
      { deliveryId: "delivery.basic", technologyId: BASIC, itemId: "item.wood", amount: 2 },
      20,
      GATES
    );
    expect(
      controller.execute(
        { type: "technology.select", technologyId: SECOND },
        21,
        GATES
      )
    ).toMatchObject({
      ok: true,
      events: [
        { event: { type: "technology.paused", technologyId: BASIC } },
        { event: { type: "technology.selection-changed", previousTechnologyId: BASIC, technologyId: SECOND } }
      ]
    });
    controller.acceptTechnologyDelivery(
      { deliveryId: "delivery.second", technologyId: SECOND, itemId: "item.iron-ore", amount: 1 },
      22,
      GATES
    );
    controller.execute(
      { type: "technology.select", technologyId: BASIC },
      23,
      GATES
    );
    expect(controller.snapshot(GATES).nodes).toEqual([
      expect.objectContaining({ technologyId: BASIC, status: "active", contributions: [{ itemId: "item.wood", amount: 2 }] }),
      expect.objectContaining({ technologyId: ROADMAP }),
      expect.objectContaining({ technologyId: SECOND, status: "available", contributions: [{ itemId: "item.iron-ore", amount: 1 }] })
    ]);
  });

  it("rejects wrong, invalid, duplicate, and excess deliveries without mutation", () => {
    const controller = new TechnologyResearchController(
      CATALOG,
      createTechnologyResearchState(CATALOG)
    );
    expect(controller.execute(
      { type: "technology.select", technologyId: BASIC },
      9,
      GATES
    ).ok).toBe(true);
    for (const [delivery, reason] of [
      [{ deliveryId: "bad", technologyId: BASIC, itemId: "item.coal", amount: 1 }, "unsupported-item"],
      [{ deliveryId: "bad", technologyId: BASIC, itemId: "item.wood", amount: 7 }, "excess-amount"],
      [{ deliveryId: "bad", technologyId: BASIC, itemId: "item.wood", amount: 0 }, "invalid-amount"]
    ] as const) {
      const before = controller.state();
      expect(controller.acceptTechnologyDelivery(delivery, 10, GATES)).toMatchObject({ ok: false, reason });
      expect(controller.state()).toBe(before);
    }
  });

  it("records legacy consumed material without bypassing timed completion", () => {
    const controller = new TechnologyResearchController(
      CATALOG,
      createTechnologyResearchState(CATALOG)
    );
    expect(controller.execute(
      { type: "technology.select", technologyId: BASIC },
      19,
      GATES
    ).ok).toBe(true);
    expect(
      controller.acceptTechnologyDelivery(
        { deliveryId: "delivery.1", technologyId: BASIC, itemId: "item.wood", amount: 2 },
        20,
        GATES
      )
    ).toMatchObject({ ok: true, events: [{ event: { type: "technology.contribution-accepted" } }] });
    const completed = controller.acceptTechnologyDelivery(
      { deliveryId: "delivery.2", technologyId: BASIC, itemId: "item.wood", amount: 4 },
      21,
      GATES
    );
    expect(completed.ok).toBe(true);
    expect(completed.events.map(({ event }) => event.type)).toEqual([
      "technology.contribution-accepted"
    ]);
    expect(completed.events.map(({ eventId }) => eventId)).toEqual([3]);
    expect(controller.state().completedTechnologyIds).toEqual([]);
    expect(technologyEffectiveGrants(controller.state(), CATALOG).projectIds).toEqual([]);
    expect(controller.snapshot(GATES).nodes.find(
      ({ technologyId }) => technologyId === BASIC
    )).toMatchObject({
      researchState: "selected",
      elapsedTicks: 0,
      legacyConsumedCosts: [{ itemId: "item.wood", amount: 6 }]
    });
    expect(
      controller.acceptTechnologyDelivery(
        { deliveryId: "delivery.2", technologyId: BASIC, itemId: "item.wood", amount: 1 },
        22,
        GATES
      )
    ).toMatchObject({ ok: false, reason: "duplicate-delivery" });
  });

  it("pauses and resumes without losing elapsed work or the reservation", () => {
    const controller = new TechnologyResearchController(
      CATALOG,
      createTechnologyResearchState(CATALOG)
    );
    expect(controller.execute(
      { type: "technology.select", technologyId: BASIC },
      10,
      GATES
    ).ok).toBe(true);
    expect(controller.bindActiveReservation(
      "technology-reservation:basic",
      true,
      11,
      GATES
    ).ok).toBe(true);
    expect(controller.advanceActiveResearch(12, GATES).ok).toBe(true);

    expect(controller.execute(
      { type: "technology.pause", technologyId: BASIC },
      13,
      GATES
    )).toMatchObject({
      ok: true,
      events: [{ event: { type: "technology.paused", reason: "player-paused" } }],
      snapshot: { activeTechnologyId: null }
    });
    expect(controller.snapshot(GATES).nodes.find(
      ({ technologyId }) => technologyId === BASIC
    )).toMatchObject({
      researchState: "paused",
      elapsedTicks: 1,
      reservationId: "technology-reservation:basic"
    });

    expect(controller.execute(
      { type: "technology.select", technologyId: BASIC },
      14,
      GATES
    ).ok).toBe(true);
    expect(controller.bindActiveReservation(
      "technology-reservation:basic",
      true,
      14,
      GATES
    ).ok).toBe(true);
    expect(controller.snapshot(GATES).nodes.find(
      ({ technologyId }) => technologyId === BASIC
    )).toMatchObject({
      researchState: "researching",
      elapsedTicks: 1,
      reservationId: "technology-reservation:basic"
    });
  });
});
