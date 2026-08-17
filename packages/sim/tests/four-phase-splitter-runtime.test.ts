import { describe, expect, it } from "vitest";
import {
  ITEM_PROGRESS_MAX,
  Simulation,
  type BuildingSnapshot,
  type ItemState,
  type SimBuildingDefinition,
  type SimulationContent
} from "../src";
import { TEST_SIMULATION_CONTENT } from "./fixtures/test-simulation-content";

const ID = "building.test.four-phase-splitter" as const;
const ANCHOR = { x: 10, y: 10 } as const;
const DEFINITION: SimBuildingDefinition = {
  id: ID,
  runtimeKind: "splitter-four-phase",
  behavior: "transport.dual-input-four-phase-splitter-v1",
  placeable: true,
  footprint: [{ right: 0, back: 0 }, { right: 1, back: 0 }],
  ports: [
    { id: "input.left", kind: "input", side: "back", offset: { right: 0, back: 1 } },
    { id: "input.right", kind: "input", side: "back", offset: { right: 1, back: 1 } },
    { id: "output.left", kind: "output", side: "front", offset: { right: 0, back: -1 } },
    { id: "output.right", kind: "output", side: "front", offset: { right: 1, back: -1 } }
  ],
  directional: true,
  rotatable: true,
  stats: {}
};

describe("four-phase splitter authoritative runtime", () => {
  it("accepts two physical inputs in one tick but emits at most one", () => {
    let simulation = fixture();
    simulation = feed(simulation, 1, 2);
    simulation.tickSteps(1);

    expect(splitter(simulation)).toMatchObject({
      inputLeftItem: { id: 1, progress: 0 },
      inputRightItem: { id: 2, progress: 0 },
      nextPreferredInputPortId: "input.left",
      distributionPhaseIndex: 0
    });
    expect(outputIds(simulation)).toEqual([null, null]);

    simulation.tickSteps(7);
    expect(outputIds(simulation)).toEqual([1, null]);
    expect(splitter(simulation)).toMatchObject({
      inputLeftItem: null,
      inputRightItem: { id: 2, progress: ITEM_PROGRESS_MAX },
      nextPreferredInputPortId: "input.right",
      distributionPhaseIndex: 1
    });
  });

  it("uses the exact L/L,R/R,L/R,R/L four-success pairing", () => {
    let simulation = fixture();
    const pairs: string[] = [];

    simulation = feed(simulation, 1, 2);
    simulation.tickSteps(8);
    pairs.push("input.left/output.left");
    simulation = clearOutputs(simulation);

    simulation.tickSteps(1);
    pairs.push("input.right/output.right");
    simulation = clearOutputs(simulation);

    simulation = feed(simulation, 3, 4);
    simulation.tickSteps(8);
    pairs.push("input.left/output.right");
    simulation = clearOutputs(simulation);

    simulation.tickSteps(1);
    pairs.push("input.right/output.left");

    expect(pairs).toEqual([
      "input.left/output.left",
      "input.right/output.right",
      "input.left/output.right",
      "input.right/output.left"
    ]);
    expect(outputIds(simulation)).toEqual([4, null]);
    expect(splitter(simulation)).toMatchObject({
      distributionPhaseIndex: 0,
      nextPreferredInputPortId: "input.left"
    });
  });

  it("retains phase and queues on preferred-output fallback and full blockage", () => {
    let simulation = fixture();
    simulation = feed(simulation, 1, null);
    simulation.tickSteps(1);
    simulation = blockOutput(simulation, "left", 90);
    simulation.tickSteps(7);

    expect(outputIds(simulation)).toEqual([90, 1]);
    expect(splitter(simulation)).toMatchObject({
      inputLeftItem: null,
      distributionPhaseIndex: 0,
      nextPreferredInputPortId: "input.right"
    });

    simulation = clearOutputs(simulation);
    simulation = feed(simulation, null, 2);
    simulation.tickSteps(1);
    simulation = blockOutput(simulation, "left", 91);
    simulation = blockOutput(simulation, "right", 92);
    simulation.tickSteps(7);
    const before = splitter(simulation);
    simulation.tickSteps(1);
    expect(splitter(simulation)).toMatchObject({
      inputRightItem: before.inputRightItem,
      distributionPhaseIndex: 0,
      nextPreferredInputPortId: "input.right"
    });
  });

  it("round-trips queues and cursors and rejects invalid phases", () => {
    let simulation = fixture();
    simulation = feed(simulation, 1, 2);
    simulation.tickSteps(4);
    const serialized = simulation.serializeSave();
    expect(Simulation.fromSave(
      JSON.parse(serialized),
      content()
    ).serializeSave()).toBe(serialized);

    const invalid = JSON.parse(serialized);
    const saved = invalid.buildings.find(
      (building: { buildingId: string }) => building.buildingId === ID
    );
    saved.distributionPhaseIndex = 4;
    expect(() => Simulation.fromSave(invalid, content()))
      .toThrow(/Invalid four-phase splitter distribution phase 4/);
  });

  it("rotates the 2x1 footprint and ports from the public layout facts", () => {
    const simulation = bareFixture();
    expect(simulation.setDirection(ANCHOR, 1)).toBe(true);
    const snapshot = splitter(simulation);
    expect(snapshot.resolvedFootprint).toEqual([
      { x: 10, y: 10 },
      { x: 10, y: 11 }
    ]);
    expect(snapshot.portTargets.map(({ portId, position }) => [
      portId,
      position.x,
      position.y
    ])).toEqual([
      ["input.left", 9, 10],
      ["input.right", 9, 11],
      ["output.left", 11, 10],
      ["output.right", 11, 11]
    ]);
  });

  it("returns both held FIFO items when demolition removes the building atomically", () => {
    let simulation = fixture();
    simulation = feed(simulation, 1, 2);
    simulation.tickSteps(1);
    expect(simulation.removeBuildingWithResult({ x: 11, y: 10 })).toEqual({
      ok: true,
      buildingId: ID,
      position: ANCHOR,
      heldItems: [
        { id: 1, itemId: "item.raw-material", progress: 0 },
        { id: 2, itemId: "item.raw-material", progress: 0 }
      ]
    });
    expect(simulation.getBuilding(ANCHOR)).toBeNull();
    expect(simulation.drainEvents().filter(({ event }) =>
      event.type === "item.delivered"
    )).toEqual([]);
  });
});

