import { describe, expect, it } from "vitest";
import {
  Simulation,
  type Direction,
  type GridPosition
} from "../src";
import {
  SPATIAL_ONE_BY_TWO_ID,
  SPATIAL_TWO_BY_TWO_ID,
  TEST_SPATIAL_BUILDING_CONTENT
} from "./fixtures/test-spatial-building-content";
import {
  TEST_RAW_ITEM_ID
} from "./fixtures/test-simulation-content";

const ANCHOR = { x: 10, y: 20 };

describe("multi-cell building commands", () => {
  it.each([
    {
      direction: 0,
      cells: [ANCHOR, { x: 10, y: 21 }],
      output: { x: 10, y: 19 }
    },
    {
      direction: 1,
      cells: [ANCHOR, { x: 9, y: 20 }],
      output: { x: 11, y: 20 }
    },
    {
      direction: 2,
      cells: [ANCHOR, { x: 10, y: 19 }],
      output: { x: 10, y: 21 }
    },
    {
      direction: 3,
      cells: [ANCHOR, { x: 11, y: 20 }],
      output: { x: 9, y: 20 }
    }
  ] as const)(
    "places and resolves a 1x2 footprint in direction $direction",
    ({ direction, cells, output }) => {
      const simulation = createSimulation();
      expect(
        simulation.checkBuildingPlacement(
          SPATIAL_ONE_BY_TWO_ID,
          ANCHOR
        )
      ).toEqual({ ok: false, reason: "invalid-direction" });
      const before = simulation.toSave();
      expect(
        simulation.checkBuildingPlacement(
          SPATIAL_ONE_BY_TWO_ID,
          ANCHOR,
          direction
        )
      ).toMatchObject({ ok: true });
      expect(simulation.toSave()).toEqual(before);

      expect(
        simulation.placeBuilding(
          SPATIAL_ONE_BY_TWO_ID,
          ANCHOR,
          direction
        )
      ).toMatchObject({ ok: true });
      for (const cell of cells) {
        expect(simulation.getBuilding(cell)).toMatchObject({
          buildingId: SPATIAL_ONE_BY_TWO_ID,
          position: ANCHOR,
          direction
        });
        expect(simulation.buildingSnapshot(cell)).toMatchObject({
          buildingId: SPATIAL_ONE_BY_TWO_ID,
          position: ANCHOR
        });
      }
      expect(simulation.getBuilding(output)).toBeNull();
      expect(simulation.snapshot().buildingCounts).toMatchObject({
        [SPATIAL_ONE_BY_TWO_ID]: 1
      });
      expect(
        simulation
          .drainEvents()
          .filter(({ event }) => event.type === "building.placed")
      ).toHaveLength(1);
    }
  );

  it("returns the first conflicting cell and prioritizes hub coverage", () => {
    const simulation = createSimulation();
    simulation.placeBuilding(
      SPATIAL_TWO_BY_TWO_ID,
      ANCHOR,
      0
    );
    expect(
      simulation.checkBuildingPlacement(
        SPATIAL_ONE_BY_TWO_ID,
        { x: 11, y: 19 },
        0
      )
    ).toEqual({
      ok: false,
      reason: "occupied",
      details: { position: { x: 11, y: 20 } }
    });

    const hub = createSimulation();
    hub.placeBuilding("building.belt", { x: 0, y: -1 }, 0);
    expect(
      hub.checkBuildingPlacement(
        SPATIAL_ONE_BY_TWO_ID,
        { x: 0, y: -1 },
        0
      )
    ).toEqual({
      ok: false,
      reason: "hub",
      details: { position: { x: 0, y: 0 } }
    });
    expect(
      hub.placeBuilding(
        SPATIAL_ONE_BY_TWO_ID,
        { x: -1, y: 0 },
        1
      )
    ).toMatchObject({ ok: true });
  });

  it("rotates atomically from a secondary cell and removes one instance", () => {
    const simulation = createSimulation();
    simulation.placeBuilding(
      SPATIAL_ONE_BY_TWO_ID,
      { x: 10, y: 10 },
      0
    );
    simulation.placeBuilding("building.belt", { x: 9, y: 10 }, 0);
    simulation.drainEvents();
    const before = simulation.serializeSave();

    expect(
      simulation.checkBuildingRotation({ x: 10, y: 11 }, 1)
    ).toEqual({
      ok: false,
      reason: "occupied",
      details: { position: { x: 9, y: 10 } }
    });
    expect(simulation.setDirection({ x: 10, y: 11 }, 1)).toBe(
      false
    );
    expect(simulation.serializeSave()).toBe(before);
    expect(simulation.drainEvents()).toEqual([]);

    expect(simulation.removeBuilding({ x: 9, y: 10 })).toBe(true);
    simulation.drainEvents();
    expect(simulation.setDirection({ x: 10, y: 11 }, 1)).toBe(
      true
    );
    expect(simulation.getBuilding({ x: 10, y: 11 })).toBeNull();
    expect(simulation.getBuilding({ x: 9, y: 10 })).toMatchObject({
      position: { x: 10, y: 10 },
      direction: 1
    });
    expect(
      simulation
        .drainEvents()
        .filter(({ event }) => event.type === "building.rotated")
    ).toHaveLength(1);

    expect(simulation.setDirection({ x: 9, y: 10 }, 1)).toBe(true);
    expect(simulation.drainEvents()).toEqual([]);
    expect(simulation.removeBuilding({ x: 9, y: 10 })).toBe(true);
    expect(simulation.getBuilding({ x: 10, y: 10 })).toBeNull();
    expect(simulation.removeBuilding({ x: 10, y: 10 })).toBe(false);
  });

  it("restores occupancy and includes footprint intersections in bounds", () => {
    const simulation = createSimulation();
    simulation.placeBuilding(
      SPATIAL_TWO_BY_TWO_ID,
      { x: 4, y: 4 },
      0
    );
    const encoded = simulation.serializeSave();
    const restored = Simulation.fromSave(
      simulation.toSave(),
      TEST_SPATIAL_BUILDING_CONTENT
    );

    expect(restored.serializeSave()).toBe(encoded);
    expect(restored.getBuilding({ x: 5, y: 5 })).toMatchObject({
      position: { x: 4, y: 4 }
    });
    expect(
      restored.worldSnapshot({
        minX: 5,
        maxX: 5,
        minY: 5,
        maxY: 5
      }).buildings
    ).toHaveLength(1);
    expect(restored.removeBuilding({ x: 5, y: 5 })).toBe(true);
  });

  it("refreshes a neighboring output when a secondary footprint cell joins and leaves", () => {
    const source = {
      buildingId: "building.belt",
      kind: "belt",
      position: { x: 10, y: 22 },
      direction: 0,
      item: {
        id: 1,
        itemId: TEST_RAW_ITEM_ID,
        progress: 1_000
      }
    } as const;
    const base = createSimulation().toSave();
    const simulation = Simulation.fromSave(
      {
        ...base,
        nextItemId: 2,
        buildings: [source],
        buildingRuntime: [
          {
            position: { ...source.position },
            blockedTicks: 0,
            operatingState: "ready",
            stateSinceTick: 0,
            lastRejection: null,
            outputTicks: []
          }
        ]
      },
      TEST_SPATIAL_BUILDING_CONTENT
    );

    expect(
      simulation.buildingSnapshot(source.position)?.diagnostic
        .state
    ).toBe("disconnected-output");
    expect(
      simulation.placeBuilding(
        SPATIAL_ONE_BY_TWO_ID,
        { x: 10, y: 20 },
        0
      )
    ).toMatchObject({ ok: true });
    expect(
      simulation.buildingSnapshot(source.position)?.diagnostic
        .state
    ).toBe("ready-to-output");

    expect(simulation.removeBuilding({ x: 10, y: 21 })).toBe(
      true
    );
    expect(
      simulation.buildingSnapshot(source.position)?.diagnostic
        .state
    ).toBe("disconnected-output");
  });

  it("rejects derived coordinate overflow without mutation", () => {
    const simulation = createSimulation();
    const max = Number.MAX_SAFE_INTEGER;
    const before = simulation.serializeSave();
    expect(
      simulation.checkBuildingPlacement(
        SPATIAL_ONE_BY_TWO_ID,
        { x: max, y: 0 },
        1
      )
    ).toEqual({ ok: false, reason: "invalid-position" });
    expect(
      simulation.placeBuilding(
        SPATIAL_ONE_BY_TWO_ID,
        { x: max, y: 0 },
        1
      )
    ).toEqual({ ok: false, reason: "invalid-position" });
    expect(simulation.serializeSave()).toBe(before);

    expect(
      simulation.placeBuilding(
        SPATIAL_ONE_BY_TWO_ID,
        { x: max, y: 0 },
        0
      )
    ).toMatchObject({ ok: true });
    simulation.drainEvents();
    const beforeRotation = simulation.serializeSave();
    expect(
      simulation.checkBuildingRotation({ x: max, y: 0 }, 1)
    ).toEqual({ ok: false, reason: "invalid-position" });
    expect(simulation.setDirection({ x: max, y: 0 }, 1)).toBe(
      false
    );
    expect(simulation.serializeSave()).toBe(beforeRotation);
    expect(simulation.drainEvents()).toEqual([]);
  });
});

function createSimulation(): Simulation {
  return new Simulation(42, TEST_SPATIAL_BUILDING_CONTENT);
}
