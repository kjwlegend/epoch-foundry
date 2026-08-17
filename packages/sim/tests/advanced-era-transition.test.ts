import { describe, expect, it } from "vitest";
import type {
  CivilizationAdvancedEraTransitionDefinition,
  CivilizationEvent
} from "../src";
import {
  advancedEraTransitionSnapshot,
  authorizeAdvancedEraTransition
} from "../src/systems/civilization-advanced-era";
import type { MutableCivilizationState } from "../src/systems/civilization-state";
import { createCivilizationState } from "../src/systems/civilization-state";
import { TEST_CIVILIZATION_DEFINITION } from "./fixtures/civilization-definition";

const TRANSITION: CivilizationAdvancedEraTransitionDefinition = {
  transitionId: "era-transition.frontier-to-steam-test",
  fromEraId: "era.frontier",
  toEraId: "era.steam",
  automaticFacts: [
    { kind: "technology.completed", technologyId: "technology.frontier.test" },
    { kind: "building.placed", buildingId: "building.frontier.test", minimumCount: 1 },
    { kind: "headquarters.delivery-total", itemId: "item.frontier.test", amount: 1 }
  ],
  commitGrants: {
    buildingIds: ["building.steam.bootstrap"],
    revealedResourceNodeIds: ["resource-node.steam.bootstrap"],
    initialSelectedTechnologyId: "technology.steam.test",
    capabilityIds: ["capability.steam.test"]
  }
};

describe("advanced era transition authority", () => {
  it("rejects incomplete facts without mutating and atomically commits exact grants", () => {
    const state = createCivilizationState(
      9,
      TEST_CIVILIZATION_DEFINITION
    ) as MutableCivilizationState;
    state.activeEraId = "era.frontier";
    const incomplete = advancedEraTransitionSnapshot(TRANSITION, {
      activeEraId: "era.frontier",
      completedTechnologyIds: [],
      buildingCounts: {},
      headquartersDeliveredByItem: {}
    });
    const before = structuredClone(state);
    const rejectedEvents: CivilizationEvent[] = [];
    expect(authorizeAdvancedEraTransition(
      state,
      TRANSITION,
      incomplete,
      "era.frontier",
      "era.steam",
      rejectedEvents
    )).toEqual({ ok: false, reason: "era-requirements-not-met" });
    expect(state).toEqual(before);
    expect(rejectedEvents).toEqual([]);

    const complete = advancedEraTransitionSnapshot(TRANSITION, {
      activeEraId: "era.frontier",
      completedTechnologyIds: ["technology.frontier.test"],
      buildingCounts: { "building.frontier.test": 1 },
      headquartersDeliveredByItem: { "item.frontier.test": 1 }
    });
    const events: CivilizationEvent[] = [];
    expect(authorizeAdvancedEraTransition(
      state,
      TRANSITION,
      complete,
      "era.frontier",
      "era.steam",
      events
    )).toEqual({ ok: true });
    expect(state.activeEraId).toBe("era.steam");
    expect(state.grantedCapabilityIds).toEqual(["capability.steam.test"]);
    expect(events).toEqual([
      {
        type: "era.transition-authorized",
        fromEraId: "era.frontier",
        toEraId: "era.steam"
      },
      { type: "era.activated", eraId: "era.steam" },
      {
        type: "content.unlocked",
        grantedContentIds: [
          "building.steam.bootstrap",
          "capability.steam.test",
          "resource-node.steam.bootstrap"
        ]
      }
    ]);
  });
});
