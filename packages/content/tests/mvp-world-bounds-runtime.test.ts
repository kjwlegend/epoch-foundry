import { describe, expect, it } from "vitest";
import {
  InvalidSaveGameV9Error,
  Simulation
} from "@fluxloom/sim";
import {
  MVP_SCENARIO,
  MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
  MVP_SIMULATION_CONTENT,
  MVP_SIMULATION_TECHNOLOGY_OPTIONS
} from "../src";

describe("MVP 100x100 Runtime authority", () => {
  it("keeps placement and world queries inside x/y[-50,49]", () => {
    const simulation = createSimulation();
    expect(MVP_SCENARIO.playableBounds).toEqual({
      minX: -50,
      maxX: 49,
      minY: -50,
      maxY: 49
    });
    expect(simulation.checkBuildingPlacement(
      "building.belt",
      { x: 50, y: 0 },
      3
    )).toMatchObject({
      ok: false,
      reason: "scenario.out-of-bounds"
    });
    expect(simulation.getResourceNode({ x: 50, y: 0 })).toBeNull();
    expect(simulation.worldSnapshot({
      minX: 50,
      maxX: 80,
      minY: -10,
      maxY: 10
    })).toMatchObject({ resourceNodes: [], buildings: [] });

    const overview = simulation.worldSnapshot({
      minX: -100,
      maxX: 100,
      minY: -100,
      maxY: 100
    });
    expect(overview.resourceNodes.every(({ position }) =>
      position.x >= -50 && position.x <= 49 &&
      position.y >= -50 && position.y <= 49
    )).toBe(true);
  });

  it("rejects an out-of-bounds V9 building and retains the exact raw bytes", () => {
    const simulation = createSimulation();
    expect(simulation.placeBuilding(
      "building.belt",
      { x: 20, y: 0 },
      3
    ).ok).toBe(true);
    const save = JSON.parse(simulation.serializeSaveGameV9()!);
    save.buildings[0].position = { x: 50, y: 0 };
    save.buildingRuntime[0].position = { x: 50, y: 0 };
    const raw = JSON.stringify(save);

    let rejected: unknown;
    try {
      Simulation.fromSaveGameV9(
        raw,
        MVP_SIMULATION_CONTENT,
        MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
        MVP_SIMULATION_TECHNOLOGY_OPTIONS
      );
    } catch (error) {
      rejected = error;
    }
    expect(rejected).toBeInstanceOf(InvalidSaveGameV9Error);
    expect((rejected as InvalidSaveGameV9Error).rawBytes).toBe(raw);
    expect((rejected as Error).message).toMatch(/outside scenario bounds/);
  });

  it("preserves the same bounds after V9 round-trip", () => {
    const initial = createSimulation();
    const restored = Simulation.fromSaveGameV9(
      initial.serializeSaveGameV9()!,
      MVP_SIMULATION_CONTENT,
      MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
      MVP_SIMULATION_TECHNOLOGY_OPTIONS
    );
    expect(restored.checkBuildingPlacement(
      "building.belt",
      { x: -51, y: 0 },
      1
    )).toMatchObject({
      ok: false,
      reason: "scenario.out-of-bounds"
    });
    expect(restored.worldSnapshot({
      minX: -80,
      maxX: -51,
      minY: -10,
      maxY: 10
    })).toMatchObject({ resourceNodes: [], buildings: [] });
  });
});

function createSimulation(): Simulation {
  return new Simulation(
    MVP_SCENARIO.seed,
    MVP_SIMULATION_CONTENT,
    MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
    MVP_SIMULATION_TECHNOLOGY_OPTIONS
  );
}
