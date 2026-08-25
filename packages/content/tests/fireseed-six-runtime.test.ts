import { describe, expect, it } from "vitest";
import { Simulation } from "@fluxloom/sim";
import {
  CONTENT_CATALOG,
  MVP_SCENARIO,
  MVP_SIMULATION_ACHIEVEMENT_OPTIONS,
  MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
  MVP_SIMULATION_CONTENT,
  MVP_SIMULATION_TECHNOLOGY_OPTIONS,
  TECHNOLOGY_RESEARCH_CATALOG
} from "../src";
import {
  completeFireseedCurrentTechnologies,
  establishWoodAndFiberSupply,
  placeWhenAffordable
} from "./fixtures/fireseed-research-journey";

describe("Fireseed six-resource current Runtime", () => {
  it("publishes six finite guaranteed patches and truthful reveal/unlock facts", () => {
    const simulation = createSimulation();
    const sixIds = CONTENT_CATALOG.resourceNodes
      .map(({ id }) => id)
      .filter((id) =>
        id === "resource-node.forest" || id.startsWith("resource-node.fireseed.")
      );
    expect(sixIds).toEqual([
      "resource-node.forest",
      "resource-node.fireseed.fiber-grass",
      "resource-node.fireseed.river-clay",
      "resource-node.fireseed.flint",
      "resource-node.fireseed.moss-gel",
      "resource-node.fireseed.salt-crystal"
    ]);
    expect(CONTENT_CATALOG.resourceDistribution).toMatchObject({
      version: 11,
      worldBounds: { minX: -50, maxX: 49, minY: -50, maxY: 49 }
    });
    expect(CONTENT_CATALOG.resourceDistribution.farField).toBeUndefined();
    expect(new Set(CONTENT_CATALOG.resourceDistribution.fixedPlacements
      .map(({ resourceNodeId }) => resourceNodeId))).toEqual(new Set(
        CONTENT_CATALOG.resourceNodes.map(({ id }) => id)
      ));
    expect(simulation.getResourceNode({ x: 0, y: -7 })).toMatchObject({
      resourceNodeId: "resource-node.fireseed.fiber-grass",
      extractionUnlocked: true
    });
    expect(simulation.getResourceNode({ x: 6, y: 0 })).toMatchObject({
      resourceNodeId: "resource-node.fireseed.river-clay",
      extractionUnlocked: false
    });
    expect(simulation.getResourceNode({ x: -1, y: 8 })).toBeNull();
    expect(simulation.getResourceNode({ x: 50, y: 0 })).toBeNull();
  });

  it("uses the final eight-node executable overlay and funds research through HQ receipts", () => {
    const simulation = createSimulation();
    expect(TECHNOLOGY_RESEARCH_CATALOG.definitions.filter(
      ({ authorityTier, eraId }) =>
        authorityTier === "CURRENT-EXECUTABLE" && eraId === "era.fireseed"
    ).map(({ id }) => id)).toHaveLength(8);

    establishWoodAndFiberSupply(simulation);
    expect(simulation.isTechnologyCompleted(
      "technology.fireseed.gather.01-habitat-reading"
    )).toBe(true);
    expect(simulation.technologyResearchSnapshot()?.nodes.find(
      ({ technologyId }) =>
        technologyId === "technology.fireseed.gather.02-hand-sampling"
    )?.status).toBe("available");
  }, 90_000);

  it("funds habitat research from real wood and fiber routes into the HQ", () => {
    const simulation = createSimulation();
    const technologyId =
      "technology.fireseed.gather.01-habitat-reading" as const;
    establishWoodAndFiberSupply(simulation);
    expect(simulation.isTechnologyCompleted(technologyId)).toBe(true);
    expect(simulation.technologyResearchSnapshot()?.nodes.find(
      (node) => node.technologyId === technologyId
    )).toMatchObject({
      status: "completed",
      contributions: [
        { itemId: "item.wood", amount: 80 },
        { itemId: "item.fireseed.fiber-grass", amount: 120 }
      ],
      remainingCosts: []
    });
    expect(simulation.deliveredByItem["item.wood"]).toBeGreaterThanOrEqual(80);
    expect(simulation.deliveredByItem["item.fireseed.fiber-grass"])
      .toBeGreaterThanOrEqual(120);
    const woodStock = simulation.headquartersStockpileSnapshot().items.find(
      ({ itemId }) => itemId === "item.wood"
    );
    expect(woodStock?.consumed).toBeGreaterThanOrEqual(80);
    expect(woodStock?.onHand).toBe(
      (woodStock?.available ?? 0) + (woodStock?.reserved ?? 0)
    );
  }, 90_000);

  it("exposes passive lighting carriers without fuel, power or switch state", () => {
    const torch = CONTENT_CATALOG.buildings.find(
      ({ id }) => id === "building.fireseed.torch"
    );
    const campfire = CONTENT_CATALOG.buildings.find(
      ({ id }) => id === "building.fireseed.campfire"
    );
    expect(torch).toMatchObject({
      runtimeKind: "passive",
      footprint: [{ right: 0, back: 0 }],
      ports: [],
      rotatable: false,
      buildCost: [
        { itemId: "item.wood", amount: 2 },
        { itemId: "item.fireseed.fiber-grass", amount: 4 }
      ],
      lightingCarrier: {
        profileId: "lighting-profile.fireseed-torch",
        fuelCost: null,
        powerCost: null,
        manualSwitch: false
      }
    });
    expect(campfire?.footprint).toHaveLength(4);
  });

  it("runs the public eight-node research, six extraction, lighting, and V12 lifecycle", () => {
    const simulation = createSimulation();
    completeFireseedCurrentTechnologies(simulation);

    const extractors = [
      ["building.extractor", -6, 0],
      ["building.extractor", 0, -7],
      ["building.fireseed.extractor-river-clay", 6, 0],
      ["building.fireseed.extractor-flint", -1, 8],
      ["building.fireseed.extractor-moss-gel", -10, -2],
      ["building.fireseed.extractor-salt-crystal", 8, -9]
    ] as const;
    simulation.drainEvents();
    simulation.tickSteps(120);
    for (const [buildingId, x, y] of extractors) {
      expect(simulation.getBuilding({ x, y })?.buildingId).toBe(buildingId);
    }
    expect(new Set(simulation.drainEvents().flatMap(({ event }) =>
      event.type === "item.extracted" ? [event.itemId] : []
    ))).toEqual(new Set([
      "item.wood",
      "item.fireseed.fiber-grass",
      "item.fireseed.river-clay",
      "item.fireseed.flint",
      "item.fireseed.moss-gel",
      "item.fireseed.salt-crystal"
    ]));

    placeWhenAffordable(simulation, "building.fireseed.torch", { x: 20, y: 20 }, 0);
    placeWhenAffordable(simulation, "building.fireseed.campfire", { x: 22, y: 20 }, 0);
    expect(simulation.buildingSnapshot({ x: 20, y: 20 })).toMatchObject({
      kind: "passive",
      lightingEmitter: {
        profileId: "lighting-profile.fireseed-torch",
        operationActive: true,
        activationPolicy: "calendar-phase"
      }
    });

    placeWhenAffordable(
      simulation,
      "building.logistics.three-phase-splitter",
      { x: 30, y: 30 },
      0
    );
    placeWhenAffordable(
      simulation,
      "building.logistics.four-phase-splitter",
      { x: 34, y: 30 },
      0
    );
    expect(simulation.buildingSnapshot({ x: 35, y: 30 })).toMatchObject({
      buildingId: "building.logistics.four-phase-splitter",
      kind: "splitter-four-phase",
      resolvedFootprint: [{ x: 34, y: 30 }, { x: 35, y: 30 }],
      nextPreferredInputPortId: "input.left",
      distributionPhaseIndex: 0,
      currentPhasePreferredOutputPortId: "output.left",
      heldItemIds: [null, null]
    });

    const raw = simulation.serializeSaveGameV12();
    const restored = Simulation.fromSaveGameV12(
      raw!,
      MVP_SIMULATION_CONTENT,
      MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
      MVP_SIMULATION_TECHNOLOGY_OPTIONS,
      MVP_SIMULATION_ACHIEVEMENT_OPTIONS
    );
    expect(restored.serializeSaveGameV12()).toBe(raw);
    expect(restored.buildingSnapshot({ x: 22, y: 20 })).toMatchObject({
      buildingId: "building.fireseed.campfire",
      kind: "passive",
      lightingEmitter: {
        profileId: "lighting-profile.fireseed-campfire"
      }
    });
    expect(restored.buildingSnapshot({ x: 35, y: 30 })).toMatchObject({
      buildingId: "building.logistics.four-phase-splitter",
      kind: "splitter-four-phase",
      nextPreferredInputPortId: "input.left",
      distributionPhaseIndex: 0,
      heldItemIds: [null, null]
    });
    expect(restored.removeBuilding({ x: 23, y: 21 })).toBe(true);
    expect(restored.getBuilding({ x: 22, y: 20 })).toBeNull();
  }, 600_000);

  it("rejects a v4 world save and preserves its raw bytes", () => {
    const raw = createSimulation().serializeSaveGameV9()!;
    const old = JSON.parse(raw);
    old.contentVersion = "materials.1.4.0-mvp.1";
    old.rulesetVersion = "materials.1.4.0-mvp.1";
    old.worldGenerationVersion = 4;
    old.scenarioVersion = 1;
    const oldRaw = JSON.stringify(old);
    expect(() => Simulation.fromSaveGameV9(
      oldRaw,
      MVP_SIMULATION_CONTENT,
      MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
      MVP_SIMULATION_TECHNOLOGY_OPTIONS
    )).toThrowError(expect.objectContaining({ rawBytes: oldRaw }));

    const v8 = JSON.parse(createSimulation().serializeSaveGameV8()!);
    v8.contentVersion = "materials.1.4.0-mvp.1";
    v8.rulesetVersion = "materials.1.4.0-mvp.1";
    v8.worldGenerationVersion = 4;
    v8.scenarioVersion = 1;
    const oldV8Raw = JSON.stringify(v8);
    expect(() => Simulation.fromSaveGameV9(
      oldV8Raw,
      MVP_SIMULATION_CONTENT,
      MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
      MVP_SIMULATION_TECHNOLOGY_OPTIONS
    )).toThrowError(expect.objectContaining({ rawBytes: oldV8Raw }));
  });
});

function createSimulation(): Simulation {
  return new Simulation(
    MVP_SCENARIO.seed,
    MVP_SIMULATION_CONTENT,
    MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
    MVP_SIMULATION_TECHNOLOGY_OPTIONS,
    MVP_SIMULATION_ACHIEVEMENT_OPTIONS
  );
}
