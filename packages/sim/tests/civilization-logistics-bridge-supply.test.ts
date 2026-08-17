import { describe, expect, it } from "vitest";
import { Simulation, createCivilizationLogisticsBridgeComposition, type BuildingState, type ItemId, type SimulationContent } from "../src";
import { compileSimulationContent } from "../src/domain/simulation-content";
import { createTransportTopology, runTransferStage } from "../src/systems/transport-system";
import {
  BRIDGE_SIMULATION_CONTENT,
  CIVILIZATION_BRIDGE_DEFINITION,
  CONTROLLED_OBJECTIVE_TECHNOLOGY_MAPPING,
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
const PLANK_ID = "item.wood-plank";
const WOOD_ID = "item.wood";
const SPLITTER_ID = "building.test.splitter" as const;

const SPLITTER_CONTENT: SimulationContent = {
  ...BRIDGE_SIMULATION_CONTENT,
  buildings: [...BRIDGE_SIMULATION_CONTENT.buildings, {
    id: SPLITTER_ID,
    runtimeKind: "splitter",
    behavior: "transport.round-robin-splitter-v1",
    placeable: true,
    footprint: [{ right: 0, back: 0 }],
    ports: [
      { id: "input.back", kind: "input", side: "back", offset: { right: 0, back: 1 } },
      { id: "output.left", kind: "output", side: "left", offset: { right: -1, back: 0 } },
      { id: "output.right", kind: "output", side: "right", offset: { right: 1, back: 0 } }
    ],
    stats: {}
  }],
  initiallyUnlockedContentIds: [...BRIDGE_SIMULATION_CONTENT.initiallyUnlockedContentIds, SPLITTER_ID]
};

describe("bridge construction and sustained phase boundary", () => {
  it("accepts outpost construction items 1..6, retains item 7, and opens sustained on the next tick", () => {
    const simulation = new Simulation(44, BRIDGE_SIMULATION_CONTENT, createBridgeOptions());
    authorizeOutpost(simulation);
    simulation.drainEvents();
    simulation.drainCivilizationEvents();
    const acceptedIds: number[] = [];
    let sawOverdelivery = false;
    let sawProgress59 = false;
    let sawProgress60 = false;
    let sawSustainedDelivery = false;
    let retainedSeventhItemId: number | null = null;
    let retainedSeventhTick: number | null = null;
    let completionTick: number | null = null;
    let firstSustainedItemId: number | null = null;
    let firstSustainedTick: number | null = null;
    for (let index = 0; index <= 700; index += 1) {
      const before = simulation.snapshot();
      simulation.tickSteps(1);
      const after = simulation.snapshot();
      const tickEvents = simulation.drainEvents();
      const baseDeliveryEvents = tickEvents.filter(({ event }) => event.type === "item.delivered");
      expect(after.delivered - before.delivered).toBe(baseDeliveryEvents.length);
      const diagnostics = simulation.civilizationBridgeDiagnostics()
        .filter((entry) => entry.targetId === OUTPOST_TARGET);
      for (const diagnostic of diagnostics) {
        if (diagnostic.reason === "overdelivery") {
          sawOverdelivery = true;
          retainedSeventhItemId ??= diagnostic.itemInstanceId;
          retainedSeventhTick ??= simulation.tick;
          expect(diagnostic.sourceRetained).toBe(true);
          const lastBelt = simulation.getBuilding({ x: 10, y: 8 });
          expect(lastBelt && "item" in lastBelt ? lastBelt.item?.id : undefined).toBe(diagnostic.itemInstanceId);
        }
        if (!diagnostic.ok) continue;
        if (diagnostic.accountingPath === "construction") {
          acceptedIds.push(diagnostic.itemInstanceId);
          expect(diagnostic.itemId).toBe(PLANK_ID);
          expect(diagnostic.sourceRetained).toBe(false);
          expect(after.buildings.some((building) =>
            "item" in building && building.item?.id === diagnostic.itemInstanceId
          )).toBe(false);
        }
        if (diagnostic.accountingPath === "sustained") {
          sawSustainedDelivery = true;
          expect(acceptedIds).toHaveLength(6);
          firstSustainedItemId ??= diagnostic.itemInstanceId;
          firstSustainedTick ??= simulation.tick;
          expect(acceptedIds).not.toContain(diagnostic.itemInstanceId);
        }
      }
      const snapshot = simulation.civilizationSnapshot()!;
      const project = snapshot.settlement.project!;
      if (project.progressTicks === 59) {
        sawProgress59 = true;
        expect(project.status).toBe("constructing");
        expect(snapshot.settlement.stageId).toBe("settlement-stage.dormant");
        expect(snapshot.supplyTargets.find((target) => target.targetId === OUTPOST_TARGET))
          .toMatchObject({ phase: "construction", deliveryCountInWindow: 0 });
      }
      if (project.progressTicks === 60 && !sawProgress60) {
        sawProgress60 = true;
        completionTick = simulation.tick;
        expect(project.status).toBe("completed");
        expect(snapshot.settlement.stageId).toBe("settlement-stage.outpost");
        expect(snapshot.supplyTargets.find((target) => target.targetId === OUTPOST_TARGET))
          .toMatchObject({ phase: "sustained", deliveryCountInWindow: 0 });
      }
      if (sawProgress60 && sawSustainedDelivery) break;
    }
    expect(acceptedIds).toHaveLength(6);
    expect(new Set(acceptedIds).size).toBe(6);
    expect(sawOverdelivery).toBe(true);
    expect(sawProgress59).toBe(true);
    expect(sawProgress60).toBe(true);
    expect(sawSustainedDelivery).toBe(true);
    expect(retainedSeventhItemId).not.toBeNull();
    expect(firstSustainedItemId).toBe(retainedSeventhItemId);
    expect(firstSustainedTick).toBe(completionTick! + 1);
    expect(retainedSeventhTick).toBeLessThan(completionTick!);
  });

  it("proves 6/400=18, q199/q200, grace 1..80/81, and V8 recovery parity", () => {
    const simulation = new Simulation(45, BRIDGE_SIMULATION_CONTENT, createBridgeOptions());
    authorizeOutpost(simulation);
    advanceUntil(
      simulation,
      () => simulation.civilizationSnapshot()?.settlement.project?.status === "completed",
      "outpost completion"
    );
    const target = () => simulation.civilizationSnapshot()!.supplyTargets.find((entry) => entry.targetId === OUTPOST_TARGET)!;
    advanceUntil(simulation, () => target().deliveryCountInWindow === 6, "six sustained deliveries");
    expect(target()).toMatchObject({ phase: "sustained", deliveryCountInWindow: 6, currentRatePerMinute: 18 });
    removeBridgeOutpostRoute(simulation);

    advanceUntil(simulation, () => target().qualificationTicks === 199, "qualification tick 199");
    expect(target()).toMatchObject({ status: "qualifying", qualificationTicks: 199, currentRatePerMinute: 18 });
    expect(simulation.civilizationRequirements()?.supplyQualified).toBe(false);
    simulation.tickSteps(1);
    expect(target()).toMatchObject({ status: "qualified", qualificationTicks: 200, currentRatePerMinute: 18 });
    expect(simulation.civilizationRequirements()?.supplyQualified).toBe(true);

    advanceUntil(simulation, () => target().status === "grace", "grace start");
    expect(target().graceTicks).toBe(1);
    for (let grace = 2; grace <= 80; grace += 1) {
      simulation.tickSteps(1);
      expect(target().status).toBe("grace");
      expect(target().graceTicks).toBe(grace);
    }
    simulation.tickSteps(1);
    expect(target()).toMatchObject({ status: "paused", graceTicks: 81 });

    placeBridgeOutpostRoute(simulation);
    advanceUntil(simulation, () => target().status === "restored", "supply recovery");
    expect(target()).toMatchObject({ phase: "sustained", status: "restored", currentRatePerMinute: 18 });
    const beforeRestore = simulation.snapshot();
    const beforeRestoreCiv = simulation.civilizationSnapshot();
    const encoded = simulation.serializeSaveGameV8();
    expect(encoded).toBeTruthy();
    const restored = Simulation.fromSaveGameV8(encoded!, BRIDGE_SIMULATION_CONTENT, createBridgeOptions());
    expect(restored.snapshot()).toEqual(beforeRestore);
    expect(restored.civilizationSnapshot()).toEqual(beforeRestoreCiv);
    expect(restored.toSaveGameV8()).toBeTruthy();
    simulation.drainEvents();
    simulation.drainCivilizationEvents();
    restored.drainEvents();
    restored.drainCivilizationEvents();
    simulation.tickSteps(1);
    restored.tickSteps(1);
    expect(restored.snapshot()).toEqual(simulation.snapshot());
    expect(restored.civilizationSnapshot()).toEqual(simulation.civilizationSnapshot());
    expect(restored.drainEvents()).toEqual(simulation.drainEvents());
    expect(restored.drainCivilizationEvents()).toEqual(simulation.drainCivilizationEvents());
  });

  it("does not let the outpost anchor masquerade as its physical input port", () => {
    const composition = createCivilizationLogisticsBridgeComposition(
      CIVILIZATION_BRIDGE_DEFINITION,
      [
        { receiverDefinitionId: CIVILIZATION_BRIDGE_DEFINITION.headquarters.buildingId, position: { x: 0, y: 0 } },
        { receiverDefinitionId: CIVILIZATION_BRIDGE_DEFINITION.settlement.definitionId, position: { x: 12, y: 8 } }
      ]
    );
    const simulation = new Simulation(49, BRIDGE_SIMULATION_CONTENT, {
      composition,
      objectiveTechnologyMapping: CONTROLLED_OBJECTIVE_TECHNOLOGY_MAPPING
    });
    authorizeOutpost(simulation);
    advanceUntil(simulation, () => {
      const predecessor = simulation.getBuilding({ x: 10, y: 8 });
      return predecessor?.kind === "belt" && predecessor.item?.itemId === PLANK_ID;
    }, "retained plank at physical input predecessor");
    expect(simulation.civilizationSnapshot()?.settlement.project?.contributedItems).toEqual([
      { itemId: PLANK_ID, amount: 0 }
    ]);
    expect(simulation.civilizationBridgeDiagnostics().some((entry) => entry.targetId === OUTPOST_TARGET)).toBe(false);
    expect(simulation.getBuilding({ x: 10, y: 8 })?.kind).toBe("belt");
    expect(simulation.getBuilding({ x: 12, y: 8 })).toBeNull();
  });

  it("does not report a physical outpost receiver as a legacy hub", () => {
    const splitterId = "building.test.splitter" as const;
    const content: SimulationContent = {
      ...BRIDGE_SIMULATION_CONTENT,
      buildings: [...BRIDGE_SIMULATION_CONTENT.buildings, {
        id: splitterId,
        runtimeKind: "splitter",
        behavior: "transport.round-robin-splitter-v1",
        placeable: true,
        footprint: [{ right: 0, back: 0 }],
        ports: [
          { id: "input.back", kind: "input", side: "back", offset: { right: 0, back: 1 } },
          { id: "output.left", kind: "output", side: "left", offset: { right: -1, back: 0 } },
          { id: "output.right", kind: "output", side: "right", offset: { right: 1, back: 0 } }
        ],
        stats: {}
      }],
      initiallyUnlockedContentIds: [...BRIDGE_SIMULATION_CONTENT.initiallyUnlockedContentIds, splitterId]
    };
    const splitter: Extract<BuildingState, { kind: "splitter" }> = {
      kind: "splitter",
      buildingId: splitterId,
      position: { x: 12, y: 8 },
      direction: 0,
      item: { id: 1, itemId: PLANK_ID, progress: 1_000 },
      nextOutputPortId: "output.left"
    };
    const compiled = compileSimulationContent(content);
    const topology = createTransportTopology(
      [splitter],
      () => null,
      compiled,
      [{ position: { x: 11, y: 8 }, endpoint: {
        receiverDefinitionId: CIVILIZATION_BRIDGE_DEFINITION.settlement.definitionId,
        anchor: CIVILIZATION_BRIDGE_DEFINITION.settlement.position,
        inputPortId: "input.primary"
      } }]
    );
    let resolvedCandidate: unknown;
    const results = runTransferStage(
      [splitter],
      compiled,
      (_kind, _sourceIndex, _targetIndex, _itemId, _reason, candidate) => {
        resolvedCandidate = candidate;
        return true;
      },
      topology
    );
    expect(results[0]?.attempts[0]).toMatchObject({
      outcome: "delivered",
      targetPosition: { x: 11, y: 8 },
      targetIsHub: false
    });
    expect(resolvedCandidate).toMatchObject({
      receiver: { receiverDefinitionId: CIVILIZATION_BRIDGE_DEFINITION.settlement.definitionId }
    });
  });

  it("accounts a targeted HQ splitter delivery once with no Base delivery", () => {
    const simulation = new Simulation(50, SPLITTER_CONTENT, createBridgeOptions());
    authorizeActiveHeadquarters(simulation);
    const source = placeReadySplitter(simulation, { x: 1, y: 0 }, PLANK_ID);
    const before = simulation.snapshot();
    const beforeCivilization = simulation.civilizationSnapshot()!;
    simulation.drainEvents();
    simulation.drainCivilizationEvents();

    simulation.tickSteps(1);

    const diagnostics = simulation.civilizationBridgeDiagnostics();
    expect(diagnostics).toHaveLength(1);
    expect(diagnostics[0]).toMatchObject({
      ok: true,
      accountingPath: "construction",
      source: { position: { x: 1, y: 0 }, portId: "output.left" },
      receiver: { receiverDefinitionId: "building.hub", anchor: { x: 0, y: 0 }, inputPortId: "input.all" },
      targetId: CIVILIZATION_BRIDGE_DEFINITION.headquarters.project.targetId,
      itemInstanceId: source.id,
      itemId: PLANK_ID,
      tick: simulation.tick,
      order: 0,
      sourceRetained: false
    });
    const after = simulation.snapshot();
    expect(after.delivered).toBe(before.delivered);
    expect(after.deliveredByItem[PLANK_ID]).toBe(before.deliveredByItem[PLANK_ID]);
    expect(simulation.civilizationSnapshot()!.headquarters.project!.contributedItems[0]!.amount -
      beforeCivilization.headquarters.project!.contributedItems[0]!.amount).toBe(1);
    expect(simulation.drainEvents().filter(({ event }) => event.type === "item.delivered")).toEqual([]);
    expect(simulation.drainCivilizationEvents().filter(({ event }) => event.type === "item.delivered")).toHaveLength(1);
    expect(splitterAt(simulation, { x: 1, y: 0 }).item).toBeNull();
  });

  it("accounts a targeted outpost splitter delivery once with no legacy fallback", () => {
    const simulation = new Simulation(51, SPLITTER_CONTENT, createBridgeOptions());
    authorizeOutpost(simulation);
    removeBridgeHeadquartersRoutes(simulation);
    removeBridgeOutpostRoute(simulation);
    simulation.drainEvents();
    simulation.drainCivilizationEvents();
    const source = placeReadySplitter(simulation, { x: 12, y: 8 }, PLANK_ID);
    const before = simulation.snapshot();
    const beforeCivilization = simulation.civilizationSnapshot()!;
    simulation.drainEvents();
    simulation.drainCivilizationEvents();

    simulation.tickSteps(1);

    const diagnostics = simulation.civilizationBridgeDiagnostics();
    expect(diagnostics).toHaveLength(1);
    expect(diagnostics[0]).toMatchObject({
      ok: true,
      accountingPath: "construction",
      source: { position: { x: 12, y: 8 }, portId: "output.left" },
      receiver: { receiverDefinitionId: CIVILIZATION_BRIDGE_DEFINITION.settlement.definitionId, anchor: { x: 12, y: 8 }, inputPortId: "input.primary" },
      targetId: OUTPOST_TARGET,
      itemInstanceId: source.id,
      itemId: PLANK_ID,
      tick: simulation.tick,
      order: 0,
      sourceRetained: false
    });
    const after = simulation.snapshot();
    expect(after.delivered).toBe(before.delivered);
    expect(after.deliveredByItem[PLANK_ID]).toBe(before.deliveredByItem[PLANK_ID]);
    expect(simulation.civilizationSnapshot()!.settlement.project!.contributedItems[0]!.amount -
      beforeCivilization.settlement.project!.contributedItems[0]!.amount).toBe(1);
    expect(simulation.drainEvents().filter(({ event }) => event.type === "item.delivered")).toEqual([]);
    expect(simulation.drainCivilizationEvents().filter(({ event }) => event.type === "item.delivered")).toHaveLength(1);
    expect(splitterAt(simulation, { x: 12, y: 8 }).item).toBeNull();
  });

  it("retains a targeted splitter wrong-item rejection without either accounting path", () => {
    const simulation = new Simulation(52, SPLITTER_CONTENT, createBridgeOptions());
    authorizeActiveHeadquarters(simulation);
    const source = placeReadySplitter(simulation, { x: 1, y: 0 }, WOOD_ID);
    const before = simulation.snapshot();
    const beforeCivilization = simulation.civilizationSnapshot()!;
    simulation.drainEvents();
    simulation.drainCivilizationEvents();

    simulation.tickSteps(1);

    const diagnostics = simulation.civilizationBridgeDiagnostics();
    expect(diagnostics).toHaveLength(1);
    expect(diagnostics[0]).toMatchObject({
      ok: false,
      reason: "wrong-item",
      source: { position: { x: 1, y: 0 }, portId: "output.left" },
      receiver: { receiverDefinitionId: "building.hub", anchor: { x: 0, y: 0 }, inputPortId: "input.all" },
      targetId: CIVILIZATION_BRIDGE_DEFINITION.headquarters.project.targetId,
      itemInstanceId: source.id,
      itemId: WOOD_ID,
      tick: simulation.tick,
      order: 0,
      sourceRetained: true
    });
    const after = simulation.snapshot();
    expect(after.delivered).toBe(before.delivered);
    expect(after.deliveredByItem[WOOD_ID]).toBe(before.deliveredByItem[WOOD_ID]);
    expect(simulation.civilizationSnapshot()!.headquarters.project!.contributedItems).toEqual(
      beforeCivilization.headquarters.project!.contributedItems
    );
    expect(simulation.drainEvents().filter(({ event }) => event.type === "item.delivered")).toEqual([]);
    expect(simulation.drainCivilizationEvents().filter(({ event }) => event.type === "item.delivered")).toEqual([]);
    expect(splitterAt(simulation, { x: 1, y: 0 }).item?.id).toBe(source.id);
  });

  it("retains a targeted splitter overdelivery and never duplicates accepted accounting", () => {
    const simulation = new Simulation(53, SPLITTER_CONTENT, createBridgeOptions());
    authorizeActiveHeadquarters(simulation);
    const acceptedIds: number[] = [];
    for (let index = 0; index < 4; index += 1) {
      const source = placeReadySplitter(simulation, { x: 1, y: 0 }, PLANK_ID);
      acceptedIds.push(source.id);
      simulation.drainEvents();
      simulation.drainCivilizationEvents();
      simulation.tickSteps(1);
      expect(simulation.civilizationBridgeDiagnostics()[0]).toMatchObject({ ok: true, accountingPath: "construction", itemInstanceId: source.id });
    }
    const before = simulation.snapshot();
    const beforeCivilization = simulation.civilizationSnapshot()!;
    const retained = placeReadySplitter(simulation, { x: 1, y: 0 }, PLANK_ID);
    simulation.drainEvents();
    simulation.drainCivilizationEvents();

    simulation.tickSteps(1);

    const diagnostics = simulation.civilizationBridgeDiagnostics();
    expect(diagnostics).toHaveLength(1);
    expect(diagnostics[0]).toMatchObject({
      ok: false,
      reason: "overdelivery",
      source: { position: { x: 1, y: 0 }, portId: "output.left" },
      receiver: { receiverDefinitionId: "building.hub", anchor: { x: 0, y: 0 }, inputPortId: "input.all" },
      targetId: CIVILIZATION_BRIDGE_DEFINITION.headquarters.project.targetId,
      itemInstanceId: retained.id,
      itemId: PLANK_ID,
      tick: simulation.tick,
      order: 0,
      sourceRetained: true
    });
    expect(new Set(acceptedIds).size).toBe(4);
    const after = simulation.snapshot();
    expect(after.delivered).toBe(before.delivered);
    expect(after.deliveredByItem[PLANK_ID]).toBe(before.deliveredByItem[PLANK_ID]);
    expect(simulation.civilizationSnapshot()!.headquarters.project!.contributedItems).toEqual(
      beforeCivilization.headquarters.project!.contributedItems
    );
    expect(simulation.drainEvents().filter(({ event }) => event.type === "item.delivered")).toEqual([]);
    expect(simulation.drainCivilizationEvents().filter(({ event }) => event.type === "item.delivered")).toEqual([]);
    expect(splitterAt(simulation, { x: 1, y: 0 }).item?.id).toBe(retained.id);
  });

  it("accounts a legacy hub splitter delivery exactly once", () => {
    const simulation = new Simulation(54, SPLITTER_CONTENT);
    const source = placeReadySplitter(simulation, { x: 1, y: 0 }, PLANK_ID);
    const before = simulation.snapshot();
    simulation.drainEvents();

    simulation.tickSteps(1);

    const events = simulation.drainEvents().filter(({ event }) => event.type === "item.delivered");
    const after = simulation.snapshot();
    expect(simulation.civilizationBridgeDiagnostics()).toEqual([]);
    expect(after.delivered).toBe(before.delivered + 1);
    expect(after.deliveredByItem[PLANK_ID]).toBe((before.deliveredByItem[PLANK_ID] ?? 0) + 1);
    expect(events).toHaveLength(1);
    expect(simulation.drainCivilizationEvents()).toEqual([]);
    expect(splitterAt(simulation, { x: 1, y: 0 }).item).toBeNull();
    expect(source.id).toBe(1);
  });
});

function authorizeOutpost(simulation: Simulation): void {
  placeBridgeWoodAndConverterRoutes(simulation);
  advanceUntil(
    simulation,
    () => Boolean(simulation.civilizationSnapshot()?.completedTechnologyIds.length),
    "declared wood objective mapping"
  );
  expect(simulation.authorizeCivilizationConstruction(
    CIVILIZATION_BRIDGE_DEFINITION.headquarters.project.projectId
  )?.ok).toBe(true);
  advanceUntil(
    simulation,
    () => simulation.civilizationSnapshot()?.headquarters.levelId === "headquarters-level.fireseed-awakened",
    "HQ awakening"
  );
  expect(simulation.authorizeCivilizationConstruction(
    CIVILIZATION_BRIDGE_DEFINITION.settlement.project.projectId
  )?.ok).toBe(true);
}

function authorizeActiveHeadquarters(simulation: Simulation): void {
  placeBridgeWoodAndConverterRoutes(simulation);
  advanceUntil(
    simulation,
    () => Boolean(simulation.civilizationSnapshot()?.completedTechnologyIds.length),
    "declared wood objective mapping"
  );
  expect(simulation.authorizeCivilizationConstruction(
    CIVILIZATION_BRIDGE_DEFINITION.headquarters.project.projectId
  )?.ok).toBe(true);
  removeBridgeHeadquartersRoutes(simulation);
  removeBridgeOutpostRoute(simulation);
  simulation.drainEvents();
  simulation.drainCivilizationEvents();
}

function placeReadySplitter(
  simulation: Simulation,
  position: { readonly x: number; readonly y: number },
  itemId: ItemId
): { readonly id: number } {
  const existing = simulation.getBuilding(position);
  if (existing) {
    if (existing.kind !== "splitter") {
      throw new Error(`Expected empty splitter position at ${position.x},${position.y}`);
    }
  } else {
    expect(simulation.placeBuilding(SPLITTER_ID, position, 0)).toMatchObject({ ok: true });
  }
  const internal = simulation as unknown as {
    buildings: Map<string, BuildingState>;
    nextItemId: number;
  };
  const building = internal.buildings.get(`${position.x},${position.y}`);
  if (!building || building.kind !== "splitter") {
    throw new Error(`Missing seeded splitter at ${position.x},${position.y}`);
  }
  const id = internal.nextItemId;
  internal.nextItemId += 1;
  building.item = { id, itemId, progress: 1_000 };
  return { id };
}

function splitterAt(
  simulation: Simulation,
  position: { readonly x: number; readonly y: number }
): Extract<BuildingState, { readonly kind: "splitter" }> {
  const building = simulation.getBuilding(position);
  if (!building || building.kind !== "splitter") {
    throw new Error(`Expected splitter at ${position.x},${position.y}`);
  }
  return building;
}
