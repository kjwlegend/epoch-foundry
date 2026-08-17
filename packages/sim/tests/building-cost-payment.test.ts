import { describe, expect, it } from "vitest";
import { Simulation, type SimulationContent } from "../src";
import { TEST_SIMULATION_CONTENT } from "./fixtures/test-simulation-content";

const CONTENT: SimulationContent = {
  ...TEST_SIMULATION_CONTENT,
  buildings: TEST_SIMULATION_CONTENT.buildings.map((building) =>
    building.id === "building.belt"
      ? {
          ...building,
          buildCost: [{ itemId: "item.raw-material", amount: 1 }]
        }
      : building
  )
};

describe("building cost payment", () => {
  it("pays each committed placement once, stops on shortage, rotates free and recovers only its token", () => {
    const simulation = new Simulation(42, CONTENT);
    const continuous = simulation.placeBuildingsContinuously(
      "building.belt",
      Array.from({ length: 10 }, (_, index) => ({ x: index + 10, y: 10 })),
      0
    );
    expect(continuous).toHaveLength(9);
    expect(continuous.slice(0, 8).every(({ ok }) => ok)).toBe(true);
    expect(continuous[8]).toMatchObject({
      ok: false,
      reason: "insufficient-stock"
    });
    expect(simulation.getBuilding({ x: 19, y: 10 })).toBeNull();
    expect(simulation.headquartersStockpileSnapshot().bootstrapTokens.find(
      ({ buildingId }) => buildingId === "building.belt"
    )?.available).toBe(0);

    expect(simulation.placeBuilding(
      "building.belt",
      { x: 18, y: 10 },
      0
    )).toEqual({
      ok: false,
      reason: "insufficient-stock",
      details: {
        missingItems: [{ itemId: "item.raw-material", amount: 1 }]
      }
    });
    expect(simulation.setDirection({ x: 10, y: 10 }, 1)).toBe(true);
    expect(simulation.headquartersStockpileSnapshot().bootstrapTokens.find(
      ({ buildingId }) => buildingId === "building.belt"
    )?.available).toBe(0);
    expect(simulation.removeBuildingWithResult({ x: 10, y: 10 })).toMatchObject({
      ok: true,
      buildingId: "building.belt"
    });
    expect(simulation.headquartersStockpileSnapshot().bootstrapTokens.find(
      ({ buildingId }) => buildingId === "building.belt"
    )?.available).toBe(1);
    expect(simulation.placeBuilding(
      "building.belt",
      { x: 18, y: 10 },
      0
    ).ok).toBe(true);
  });
});
