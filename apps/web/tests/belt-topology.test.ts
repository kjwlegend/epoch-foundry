import {
  describe,
  expect,
  it
} from "vitest";
import type {
  BuildingSnapshot,
  Direction,
  GridPosition
} from "@fluxloom/sim";
import {
  beltDisplayInputSide,
  beltTopologyAt,
  projectBeltTopology
} from "../src/presentation/renderer/belt-topology";

describe("belt visual topology", () => {
  it("projects a directed straight run as one connected path", () => {
    const topology = projectBeltTopology([
      belt({ x: 1, y: 2 }, 1),
      belt({ x: 2, y: 2 }, 1),
      belt({ x: 3, y: 2 }, 1)
    ]);

    expect(beltTopologyAt(topology, { x: 2, y: 2 })).toEqual({
      position: { x: 2, y: 2 },
      outputDirection: 1,
      incomingSides: [3],
      pathKind: "straight",
      outputConnection: "belt",
      outputConnected: true
    });
  });

  it.each([
    {
      source: belt({ x: -1, y: 0 }, 1),
      target: belt({ x: 0, y: 0 }, 2),
      incoming: 3,
      output: 2
    },
    {
      source: belt({ x: 0, y: -1 }, 2),
      target: belt({ x: 0, y: 0 }, 1),
      incoming: 0,
      output: 1
    },
    {
      source: belt({ x: 1, y: 0 }, 3),
      target: belt({ x: 0, y: 0 }, 0),
      incoming: 1,
      output: 0
    },
    {
      source: belt({ x: 0, y: 1 }, 0),
      target: belt({ x: 0, y: 0 }, 3),
      incoming: 2,
      output: 3
    }
  ])(
    "projects a real $incoming to $output turn as a corner",
    ({ source, target, incoming }) => {
      const topology = projectBeltTopology([source, target]);
      const segment = beltTopologyAt(
        topology,
        target.position
      );
      expect(segment?.pathKind).toBe("corner");
      expect(segment?.incomingSides).toEqual([incoming]);
      expect(beltDisplayInputSide(segment!)).toBe(incoming);
    }
  );

  it("does not connect belts that are adjacent but point elsewhere", () => {
    const topology = projectBeltTopology([
      belt({ x: 0, y: 0 }, 0),
      belt({ x: 1, y: 0 }, 1)
    ]);

    expect(beltTopologyAt(topology, { x: 0, y: 0 })).toMatchObject({
      incomingSides: [],
      outputConnection: "none",
      outputConnected: false
    });
    expect(beltTopologyAt(topology, { x: 1, y: 0 })).toMatchObject({
      incomingSides: [],
      outputConnection: "none",
      outputConnected: false
    });
  });

  it("projects two and three real inputs as a stable merge", () => {
    const center = belt({ x: 0, y: 0 }, 0);
    const topology = projectBeltTopology([
      belt({ x: -1, y: 0 }, 1),
      center,
      belt({ x: 1, y: 0 }, 3),
      belt({ x: 0, y: 1 }, 0)
    ]);

    expect(beltTopologyAt(topology, center.position)).toMatchObject({
      incomingSides: [1, 2, 3],
      pathKind: "merge"
    });
    expect(
      beltDisplayInputSide(
        beltTopologyAt(topology, center.position)!
      )
    ).toBeNull();
  });

  it("joins a real machine output into the first belt without a false cap", () => {
    const target = belt({ x: 3, y: 2 }, 2);
    const topology = projectBeltTopology(
      [target],
      [
        {
          targetPosition: target.position,
          incomingSide: 3
        }
      ]
    );

    expect(beltTopologyAt(topology, target.position)).toMatchObject({
      incomingSides: [3],
      pathKind: "corner"
    });
  });

  it("ignores external edges that do not end on a belt", () => {
    const topology = projectBeltTopology(
      [processor({ x: 3, y: 2 }, "tuner", 1)],
      [
        {
          targetPosition: { x: 3, y: 2 },
          incomingSide: 3
        }
      ]
    );

    expect(topology.size).toBe(0);
  });

  it("classifies a mutual head-on loop without drawing a false corner", () => {
    const topology = projectBeltTopology([
      belt({ x: 10, y: 10 }, 1),
      belt({ x: 11, y: 10 }, 3)
    ]);

    expect(beltTopologyAt(topology, { x: 10, y: 10 })).toMatchObject({
      incomingSides: [1],
      pathKind: "opposed",
      outputConnection: "belt"
    });
    expect(beltTopologyAt(topology, { x: 11, y: 10 })).toMatchObject({
      incomingSides: [3],
      pathKind: "opposed",
      outputConnection: "belt"
    });
  });

  it("recognizes processor, splitter, hub, and incompatible output seams", () => {
    const topology = projectBeltTopology([
      belt({ x: 1, y: 0 }, 3),
      belt({ x: 4, y: 0 }, 1),
      processor({ x: 5, y: 0 }, "tuner", 1),
      belt({ x: 7, y: 0 }, 1),
      processor({ x: 8, y: 0 }, "splitter", 1),
      belt({ x: 10, y: 0 }, 1),
      processor({ x: 11, y: 0 }, "extractor")
    ], [
      {
        sourcePosition: { x: 1, y: 0 },
        targetPosition: { x: 0, y: 0 },
        outputConnection: "hub"
      }
    ]);

    expect(
      beltTopologyAt(topology, { x: 1, y: 0 })
        ?.outputConnection
    ).toBe("hub");
    expect(
      beltTopologyAt(topology, { x: 4, y: 0 })
        ?.outputConnection
    ).toBe("processor");
    expect(
      beltTopologyAt(topology, { x: 7, y: 0 })
        ?.outputConnection
    ).toBe("splitter");
    expect(
      beltTopologyAt(topology, { x: 10, y: 0 })
        ?.outputConnection
    ).toBe("incompatible");
  });

  it("does not infer an HQ seam from an anchor coordinate", () => {
    const topology = projectBeltTopology([
      belt({ x: 1, y: 0 }, 3)
    ]);

    expect(
      beltTopologyAt(topology, { x: 1, y: 0 })?.outputConnection
    ).toBe("none");
  });

  it("uses the published physical receiver cell for a direct HQ output", () => {
    const topology = projectBeltTopology(
      [belt({ x: -3, y: 0 }, 1)],
      [{
        sourcePosition: { x: -3, y: 0 },
        targetPosition: { x: -2, y: 0 },
        outputConnection: "hub"
      }]
    );

    expect(
      beltTopologyAt(topology, { x: -3, y: 0 })
    ).toMatchObject({
      outputConnection: "hub",
      outputConnected: true
    });
  });

  it("does not show a processor seam on the wrong input side", () => {
    const topology = projectBeltTopology([
      belt({ x: 4, y: 0 }, 1),
      processor({ x: 5, y: 0 }, "tuner", 0)
    ]);

    expect(
      beltTopologyAt(topology, { x: 4, y: 0 })
    ).toMatchObject({
      outputConnection: "incompatible",
      outputConnected: false
    });
  });

  it("is independent of snapshot ordering", () => {
    const buildings = [
      belt({ x: -1, y: 0 }, 1),
      belt({ x: 0, y: 0 }, 2),
      belt({ x: 0, y: 1 }, 2)
    ];
    const forward = [...projectBeltTopology(buildings).entries()];
    const reverse = [
      ...projectBeltTopology([...buildings].reverse()).entries()
    ].sort(([left], [right]) => left.localeCompare(right));

    expect(
      forward.sort(([left], [right]) =>
        left.localeCompare(right)
      )
    ).toEqual(reverse);
  });

  it("fails closed on duplicate occupied anchors", () => {
    expect(() =>
      projectBeltTopology([
        belt({ x: 2, y: 3 }, 0),
        belt({ x: 2, y: 3 }, 1)
      ])
    ).toThrow(
      "Duplicate building position in belt topology: 2,3"
    );
  });
});

