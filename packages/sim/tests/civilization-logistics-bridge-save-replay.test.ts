import { describe, expect, it } from "vitest";
import { Simulation, decodeSaveGameV8 } from "../src";
import {
  BRIDGE_SIMULATION_CONTENT,
  CIVILIZATION_BRIDGE_DEFINITION,
  createBridgeOptions
} from "./fixtures/civilization-bridge-definition";
import {
  advanceUntil,
  placeBridgeOutpostRoute,
  placeBridgeWoodAndConverterRoutes,
  removeBridgeHeadquartersRoutes,
  removeBridgeOutpostRoute
} from "./fixtures/civilization-bridge-route";

const OUTPOST_TARGET = CIVILIZATION_BRIDGE_DEFINITION.settlement.project.targetId;
const FRONTIER_GRANTS = ["capability.frontier.outpost-operations"];
const FRONTIER_OBJECTIVES = ["objective.frontier.maintain-outpost"];

describe("bridge V8 save and replay continuity", () => {
  it("preserves Frontier through outage81+ V8 restore and recovery without regrant", () => {
    const simulation = prepareFrontierSimulation(77);
    driveOutageToPaused(simulation);
    const pausedTarget = simulation.civilizationSnapshot()?.supplyTargets.find((target) => target.targetId === OUTPOST_TARGET);
    expect(pausedTarget).toMatchObject({
      status: "paused",
      graceTicks: 81,
      qualificationTicks: 200,
      measurementWindowTicks: CIVILIZATION_BRIDGE_DEFINITION.settlement.sustainedSupply.measurementWindowTicks
    });
    expect(pausedTarget?.currentRatePerMinute).toBeLessThan(
      CIVILIZATION_BRIDGE_DEFINITION.settlement.sustainedSupply.targetRatePerMinute
    );
    expect(pausedTarget?.qualificationTicks).toBeGreaterThanOrEqual(
      CIVILIZATION_BRIDGE_DEFINITION.settlement.sustainedSupply.qualificationTicks
    );
    simulation.drainEvents();
    simulation.drainCivilizationEvents();
    const encoded = simulation.serializeSaveGameV8();
    expect(encoded).toBeTruthy();
    const restored = Simulation.fromSaveGameV8(encoded!, BRIDGE_SIMULATION_CONTENT, createBridgeOptions());
    expect(restored.snapshot()).toEqual(simulation.snapshot());
    expect(restored.civilizationSnapshot()).toEqual(simulation.civilizationSnapshot());
    expect(restored.civilizationSnapshot()).toMatchObject({
      activeEraId: "era.frontier",
      readyEraId: null,
      grantedCapabilityIds: FRONTIER_GRANTS,
      activeObjectiveIds: FRONTIER_OBJECTIVES
    });
    expect(restored.serializeSaveGameV8()).toBe(encoded);

    restored.drainCivilizationEvents();
    placeBridgeOutpostRoute(restored);
    advanceUntil(restored, () => restored.civilizationSnapshot()?.supplyTargets.find((target) =>
      target.targetId === OUTPOST_TARGET
    )?.status === "restored", "Frontier supply recovery");
    const recoveryEvents = restored.drainCivilizationEvents();
    expect(recoveryEvents.every(({ event }) =>
      event.type === "item.delivered"
    )).toBe(true);
    expect(recoveryEvents).toHaveLength(6);
    expect(restored.civilizationSnapshot()).toMatchObject({
      activeEraId: "era.frontier",
      readyEraId: null,
      grantedCapabilityIds: FRONTIER_GRANTS,
      activeObjectiveIds: FRONTIER_OBJECTIVES
    });
    expect(restored.civilizationSnapshot()?.supplyTargets.find((target) => target.targetId === OUTPOST_TARGET))
      .toMatchObject({ phase: "sustained", status: "restored", currentRatePerMinute: 18 });
  });

  it("keeps same-seed command, event, save, and post-save continuation bytes deterministic", () => {
    const left = new Simulation(78, BRIDGE_SIMULATION_CONTENT, createBridgeOptions());
    const right = new Simulation(78, BRIDGE_SIMULATION_CONTENT, createBridgeOptions());
    placeBridgeWoodAndConverterRoutes(left);
    placeBridgeWoodAndConverterRoutes(right);
    advanceUntilPair(left, right, () => Boolean(left.civilizationSnapshot()?.completedTechnologyIds.length), "wood mapping");
    const leftCommand = left.authorizeCivilizationConstruction(CIVILIZATION_BRIDGE_DEFINITION.headquarters.project.projectId);
    const rightCommand = right.authorizeCivilizationConstruction(CIVILIZATION_BRIDGE_DEFINITION.headquarters.project.projectId);
    expect(leftCommand).toEqual(rightCommand);
    left.drainEvents();
    right.drainEvents();
    left.drainCivilizationEvents();
    right.drainCivilizationEvents();
    for (let index = 0; index < 20; index += 1) compareContinuation(left, right);

    const encoded = left.serializeSaveGameV8();
    expect(encoded).toBeTruthy();
    const restored = Simulation.fromSaveGameV8(encoded!, BRIDGE_SIMULATION_CONTENT, createBridgeOptions());
    expect(restored.serializeSaveGameV8()).toBe(encoded);
    restored.drainEvents();
    restored.drainCivilizationEvents();
    for (let index = 0; index < 80; index += 1) {
      left.tickSteps(1);
      right.tickSteps(1);
      restored.tickSteps(1);
      expect(restored.snapshot()).toEqual(left.snapshot());
      expect(restored.civilizationSnapshot()).toEqual(left.civilizationSnapshot());
      expect(restored.serializeSaveGameV8()).toBe(left.serializeSaveGameV8());
      const leftEvents = left.drainEvents();
      const leftCivilizationEvents = left.drainCivilizationEvents();
      expect(eventOrder(restored.drainEvents())).toEqual(eventOrder(leftEvents));
      expect(restored.drainCivilizationEvents()).toEqual(leftCivilizationEvents);
      expect(right.snapshot()).toEqual(left.snapshot());
      expect(right.civilizationSnapshot()).toEqual(left.civilizationSnapshot());
      expect(right.drainEvents()).toEqual(leftEvents);
      expect(right.drainCivilizationEvents()).toEqual(leftCivilizationEvents);
    }
  });

  it("does not replay an accepted physical item and rejects V8 definition drift", () => {
    const simulation = new Simulation(80, BRIDGE_SIMULATION_CONTENT, createBridgeOptions());
    placeBridgeWoodAndConverterRoutes(simulation);
    advanceUntil(simulation, () => Boolean(simulation.civilizationSnapshot()?.completedTechnologyIds.length), "retry fixture mapping");
    expect(simulation.authorizeCivilizationConstruction(CIVILIZATION_BRIDGE_DEFINITION.headquarters.project.projectId)?.ok).toBe(true);
    let acceptedItemId: number | null = null;
    for (let index = 0; index <= 700 && acceptedItemId === null; index += 1) {
      simulation.tickSteps(1);
      acceptedItemId = simulation.civilizationBridgeDiagnostics().find((entry) =>
        entry.ok && entry.accountingPath === "construction" && entry.targetId === CIVILIZATION_BRIDGE_DEFINITION.headquarters.project.targetId
      )?.itemInstanceId ?? null;
    }
    expect(acceptedItemId).not.toBeNull();
    const before = simulation.civilizationSnapshot();
    removeBridgeHeadquartersRoutes(simulation);
    simulation.drainEvents();
    simulation.drainCivilizationEvents();
    const encoded = simulation.serializeSaveGameV8()!;
    const restored = Simulation.fromSaveGameV8(encoded, BRIDGE_SIMULATION_CONTENT, createBridgeOptions());
    expect(restored.civilizationSnapshot()).toEqual(before);
    expect(restored.snapshot().buildings.some((building) =>
      "item" in building && building.item?.id === acceptedItemId
    )).toBe(false);
    expect(restored.civilizationSnapshot()?.headquarters.project?.contributedItems).toEqual(
      before?.headquarters.project?.contributedItems
    );
    const beforeContinuation = restored.civilizationSnapshot();
    const beforeBaseContinuation = restored.snapshot();
    restored.drainEvents();
    expect(restored.drainCivilizationEvents()).toEqual([]);
    restored.tickSteps(1);
    const nextTickCivilizationEvents = restored.drainCivilizationEvents();
    expect(nextTickCivilizationEvents.some(({ event }) => event.type === "technology.completed")).toBe(false);
    expect(restored.civilizationSnapshot()?.completedTechnologyIds).toEqual(
      beforeContinuation?.completedTechnologyIds
    );
    expect(restored.civilizationSnapshot()?.activeEraId).toBe(beforeContinuation?.activeEraId);
    expect(restored.snapshot().deliveredByItem["item.wood-plank"]).toBe(beforeBaseContinuation.deliveredByItem["item.wood-plank"]);
    expect(restored.civilizationSnapshot()?.headquarters.project?.contributedItems).toEqual(
      beforeContinuation?.headquarters.project?.contributedItems
    );
    expect(restored.snapshot().buildings.some((building) =>
      "item" in building && building.item?.id === acceptedItemId
    )).toBe(false);
    expect(restored.drainEvents().filter(({ event }) => event.type === "item.delivered" && event.itemId === "item.wood-plank")).toEqual([]);
    expect(nextTickCivilizationEvents.filter(({ event }) => event.type === "item.delivered" && event.itemId === "item.wood-plank")).toEqual([]);

    const driftedSave = JSON.parse(encoded) as Record<string, unknown>;
    driftedSave.scenarioVersion = 2;
    expect(() => Simulation.fromSaveGameV8(
      JSON.stringify(driftedSave),
      BRIDGE_SIMULATION_CONTENT,
      createBridgeOptions()
    )).toThrow();
  });

  it("keeps the V8 field set closed and protects raw V7 bytes", () => {
    const simulation = new Simulation(79, BRIDGE_SIMULATION_CONTENT, createBridgeOptions());
    simulation.tickSteps(3);
    const rawV7 = simulation.serializeSave();
    const save = simulation.toSaveGameV8();
    expect(save?.schemaVersion).toBe(8);
    expect(Object.keys(save ?? {}).sort()).toEqual([
      "activeEraId", "activeObjectiveIds", "buildingRuntime", "buildings", "completedTechnologyIds",
      "contentVersion", "delivered", "deliveredByItem", "deliveryRecords", "fractionalTicks", "grantedCapabilityIds", "headquarters",
      "nextEventId", "nextItemId", "progression", "readyEraId", "rulesetVersion", "scenarioId", "scenarioVersion",
      "schemaVersion", "seed", "settlement", "supplyTargets", "tick", "worldBounds", "worldGenerationVersion"
    ]);
    expect(() => decodeSaveGameV8(rawV7, CIVILIZATION_BRIDGE_DEFINITION, BRIDGE_SIMULATION_CONTENT)).toThrow();
    expect(() => Simulation.fromSave(simulation.toSave(), BRIDGE_SIMULATION_CONTENT, createBridgeOptions())).toThrow("V7 save cannot restore civilization bridge state");
    expect(simulation.serializeSave()).toBe(rawV7);
  });

  it("rejects bidirectional V8 objective and technology fact drift", () => {
    const initialSimulation = new Simulation(81, BRIDGE_SIMULATION_CONTENT, createBridgeOptions());
    initialSimulation.tickSteps(3);
    const injectedTechnology = JSON.parse(initialSimulation.serializeSaveGameV8()!) as {
      completedTechnologyIds: string[];
      progression: { completedObjectiveIds: string[] };
    };
    injectedTechnology.completedTechnologyIds = [CIVILIZATION_BRIDGE_DEFINITION.transition.requiredTechnologyId];
    expect(injectedTechnology.progression.completedObjectiveIds).toEqual([]);
    expect(() => Simulation.fromSaveGameV8(
      JSON.stringify(injectedTechnology),
      BRIDGE_SIMULATION_CONTENT,
      createBridgeOptions()
    )).toThrow("objective and technology facts are inconsistent");

    const simulation = new Simulation(81, BRIDGE_SIMULATION_CONTENT, createBridgeOptions());
    placeBridgeWoodAndConverterRoutes(simulation);
    advanceUntil(simulation, () => Boolean(simulation.civilizationSnapshot()?.completedTechnologyIds.length), "V8 consistency mapping");
    const encoded = simulation.serializeSaveGameV8()!;
    const legalSave = JSON.parse(encoded) as {
      progression: { completedObjectiveIds: string[] };
      completedTechnologyIds: string[];
    };
    expect(legalSave.progression.completedObjectiveIds).toContain("objective.research.wood");
    expect(legalSave.completedTechnologyIds).toContain(CIVILIZATION_BRIDGE_DEFINITION.transition.requiredTechnologyId);

    const technologyFalse = JSON.parse(encoded) as typeof legalSave;
    technologyFalse.completedTechnologyIds = [];
    expect(() => Simulation.fromSaveGameV8(
      JSON.stringify(technologyFalse),
      BRIDGE_SIMULATION_CONTENT,
      createBridgeOptions()
    )).toThrow("objective and technology facts are inconsistent");

    expect(() => Simulation.fromSaveGameV8(
      encoded,
      BRIDGE_SIMULATION_CONTENT,
      { composition: createBridgeOptions().composition }
    )).toThrow("objective and technology facts are inconsistent");
  });
});

