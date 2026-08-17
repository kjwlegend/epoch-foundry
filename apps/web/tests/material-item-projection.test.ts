import type {
  BuildingDiagnostic,
  BuildingSnapshot,
  Direction,
  GridPosition,
  SplitterBranchDiagnostic,
  SplitterOutputPortId
} from "@fluxloom/sim";
import { DIRECTION_VECTORS } from "@fluxloom/sim";
import { describe, expect, it } from "vitest";
import { projectBeltTopology } from "../src/presentation/renderer/belt-topology";
import { projectMovingMaterialItems } from "../src/presentation/renderer/material-item-projection";
import {
  interpolatedBeltItemProgress
} from "../src/presentation/renderer/material-item-projection";
import {
  MaterialItemProjectionHistory
} from "../src/presentation/renderer/material-item-continuity";

describe("moving material item projection", () => {
  it("uses exact continuous belt path positions for straight and corner cells", () => {
    const buildings = [
      belt({ x: 0, y: 0 }, 1, 250, "item.wood", 1),
      belt({ x: 1, y: 0 }, 2, 500, "item.wood", 2),
      belt({ x: 1, y: 1 }, 2)
    ];
    const commands = projectMovingMaterialItems(
      buildings,
      projectBeltTopology(buildings),
      "continuous-v1",
      false
    );

    expect(commands).toHaveLength(2);
    expect(commands[0]).toMatchObject({
      key: 1,
      progress: 0.25,
      position: [-8, 0]
    });
    expect(commands[1]).toMatchObject({
      key: 2,
      progress: 0.5,
      position: [49, 7]
    });
  });

  it("retains cardinal projection in cell-v0 mode", () => {
    const buildings = [
      belt({ x: 0, y: 0 }, 1, 250),
      belt({ x: 1, y: 0 }, 2, 500, "item.wood", 2)
    ];
    const commands = projectMovingMaterialItems(
      buildings,
      projectBeltTopology(buildings),
      "cell-v0",
      false
    );

    expect(commands).toHaveLength(2);
    expect(commands.every((command) => command.position === undefined)).toBe(true);
  });

  it("clamps candidate extractor travel to 0.72", () => {
    const building = extractor({ x: 3, y: 4 }, 1_000);

    const candidate = projectMovingMaterialItems(
      [building],
      new Map(),
      "continuous-v1",
      true
    );
    const programmatic = projectMovingMaterialItems(
      [building],
      new Map(),
      "continuous-v1",
      false
    );

    expect(candidate[0]).toMatchObject({
      key: 2,
      progress: 0.72
    });
    expect(programmatic[0]?.progress).toBe(1);
    expect(candidate[0]?.position).toEqual([182, 224]);
    expect(programmatic[0]?.position).toEqual(candidate[0]?.position);
  });

  it("maps completed splitter travel to the machine midpoint", () => {
    const command = projectMovingMaterialItems(
      [splitter({ x: -2, y: 6 }, 1_000)],
      new Map(),
      "continuous-v1",
      false
    )[0];

    expect(command).toMatchObject({
      key: 3,
      progress: 0.5
    });
  });

  it("keeps the stable item key and exact pixel across a belt-cell transfer", () => {
    const source = belt(
      { x: 7, y: -3 },
      1,
      1_000,
      "item.wood",
      41
    );
    const target = belt({ x: 8, y: -3 }, 1);
    const topology = projectBeltTopology([source, target]);
    const first = projectMovingMaterialItems(
      [source, target],
      topology,
      "continuous-v1",
      false
    )[0];
    const next = projectMovingMaterialItems(
      [
        belt({ x: 7, y: -3 }, 1),
        belt(
          { x: 8, y: -3 },
          1,
          0,
          "item.wood",
          41
        )
      ],
      topology,
      "continuous-v1",
      false
    )[0];

    expect(first?.key).toBe(41);
    expect(next?.key).toBe(first?.key);
    expect(next?.position).toEqual(first?.position);
  });

  it("preserves the fractional pixel through pause and resume without predicting a transfer", () => {
    const presentation = {
      simulationSeed: 123,
      presentationTimeSeconds: 5.025,
      simulationTick: 100,
      beltProgressPerTick: 145,
      simulationPaused: false,
      reducedMotion: false
    } as const;

    expect(
      interpolatedBeltItemProgress(200, presentation)
    ).toBeCloseTo(272.5, 8);
    expect(
      interpolatedBeltItemProgress(980, presentation)
    ).toBe(1_000);
    const beforePause = interpolatedBeltItemProgress(200, presentation);
    const paused = interpolatedBeltItemProgress(200, {
      ...presentation,
      simulationPaused: true
    });
    const resumed = interpolatedBeltItemProgress(200, presentation);
    expect(paused).toBeCloseTo(beforePause, 8);
    expect(resumed).toBeCloseTo(paused, 8);
    expect(
      interpolatedBeltItemProgress(200, {
        ...presentation,
        reducedMotion: true
      })
    ).toBe(200);
  });

  it("uses the previous authoritative item cell to select a real merge branch", () => {
    const history = new MaterialItemProjectionHistory();
    const east = belt(
      { x: 1, y: 0 },
      3,
      1_000,
      "item.copper-ore",
      77
    );
    const south = belt({ x: 0, y: 1 }, 0);
    const merge = belt({ x: 0, y: 0 }, 0);
    const north = belt({ x: 0, y: -1 }, 0);
    const topology = projectBeltTopology([east, south, merge, north]);

    projectMovingMaterialItems(
      [east, south, merge, north],
      topology,
      "continuous-v1",
      false,
      presentation(100),
      history
    );
    const transferred = projectMovingMaterialItems(
      [
        belt({ x: 1, y: 0 }, 3),
        south,
        belt(
          { x: 0, y: 0 },
          0,
          0,
          "item.copper-ore",
          77
        ),
        north
      ],
      topology,
      "continuous-v1",
      false,
      presentation(101),
      history
    )[0];

    expect(transferred).toMatchObject({
      key: 77,
      position: [28, 0]
    });
  });

  it("keeps the exact material pixel when pause toggles at a fractional tick", () => {
    const building = belt(
      { x: 0, y: 0 },
      1,
      200,
      "item.wood",
      91
    );
    const topology = projectBeltTopology([building]);
    const runningPresentation = {
      ...presentation(100),
      presentationTimeSeconds: 5.025
    };
    const before = projectMovingMaterialItems(
      [building],
      topology,
      "continuous-v1",
      false,
      runningPresentation
    )[0];
    const paused = projectMovingMaterialItems(
      [building],
      topology,
      "continuous-v1",
      false,
      { ...runningPresentation, simulationPaused: true }
    )[0];
    const resumed = projectMovingMaterialItems(
      [building],
      topology,
      "continuous-v1",
      false,
      runningPresentation
    )[0];

    expect(paused?.position).toEqual(before?.position);
    expect(resumed?.position).toEqual(paused?.position);
  });

  it("keeps belt-to-processor handoff centroids continuous in all four directions", () => {
    for (const direction of [0, 1, 2, 3] as const) {
      const history = new MaterialItemProjectionHistory();
      const machinePosition = { x: 9, y: -5 };
      const sourcePosition = offset(
        machinePosition,
        opposite(direction)
      );
      const beforeBuildings = [
        belt(sourcePosition, direction, 1_000, "item.wood", 501),
        tuner(machinePosition, direction)
      ];
      const before = projectMovingMaterialItems(
        beforeBuildings,
        projectBeltTopology(beforeBuildings),
        "continuous-v1",
        false,
        presentationAt(200, 0),
        history
      )[0];
      const afterBuildings = [
        belt(sourcePosition, direction),
        tuner(machinePosition, direction, 0, "item.wood", 501)
      ];
      const after = projectMovingMaterialItems(
        afterBuildings,
        projectBeltTopology(afterBuildings),
        "continuous-v1",
        false,
        presentationAt(201, 0),
        history
      )[0];
      const throatEnd = projectMovingMaterialItems(
        afterBuildings,
        projectBeltTopology(afterBuildings),
        "continuous-v1",
        false,
        presentationAt(201, 1),
        history
      )[0];

      expect(after?.key).toBe(before?.key);
      expect(centroidDistance(before?.position, after?.position)).toBeLessThanOrEqual(1.5);
      expect(throatEnd?.position).toEqual(
        pointAlong(machinePosition, opposite(direction), 14)
      );
    }
  });

  it("keeps processor-to-belt handoff centroids continuous in all four directions", () => {
    for (const direction of [0, 1, 2, 3] as const) {
      const history = new MaterialItemProjectionHistory();
      const machinePosition = { x: -6, y: 8 };
      const targetPosition = offset(machinePosition, direction);
      const targetDirection = ((direction + 1) % 4) as Direction;
      const beforeBuildings = [
        tuner(machinePosition, direction, 1_000, "item.iron-plate", 601),
        belt(targetPosition, targetDirection)
      ];
      const externalInput = [{
        targetPosition,
        incomingSide: opposite(direction)
      }] as const;
      const before = projectMovingMaterialItems(
        beforeBuildings,
        projectBeltTopology(beforeBuildings, externalInput),
        "continuous-v1",
        false,
        presentationAt(300, 0),
        history
      )[0];
      const afterBuildings = [
        tuner(machinePosition, direction),
        belt(targetPosition, targetDirection, 0, "item.iron-plate", 601)
      ];
      const after = projectMovingMaterialItems(
        afterBuildings,
        projectBeltTopology(afterBuildings, externalInput),
        "continuous-v1",
        false,
        presentationAt(301, 0),
        history
      )[0];
      const beltEntry = projectMovingMaterialItems(
        afterBuildings,
        projectBeltTopology(afterBuildings, externalInput),
        "continuous-v1",
        false,
        presentationAt(301, 1),
        history
      )[0];

      expect(after?.key).toBe(before?.key);
      expect(centroidDistance(before?.position, after?.position)).toBeLessThanOrEqual(1.5);
      expect(beltEntry?.position).toEqual(
        pointAlong(machinePosition, direction, 28)
      );
    }
  });

  it("freezes an in-flight throat handoff while paused", () => {
    const history = new MaterialItemProjectionHistory();
    const beforeBuildings = [
      belt({ x: 0, y: 0 }, 1, 1_000, "item.copper-ore", 701),
      tuner({ x: 1, y: 0 }, 1)
    ];
    projectMovingMaterialItems(
      beforeBuildings,
      projectBeltTopology(beforeBuildings),
      "continuous-v1",
      false,
      presentationAt(400, 0),
      history
    );
    const afterBuildings = [
      belt({ x: 0, y: 0 }, 1),
      tuner({ x: 1, y: 0 }, 1, 0, "item.copper-ore", 701)
    ];
    const running = projectMovingMaterialItems(
      afterBuildings,
      projectBeltTopology(afterBuildings),
      "continuous-v1",
      false,
      presentationAt(401, 0.25),
      history
    )[0];
    const paused = projectMovingMaterialItems(
      afterBuildings,
      projectBeltTopology(afterBuildings),
      "continuous-v1",
      false,
      presentationAt(401, 0.75, true),
      history
    )[0];

    expect(paused?.key).toBe(running?.key);
    expect(paused?.position).toEqual(running?.position);
  });

  it("keeps the candidate extractor output key continuous at its belt handoff", () => {
    const history = new MaterialItemProjectionHistory();
    const sourcePosition = { x: 4, y: 2 };
    const targetPosition = { x: 5, y: 2 };
    const beforeBuildings = [
      extractor(sourcePosition, 1_000),
      belt(targetPosition, 1)
    ];
    const externalInput = [{ targetPosition, incomingSide: 3 as const }];
    const before = projectMovingMaterialItems(
      beforeBuildings,
      projectBeltTopology(beforeBuildings, externalInput),
      "continuous-v1",
      true,
      presentationAt(450, 0),
      history
    )[0];
    const afterBuildings = [
      extractor(sourcePosition),
      belt(targetPosition, 1, 0, "item.copper-ore", 2)
    ];
    const after = projectMovingMaterialItems(
      afterBuildings,
      projectBeltTopology(afterBuildings, externalInput),
      "continuous-v1",
      true,
      presentationAt(451, 0),
      history
    )[0];

    expect(before).toMatchObject({ key: 2, progress: 0.72 });
    expect(after?.key).toBe(before?.key);
    expect(centroidDistance(before?.position, after?.position)).toBeLessThanOrEqual(1.5);
  });

  it("fails closed to the current machine throat without prior snapshot evidence", () => {
    const history = new MaterialItemProjectionHistory();
    const mounted = projectMovingMaterialItems(
      [tuner({ x: 2, y: 3 }, 2, 0, "item.wood", 801)],
      new Map(),
      "continuous-v1",
      false,
      presentationAt(500, 0.5),
      history
    )[0];

    expect(mounted).toMatchObject({ key: 801, progress: 0 });
    expect(mounted?.position).toEqual(pointAlong({ x: 2, y: 3 }, 0, 14));
  });
});