function belt(
  position: GridPosition,
  direction: Direction
): BuildingSnapshot {
  return {
    buildingId: "building.belt",
    kind: "belt",
    position,
    direction,
    item: null,
    diagnostic: diagnostic()
  };
}

function processor(
  position: GridPosition,
  kind: "tuner" | "splitter" | "extractor",
  direction: Direction = 0
): BuildingSnapshot {
  if (kind === "extractor") {
    return {
      buildingId: "building.extractor",
      kind,
      position,
      direction,
      sourceStates: [],
      outputQueue: [],
      diagnostic: diagnostic()
    };
  }
  if (kind === "splitter") {
    return {
      buildingId: "building.logistics.three-phase-splitter",
      kind,
      position,
      direction,
      item: null,
      nextOutputPortId: "output.left",
      diagnostic: diagnostic(),
      resolvedFootprint: [{ ...position }],
      portTargets: [
        {
          portId: "input.back",
          kind: "input",
          side: "back",
          position: { x: position.x, y: position.y + 1 }
        },
        {
          portId: "output.left",
          kind: "output",
          side: "left",
          position: { x: position.x - 1, y: position.y }
        },
        {
          portId: "output.right",
          kind: "output",
          side: "right",
          position: { x: position.x + 1, y: position.y }
        }
      ],
      branchDiagnostics: [
        {
          portId: "output.left",
          targetPosition: { x: position.x - 1, y: position.y },
          preferred: true,
          status: "not-attempted",
          targetKind: "empty",
          targetBuildingId: null
        },
        {
          portId: "output.right",
          targetPosition: { x: position.x + 1, y: position.y },
          preferred: false,
          status: "not-attempted",
          targetKind: "empty",
          targetBuildingId: null
        }
      ]
    };
  }
  return {
    buildingId: "building.converter.sawmill",
    kind,
    position,
    direction,
    item: null,
    processingTicks: 0,
    diagnostic: diagnostic()
  };
}

function diagnostic(): BuildingSnapshot["diagnostic"] {
  return {
    state: "ready",
    reason: null,
    stateSinceTick: 0,
    stateDurationTicks: 0,
    blockedTicks: 0,
    lastRejection: null,
    recipeId: null,
    theoreticalRatePerMinute: 0,
    currentRatePerMinute: 0,
    progressPermille: 0,
    remainingTicks: 0
  };
}