function prepareFrontierSimulation(seed: number): Simulation {
  const simulation = new Simulation(seed, BRIDGE_SIMULATION_CONTENT, createBridgeOptions());
  placeBridgeWoodAndConverterRoutes(simulation);
  advanceUntil(simulation, () => Boolean(simulation.civilizationSnapshot()?.completedTechnologyIds.length), "wood mapping");
  expect(simulation.authorizeCivilizationConstruction(CIVILIZATION_BRIDGE_DEFINITION.headquarters.project.projectId)?.ok).toBe(true);
  advanceUntil(simulation, () => simulation.civilizationSnapshot()?.headquarters.levelId === "headquarters-level.fireseed-awakened", "HQ awakening");
  expect(simulation.authorizeCivilizationConstruction(CIVILIZATION_BRIDGE_DEFINITION.settlement.project.projectId)?.ok).toBe(true);
  advanceUntil(simulation, () => simulation.civilizationSnapshot()?.settlement.project?.status === "completed", "outpost construction");
  advanceUntil(simulation, () => simulation.civilizationSnapshot()?.supplyTargets.find((target) => target.targetId === OUTPOST_TARGET)?.deliveryCountInWindow === 6, "six sustained deliveries");
  removeBridgeOutpostRoute(simulation);
  advanceUntil(simulation, () => simulation.civilizationRequirements()?.ready === true, "four current facts");
  expect(simulation.authorizeFrontierTransition()?.ok).toBe(true);
  simulation.drainEvents();
  simulation.drainCivilizationEvents();
  return simulation;
}

