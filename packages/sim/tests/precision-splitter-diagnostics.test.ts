import { describe, expect, it } from "vitest";
import {
  ITEM_PROGRESS_MAX,
  Simulation,
  type BuildingSnapshot,
  type SaveGame,
  type SimulationContent
} from "../src";
import {
  TEST_PRECISION_SPLITTER_ID,
  precisionSplitterTestContent
} from "./fixtures/test-precision-splitter-content";
import {
  SPATIAL_TWO_BY_TWO_ID,
  TEST_SPATIAL_BUILDING_CONTENT
} from "./fixtures/test-spatial-building-content";
import {
  TEST_PROCESSED_ITEM_ID,
  TEST_RAW_ITEM_ID
} from "./fixtures/test-simulation-content";

describe("precision splitter bounded diagnostics", () => {
  it("clears a recent accepted branch when a rotated multi-cell receiver vacates the old secondary target", () => {
    const simulation = createSecondaryReceiverLine();
    simulation.tickSteps(1);

    expect(
      branchAt(simulation, { x: 7, y: 6 }, "output.left")
    ).toMatchObject({
      targetPosition: { x: 6, y: 6 },
      status: "accepting",
      targetKind: "building",
      targetBuildingId: SPATIAL_TWO_BY_TWO_ID
    });

    expect(
      simulation.setDirection({ x: 5, y: 5 }, 1)
    ).toBe(true);
    expect(
      branchAt(simulation, { x: 7, y: 6 }, "output.left")
    ).toMatchObject({
      targetPosition: { x: 6, y: 6 },
      status: "not-attempted",
      targetKind: "empty",
      targetBuildingId: null
    });
  });

  it("clears same-cell replacement identity without clearing an unrelated branch", () => {
    const simulation = createReplaceableReceiverLine();
    simulation.tickSteps(1);
    const before = branchAt(
      simulation,
      { x: 10, y: 10 },
      "output.left"
    );
    expect(before).toMatchObject({
      status: "accepting",
      targetKind: "building"
    });

    expect(
      simulation.placeBuilding(
        "building.belt",
        { x: 20, y: 20 },
        0
      )
    ).toMatchObject({ ok: true });
    expect(
      simulation.setDirection({ x: 20, y: 20 }, 1)
    ).toBe(true);
    expect(
      simulation.removeBuilding({ x: 20, y: 20 })
    ).toBe(true);
    expect(
      branchAt(simulation, { x: 10, y: 10 }, "output.left")
    ).toEqual(before);

    expect(
      simulation.removeBuilding({ x: 9, y: 10 })
    ).toBe(true);
    expect(
      simulation.placeBuilding(
        "building.belt",
        { x: 9, y: 10 },
        0
      )
    ).toMatchObject({ ok: true });
    expect(
      branchAt(simulation, { x: 10, y: 10 }, "output.left")
    ).toMatchObject({
      status: "not-attempted",
      targetKind: "building",
      targetBuildingId: "building.belt"
    });
  });

  it("retains a no-receiver attempt against an incompatible building for the full TTL", () => {
    const simulation = createNonReceiverFallbackLine();
    simulation.tickSteps(1);

    expect(
      branchAt(simulation, { x: -5, y: 0 }, "output.left")
    ).toMatchObject({
      status: "disconnected",
      targetKind: "building",
      targetBuildingId: "building.extractor"
    });
    expect(
      branchAt(simulation, { x: -5, y: 0 }, "output.right")
    ).toMatchObject({
      status: "accepting",
      targetKind: "building",
      targetBuildingId: "building.belt"
    });

    simulation.tickSteps(59);
    expect(
      branchAt(simulation, { x: -5, y: 0 }, "output.left")
    ).toMatchObject({
      status: "disconnected",
      targetKind: "building"
    });
    simulation.tickSteps(1);
    expect(
      branchAt(simulation, { x: -5, y: 0 }, "output.left")
    ).toMatchObject({
      status: "not-attempted",
      targetKind: "building"
    });
  });

  it("retains same-tick target-full history after the preferred belt drains later in source order", () => {
    const simulation = createSameTickDrainFallbackLine();
    simulation.tickSteps(1);

    expect(
      simulation.buildingSnapshot({ x: 11, y: 10 })
    ).toMatchObject({ item: null });
    expect(
      branchAt(simulation, { x: 10, y: 10 }, "output.right")
    ).toMatchObject({
      status: "target-full",
      targetKind: "building",
      targetBuildingId: "building.belt"
    });
    expect(
      branchAt(simulation, { x: 10, y: 10 }, "output.left")
    ).toMatchObject({
      status: "accepting",
      targetKind: "building"
    });

    simulation.tickSteps(59);
    expect(
      branchAt(simulation, { x: 10, y: 10 }, "output.right")
    ).toMatchObject({ status: "target-full" });
    simulation.tickSteps(1);
    expect(
      branchAt(simulation, { x: 10, y: 10 }, "output.right")
    ).toMatchObject({ status: "not-attempted" });
  });

  it("clears an empty-target attempt when that exact branch gains a building", () => {
    const simulation = createEmptyFallbackLine();
    simulation.tickSteps(1);
    expect(
      branchAt(simulation, { x: 10, y: 10 }, "output.left")
    ).toMatchObject({
      status: "disconnected",
      targetKind: "empty"
    });

    expect(
      simulation.placeBuilding(
        "building.belt",
        { x: 9, y: 10 },
        3
      )
    ).toMatchObject({ ok: true });
    expect(
      branchAt(simulation, { x: 10, y: 10 }, "output.left")
    ).toMatchObject({
      status: "not-attempted",
      targetKind: "building",
      targetBuildingId: "building.belt"
    });
  });

  it("retains an accepted hub attempt until the same 60-tick TTL expires", () => {
    const simulation = createHubBranchLine();
    simulation.tickSteps(1);
    expect(
      branchAt(simulation, { x: 1, y: 0 }, "output.left")
    ).toMatchObject({
      status: "accepting",
      targetKind: "hub"
    });
    simulation.tickSteps(59);
    expect(
      branchAt(simulation, { x: 1, y: 0 }, "output.left")
    ).toMatchObject({
      status: "accepting",
      targetKind: "hub"
    });
    simulation.tickSteps(1);
    expect(
      branchAt(simulation, { x: 1, y: 0 }, "output.left")
    ).toMatchObject({
      status: "not-attempted",
      targetKind: "hub"
    });
  });

  it.each([
    {
      reason: "wrong-input-side" as const,
      itemId: TEST_RAW_ITEM_ID,
      targetDirection: 1 as const
    },
    {
      reason: "unsupported-item" as const,
      itemId: TEST_PROCESSED_ITEM_ID,
      targetDirection: 3 as const
    }
  ] as const)(
    "retains a recent $reason rejection while fallback succeeds",
    ({ reason, itemId, targetDirection }) => {
      const simulation = createProcessorFallbackLine(
        itemId,
        targetDirection
      );
      simulation.tickSteps(1);
      expect(
        branchAt(simulation, { x: 10, y: 10 }, "output.left")
      ).toMatchObject({
        status: reason,
        targetKind: "building",
        targetBuildingId: "building.processor.test"
      });
      expect(
        branchAt(simulation, { x: 10, y: 10 }, "output.right")
      ).toMatchObject({
        status: "accepting",
        targetKind: "building"
      });
      if (reason === "wrong-input-side") {
        expect(
          simulation.setDirection({ x: 9, y: 10 }, 3)
        ).toBe(true);
        expect(
          branchAt(
            simulation,
            { x: 10, y: 10 },
            "output.left"
          )
        ).toMatchObject({
          status: "not-attempted",
          targetKind: "building"
        });
      }
    }
  );

  it("keeps a preferred rejection visible after fallback success without accumulating whole-machine blockage", () => {
    const simulation = createFallbackLine();
    const snapshot = runUntilFallback(simulation);

    expect(snapshot.diagnostic.blockedTicks).toBe(0);
    expect(snapshot.diagnostic.state).not.toBe("blocked-output");
    expect(snapshot.branchDiagnostics).toEqual([
      expect.objectContaining({
        portId: "output.left",
        status: "target-full",
        preferred: true
      }),
      expect.objectContaining({
        portId: "output.right",
        status: "accepting",
        preferred: false
      })
    ]);

    removeUpstream(simulation);
    simulation.tickSteps(59);
    expect(splitterSnapshot(simulation).branchDiagnostics).toEqual([
      expect.objectContaining({ status: "target-full" }),
      expect.objectContaining({ status: "accepting" })
    ]);
    simulation.tickSteps(1);
    expect(splitterSnapshot(simulation).branchDiagnostics).toEqual([
      expect.objectContaining({ status: "not-attempted" }),
      expect.objectContaining({ status: "not-attempted" })
    ]);
  });

  it("clears recent branch attempts on rotation while preserving the local cursor", () => {
    const simulation = createFallbackLine();
    const before = runUntilFallback(simulation);
    const cursor = before.nextOutputPortId;

    expect(
      simulation.setDirection({ x: -1, y: 0 }, 2)
    ).toBe(true);
    const after = splitterSnapshot(simulation);

    expect(after.nextOutputPortId).toBe(cursor);
    expect(after.diagnostic.blockedTicks).toBe(0);
    expect(after.diagnostic.lastRejection).toBeNull();
    expect(after.branchDiagnostics).toEqual([
      expect.objectContaining({ status: "not-attempted" }),
      expect.objectContaining({ status: "not-attempted" })
    ]);
  });

  it("preserves an in-flight item and progress through rotation", () => {
    const simulation = createFallbackLine();
    let before: ReturnType<typeof splitterSnapshot> | null = null;
    for (let tick = 0; tick < 300; tick += 1) {
      simulation.tickSteps(1);
      const candidate = splitterSnapshot(simulation);
      if (
        candidate.item &&
        candidate.item.progress > 0 &&
        candidate.item.progress < 1_000
      ) {
        before = candidate;
        break;
      }
    }
    if (!before?.item) {
      throw new Error("Moving splitter item was not observed");
    }

    expect(
      simulation.setDirection({ x: -1, y: 0 }, 2)
    ).toBe(true);
    const after = splitterSnapshot(simulation);
    expect(after.item).toEqual(before.item);
    expect(after.nextOutputPortId).toBe(
      before.nextOutputPortId
    );
    expect(after.diagnostic.blockedTicks).toBe(0);
  });

  it("increments whole-machine blockage once per tick and emits one 40-tick edge", () => {
    const simulation = createFullyBlockedLine();
    let snapshot: ReturnType<typeof splitterSnapshot> | null = null;
    for (let tick = 0; tick < 1_000; tick += 1) {
      simulation.tickSteps(1);
      const candidate = splitterSnapshot(simulation);
      if (candidate.diagnostic.blockedTicks === 1) {
        snapshot = candidate;
        break;
      }
    }
    if (!snapshot?.item) {
      throw new Error("Blocked splitter item was not observed");
    }
    const frozenItem = { ...snapshot.item };
    const frozenCursor = snapshot.nextOutputPortId;
    simulation.drainEvents();

    simulation.tickSteps(38);
    snapshot = splitterSnapshot(simulation);
    expect(snapshot.diagnostic.blockedTicks).toBe(39);
    expect(snapshot.diagnostic.state).toBe("ready-to-output");
    expect(snapshot.item).toEqual(frozenItem);
    expect(snapshot.nextOutputPortId).toBe(frozenCursor);
    expect(
      simulation.drainEvents().filter(
        ({ event }) => event.type === "building.output-blocked"
      )
    ).toHaveLength(0);

    simulation.tickSteps(1);
    snapshot = splitterSnapshot(simulation);
    expect(snapshot.diagnostic.blockedTicks).toBe(40);
    expect(snapshot.diagnostic.state).toBe("blocked-output");
    expect(snapshot.branchDiagnostics).toEqual([
      expect.objectContaining({ status: "target-full" }),
      expect.objectContaining({ status: "target-full" })
    ]);
    expect(
      simulation.drainEvents().filter(
        ({ event }) => event.type === "building.output-blocked"
      )
    ).toHaveLength(1);

    simulation.tickSteps(5);
    expect(
      simulation.drainEvents().filter(
        ({ event }) => event.type === "building.output-blocked"
      )
    ).toHaveLength(0);
  });

  it("treats wrong-side ingress as splitter invalid-input but output rejection as branch-only", () => {
    const wrongInput = createWrongInputLine();
    for (let tick = 0; tick < 500; tick += 1) {
      wrongInput.tickSteps(1);
      if (
        splitterAt(wrongInput, { x: -4, y: 1 }).diagnostic
          .state === "invalid-input"
      ) {
        break;
      }
    }
    const invalid = splitterAt(wrongInput, { x: -4, y: 1 });
    expect(invalid.diagnostic.state).toBe("invalid-input");
    expect(invalid.diagnostic.reason).toBe("wrong-input-side");

    const wrongOutput = createWrongOutputLine();
    for (let tick = 0; tick < 1_000; tick += 1) {
      wrongOutput.tickSteps(1);
      const candidate = splitterSnapshot(wrongOutput);
      if (candidate.diagnostic.blockedTicks > 0) break;
    }
    const outputRejected = splitterSnapshot(wrongOutput);
    expect(outputRejected.diagnostic.state).not.toBe("invalid-input");
    expect(outputRejected.branchDiagnostics).toEqual([
      expect.objectContaining({ status: "wrong-input-side" }),
      expect.objectContaining({ status: "wrong-input-side" })
    ]);
  });
});