function belt(
  position: GridPosition,
  direction: Direction,
  progress?: number,
  itemId: `item.${string}` = "item.wood",
  itemInstanceId = 1
): BuildingSnapshot {
  return {
    buildingId: "building.belt",
    kind: "belt",
    position,
    direction,
    item: progress === undefined
      ? null
      : { id: itemInstanceId, itemId, progress },
    diagnostic: diagnostic(progress === undefined ? "ready" : "moving")
  };
}

function presentation(simulationTick: number) {
  return {
    simulationSeed: 123,
    presentationTimeSeconds: simulationTick / 20,
    simulationTick,
    beltProgressPerTick: 145,
    simulationPaused: false,
    reducedMotion: false
  } as const;
}

function extractor(
  position: GridPosition,
  progress?: number
): BuildingSnapshot {
  return {
    buildingId: "building.extractor",
    kind: "extractor",
    position,
    direction: 1,
    sourceStates: [],
    outputQueue: progress === undefined
      ? []
      : [{ id: 2, itemId: "item.copper-ore", progress }],
    diagnostic: diagnostic(
      progress === undefined ? "collecting" : "ready-to-output"
    )
  };
}

function splitter(
  position: GridPosition,
  progress: number
): BuildingSnapshot {
  return {
    buildingId: "building.logistics.three-phase-splitter",
    kind: "splitter",
    position,
    direction: 0,
    item: { id: 3, itemId: "item.iron-ore", progress },
    nextOutputPortId: "output.left",
    resolvedFootprint: [{ ...position }],
    portTargets: [],
    branchDiagnostics: [
      branch("output.left", true),
      branch("output.right", false)
    ],
    diagnostic: diagnostic("moving")
  };
}

