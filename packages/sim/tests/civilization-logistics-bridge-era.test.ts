import { describe, expect, it } from "vitest";
import { Simulation } from "../src";
import {
  BRIDGE_SIMULATION_CONTENT,
  CIVILIZATION_BRIDGE_DEFINITION,
  createBridgeOptions
} from "./fixtures/civilization-bridge-definition";
import {
  advanceUntil,
  placeBridgeOutpostRoute,
  placeBridgeWoodAndConverterRoutes,
  removeBridgeOutpostRoute
} from "./fixtures/civilization-bridge-route";

const OUTPOST_TARGET = CIVILIZATION_BRIDGE_DEFINITION.settlement.project.targetId;

describe("bridge era readiness", () => {
  it("uses four real Simulation facts, rejects stale readiness atomically, and manually transitions Frontier", () => {
    const simulation = new Simulation(46, BRIDGE_SIMULATION_CONTENT, createBridgeOptions());
    prepareReadySimulation(simulation);
    expect(simulation.civilizationRequirements()).toEqual({
      technologyCompleted: true,
      headquartersAwakened: true,
      settlementOutpost: true,
      supplyQualified: true,
      ready: true
    });
    expect(simulation.civilizationSnapshot()?.activeEraId).toBe("era.fireseed");
    expect(simulation.civilizationSnapshot()?.readyEraId).toBe("era.frontier");
    simulation.tickSteps(1);
    expect(simulation.civilizationSnapshot()?.activeEraId).toBe("era.fireseed");

    const readyBeforeOutage = simulation.civilizationSnapshot();
    driveSupplyOutage(simulation);
    expect(readyBeforeOutage?.readyEraId).toBe("era.frontier");
    expect(simulation.civilizationSnapshot()?.readyEraId).toBeNull();
    const beforeReject = simulation.civilizationSnapshot();
    const rejected = simulation.authorizeFrontierTransition();
    expect(rejected).toMatchObject({ ok: false, reason: "era-requirements-not-met", events: [] });
    expect(simulation.civilizationSnapshot()).toEqual(beforeReject);
    expect(simulation.drainCivilizationEvents().some(({ event }) =>
      event.type === "era.transition-authorized" || event.type === "era.activated" || event.type === "content.unlocked"
    )).toBe(false);

    placeBridgeOutpostRoute(simulation);
    advanceUntil(simulation, () => simulation.civilizationSnapshot()?.supplyTargets.find((target) =>
      target.targetId === OUTPOST_TARGET
    )?.status === "restored", "real supply recovery");
    const qualificationEvents = simulation.drainCivilizationEvents();
    expect(qualificationEvents.map(({ event }) => event.type)).toEqual([
      "item.delivered",
      "item.delivered",
      "item.delivered",
      "item.delivered",
      "item.delivered",
      "item.delivered",
      "era.qualified"
    ]);
    expect(simulation.civilizationSnapshot()?.activeEraId).toBe("era.fireseed");
    expect(simulation.civilizationSnapshot()?.readyEraId).toBe("era.frontier");

    const transition = simulation.authorizeFrontierTransition();
    expect(transition?.ok).toBe(true);
    if (!transition || !transition.ok) return;
    expect(transition.events.map(({ event }) => event.type)).toEqual([
      "era.transition-authorized",
      "era.activated",
      "content.unlocked"
    ]);
    expect(transition.events.map(({ event }) => event)).toEqual([
      {
        type: "era.transition-authorized",
        fromEraId: "era.fireseed",
        toEraId: "era.frontier"
      },
      { type: "era.activated", eraId: "era.frontier" },
      {
        type: "content.unlocked",
        grantedContentIds: [
          "capability.frontier.outpost-operations",
          "objective.frontier.maintain-outpost"
        ]
      }
    ]);
    expect(transition.snapshot.activeEraId).toBe("era.frontier");
    expect(transition.snapshot.readyEraId).toBeNull();
    expect(transition.snapshot.grantedCapabilityIds).toEqual(["capability.frontier.outpost-operations"]);
    expect(transition.snapshot.activeObjectiveIds).toEqual(["objective.frontier.maintain-outpost"]);
  });
});

function prepareReadySimulation(simulation: Simulation): void {
  placeBridgeWoodAndConverterRoutes(simulation);
  advanceUntil(simulation, () => Boolean(simulation.civilizationSnapshot()?.completedTechnologyIds.length), "wood mapping");
  expect(simulation.authorizeCivilizationConstruction(
    CIVILIZATION_BRIDGE_DEFINITION.headquarters.project.projectId
  )?.ok).toBe(true);
  advanceUntil(simulation, () => simulation.civilizationSnapshot()?.headquarters.levelId === "headquarters-level.fireseed-awakened", "HQ awakening");
  expect(simulation.authorizeCivilizationConstruction(
    CIVILIZATION_BRIDGE_DEFINITION.settlement.project.projectId
  )?.ok).toBe(true);
  advanceUntil(simulation, () => simulation.civilizationSnapshot()?.settlement.project?.status === "completed", "outpost construction");
  advanceUntil(simulation, () => simulation.civilizationSnapshot()?.supplyTargets.find((target) =>
    target.targetId === OUTPOST_TARGET
  )?.deliveryCountInWindow === 6, "six sustained deliveries");
  removeBridgeOutpostRoute(simulation);
  advanceUntil(simulation, () => simulation.civilizationRequirements()?.ready === true, "four current facts");
}

function driveSupplyOutage(simulation: Simulation): void {
  advanceUntil(simulation, () => simulation.civilizationSnapshot()?.supplyTargets.find((target) =>
    target.targetId === OUTPOST_TARGET
  )?.status === "grace", "grace start");
  simulation.tickSteps(79);
  expect(simulation.civilizationSnapshot()?.supplyTargets.find((target) => target.targetId === OUTPOST_TARGET))
    .toMatchObject({ status: "grace", graceTicks: 80 });
  simulation.tickSteps(1);
  expect(simulation.civilizationSnapshot()?.supplyTargets.find((target) => target.targetId === OUTPOST_TARGET))
    .toMatchObject({ status: "paused", graceTicks: 81 });
}
