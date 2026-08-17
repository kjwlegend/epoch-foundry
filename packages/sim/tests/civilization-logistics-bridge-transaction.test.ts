import { describe, expect, it } from "vitest";
import { Simulation, createCivilizationLogisticsBridgeComposition } from "../src";
import { CivilizationSimulation } from "../src/systems/civilization-simulation";
import * as PublicApi from "../src";
import { runCivilizationBridgeTransaction } from "../src/systems/civilization-bridge-transaction";
import { TEST_SCENARIO_INITIALIZATION } from "./fixtures/civilization-definition";
import {
  BRIDGE_SIMULATION_CONTENT,
  BRIDGE_ITEM_ID,
  BRIDGE_WOOD_ID,
  CIVILIZATION_BRIDGE_DEFINITION,
  createBridgeOptions
} from "./fixtures/civilization-bridge-definition";
import {
  bridgeCandidate,
  advanceUntil,
  HQ_RECEIVER,
  HQ_PHYSICAL_INPUT,
  OUTPOST_PHYSICAL_INPUT,
  placeBridgeWoodAndConverterRoutes
} from "./fixtures/civilization-bridge-route";

describe("D bridge transaction seam", () => {
  it("keeps target resolution inside Sim and rejects duplicate candidates atomically", () => {
    const civ = new CivilizationSimulation(
      CIVILIZATION_BRIDGE_DEFINITION,
      42,
      TEST_SCENARIO_INITIALIZATION
    );
    expect(civ.authorizeConstruction(
      CIVILIZATION_BRIDGE_DEFINITION.headquarters.project.projectId,
      CIVILIZATION_BRIDGE_DEFINITION.headquarters.project.targetId
    ).ok).toBe(true);
    const state = civ.state();
    const candidate = bridgeCandidate(HQ_RECEIVER, 1);
    const result = runCivilizationBridgeTransaction({
      state,
      definition: CIVILIZATION_BRIDGE_DEFINITION,
      bridge: CIVILIZATION_BRIDGE_DEFINITION,
      candidates: [candidate, candidate],
      legacyHubAvailable: true,
      tick: 17
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.diagnostics.map((diagnostic) => diagnostic.reason)).toEqual([undefined, "item-not-at-source"]);
    expect(result.diagnostics[0]).toMatchObject({
      ok: true,
      source: { position: { x: -1, y: 0 }, portId: "output.front" },
      receiver: { receiverDefinitionId: "building.hub", anchor: { x: 0, y: 0 }, inputPortId: "input.all" },
      targetId: CIVILIZATION_BRIDGE_DEFINITION.headquarters.project.targetId,
      itemInstanceId: 1,
      itemId: BRIDGE_ITEM_ID,
      tick: 17,
      order: 0,
      sourceRetained: false
    });
    expect(result.diagnostics[1]).toMatchObject({
      ok: false,
      source: { position: { x: -1, y: 0 }, portId: "output.front" },
      receiver: { receiverDefinitionId: "building.hub", anchor: { x: 0, y: 0 }, inputPortId: "input.all" },
      targetId: CIVILIZATION_BRIDGE_DEFINITION.headquarters.project.targetId,
      itemInstanceId: 1,
      itemId: BRIDGE_ITEM_ID,
      tick: 17,
      order: 1,
      sourceRetained: true
    });
    expect(result.state.headquarters.project?.contributedItems).toEqual([
      { itemId: "item.wood-plank", amount: 1 }
    ]);
  });

  it("fails closed without throwing for malformed nested candidates", () => {
    const civ = new CivilizationSimulation(
      CIVILIZATION_BRIDGE_DEFINITION,
      42,
      TEST_SCENARIO_INITIALIZATION
    );
    expect(civ.authorizeConstruction(
      CIVILIZATION_BRIDGE_DEFINITION.headquarters.project.projectId,
      CIVILIZATION_BRIDGE_DEFINITION.headquarters.project.targetId
    ).ok).toBe(true);
    const before = civ.state();
    const malformedCandidates: readonly unknown[] = [
      {
        source: null,
        receiver: HQ_RECEIVER,
        item: { id: 1, itemId: BRIDGE_ITEM_ID }
      },
      {
        source: { position: { x: -1, y: 0 }, portId: "output.front" },
        receiver: null,
        item: { id: 2, itemId: BRIDGE_ITEM_ID }
      },
      {
        source: { position: { x: -1, y: 0 }, portId: "output.front" },
        receiver: HQ_RECEIVER,
        item: null
      }
    ];

    for (const malformed of malformedCandidates) {
      for (const candidates of [
        [bridgeCandidate(HQ_RECEIVER, 10), malformed],
        [malformed, bridgeCandidate(HQ_RECEIVER, 10)]
      ]) {
        const result = runCivilizationBridgeTransaction({
          state: before,
          definition: CIVILIZATION_BRIDGE_DEFINITION,
          bridge: CIVILIZATION_BRIDGE_DEFINITION,
          candidates: candidates as never,
          legacyHubAvailable: true,
          tick: 23
        });
        expect(result).toMatchObject({ ok: true });
        if (!result.ok) continue;
        expect(result.diagnostics).toHaveLength(2);
        expect(result.diagnostics.map((diagnostic) => diagnostic.order)).toEqual([0, 1]);
        expect(result.diagnostics.every((diagnostic) => diagnostic.tick === 23)).toBe(true);
        expect(result.diagnostics[0]).toMatchObject({
          ok: true,
          source: { position: { x: -1, y: 0 }, portId: "output.front" },
          receiver: { receiverDefinitionId: "building.hub", anchor: { x: 0, y: 0 }, inputPortId: "input.all" },
          targetId: CIVILIZATION_BRIDGE_DEFINITION.headquarters.project.targetId,
          itemInstanceId: 10,
          itemId: BRIDGE_ITEM_ID,
          sourceRetained: false,
          tick: 23,
          order: 0
        });
        expect(result.state.headquarters.project?.contributedItems).toEqual([
          { itemId: BRIDGE_ITEM_ID, amount: 1 }
        ]);
        expect(result.events).toEqual([{
          type: "item.delivered",
          targetId: CIVILIZATION_BRIDGE_DEFINITION.headquarters.project.targetId,
          itemId: BRIDGE_ITEM_ID,
          amount: 1
        }]);
        const malformedDiagnostic = result.diagnostics[1];
        expect(malformedDiagnostic).toMatchObject({
          ok: false,
          reason: "target-unknown",
          targetId: null,
          sourceRetained: true
        });
        if (malformed === malformedCandidates[0]) {
          expect(malformedDiagnostic).toMatchObject({
            source: null,
            receiver: { receiverDefinitionId: "building.hub", anchor: { x: 0, y: 0 }, inputPortId: "input.all" },
            itemInstanceId: 1,
            itemId: BRIDGE_ITEM_ID
          });
        } else if (malformed === malformedCandidates[1]) {
          expect(malformedDiagnostic).toMatchObject({
            source: { position: { x: -1, y: 0 }, portId: "output.front" },
            receiver: null,
            itemInstanceId: 2,
            itemId: BRIDGE_ITEM_ID
          });
        } else {
          expect(malformedDiagnostic).toMatchObject({
            source: { position: { x: -1, y: 0 }, portId: "output.front" },
            receiver: { receiverDefinitionId: "building.hub", anchor: { x: 0, y: 0 }, inputPortId: "input.all" },
            itemInstanceId: 0,
            itemId: "item.unknown"
          });
        }
      }
    }
  });

  it("reports resolved target-unavailable without consuming the physical item", () => {
    const civ = new CivilizationSimulation(CIVILIZATION_BRIDGE_DEFINITION, 42);
    const result = runCivilizationBridgeTransaction({
      state: civ.state(),
      definition: CIVILIZATION_BRIDGE_DEFINITION,
      bridge: CIVILIZATION_BRIDGE_DEFINITION,
      candidates: [bridgeCandidate(HQ_RECEIVER, 7)],
      legacyHubAvailable: false,
      tick: 19
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.diagnostics[0]).toMatchObject({
      ok: false,
      reason: "target-unavailable",
      source: { position: { x: -1, y: 0 }, portId: "output.front" },
      receiver: { receiverDefinitionId: "building.hub", anchor: { x: 0, y: 0 }, inputPortId: "input.all" },
      targetId: CIVILIZATION_BRIDGE_DEFINITION.headquarters.project.targetId,
      itemInstanceId: 7,
      itemId: BRIDGE_ITEM_ID,
      tick: 19,
      order: 0,
      sourceRetained: true
    });
    expect(result.state).toEqual(civ.state());
    expect(result.events).toEqual([]);
  });

  it("does not expose a raw civilization state or generic target command at root", () => {
    const simulation = new Simulation(42, BRIDGE_SIMULATION_CONTENT, createBridgeOptions());
    expect(simulation.civilizationSnapshot()).toBeTruthy();
    expect("civilizationState" in simulation).toBe(false);
    expect("dispatch" in simulation).toBe(false);
    expect("targetId" in simulation).toBe(false);
    expect("itemId" in simulation).toBe(false);
    expect("completedTechnologyIds" in simulation).toBe(false);
    expect("acceptTargetedDelivery" in PublicApi).toBe(false);
    expect("CivilizationSimulation" in PublicApi).toBe(false);
    expect("technology.complete" in PublicApi).toBe(false);
    expect("completeTechnology" in PublicApi).toBe(false);
    expect("targetId" in PublicApi).toBe(false);
    expect("itemId" in PublicApi).toBe(false);
    expect("completedTechnologyIds" in PublicApi).toBe(false);
    expect("dispatch" in PublicApi).toBe(false);
    expect("state" in Simulation.prototype).toBe(false);
    expect("acceptTargetedDelivery" in Simulation.prototype).toBe(false);
    expect("runCivilizationBridgeTransaction" in PublicApi).toBe(false);
    expect("resolveBridgeDelivery" in PublicApi).toBe(false);
    expect("classifyBridgeDelivery" in PublicApi).toBe(false);
    const diagnosticCopy = simulation.civilizationBridgeDiagnostics() as any[];
    diagnosticCopy.push({ ok: true, itemInstanceId: 999, itemId: "item.wood-plank", accountingPath: "construction", sourceRetained: false });
    expect(simulation.civilizationBridgeDiagnostics()).toEqual([]);
    const saveCopy = simulation.toSaveGameV8()! as { activeEraId: string };
    saveCopy.activeEraId = "era.frontier";
    expect(simulation.toSaveGameV8()?.activeEraId).toBe("era.fireseed");
    expect(simulation.authorizeCivilizationConstruction(
      CIVILIZATION_BRIDGE_DEFINITION.headquarters.project.projectId
    )).toMatchObject({ ok: false, reason: "technology-required" });
  });

  it("reaches HQ authorization through a real wood route and the declared mapping", () => {
    const simulation = new Simulation(42, BRIDGE_SIMULATION_CONTENT, createBridgeOptions());
    expect(BRIDGE_SIMULATION_CONTENT.resourceNodes.find((node) =>
      node.id === "resource-node.wood-source"
    )?.outputItemId).toBe(BRIDGE_WOOD_ID);
    expect(BRIDGE_SIMULATION_CONTENT.objectives.find((objective) =>
      objective.id === "objective.research.wood"
    )).toMatchObject({ itemId: BRIDGE_WOOD_ID, amount: 6 });
    expect(BRIDGE_SIMULATION_CONTENT.recipes.find((recipe) =>
      recipe.id === "recipe.wood-plank"
    )).toMatchObject({
      inputItemId: BRIDGE_WOOD_ID,
      outputItemId: BRIDGE_ITEM_ID,
      durationTicks: 40
    });
    placeBridgeWoodAndConverterRoutes(simulation);
    advanceUntil(
      simulation,
      () => Boolean(simulation.civilizationSnapshot()?.completedTechnologyIds.length),
      "declared wood objective mapping"
    );
    expect(simulation.civilizationSnapshot()?.completedTechnologyIds).toContain(
      CIVILIZATION_BRIDGE_DEFINITION.transition.requiredTechnologyId
    );
    expect(simulation.authorizeCivilizationConstruction(
      CIVILIZATION_BRIDGE_DEFINITION.headquarters.project.projectId
    )?.ok).toBe(true);
  });

  it("keeps targeted HQ deliveries out of Base, then accepts the retained item once via legacy", () => {
    const simulation = new Simulation(43, BRIDGE_SIMULATION_CONTENT, createBridgeOptions());
    placeBridgeWoodAndConverterRoutes(simulation);
    advanceUntil(
      simulation,
      () => Boolean(simulation.civilizationSnapshot()?.completedTechnologyIds.length),
      "declared wood objective mapping"
    );
    const warmupEvents = simulation.drainEvents();
    expect(simulation.snapshot().deliveredByItem[BRIDGE_WOOD_ID]).toBeGreaterThan(0);
    expect(simulation.snapshot().deliveredByItem["item.wood-plank"]).toBeGreaterThan(0);
    expect(warmupEvents.some((event) =>
      event.event.type === "recipe.completed" &&
      event.event.buildingId === "building.material-converter"
    )).toBe(true);
    expect(simulation.authorizeCivilizationConstruction(
      CIVILIZATION_BRIDGE_DEFINITION.headquarters.project.projectId
    )?.ok).toBe(true);
    const successfulTargetedItemIds: number[] = [];
    let sawWrongWood = false;
    let sawRetainedOverdelivery = false;
    let sawProgress59 = false;
    let sawProgress60 = false;
    for (let index = 0; index <= 700; index += 1) {
      const beforeTick = simulation.snapshot();
      simulation.tickSteps(1);
      const diagnostics = simulation.civilizationBridgeDiagnostics();
      const afterTick = simulation.snapshot();
      for (const diagnostic of diagnostics) {
        if (diagnostic.targetId !== CIVILIZATION_BRIDGE_DEFINITION.headquarters.project.targetId) continue;
        if (diagnostic.reason === "wrong-item" && diagnostic.itemId === BRIDGE_WOOD_ID) sawWrongWood = true;
        if (diagnostic.reason === "overdelivery") {
          sawRetainedOverdelivery = true;
          expect(diagnostic.sourceRetained).toBe(true);
          const lastHqBelt = simulation.getBuilding({ x: -1, y: 0 });
          expect(lastHqBelt && "item" in lastHqBelt ? lastHqBelt.item?.id : undefined).toBe(diagnostic.itemInstanceId);
        }
        if (!diagnostic.ok || diagnostic.accountingPath !== "construction") continue;
        successfulTargetedItemIds.push(diagnostic.itemInstanceId);
        expect(diagnostic.sourceRetained).toBe(false);
        expect(afterTick.delivered).toBe(beforeTick.delivered);
        expect(afterTick.deliveredByItem["item.wood-plank"]).toBe(beforeTick.deliveredByItem["item.wood-plank"]);
        expect(afterTick.buildings.some((building) =>
          "item" in building && building.item?.id === diagnostic.itemInstanceId
        )).toBe(false);
      }
      const project = simulation.civilizationSnapshot()?.headquarters.project;
      if (project?.progressTicks === 59) {
        sawProgress59 = true;
        expect(project.status).toBe("constructing");
        expect(simulation.civilizationSnapshot()?.headquarters.levelId).toBe("headquarters-level.fireseed-core");
      }
      if (project?.progressTicks === 60) {
        sawProgress60 = true;
        expect(project.status).toBe("completed");
        expect(simulation.civilizationSnapshot()?.headquarters.levelId).toBe("headquarters-level.fireseed-awakened");
        break;
      }
    }
    expect(successfulTargetedItemIds).toHaveLength(4);
    expect(new Set(successfulTargetedItemIds).size).toBe(4);
    expect(sawWrongWood).toBe(true);
    expect(sawRetainedOverdelivery).toBe(true);
    expect(sawProgress59).toBe(true);
    expect(sawProgress60).toBe(true);

    const beforeLegacy = simulation.snapshot();
    simulation.drainEvents();
    const legacyItemIds: string[] = [];
    for (let index = 0; index <= 120 && legacyItemIds.length < 2; index += 1) {
      simulation.tickSteps(1);
      legacyItemIds.push(...simulation.drainEvents()
        .map((event) => event.event)
        .filter((event): event is Extract<typeof event, { readonly type: "item.delivered" }> => event.type === "item.delivered")
        .map((event) => event.itemId));
    }
    expect(simulation.snapshot().delivered).toBe(beforeLegacy.delivered + 2);
    expect(legacyItemIds.sort()).toEqual([BRIDGE_WOOD_ID, "item.wood-plank"].sort());
  });

  it("requires one explicit physical endpoint per receiver and rejects public authority drift", () => {
    const composition = createBridgeOptions().composition;
    expect(composition.receivers).toEqual(expect.arrayContaining([
      expect.objectContaining({
        endpoint: expect.objectContaining({ receiverDefinitionId: "building.hub", anchor: { x: 0, y: 0 }, inputPortId: "input.all" }),
        position: HQ_PHYSICAL_INPUT
      }),
      expect.objectContaining({
        endpoint: expect.objectContaining({ receiverDefinitionId: "settlement.mvp.outpost-01", anchor: { x: 12, y: 8 }, inputPortId: "input.primary" }),
        position: OUTPOST_PHYSICAL_INPUT
      })
    ]));
    expect(() => new Simulation(42, BRIDGE_SIMULATION_CONTENT, {
      ...createBridgeOptions(),
      definition: CIVILIZATION_BRIDGE_DEFINITION
    } as never)).toThrow("unexpected fields");
    expect(() => new Simulation(42, BRIDGE_SIMULATION_CONTENT, {
      composition: {
        ...composition,
        receivers: composition.receivers.map((receiver, index) => index === 1
          ? { ...receiver, endpoint: { ...receiver.endpoint, anchor: { x: 12, y: 7 } } }
          : receiver)
      }
    } as never)).toThrow("does not match definition");
    const duplicatePhysicalComposition = createCivilizationLogisticsBridgeComposition(
      CIVILIZATION_BRIDGE_DEFINITION,
      [
        { receiverDefinitionId: CIVILIZATION_BRIDGE_DEFINITION.headquarters.buildingId, position: { x: 0, y: 0 } },
        { receiverDefinitionId: CIVILIZATION_BRIDGE_DEFINITION.settlement.definitionId, position: { x: 0, y: 0 } }
      ]
    );
    expect(() => new Simulation(42, BRIDGE_SIMULATION_CONTENT, {
      composition: duplicatePhysicalComposition
    })).toThrow("duplicated");

    const validPositions = [
      {
        receiverDefinitionId: CIVILIZATION_BRIDGE_DEFINITION.headquarters.buildingId,
        position: HQ_PHYSICAL_INPUT
      },
      {
        receiverDefinitionId: CIVILIZATION_BRIDGE_DEFINITION.settlement.definitionId,
        position: OUTPOST_PHYSICAL_INPUT
      }
    ];
    const hqPosition = validPositions[0]!;
    const outpostPosition = validPositions[1]!;
    const factoryAttacks: readonly unknown[][] = [
      [],
      [hqPosition],
      [outpostPosition],
      [hqPosition, hqPosition],
      [...validPositions, {
        receiverDefinitionId: "settlement.mvp.outpost-02",
        position: { x: 20, y: 8 }
      }],
      [hqPosition, {
        receiverDefinitionId: "settlement.mvp.unknown",
        position: { x: 11, y: 8 }
      }]
    ];
    for (const attack of factoryAttacks) {
      expect(() => createCivilizationLogisticsBridgeComposition(
        CIVILIZATION_BRIDGE_DEFINITION,
        attack as never
      )).toThrow();
    }
  });

  it("owns cloned definition, physical positions, and mapping after caller mutation", () => {
    const positions = [
      { receiverDefinitionId: CIVILIZATION_BRIDGE_DEFINITION.headquarters.buildingId, position: { x: 0, y: 0 } },
      { receiverDefinitionId: CIVILIZATION_BRIDGE_DEFINITION.settlement.definitionId, position: { x: 11, y: 8 } }
    ];
    const composition = createCivilizationLogisticsBridgeComposition(CIVILIZATION_BRIDGE_DEFINITION, positions);
    const mapping = {
      mappings: [{
        objectiveId: "objective.research.wood",
        technologyId: CIVILIZATION_BRIDGE_DEFINITION.transition.requiredTechnologyId
      }]
    };
    const simulation = new Simulation(45, BRIDGE_SIMULATION_CONTENT, {
      composition,
      objectiveTechnologyMapping: mapping
    });
    positions[1]!.position.x = 12;
    (CIVILIZATION_BRIDGE_DEFINITION.settlement.project as { completionTicks: number }).completionTicks = 999;
    mapping.mappings[0]!.objectiveId = "objective.chapter-01.raw-delivery";
    (CIVILIZATION_BRIDGE_DEFINITION.settlement.project as { completionTicks: number }).completionTicks = 60;
    expect(composition.receivers[1]?.position).toEqual(OUTPOST_PHYSICAL_INPUT);
    placeBridgeWoodAndConverterRoutes(simulation);
    advanceUntil(simulation, () => Boolean(simulation.civilizationSnapshot()?.completedTechnologyIds.length), "owned mapping projection");
    expect(simulation.civilizationSnapshot()?.completedTechnologyIds).toEqual([
      CIVILIZATION_BRIDGE_DEFINITION.transition.requiredTechnologyId
    ]);
  });
});
