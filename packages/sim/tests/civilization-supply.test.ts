import { describe, expect, it } from "vitest";
import { decodeSaveGameV8State, encodeSaveGameV8, validateCivilizationState } from "../src";
import { CivilizationSimulation } from "../src/systems/civilization-simulation";
import { createCivilization, createV8Save, prepareOutpost, prepareQualified, TEST_CIVILIZATION_DEFINITION, TEST_OUTPOST_TARGET, TEST_PLANK } from "./fixtures/civilization-definition";
import { TEST_SIMULATION_CONTENT } from "./fixtures/test-simulation-content";

describe("injected civilization construction and supply definition", () => {
  it("keeps the shared outpost target ledger-separated at the phase boundary", () => {
    const simulation = createCivilization();
    const outpostProject = TEST_CIVILIZATION_DEFINITION.settlement.project;
    const authorization = simulation.authorizeConstruction(outpostProject.projectId, TEST_OUTPOST_TARGET);
    expect(authorization.ok).toBe(false);
    expect(authorization).toMatchObject({ reason: "technology-required" });

    const headquarters = TEST_CIVILIZATION_DEFINITION.headquarters.project;
    expect(simulation.authorizeConstruction(headquarters.projectId, headquarters.targetId).ok).toBe(true);
    expect(simulation.acceptTargetedDelivery(headquarters.targetId, TEST_PLANK, 4).ok).toBe(true);
    simulation.tickSteps(59);
    expect(simulation.snapshot().headquarters).toMatchObject({ levelId: "headquarters-level.fireseed-core", project: { progressTicks: 59, status: "constructing" } });
    simulation.tickSteps(1);
    expect(simulation.snapshot().headquarters.levelId).toBe("headquarters-level.fireseed-awakened");
    expect(simulation.authorizeConstruction(outpostProject.projectId, TEST_OUTPOST_TARGET).ok).toBe(true);
    expect(simulation.acceptTargetedDelivery(TEST_OUTPOST_TARGET, TEST_PLANK, 6).ok).toBe(true);
    expect(simulation.snapshot().supplyTargets.find((target) => target.targetId === TEST_OUTPOST_TARGET)).toMatchObject({
      phase: "construction",
      deliveryCountInWindow: 0,
      qualificationTicks: 0
    });

    simulation.tickSteps(59);
    expect(simulation.snapshot().settlement).toMatchObject({ stageId: "settlement-stage.dormant", project: { progressTicks: 59, status: "constructing" } });
    simulation.tickSteps(1);
    const completed = simulation.snapshot();
    expect(completed.settlement.stageId).toBe("settlement-stage.outpost");
    expect(completed.supplyTargets.find((target) => target.targetId === TEST_OUTPOST_TARGET)).toMatchObject({
      phase: "sustained",
      status: "idle",
      deliveryCountInWindow: 0,
      qualificationTicks: 0,
      graceTicks: 0
    });
    expect(completed.requirements).toEqual({
      technologyCompleted: true,
      headquartersAwakened: true,
      settlementOutpost: true,
      supplyQualified: false,
      ready: false
    });

    const nextDelivery = simulation.acceptTargetedDelivery(TEST_OUTPOST_TARGET, TEST_PLANK, 6);
    expect(nextDelivery.ok).toBe(true);
    expect(simulation.snapshot().supplyTargets.find((target) => target.targetId === TEST_OUTPOST_TARGET)).toMatchObject({
      phase: "sustained",
      deliveryCountInWindow: 6,
      qualificationTicks: 0
    });
  });

  it("uses 400 ticks, 18/min, and 200 qualified ticks from the port", () => {
    const simulation = createCivilization();
    prepareOutpost(simulation);
    expect(simulation.acceptTargetedDelivery(TEST_OUTPOST_TARGET, TEST_PLANK, 6).ok).toBe(true);
    simulation.tickSteps(199);
    expect(simulation.supplyTarget(TEST_OUTPOST_TARGET)).toMatchObject({
      currentRatePerMinute: 18,
      measurementWindowTicks: 400,
      qualificationTicks: 199,
      qualificationTicksRequired: 200,
      status: "qualifying"
    });
    simulation.tickSteps(1);
    expect(simulation.supplyTarget(TEST_OUTPOST_TARGET)).toMatchObject({
      currentRatePerMinute: 18,
      qualificationTicks: 200,
      status: "qualified"
    });
    expect(simulation.requirements().supplyQualified).toBe(true);
  });

  it("rejects HQ and outpost overdelivery atomically at the remaining capacity", () => {
    const simulation = createCivilization();
    expect(simulation.authorizeConstruction(TEST_CIVILIZATION_DEFINITION.headquarters.project.projectId, TEST_CIVILIZATION_DEFINITION.headquarters.project.targetId).ok).toBe(true);
    const beforeHq = simulation.state();
    expect(simulation.acceptTargetedDelivery(TEST_CIVILIZATION_DEFINITION.headquarters.project.targetId, TEST_PLANK, 5)).toMatchObject({ ok: false, reason: "invalid-delivery-amount", events: [] });
    expect(simulation.state()).toEqual(beforeHq);
    expect(simulation.drainEvents()).toEqual([]);
    expect(simulation.acceptTargetedDelivery(TEST_CIVILIZATION_DEFINITION.headquarters.project.targetId, TEST_PLANK, 4).ok).toBe(true);
    const constructionSave = createV8Save(simulation);
    expect(() => decodeSaveGameV8State(
      encodeSaveGameV8(constructionSave, TEST_CIVILIZATION_DEFINITION, TEST_SIMULATION_CONTENT),
      TEST_CIVILIZATION_DEFINITION,
      TEST_SIMULATION_CONTENT
    )).not.toThrow();
    simulation.tickSteps(60);
    expect(simulation.authorizeConstruction(TEST_CIVILIZATION_DEFINITION.settlement.project.projectId, TEST_OUTPOST_TARGET).ok).toBe(true);
    simulation.drainEvents();
    const beforeOutpost = simulation.state();
    expect(simulation.acceptTargetedDelivery(TEST_OUTPOST_TARGET, TEST_PLANK, 7)).toMatchObject({ ok: false, reason: "invalid-delivery-amount", events: [] });
    expect(simulation.state()).toEqual(beforeOutpost);
    expect(simulation.drainEvents()).toEqual([]);
    expect(simulation.acceptTargetedDelivery(TEST_OUTPOST_TARGET, TEST_PLANK, 6).ok).toBe(true);
  });

  it("keeps grace ticks 1-80 qualified and loses on tick 81", () => {
    const simulation = createCivilization();
    prepareQualified(simulation);
    simulation.tickSteps(200);
    expect(simulation.supplyTarget(TEST_OUTPOST_TARGET)).toMatchObject({ status: "grace", graceTicks: 1 });
    simulation.tickSteps(79);
    expect(simulation.supplyTarget(TEST_OUTPOST_TARGET)).toMatchObject({ status: "grace", graceTicks: 80 });
    expect(simulation.requirements().supplyQualified).toBe(true);
    simulation.tickSteps(1);
    expect(simulation.supplyTarget(TEST_OUTPOST_TARGET)).toMatchObject({ status: "paused", graceTicks: 81, interruptionReason: "grace-expired" });
    expect(simulation.requirements().supplyQualified).toBe(false);
    expect(simulation.drainEvents().map(({ event }) => event.type)).toContain("settlement.supply-lost");
  });

  it("recovers during grace tick 80 without paused or lost", () => {
    const simulation = createCivilization();
    prepareQualified(simulation);
    simulation.tickSteps(279);
    expect(simulation.supplyTarget(TEST_OUTPOST_TARGET)).toMatchObject({ status: "grace", graceTicks: 80 });
    simulation.drainEvents();
    expect(simulation.acceptTargetedDelivery(TEST_OUTPOST_TARGET, TEST_PLANK, 6).ok).toBe(true);
    const graceState = simulation.state();
    const graceSave = createV8Save(simulation);
    expect(decodeSaveGameV8State(
      encodeSaveGameV8(graceSave, TEST_CIVILIZATION_DEFINITION, TEST_SIMULATION_CONTENT),
      TEST_CIVILIZATION_DEFINITION,
      TEST_SIMULATION_CONTENT
    ).civilizationState.supplyTargets.find((target) => target.targetId === TEST_OUTPOST_TARGET)).toMatchObject({
      status: "grace",
      graceTicks: 80,
      interruptionReason: "below-target-rate"
    });
    const validatedGrace = validateCivilizationState(graceState, TEST_CIVILIZATION_DEFINITION);
    const restoredGrace = CivilizationSimulation.fromValidatedState(TEST_CIVILIZATION_DEFINITION, validatedGrace);
    expect(restoredGrace.supplyTarget(TEST_OUTPOST_TARGET)).toMatchObject({
      status: "grace",
      graceTicks: 80,
      interruptionReason: "below-target-rate",
      currentRatePerMinute: 18
    });
    restoredGrace.tickSteps(1);
    expect(restoredGrace.supplyTarget(TEST_OUTPOST_TARGET)?.status).toBe("restored");
    simulation.tickSteps(1);
    expect(simulation.supplyTarget(TEST_OUTPOST_TARGET)).toMatchObject({ status: "restored", graceTicks: 0, currentRatePerMinute: 18 });
    expect(simulation.requirements().supplyQualified).toBe(true);
    expect(simulation.drainEvents().map(({ event }) => event.type)).not.toEqual(expect.arrayContaining(["settlement.supply-lost"]));
  });

  it("recovers without a restored event and uses the real window for qualification", () => {
    const simulation = createCivilization();
    prepareQualified(simulation);
    simulation.tickSteps(280);
    expect(simulation.supplyTarget(TEST_OUTPOST_TARGET)?.status).toBe("paused");
    simulation.drainEvents();
    expect(simulation.acceptTargetedDelivery(TEST_OUTPOST_TARGET, TEST_PLANK, 6).ok).toBe(true);
    const pausedState = simulation.state();
    const pausedSave = createV8Save(simulation);
    expect(decodeSaveGameV8State(
      encodeSaveGameV8(pausedSave, TEST_CIVILIZATION_DEFINITION, TEST_SIMULATION_CONTENT),
      TEST_CIVILIZATION_DEFINITION,
      TEST_SIMULATION_CONTENT
    ).civilizationState.supplyTargets.find((target) => target.targetId === TEST_OUTPOST_TARGET)).toMatchObject({
      status: "paused",
      graceTicks: 81,
      interruptionReason: "grace-expired"
    });
    const validatedPaused = validateCivilizationState(pausedState, TEST_CIVILIZATION_DEFINITION);
    const restoredPaused = CivilizationSimulation.fromValidatedState(TEST_CIVILIZATION_DEFINITION, validatedPaused);
    expect(restoredPaused.supplyTarget(TEST_OUTPOST_TARGET)).toMatchObject({
      status: "paused",
      graceTicks: 81,
      interruptionReason: "grace-expired",
      currentRatePerMinute: 18
    });
    restoredPaused.tickSteps(1);
    expect(restoredPaused.supplyTarget(TEST_OUTPOST_TARGET)?.status).toBe("restored");
    simulation.tickSteps(1);
    expect(simulation.supplyTarget(TEST_OUTPOST_TARGET)).toMatchObject({ status: "restored", qualificationTicks: 200, currentRatePerMinute: 18 });
    expect(simulation.requirements().supplyQualified).toBe(true);
    expect(simulation.drainEvents().some(({ event }) => event.type.endsWith("restored"))).toBe(false);
    simulation.tickSteps(1);
    expect(simulation.supplyTarget(TEST_OUTPOST_TARGET)?.status).toBe("qualified");
  });

  it("does not treat a restored label below the definition threshold as qualified", () => {
    const source = createCivilization();
    prepareOutpost(source);
    const sourceState = source.state();
    const dirty = {
      ...sourceState,
      supplyTargets: sourceState.supplyTargets.map((target) => target.targetId === TEST_OUTPOST_TARGET
        ? { ...target, phase: "sustained" as const, status: "qualifying" as const, qualifiedTicks: 120, interruptionReason: "below-target-rate" as const, deliveries: [] }
        : target)
    };
    const simulation = CivilizationSimulation.fromValidatedState(TEST_CIVILIZATION_DEFINITION, validateCivilizationState(dirty, TEST_CIVILIZATION_DEFINITION));
    simulation.tickSteps(1);
    expect(simulation.supplyTarget(TEST_OUTPOST_TARGET)).toMatchObject({ status: "grace", graceTicks: 1, qualificationTicks: 120 });
    simulation.tickSteps(79);
    expect(simulation.supplyTarget(TEST_OUTPOST_TARGET)).toMatchObject({ status: "grace", graceTicks: 80, qualificationTicks: 120 });
    simulation.tickSteps(1);
    expect(simulation.supplyTarget(TEST_OUTPOST_TARGET)).toMatchObject({ status: "paused", graceTicks: 81, qualificationTicks: 120 });
    simulation.drainEvents();
    expect(simulation.acceptTargetedDelivery(TEST_OUTPOST_TARGET, TEST_PLANK, 6).ok).toBe(true);
    simulation.tickSteps(1);
    expect(simulation.supplyTarget(TEST_OUTPOST_TARGET)).toMatchObject({ status: "restored", qualificationTicks: 120, currentRatePerMinute: 18 });
    expect(simulation.requirements()).toMatchObject({ supplyQualified: false, ready: false });
    expect(simulation.authorizeEraTransition()).toMatchObject({ ok: false, reason: "era-requirements-not-met", events: [] });
    simulation.tickSteps(1);
    expect(simulation.supplyTarget(TEST_OUTPOST_TARGET)?.status).toBe("qualifying");
    expect(simulation.drainEvents().map(({ event }) => event.type)).not.toContain("settlement.supply-qualified");
    simulation.tickSteps(81);
    expect(simulation.supplyTarget(TEST_OUTPOST_TARGET)?.status).toBe("qualified");
    expect(simulation.requirements().ready).toBe(true);
  });

  it("keeps a below-rate qualifying delivery transient valid before the next tick", () => {
    const simulation = createCivilization();
    prepareOutpost(simulation);
    expect(simulation.acceptTargetedDelivery(TEST_OUTPOST_TARGET, TEST_PLANK, 1).ok).toBe(true);
    expect(simulation.supplyTarget(TEST_OUTPOST_TARGET)).toMatchObject({
      status: "qualifying",
      interruptionReason: "below-target-rate",
      currentRatePerMinute: 3
    });
    expect(() => validateCivilizationState(simulation.state(), TEST_CIVILIZATION_DEFINITION)).not.toThrow();
  });

  it("rejects a grace state whose target rate is met only by old deliveries", () => {
    const source = createCivilization();
    prepareQualified(source);
    const state = source.state();
    const dirty = {
      ...state,
      supplyTargets: state.supplyTargets.map((target) => target.targetId === TEST_OUTPOST_TARGET
        ? { ...target, status: "grace" as const, graceTicks: 1, interruptionReason: "below-target-rate" as const }
        : target)
    };
    expect(() => validateCivilizationState(dirty, TEST_CIVILIZATION_DEFINITION)).toThrow();
  });

  it("restores a validated paused state below 200 without granting era readiness", () => {
    const source = createCivilization();
    prepareOutpost(source);
    const sourceState = source.state();
    const dirty = {
      ...sourceState,
      supplyTargets: sourceState.supplyTargets.map((target) => target.targetId === TEST_OUTPOST_TARGET
        ? {
            ...target,
            phase: "sustained" as const,
            status: "paused" as const,
            qualifiedTicks: 199,
            graceTicks: 81,
            interruptionReason: "grace-expired" as const,
            deliveries: [{ tick: sourceState.tick, itemId: TEST_PLANK as typeof target.itemId, amount: 6 }]
          }
        : target)
    };
    const validated = validateCivilizationState(dirty, TEST_CIVILIZATION_DEFINITION);
    const simulation = CivilizationSimulation.fromValidatedState(TEST_CIVILIZATION_DEFINITION, validated);
    simulation.tickSteps(1);
    expect(simulation.supplyTarget(TEST_OUTPOST_TARGET)).toMatchObject({ status: "restored", currentRatePerMinute: 18 });
    expect(simulation.supplyTarget(TEST_OUTPOST_TARGET)?.qualificationTicks).toBeLessThan(200);
    expect(simulation.requirements()).toMatchObject({ supplyQualified: false, ready: false });
    const before = simulation.state();
    expect(simulation.authorizeEraTransition()).toMatchObject({ ok: false, reason: "era-requirements-not-met", events: [] });
    expect(simulation.state()).toEqual(before);
    expect(simulation.drainEvents().some(({ event }) => event.type.endsWith("restored"))).toBe(false);
    simulation.tickSteps(1);
    expect(simulation.supplyTarget(TEST_OUTPOST_TARGET)?.status).toBe("qualifying");
    expect(simulation.requirements().supplyQualified).toBe(false);
  });
});