function content(): SimulationContent {
  return {
    ...TEST_SIMULATION_CONTENT,
    contentVersion: "test.four-phase-splitter.1",
    rulesetVersion: "test.four-phase-splitter.1",
    buildings: [...TEST_SIMULATION_CONTENT.buildings, DEFINITION],
    initiallyUnlockedContentIds: [
      ...TEST_SIMULATION_CONTENT.initiallyUnlockedContentIds,
      ID
    ]
  };
}

function fixture(): Simulation {
  const simulation = bareFixture();
  for (const [buildingId, x, y] of [
    ["building.belt", ANCHOR.x, ANCHOR.y + 1],
    ["building.belt", ANCHOR.x + 1, ANCHOR.y + 1],
    ["building.belt", ANCHOR.x, ANCHOR.y - 1],
    ["building.belt", ANCHOR.x + 1, ANCHOR.y - 1]
  ] as const) {
    const placed = simulation.placeBuilding(buildingId, { x, y }, 0);
    if (!placed.ok) throw new Error(`Fixture placement failed: ${placed.reason}`);
  }
  return simulation;
}

function bareFixture(): Simulation {
  const simulation = new Simulation(41, content());
  const placed = simulation.placeBuilding(ID, ANCHOR, 0);
  if (!placed.ok) {
    throw new Error(`Fixture placement failed: ${placed.reason}`);
  }
  return simulation;
}

function feed(simulation: Simulation, left: number | null, right: number | null): Simulation {
  return withBeltItems(simulation, [
    [{ x: ANCHOR.x, y: ANCHOR.y + 1 }, left],
    [{ x: ANCHOR.x + 1, y: ANCHOR.y + 1 }, right]
  ]);
}

function blockOutput(simulation: Simulation, side: "left" | "right", id: number): Simulation {
  return withBeltItems(simulation, [[{
      x: side === "left" ? ANCHOR.x : ANCHOR.x + 1,
      y: ANCHOR.y - 1
    }, id]]);
}

function clearOutputs(simulation: Simulation): Simulation {
  return withBeltItems(simulation, [
    [{ x: ANCHOR.x, y: ANCHOR.y - 1 }, null],
    [{ x: ANCHOR.x + 1, y: ANCHOR.y - 1 }, null]
  ]);
}

function withBeltItems(
  simulation: Simulation,
  entries: readonly (readonly [{ readonly x: number; readonly y: number }, number | null])[]
): Simulation {
  const save = simulation.toSave();
  const byPosition = new Map(entries.map(([position, id]) => [
    `${position.x},${position.y}`,
    id
  ]));
  const maximumId = Math.max(
    0,
    ...entries.map(([, id]) => id ?? 0)
  );
  return Simulation.fromSave({
    ...save,
    nextItemId: Math.max(save.nextItemId, maximumId + 1),
    buildings: save.buildings.map((building) => {
      const id = byPosition.get(`${building.position.x},${building.position.y}`);
      if (id === undefined) return building;
      if (building.kind !== "belt") throw new Error("Expected saved belt");
      return {
        ...building,
        item: id === null
          ? null
          : ({ id, itemId: "item.raw-material", progress: ITEM_PROGRESS_MAX } satisfies ItemState)
      };
    })
  }, content());
}

function outputIds(simulation: Simulation): readonly [number | null, number | null] {
  const left = simulation.getBuilding({ x: ANCHOR.x, y: ANCHOR.y - 1 });
  const right = simulation.getBuilding({ x: ANCHOR.x + 1, y: ANCHOR.y - 1 });
  return [
    left?.kind === "belt" ? left.item?.id ?? null : null,
    right?.kind === "belt" ? right.item?.id ?? null : null
  ];
}

function splitter(simulation: Simulation): Extract<
  BuildingSnapshot,
  { readonly kind: "splitter-four-phase" }
> {
  const snapshot = simulation.buildingSnapshot(ANCHOR);
  if (!snapshot || snapshot.kind !== "splitter-four-phase") {
    throw new Error("Expected four-phase splitter");
  }
  return snapshot;
}