function createSecondaryReceiverLine(): Simulation {
  const content = multiCellSplitterContent();
  const simulation = new Simulation(0x51_4d_43, content);
  expect(
    simulation.placeBuilding(
      SPATIAL_TWO_BY_TWO_ID,
      { x: 5, y: 5 },
      0
    )
  ).toMatchObject({ ok: true });
  expect(
    simulation.placeBuilding(
      TEST_PRECISION_SPLITTER_ID,
      { x: 7, y: 6 },
      0
    )
  ).toMatchObject({ ok: true });
  return withReadySplitter(
    simulation,
    content,
    { x: 7, y: 6 }
  );
}

function createReplaceableReceiverLine(): Simulation {
  const content = precisionSplitterTestContent();
  const simulation = new Simulation(0x51_49_44, content);
  expect(
    simulation.placeBuilding(
      TEST_PRECISION_SPLITTER_ID,
      { x: 10, y: 10 },
      0
    )
  ).toMatchObject({ ok: true });
  expect(
    simulation.placeBuilding(
      "building.belt",
      { x: 9, y: 10 },
      3
    )
  ).toMatchObject({ ok: true });
  return withReadySplitter(
    simulation,
    content,
    { x: 10, y: 10 }
  );
}

function createNonReceiverFallbackLine(): Simulation {
  const content = precisionSplitterTestContent();
  const simulation = new Simulation(0x51_4e_52, content);
  expect(
    simulation.placeBuilding(
      "building.extractor",
      { x: -6, y: 0 },
      2
    )
  ).toMatchObject({ ok: true });
  expect(
    simulation.placeBuilding(
      TEST_PRECISION_SPLITTER_ID,
      { x: -5, y: 0 },
      0
    )
  ).toMatchObject({ ok: true });
  expect(
    simulation.placeBuilding(
      "building.belt",
      { x: -4, y: 0 },
      1
    )
  ).toMatchObject({ ok: true });
  return withReadySplitter(
    simulation,
    content,
    { x: -5, y: 0 }
  );
}

