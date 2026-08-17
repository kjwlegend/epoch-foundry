import { describe, expect, it } from "vitest";
import { Simulation } from "@fluxloom/sim";
import {
  MVP_SIMULATION_ACHIEVEMENT_OPTIONS,
  MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
  MVP_SIMULATION_CONTENT,
  MVP_SIMULATION_TECHNOLOGY_OPTIONS
} from "../src";

describe("fresh-world headquarters bootstrap runtime", () => {
  it("collects wood before paying the full lumber mill cost", () => {
    const simulation = createProductionSimulation();
    expect(simulation.headquartersStockpileSnapshot().bootstrapTokens).not
      .toContainEqual(expect.objectContaining({
        buildingId: "building.processor.material-converter"
      }));
    expect(simulation.placeBuilding(
      "building.processor.material-converter",
      { x: 10, y: 10 },
      0
    )).toEqual({
      ok: false,
      reason: "insufficient-stock",
      details: {
        missingItems: [{ itemId: "item.wood", amount: 6 }]
      }
    });

    expect(simulation.placeBuilding(
      "building.extractor",
      { x: -6, y: 0 },
      1
    )).toMatchObject({ ok: true });
    for (let x = -5; x <= -2; x += 1) {
      expect(simulation.placeBuilding(
        "building.belt",
        { x, y: 0 },
        1
      )).toMatchObject({ ok: true });
    }
    advanceUntilWoodAvailable(simulation, 6);
    const before = stockpileWood(simulation);
    expect(simulation.placeBuilding(
      "building.processor.material-converter",
      { x: 10, y: 10 },
      0
    )).toMatchObject({ ok: true });
    expect(stockpileWood(simulation)).toMatchObject({
      available: before.available - 6,
      consumed: before.consumed + 6
    });
  }, 30_000);

  it("funds exactly one extractor before requiring and consuming stock", () => {
    const simulation = createProductionSimulation();
    expect(simulation.snapshot().buildings).toEqual([]);
    expect(extractorToken(simulation)).toMatchObject({
      issued: 1,
      available: 1
    });

    const forestPositions = simulation.worldSnapshot({
      minX: -50,
      maxX: 49,
      minY: -50,
      maxY: 49
    }).resourceNodes
      .filter(({ resourceNodeId }) => resourceNodeId === "resource-node.forest")
      .map(({ position }) => position);
    expect(forestPositions).toContainEqual({ x: -6, y: 0 });
    const secondForest = forestPositions.find(({ x, y }) =>
      (x !== -6 || y !== 0) &&
      simulation.checkBuildingPlacement(
        "building.extractor",
        { x, y },
        1
      ).ok
    );
    expect(secondForest).toBeDefined();
    if (!secondForest) return;

    expect(simulation.placeBuilding(
      "building.extractor",
      { x: -6, y: 0 },
      1
    )).toMatchObject({ ok: true });
    expect(extractorToken(simulation).available).toBe(0);
    expect(simulation.placeBuilding(
      "building.extractor",
      secondForest,
      1
    )).toEqual({
      ok: false,
      reason: "insufficient-stock",
      details: {
        missingItems: [{ itemId: "item.wood", amount: 4 }]
      }
    });

    for (let x = -5; x <= -2; x += 1) {
      expect(simulation.placeBuilding(
        "building.belt",
        { x, y: 0 },
        1
      )).toMatchObject({ ok: true });
    }
    advanceUntilWoodAvailable(simulation, 4);
    expect(simulation.placeBuilding(
      "building.extractor",
      secondForest,
      1
    )).toMatchObject({ ok: true });
    expect(extractorToken(simulation).available).toBe(0);
    expect(stockpileWood(simulation)).toMatchObject({
      available: 0,
      reserved: 180,
      consumed: 4
    });

    const serialized = simulation.serializeSaveGameV12();
    expect(serialized).not.toBeNull();
    const restored = Simulation.fromSaveGameV12(
      serialized!,
      MVP_SIMULATION_CONTENT,
      MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
      MVP_SIMULATION_TECHNOLOGY_OPTIONS,
      MVP_SIMULATION_ACHIEVEMENT_OPTIONS
    );
    expect(extractorToken(restored)).toMatchObject({
      issued: 1,
      available: 0
    });
    const thirdForest = forestPositions.find(({ x, y }) =>
      (x !== -6 || y !== 0) &&
      (x !== secondForest.x || y !== secondForest.y) &&
      restored.getBuilding({ x, y }) === null
    );
    expect(thirdForest).toBeDefined();
    if (!thirdForest) return;
    expect(restored.placeBuilding(
      "building.extractor",
      thirdForest,
      1
    )).toEqual({
      ok: false,
      reason: "insufficient-stock",
      details: {
        missingItems: [{ itemId: "item.wood", amount: 4 }]
      }
    });
  }, 30_000);
});

function createProductionSimulation(): Simulation {
  return new Simulation(
    undefined,
    MVP_SIMULATION_CONTENT,
    MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
    MVP_SIMULATION_TECHNOLOGY_OPTIONS,
    MVP_SIMULATION_ACHIEVEMENT_OPTIONS
  );
}

function extractorToken(simulation: Simulation) {
  const token = simulation.headquartersStockpileSnapshot().bootstrapTokens.find(
    ({ buildingId }) => buildingId === "building.extractor"
  );
  if (!token) throw new Error("Missing basic extractor bootstrap token");
  return token;
}

function stockpileWood(simulation: Simulation) {
  const wood = simulation.headquartersStockpileSnapshot().items.find(
    ({ itemId }) => itemId === "item.wood"
  );
  if (!wood) throw new Error("Missing headquarters wood balance");
  return wood;
}

function advanceUntilWoodAvailable(
  simulation: Simulation,
  amount: number
): void {
  for (let step = 0; step < 10_000; step += 20) {
    if (stockpileWood(simulation).available >= amount) return;
    simulation.tickSteps(20);
  }
  throw new Error(`Headquarters never accumulated ${amount} available wood`);
}