function tuner(
  position: GridPosition,
  direction: Direction,
  progress?: number,
  itemId: `item.${string}` = "item.wood-plank",
  itemInstanceId = 100
): BuildingSnapshot {
  return {
    buildingId: "building.processor.fixture",
    kind: "tuner",
    position,
    direction,
    item: progress === undefined
      ? null
      : { id: itemInstanceId, itemId, progress },
    processingTicks: progress === undefined ? 0 : progress,
    diagnostic: diagnostic(
      progress === undefined ? "waiting-input" :
        progress >= 1_000 ? "ready-to-output" : "processing"
    )
  };
}

function presentationAt(
  simulationTick: number,
  fractionalTick: number,
  simulationPaused = false
) {
  return {
    ...presentation(simulationTick),
    presentationTimeSeconds:
      (simulationTick + fractionalTick) / 20,
    simulationPaused
  } as const;
}

function offset(
  position: GridPosition,
  direction: Direction
): GridPosition {
  const vector = DIRECTION_VECTORS[direction];
  return {
    x: position.x + vector.x,
    y: position.y + vector.y
  };
}

function opposite(direction: Direction): Direction {
  return ((direction + 2) % 4) as Direction;
}

function pointAlong(
  position: GridPosition,
  direction: Direction,
  distance: number
): readonly [number, number] {
  const vector = DIRECTION_VECTORS[direction];
  return [
    position.x * 56 + vector.x * distance,
    position.y * 56 + vector.y * distance
  ];
}

function centroidDistance(
  first: readonly [number, number] | undefined,
  second: readonly [number, number] | undefined
): number {
  if (!first || !second) return Number.POSITIVE_INFINITY;
  return Math.hypot(first[0] - second[0], first[1] - second[1]);
}

function branch(
  portId: SplitterOutputPortId,
  preferred: boolean
): SplitterBranchDiagnostic {
  return {
    portId,
    targetPosition: { x: 0, y: 0 },
    preferred,
    status: "accepting",
    targetKind: "building",
    targetBuildingId: "building.belt"
  };
}

function diagnostic(
  state: BuildingDiagnostic["state"]
): BuildingDiagnostic {
  return {
    state,
    reason: null,
    stateSinceTick: 0,
    stateDurationTicks: 0,
    blockedTicks: 0,
    lastRejection: null,
    recipeId: null,
    theoreticalRatePerMinute: 60,
    currentRatePerMinute: 0,
    progressPermille: 0,
    remainingTicks: 0
  };
}