function createSameTickDrainFallbackLine(): Simulation {
  const content = precisionSplitterTestContent();
  const simulation = new Simulation(0x51_44_52, content);
  for (const [x, direction] of [
    [9, 3],
    [11, 1],
    [12, 1]
  ] as const) {
    expect(
      simulation.placeBuilding(
        "building.belt",
        { x, y: 10 },
        direction
      )
    ).toMatchObject({ ok: true });
  }
  expect(
    simulation.placeBuilding(
      TEST_PRECISION_SPLITTER_ID,
      { x: 10, y: 10 },
      0
    )
  ).toMatchObject({ ok: true });
  const save = simulation.toSave();
  const loaded: SaveGame = {
    ...save,
    nextItemId: 3,
    buildings: save.buildings.map((building) => {
      if (
        building.kind === "splitter" &&
        building.position.x === 10 &&
        building.position.y === 10
      ) {
        return {
          ...building,
          item: {
            id: 1,
            itemId: TEST_RAW_ITEM_ID,
            progress: ITEM_PROGRESS_MAX
          },
          nextOutputPortId: "output.right"
        };
      }
      if (
        building.kind === "belt" &&
        building.position.x === 11 &&
        building.position.y === 10
      ) {
        return {
          ...building,
          item: {
            id: 2,
            itemId: TEST_RAW_ITEM_ID,
            progress: ITEM_PROGRESS_MAX
          }
        };
      }
      return building;
    })
  };
  return Simulation.fromSave(loaded, content);
}

