import { describe, expect, it } from "vitest";
import { Simulation, type Direction } from "../src";
import {
  TEST_PROCESSED_ITEM_ID,
  TEST_SIMULATION_CONTENT
} from "./fixtures/test-simulation-content";

const EAST: Direction = 1;

describe("Simulation snapshot projection", () => {
  it("reuses a snapshot while domain state is unchanged", () => {
    const simulation = new Simulation(
      undefined,
      TEST_SIMULATION_CONTENT
    );

    const first = simulation.snapshot();

    expect(simulation.snapshot()).toBe(first);
    expect(simulation.toSave()).toEqual(simulation.toSave());
    expect(simulation.snapshot()).toBe(first);
  });

  it("invalidates the projection after every public domain mutation", () => {
    const simulation = new Simulation(
      undefined,
      TEST_SIMULATION_CONTENT
    );

    let previous = simulation.snapshot();
    expect(
      simulation.placeBuilding("building.belt", { x: 2, y: 1 }, EAST)
    ).toMatchObject({ ok: true });
    expect(simulation.snapshot()).not.toBe(previous);

    previous = simulation.snapshot();
    expect(simulation.setDirection({ x: 2, y: 1 }, 2)).toBe(true);
    expect(simulation.snapshot()).not.toBe(previous);

    previous = simulation.snapshot();
    simulation.recordTutorialAction({
      type: "building.selected",
      buildingId: "building.extractor"
    });
    expect(simulation.snapshot()).not.toBe(previous);

    previous = simulation.snapshot();
    simulation.tickSteps(1);
    expect(simulation.snapshot()).not.toBe(previous);

    previous = simulation.snapshot();
    expect(simulation.removeBuilding({ x: 2, y: 1 })).toBe(true);
    expect(simulation.snapshot()).not.toBe(previous);
  });

  it("does not expose mutable authoritative building state", () => {
    const simulation = new Simulation(
      undefined,
      TEST_SIMULATION_CONTENT
    );
    simulation.placeBuilding("building.belt", { x: 2, y: 1 }, EAST);
    const exposed = simulation.getBuilding({ x: 2, y: 1 });

    if (!exposed || exposed.kind !== "belt") {
      throw new Error("Expected placed belt");
    }
    exposed.direction = 3;
    exposed.item = {
      id: 99,
      itemId: TEST_PROCESSED_ITEM_ID,
      progress: 999
    };

    expect(simulation.getBuilding({ x: 2, y: 1 })).toMatchObject({
      direction: EAST,
      item: null
    });
  });

  it("projects aggregate building counts once with the snapshot", () => {
    const simulation = new Simulation(
      undefined,
      TEST_SIMULATION_CONTENT
    );
    simulation.placeBuilding("building.extractor", { x: -6, y: 0 }, EAST);
    simulation.placeBuilding("building.belt", { x: -5, y: 0 }, EAST);
    simulation.placeBuilding("building.belt", { x: -4, y: 0 }, EAST);

    expect(simulation.snapshot().buildingCounts).toEqual({
      "building.belt": 2,
      "building.extractor": 1,
      "building.hub": 0,
      "building.processor.test": 0
    });
  });

  it("projects and caches only the requested world-view bounds", () => {
    const simulation = new Simulation(
      undefined,
      TEST_SIMULATION_CONTENT
    );
    simulation.placeBuilding("building.belt", { x: -2, y: -2 }, EAST);
    simulation.placeBuilding("building.belt", { x: 0, y: 1 }, EAST);
    simulation.placeBuilding("building.belt", { x: 3, y: 1 }, EAST);
    simulation.placeBuilding("building.belt", { x: 1, y: 4 }, EAST);
    const bounds = {
      minX: -1,
      maxX: 1,
      minY: 0,
      maxY: 2
    };

    const first = simulation.worldSnapshot(bounds);

    expect(first.buildings.map(({ position }) => position)).toEqual([
      { x: 0, y: 1 }
    ]);
    expect(simulation.worldSnapshot({ ...bounds })).toBe(first);
    expect(simulation.snapshot().buildings).toHaveLength(4);

    simulation.tickSteps(1);
    expect(simulation.worldSnapshot(bounds)).not.toBe(first);
    expect(() =>
      simulation.worldSnapshot({
        minX: 1,
        maxX: 0,
        minY: 0,
        maxY: 1
      })
    ).toThrow("World snapshot bounds");
  });

  it("caches a building-free summary and projects one selected building", () => {
    const simulation = new Simulation(
      undefined,
      TEST_SIMULATION_CONTENT
    );
    simulation.placeBuilding("building.belt", { x: 2, y: 1 }, EAST);

    const first = simulation.summarySnapshot();

    expect(simulation.summarySnapshot()).toBe(first);
    expect(first).not.toHaveProperty("buildings");
    expect(
      simulation.buildingSnapshot({ x: 2, y: 1 })
    ).toMatchObject({
      buildingId: "building.belt",
      kind: "belt",
      position: { x: 2, y: 1 }
    });
    expect(
      simulation.buildingSnapshot({ x: 99, y: 99 })
    ).toBeNull();

    simulation.tickSteps(1);
    expect(simulation.summarySnapshot()).not.toBe(first);
  });

  it("changes topology version only for world topology mutations", () => {
    const simulation = new Simulation(
      undefined,
      TEST_SIMULATION_CONTENT
    );
    const bounds = {
      minX: -5,
      maxX: 5,
      minY: -5,
      maxY: 5
    };
    const initial = simulation.worldSnapshot(bounds).topologyVersion;

    simulation.placeBuilding("building.belt", { x: 2, y: 1 }, EAST);
    const placed = simulation.worldSnapshot(bounds).topologyVersion;
    expect(placed).toBe(initial + 1);

    simulation.tickSteps(1);
    expect(
      simulation.worldSnapshot(bounds).topologyVersion
    ).toBe(placed);

    simulation.setDirection({ x: 2, y: 1 }, 2);
    const rotated = simulation.worldSnapshot(bounds).topologyVersion;
    expect(rotated).toBe(placed + 1);

    simulation.removeBuilding({ x: 2, y: 1 });
    expect(
      simulation.worldSnapshot(bounds).topologyVersion
    ).toBe(rotated + 1);
  });
});
