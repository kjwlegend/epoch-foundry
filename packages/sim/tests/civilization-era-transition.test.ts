import { describe, expect, it } from "vitest";
import { decodeSaveGameV8State, encodeSaveGameV8 } from "../src";
import { CivilizationSimulation } from "../src/systems/civilization-simulation";
import { createCivilization, createV8Save, prepareQualified, TEST_CIVILIZATION_DEFINITION } from "./fixtures/civilization-definition";
import { TEST_SIMULATION_CONTENT } from "./fixtures/test-simulation-content";

describe("civilization era transition atomicity", () => {
  it("rejects incomplete facts with no state or event writes", () => {
    const simulation = createCivilization();
    const before = simulation.snapshot();
    const result = simulation.authorizeEraTransition();
    expect(result).toMatchObject({ ok: false, reason: "era-requirements-not-met", events: [] });
    expect(result.snapshot).toEqual(before);
    expect(simulation.drainEvents()).toEqual([]);
  });

  it("revalidates on the authorization tick and emits exactly three ordered events", () => {
    const simulation = createCivilization();
    prepareQualified(simulation);
    expect(simulation.snapshot().requirements.ready).toBe(true);
    const result = simulation.authorizeEraTransition();
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.events.map(({ event }) => event.type)).toEqual([
      "era.transition-authorized",
      "era.activated",
      "content.unlocked"
    ]);
    expect(result.events[2]?.event).toEqual({
      type: "content.unlocked",
      grantedContentIds: [
        "capability.frontier.outpost-operations",
        "objective.frontier.maintain-outpost"
      ]
    });
    const duplicate = simulation.authorizeEraTransition();
    expect(duplicate).toMatchObject({ ok: false, reason: "era-already-active", events: [] });
    expect(simulation.snapshot().grantedCapabilityIds).toEqual(["capability.frontier.outpost-operations"]);
  });

  it("clears stale ready state after the 81st low-rate tick and rechecks the same command atomically", () => {
    const simulation = createCivilization();
    prepareQualified(simulation);
    expect(simulation.snapshot().readyEraId).toBe("era.frontier");
    simulation.drainEvents();
    simulation.tickSteps(280);
    expect(simulation.snapshot()).toMatchObject({ readyEraId: null, requirements: { supplyQualified: false, ready: false } });
    expect(simulation.drainEvents().map(({ event }) => event.type)).toContain("settlement.supply-lost");
    const before = simulation.state();
    expect(simulation.authorizeEraTransition()).toMatchObject({ ok: false, reason: "era-requirements-not-met", events: [] });
    expect(simulation.state()).toEqual(before);
    expect(simulation.drainEvents()).toEqual([]);
    expect(simulation.acceptTargetedDelivery("supply-target.settlement.mvp-outpost-01", "item.wood-plank", 6).ok).toBe(true);
    simulation.tickSteps(1);
    expect(simulation.snapshot().readyEraId).toBe("era.frontier");
  });

  it("prevents repeated authorization after a validated save reload", () => {
    const simulation = createCivilization();
    prepareQualified(simulation);
    expect(simulation.authorizeEraTransition().ok).toBe(true);
    const save = createV8Save(simulation);
    const restored = decodeSaveGameV8State(encodeSaveGameV8(save, TEST_CIVILIZATION_DEFINITION, TEST_SIMULATION_CONTENT), TEST_CIVILIZATION_DEFINITION, TEST_SIMULATION_CONTENT);
    const reloaded = CivilizationSimulation.fromValidatedState(TEST_CIVILIZATION_DEFINITION, restored.civilizationState);
    expect(reloaded.authorizeEraTransition()).toMatchObject({ ok: false, reason: "era-already-active", events: [] });
  });
});