function createEmptyFallbackLine(): Simulation {
  const content = precisionSplitterTestContent();
  const simulation = new Simulation(0x51_45_4d, content);
  expect(
    simulation.placeBuilding(
      TEST_PRECISION_SPLITTER_ID,
      { x: 10, y: 10 },
      0
    )
  ).toMatchObject({ ok: true });
  expect(
    simulation.placeBuilding(
      "building.belt",
      { x: 11, y: 10 },
      1
    )
  ).toMatchObject({ ok: true });
  return withReadySplitter(
    simulation,
    content,
    { x: 10, y: 10 }
  );
}

function createHubBranchLine(): Simulation {
  const content = precisionSplitterTestContent();
  const simulation = new Simulation(0x51_48_55, content);
  expect(
    simulation.placeBuilding(
      TEST_PRECISION_SPLITTER_ID,
      { x: 1, y: 0 },
      0
    )
  ).toMatchObject({ ok: true });
  return withReadySplitter(
    simulation,
    content,
    { x: 1, y: 0 }
  );
}

function createProcessorFallbackLine(
  itemId:
    | typeof TEST_RAW_ITEM_ID
    | typeof TEST_PROCESSED_ITEM_ID,
  targetDirection: 0 | 1 | 2 | 3
): Simulation {
  const base = precisionSplitterTestContent();
  const content: SimulationContent = {
    ...base,
    contentVersion:
      "test.precision-splitter-processor-fallback.1.0.0",
    rulesetVersion:
      "test.precision-splitter-processor-fallback.1.0.0",
    unlocks: base.unlocks.filter(
      ({ grantedContentIds }) =>
        !grantedContentIds.includes("building.processor.test")
    ),
    initiallyUnlockedContentIds: [
      ...base.initiallyUnlockedContentIds,
      "building.processor.test"
    ]
  };
  const simulation = new Simulation(0x51_50_52, content);
  expect(
    simulation.placeBuilding(
      TEST_PRECISION_SPLITTER_ID,
      { x: 10, y: 10 },
      0
    )
  ).toMatchObject({ ok: true });
  expect(
    simulation.placeBuilding(
      "building.processor.test",
      { x: 9, y: 10 },
      targetDirection
    )
  ).toMatchObject({ ok: true });
  expect(
    simulation.placeBuilding(
      "building.belt",
      { x: 11, y: 10 },
      1
    )
  ).toMatchObject({ ok: true });
  return withReadySplitter(
    simulation,
    content,
    { x: 10, y: 10 },
    itemId
  );
}