function driveOutageToPaused(simulation: Simulation): void {
  advanceUntil(simulation, () => simulation.civilizationSnapshot()?.supplyTargets.find((target) => target.targetId === OUTPOST_TARGET)?.status === "grace", "grace start");
  simulation.tickSteps(79);
  expect(simulation.civilizationSnapshot()?.supplyTargets.find((target) => target.targetId === OUTPOST_TARGET)).toMatchObject({ status: "grace", graceTicks: 80 });
  simulation.tickSteps(1);
  expect(simulation.civilizationSnapshot()?.supplyTargets.find((target) => target.targetId === OUTPOST_TARGET)).toMatchObject({ status: "paused", graceTicks: 81 });
}

function advanceUntilPair(
  left: Simulation,
  right: Simulation,
  predicate: () => boolean,
  label: string
): void {
  for (let index = 0; index <= 2_000; index += 1) {
    if (predicate()) return;
    left.tickSteps(1);
    right.tickSteps(1);
    expect(right.snapshot()).toEqual(left.snapshot());
    expect(right.civilizationSnapshot()).toEqual(left.civilizationSnapshot());
  }
  throw new Error(`Pair did not reach ${label}`);
}

function compareContinuation(left: Simulation, right: Simulation): void {
  left.tickSteps(1);
  right.tickSteps(1);
  expect(right.snapshot()).toEqual(left.snapshot());
  expect(right.civilizationSnapshot()).toEqual(left.civilizationSnapshot());
  expect(right.serializeSaveGameV8()).toBe(left.serializeSaveGameV8());
  expect(right.drainEvents()).toEqual(left.drainEvents());
  expect(right.drainCivilizationEvents()).toEqual(left.drainCivilizationEvents());
}

function eventOrder(events: readonly { readonly eventId: number; readonly tick: number; readonly sequenceInTick: number; readonly event: unknown }[]): readonly unknown[] {
  return events.map(({ eventId: _eventId, ...ordered }) => ordered);
}
