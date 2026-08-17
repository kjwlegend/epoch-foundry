import { SIMULATION_CONTENT } from "@fluxloom/content";
import {
  CURRENT_SAVE_SCHEMA_VERSION,
  Simulation,
  decodeSave
} from "@fluxloom/sim";
import {
  beltTopologyAt,
  projectBeltTopology
} from "../../../apps/web/src/presentation/renderer/belt-topology";
import { describe, expect, it } from "vitest";
import {
  VISUAL_DIAGNOSTIC_SCENE_IDS,
  VISUAL_SCENE_IDS,
  createVisualSceneFixture
} from "../visual-scenarios";

describe("visual QA scenarios", () => {
  it("builds all approved scenes as current material saves", () => {
    for (const id of VISUAL_SCENE_IDS) {
      const fixture = createVisualSceneFixture(id);
      const save = decodeSave(
        fixture.serialized,
        SIMULATION_CONTENT
      );
      const simulation = Simulation.fromSave(
        save,
        SIMULATION_CONTENT
      );

      expect(save.schemaVersion).toBe(
        CURRENT_SAVE_SCHEMA_VERSION
      );
      expect(save.contentVersion).toBe("materials.1.3.0");
      expect(fixture.buildingCount).toBeGreaterThan(0);
      expect(simulation.tick).toBe(fixture.tick);
      expect(
        save.buildings.every(({ buildingId }) =>
          buildingId.startsWith("building.")
        )
      ).toBe(true);
      expect(fixture.serialized).not.toMatch(
        /item\.raw-pulse|item\.harmonic-pulse|phase-tuner/
      );
    }
  });

  it("keeps the factory scene representative", () => {
    const fixture = createVisualSceneFixture("factory");
    expect(fixture.buildingCount).toBeGreaterThanOrEqual(90);
    expect(fixture.itemCount).toBeGreaterThanOrEqual(20);
    expect(fixture.focusPosition).toBeNull();
  });

  it("keeps world-role scenes connected to delivery instead of isolated test lanes", () => {
    for (const id of [
      "extraction",
      "processing",
      "junction",
      "research",
      "factory"
    ] as const) {
      const save = decodeSave(
        createVisualSceneFixture(id).serialized,
        SIMULATION_CONTENT
      );
      const byPosition = new Map(
        save.buildings.map((building) => [
          `${building.position.x},${building.position.y}`,
          building
        ])
      );

      for (const origin of save.buildings) {
        let current = origin;
        const visited = new Set<string>();
        let reachesHub = false;
        for (
          let step = 0;
          step <= save.buildings.length;
          step += 1
        ) {
          const key = `${current.position.x},${current.position.y}`;
          expect(visited.has(key), `${id} route cycles at ${key}`).toBe(false);
          visited.add(key);
          const offset = DIRECTION_OFFSETS[current.direction];
          const nextX = current.position.x + offset.x;
          const nextY = current.position.y + offset.y;
          if (nextX === 0 && nextY === 0) {
            reachesHub = true;
            break;
          }
          const next = byPosition.get(`${nextX},${nextY}`);
          expect(
            next,
            `${id} route ends without a receiver at ${nextX},${nextY}`
          ).toBeDefined();
          if (!next) break;
          current = next;
        }
        expect(
          reachesHub,
          `${id} route from ${origin.position.x},${origin.position.y} must reach the hub`
        ).toBe(true);
      }
    }
  });

  it("keeps diagnostic scenes outside the six-scene core matrix", () => {
    expect(VISUAL_SCENE_IDS).toHaveLength(6);
    expect(VISUAL_DIAGNOSTIC_SCENE_IDS).toEqual([
      "extractor-cardinals",
      "extractor-states",
      "belt-topology-evidence"
    ]);

    const fixture = createVisualSceneFixture(
      "extractor-cardinals"
    );
    const save = decodeSave(
      fixture.serialized,
      SIMULATION_CONTENT
    );
    const simulation = Simulation.fromSave(
      save,
      SIMULATION_CONTENT
    );
    const extractors = save.buildings.filter(
      (building) =>
        building.buildingId === "building.extractor"
    );
    const resourcePositions = new Set(
      simulation
        .worldSnapshot({
          minX: -10,
          maxX: 10,
          minY: -10,
          maxY: 10
        })
        .resourceNodes.map(
          ({ position }) => `${position.x},${position.y}`
        )
    );

    expect(extractors).toHaveLength(4);
    expect(
      extractors.map((building) => building.direction).sort()
    ).toEqual([0, 1, 2, 3]);
    expect(
      extractors.every((building) =>
        resourcePositions.has(
          `${building.position.x},${building.position.y}`
        )
      )
    ).toBe(true);
    expect(fixture.seed).toBe(37);
    expect(fixture.focusPosition).toBeNull();
  });

  it("builds extractor states from existing domain facts", () => {
    const fixture = createVisualSceneFixture(
      "extractor-states"
    );
    const save = decodeSave(
      fixture.serialized,
      SIMULATION_CONTENT
    );
    const simulation = Simulation.fromSave(
      save,
      SIMULATION_CONTENT
    );
    const extractors = save.buildings.filter(
      (building) =>
        building.buildingId === "building.extractor"
    );
    const resourcePositions = new Set(
      simulation
        .worldSnapshot({
          minX: -10,
          maxX: 10,
          minY: -10,
          maxY: 10
        })
        .resourceNodes.map(
          ({ position }) => `${position.x},${position.y}`
        )
    );
    const states = save.buildingRuntime
      .filter(({ position }) =>
        extractors.some(
          (building) =>
            building.position.x === position.x &&
            building.position.y === position.y
        )
      )
      .map(({ operatingState }) => operatingState);

    expect(extractors).toHaveLength(5);
    expect(
      extractors.every((building) =>
        resourcePositions.has(
          `${building.position.x},${building.position.y}`
        )
      )
    ).toBe(true);
    expect(states).toEqual([
      "collecting",
      "ready-to-output",
      "disconnected-output",
      "blocked-output",
      "blocked-output"
    ]);
    expect(fixture.focusPosition).toEqual({ x: -4, y: 2 });
  });

  it("builds the belt-topology evidence scene from real save and simulation facts", () => {
    const fixture = createVisualSceneFixture(
      "belt-topology-evidence"
    );
    const save = decodeSave(
      fixture.serialized,
      SIMULATION_CONTENT
    );
    const simulation = Simulation.fromSave(
      save,
      SIMULATION_CONTENT
    );
    const snapshot = simulation.summarySnapshot();
    const world = simulation.worldSnapshot({
      minX: -7,
      maxX: 7,
      minY: -4,
      maxY: 4
    });
    const topology = projectBeltTopology(world.buildings);

    expect(fixture).toMatchObject({
      seed: 1,
      tick: 2_400,
      buildingCount: 19,
      itemCount: 13,
      focusPosition: null
    });
    expect(
      createVisualSceneFixture("belt-topology-evidence")
        .serialized
    ).toBe(fixture.serialized);
    expect(snapshot.tick).toBe(2_400);

    expect(
      beltTopologyAt(topology, { x: 0, y: -1 })
    ).toMatchObject({
      pathKind: "straight",
      outputConnection: "belt",
      outputConnected: true
    });
    expect(
      beltTopologyAt(topology, { x: 1, y: -1 })
    ).toMatchObject({
      incomingSides: [3],
      outputDirection: 2,
      pathKind: "corner",
      outputConnection: "belt",
      outputConnected: true
    });
    expect(
      beltTopologyAt(topology, { x: 4, y: 1 })
    ).toMatchObject({
      incomingSides: [0, 3],
      pathKind: "merge",
      outputConnection: "belt",
      outputConnected: true
    });
    expect(
      beltTopologyAt(topology, { x: 6, y: 1 })
    ).toMatchObject({
      outputConnection: "none",
      outputConnected: false
    });
    expect(
      beltTopologyAt(topology, { x: 1, y: 1 })
    ).toMatchObject({
      outputConnection: "processor",
      outputConnected: true
    });

    const stateAt = (x: number, y: number) =>
      world.buildings.find(
        (building) =>
          building.position.x === x &&
          building.position.y === y
      )?.diagnostic.state;
    expect(stateAt(1, 2)).toBe("processing");
    expect(stateAt(-2, 2)).toBe("waiting-input");
    expect(stateAt(4, 2)).toBe("blocked-output");

    const neighboringIron = world.resourceNodes.filter(
      ({ resourceNodeId, position }) =>
        resourceNodeId === "resource-node.iron-surface" &&
        position.y === 0 &&
        (position.x === 5 || position.x === 6)
    );
    expect(
      neighboringIron.map(({ position }) => position)
    ).toEqual([
      { x: 5, y: 0 },
      { x: 6, y: 0 }
    ]);
    expect(
      save.buildings.some(
        ({ position }) =>
          position.y === 0 &&
          (position.x === 5 || position.x === 6)
      )
    ).toBe(false);

    const positions = save.buildings.map(({ position }) => position);
    expect(Math.min(...positions.map(({ x }) => x))).toBe(-3);
    expect(Math.max(...positions.map(({ x }) => x))).toBe(6);
    expect(Math.min(...positions.map(({ y }) => y))).toBe(-1);
    expect(Math.max(...positions.map(({ y }) => y))).toBe(3);
  });
});

const DIRECTION_OFFSETS = [
  { x: 0, y: -1 },
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 }
] as const;