function multiCellSplitterContent(): SimulationContent {
  const base = precisionSplitterTestContent();
  const receiver =
    TEST_SPATIAL_BUILDING_CONTENT.buildings.find(
      ({ id }) => id === SPATIAL_TWO_BY_TWO_ID
    );
  if (!receiver) {
    throw new Error("Missing multi-cell receiver definition");
  }
  return {
    ...base,
    contentVersion:
      "test.precision-splitter-multi-cell.1.0.0",
    rulesetVersion:
      "test.precision-splitter-multi-cell.1.0.0",
    buildings: [...base.buildings, receiver],
    initiallyUnlockedContentIds: [
      ...base.initiallyUnlockedContentIds,
      SPATIAL_TWO_BY_TWO_ID
    ]
  };
}

function withReadySplitter(
  simulation: Simulation,
  content: SimulationContent,
  position: { readonly x: number; readonly y: number },
  itemId:
    | typeof TEST_RAW_ITEM_ID
    | typeof TEST_PROCESSED_ITEM_ID = TEST_RAW_ITEM_ID
): Simulation {
  const save = simulation.toSave();
  const loaded: SaveGame = {
    ...save,
    nextItemId: 2,
    buildings: save.buildings.map((building) =>
      building.kind === "splitter" &&
      building.position.x === position.x &&
      building.position.y === position.y
        ? {
            ...building,
            item: {
              id: 1,
              itemId,
              progress: ITEM_PROGRESS_MAX
            }
          }
        : building
    )
  };
  return Simulation.fromSave(loaded, content);
}

function createFallbackLine(): Simulation {
  const simulation = new Simulation(
    0x51_22_91,
    precisionSplitterTestContent()
  );
  expect(
    simulation.placeBuilding(
      "building.extractor",
      { x: -6, y: 0 },
      1
    )
  ).toEqual(expect.objectContaining({ ok: true }));
  for (let x = -5; x <= -2; x += 1) {
    expect(
      simulation.placeBuilding(
        "building.belt",
        { x, y: 0 },
        1
      )
    ).toEqual(expect.objectContaining({ ok: true }));
  }
  expect(
    simulation.placeBuilding(
      TEST_PRECISION_SPLITTER_ID,
      { x: -1, y: 0 },
      1
    )
  ).toEqual(expect.objectContaining({ ok: true }));
  expect(
    simulation.placeBuilding(
      "building.belt",
      { x: -1, y: -1 },
      0
    )
  ).toEqual(expect.objectContaining({ ok: true }));
  for (let x = -1; x <= 3; x += 1) {
    expect(
      simulation.placeBuilding(
        "building.belt",
        { x, y: 1 },
        1
      )
    ).toEqual(expect.objectContaining({ ok: true }));
  }
  simulation.drainEvents();
  return simulation;
}

function branchAt(
  simulation: Simulation,
  position: { readonly x: number; readonly y: number },
  portId: "output.left" | "output.right"
) {
  return splitterAt(
    simulation,
    position
  ).branchDiagnostics.find(
    (branch) => branch.portId === portId
  );
}

function createFullyBlockedLine(): Simulation {
  const simulation = createFallbackLine();
  for (const position of [
    { x: 0, y: 1 },
    { x: 1, y: 1 },
    { x: 2, y: 1 },
    { x: 3, y: 1 }
  ]) {
    simulation.removeBuilding(position);
  }
  return simulation;
}

function createWrongInputLine(): Simulation {
  const simulation = new Simulation(
    0x72_11,
    precisionSplitterTestContent()
  );
  expect(
    simulation.placeBuilding(
      "building.extractor",
      { x: -4, y: 6 },
      0
    )
  ).toEqual(expect.objectContaining({ ok: true }));
  for (let y = 5; y >= 2; y -= 1) {
    expect(
      simulation.placeBuilding(
        "building.belt",
        { x: -4, y },
        0
      )
    ).toEqual(expect.objectContaining({ ok: true }));
  }
  expect(
    simulation.placeBuilding(
      TEST_PRECISION_SPLITTER_ID,
      { x: -4, y: 1 },
      1
    )
  ).toEqual(expect.objectContaining({ ok: true }));
  simulation.drainEvents();
  return simulation;
}

function createWrongOutputLine(): Simulation {
  const base = precisionSplitterTestContent();
  const content = {
    ...base,
    contentVersion: "test.precision-splitter-output-rejection.1",
    rulesetVersion: "test.precision-splitter-output-rejection.1",
    unlocks: base.unlocks.filter(
      ({ grantedContentIds }) =>
        !grantedContentIds.includes("building.processor.test")
    ),
    initiallyUnlockedContentIds: [
      ...base.initiallyUnlockedContentIds,
      "building.processor.test"
    ]
  };
  const simulation = new Simulation(0x73_11, content);
  expect(
    simulation.placeBuilding(
      "building.extractor",
      { x: -6, y: 0 },
      1
    )
  ).toEqual(expect.objectContaining({ ok: true }));
  for (let x = -5; x <= -2; x += 1) {
    expect(
      simulation.placeBuilding(
        "building.belt",
        { x, y: 0 },
        1
      )
    ).toEqual(expect.objectContaining({ ok: true }));
  }
  expect(
    simulation.placeBuilding(
      TEST_PRECISION_SPLITTER_ID,
      { x: -1, y: 0 },
      1
    )
  ).toEqual(expect.objectContaining({ ok: true }));
  for (const y of [-1, 1]) {
    expect(
      simulation.placeBuilding(
        "building.processor.test",
        { x: -1, y },
        1
      )
    ).toEqual(expect.objectContaining({ ok: true }));
  }
  simulation.drainEvents();
  return simulation;
}

function runUntilFallback(
  simulation: Simulation
): ReturnType<typeof splitterSnapshot> {
  for (let tick = 0; tick < 1_000; tick += 1) {
    simulation.tickSteps(1);
    const snapshot = splitterSnapshot(simulation);
    const [left, right] = snapshot.branchDiagnostics;
    if (
      left.status === "target-full" &&
      right.status === "accepting" &&
      snapshot.item === null
    ) {
      return snapshot;
    }
  }
  throw new Error("Fallback success was not observed");
}

function removeUpstream(simulation: Simulation): void {
  for (let x = -6; x <= -2; x += 1) {
    simulation.removeBuilding({ x, y: 0 });
  }
}

function splitterSnapshot(
  simulation: Simulation
): Extract<BuildingSnapshot, { readonly kind: "splitter" }> {
  const snapshot = simulation.buildingSnapshot({
    x: -1,
    y: 0
  });
  if (!snapshot || snapshot.kind !== "splitter") {
    throw new Error("Expected splitter snapshot");
  }
  return snapshot;
}

function splitterAt(
  simulation: Simulation,
  position: { readonly x: number; readonly y: number }
): ReturnType<typeof splitterSnapshot> {
  const snapshot = simulation.buildingSnapshot(position);
  if (!snapshot || snapshot.kind !== "splitter") {
    throw new Error("Expected splitter snapshot");
  }
  return snapshot;
}
