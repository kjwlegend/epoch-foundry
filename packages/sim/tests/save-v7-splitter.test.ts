import { describe, expect, it } from "vitest";
import {
  CURRENT_SAVE_SCHEMA_VERSION,
  Simulation,
  UnsupportedNewerSaveError,
  UnsupportedOlderSaveError,
  decodeSave,
  encodeSave,
  type BuildingSnapshot,
  type SaveGame
} from "../src";
import {
  TEST_PRECISION_SPLITTER_DEFINITION,
  TEST_PRECISION_SPLITTER_ID,
  precisionSplitterTestContent
} from "./fixtures/test-precision-splitter-content";
import { TEST_RAW_ITEM_ID } from "./fixtures/test-simulation-content";

describe("SaveGame V7 precision splitter", () => {
  it("round-trips empty, moving, and ready items with both local cursors", () => {
    const content = precisionSplitterTestContent();
    const base = splitterOnlySave(content);
    const states = [
      null,
      {
        id: 1,
        itemId: TEST_RAW_ITEM_ID,
        progress: 435
      },
      {
        id: 1,
        itemId: TEST_RAW_ITEM_ID,
        progress: 1_000
      }
    ] as const;

    for (const item of states) {
      for (const nextOutputPortId of [
        "output.left",
        "output.right"
      ] as const) {
        const splitter = requireSavedSplitter(base);
        const save: SaveGame = {
          ...base,
          nextItemId: item ? 2 : 1,
          buildings: [
            {
              ...splitter,
              item,
              nextOutputPortId
            }
          ]
        };
        const decoded = decodeSave(encodeSave(save), content);
        expect(decoded.buildings).toEqual(save.buildings);
        expect(encodeSave(decoded)).toBe(encodeSave(save));
      }
    }
  });

  it("does not serialize recent branch attempts and restores them empty", () => {
    const content = precisionSplitterTestContent();
    const simulation = runUntilFallback(
      createFallbackLine(content)
    );
    expect(splitterSnapshot(simulation).branchDiagnostics).toEqual([
      expect.objectContaining({ status: "target-full" }),
      expect.objectContaining({ status: "accepting" })
    ]);
    const serialized = simulation.serializeSave();
    expect(serialized).not.toContain(
      "recentSplitterBranchAttempts"
    );
    expect(serialized).not.toContain("branchDiagnostics");

    const restored = Simulation.fromSave(
      decodeSave(serialized, content),
      content
    );
    expect(splitterSnapshot(restored).branchDiagnostics).toEqual([
      expect.objectContaining({ status: "not-attempted" }),
      expect.objectContaining({ status: "not-attempted" })
    ]);
    expect(restored.serializeSave()).toBe(serialized);
  });

  it("round-trips single/double blockage without persisting derived branch state", () => {
    const content = precisionSplitterTestContent();
    const simulation = runUntilBlocked(
      createFullyBlockedLine(content),
      40
    );
    const before = simulation.toSave();
    const restored = Simulation.fromSave(
      decodeSave(encodeSave(before), content),
      content
    );
    const after = restored.toSave();

    expect(after).toEqual(before);
    expect(splitterSnapshot(restored).diagnostic).toEqual(
      expect.objectContaining({
        state: "blocked-output",
        blockedTicks: 40
      })
    );
  });

  it("preserves the next successful port and continues 2,000 ticks exactly", () => {
    const content = precisionSplitterTestContent();
    const uninterrupted = runUntilFallback(
      createFallbackLine(content)
    );
    const restored = Simulation.fromSave(
      decodeSave(uninterrupted.serializeSave(), content),
      content
    );

    uninterrupted.tickSteps(2_000);
    restored.tickSteps(2_000);

    expect(restored.serializeSave()).toBe(
      uninterrupted.serializeSave()
    );
  });

  it("keeps the cursor local through rotation and restore", () => {
    const content = precisionSplitterTestContent();
    const base = splitterOnlySave(content);
    const splitter = requireSavedSplitter(base);
    const simulation = Simulation.fromSave(
      {
        ...base,
        buildings: [
          {
            ...splitter,
            nextOutputPortId: "output.right"
          }
        ]
      },
      content
    );
    expect(simulation.setDirection({ x: 0, y: -2 }, 1)).toBe(
      true
    );

    const restored = Simulation.fromSave(
      decodeSave(simulation.serializeSave(), content),
      content
    );
    const snapshot = splitterAt(restored, { x: 0, y: -2 });
    expect(snapshot.direction).toBe(1);
    expect(snapshot.nextOutputPortId).toBe("output.right");
    expect(
      snapshot.portTargets.find(
        ({ portId }) => portId === "output.right"
      )?.position
    ).toEqual({ x: 0, y: -1 });
  });

  it.each([
    ["missing", undefined],
    ["null", null],
    ["number", 1],
    ["front", "output.front"],
    ["third", "output.third"]
  ])("rejects malformed %s cursor without a default", (_, cursor) => {
    const content = precisionSplitterTestContent();
    const base = splitterOnlySave(content);
    const splitter = requireSavedSplitter(base);
    const malformed = { ...splitter } as Record<string, unknown>;
    if (cursor === undefined) {
      delete malformed.nextOutputPortId;
    } else {
      malformed.nextOutputPortId = cursor;
    }
    expect(() =>
      decodeSave(
        JSON.stringify({ ...base, buildings: [malformed] }),
        content
      )
    ).toThrow(
      cursor === undefined
        ? "is missing field nextOutputPortId"
        : "Invalid splitter output cursor"
    );
  });

  it("rejects derived splitter fields, runtime attempts, top-level extras, kind mismatch, and unknown IDs", () => {
    const content = precisionSplitterTestContent();
    const base = splitterOnlySave(content);
    const splitter = requireSavedSplitter(base);
    const runtime = base.buildingRuntime[0];
    if (!runtime) throw new Error("Expected splitter runtime");

    for (const buildings of [
      [{ ...splitter, branchDiagnostics: [] }],
      [{ ...splitter, targetPosition: { x: 1, y: 2 } }],
      [{ ...splitter, categoryId: "build-category.logistics" }]
    ]) {
      expect(() =>
        decodeSave(
          JSON.stringify({ ...base, buildings }),
          content
        )
      ).toThrow("contains unexpected field");
    }
    expect(() =>
      decodeSave(
        JSON.stringify({
          ...base,
          buildingRuntime: [
            {
              ...runtime,
              recentSplitterBranchAttempts: {}
            }
          ]
        }),
        content
      )
    ).toThrow("contains unexpected field");
    expect(() =>
      decodeSave(
        JSON.stringify({ ...base, unexpected: true }),
        content
      )
    ).toThrow("save contains unexpected field unexpected");
    expect(() =>
      decodeSave(
        JSON.stringify({
          ...base,
          buildings: [{ ...splitter, kind: "belt" }]
        }),
        content
      )
    ).toThrow("does not match runtime kind belt");
    expect(() =>
      decodeSave(
        JSON.stringify({
          ...base,
          buildings: [
            {
              ...splitter,
              buildingId: "building.unknown"
            }
          ]
        }),
        content
      )
    ).toThrow("references unknown building building.unknown");
  });

  it("rejects a malformed current splitter definition before state construction", () => {
    const malformedDefinition = {
      ...TEST_PRECISION_SPLITTER_DEFINITION,
      ports: TEST_PRECISION_SPLITTER_DEFINITION.ports.filter(
        ({ id }) => id !== "output.right"
      )
    };
    expect(() =>
      new Simulation(
        1,
        precisionSplitterTestContent(malformedDefinition)
      )
    ).toThrow("splitter requires exactly");
  });

  it("classifies V6 as older and V8 as newer before inspecting malformed fields", () => {
    expect(CURRENT_SAVE_SCHEMA_VERSION).toBe(7);
    expect(() =>
      decodeSave(
        '{"schemaVersion":6,"marker":"preserve-me"}',
        precisionSplitterTestContent()
      )
    ).toThrow(UnsupportedOlderSaveError);
    expect(() =>
      decodeSave(
        '{"schemaVersion":8,"marker":"preserve-me"}',
        precisionSplitterTestContent()
      )
    ).toThrow(UnsupportedNewerSaveError);
  });
});

function splitterOnlySave(
  content: ReturnType<typeof precisionSplitterTestContent>
): SaveGame {
  const simulation = new Simulation(901, content);
  expect(
    simulation.placeBuilding(
      TEST_PRECISION_SPLITTER_ID,
      { x: 0, y: -2 },
      0
    )
  ).toEqual(expect.objectContaining({ ok: true }));
  return simulation.toSave();
}

function createFallbackLine(
  content: ReturnType<typeof precisionSplitterTestContent>
): Simulation {
  const simulation = new Simulation(0x51_22_91, content);
  simulation.placeBuilding(
    "building.extractor",
    { x: -6, y: 0 },
    1
  );
  for (let x = -5; x <= -2; x += 1) {
    simulation.placeBuilding("building.belt", { x, y: 0 }, 1);
  }
  simulation.placeBuilding(
    TEST_PRECISION_SPLITTER_ID,
    { x: -1, y: 0 },
    1
  );
  simulation.placeBuilding(
    "building.belt",
    { x: -1, y: -1 },
    0
  );
  for (let x = -1; x <= 3; x += 1) {
    simulation.placeBuilding("building.belt", { x, y: 1 }, 1);
  }
  simulation.drainEvents();
  return simulation;
}

function createFullyBlockedLine(
  content: ReturnType<typeof precisionSplitterTestContent>
): Simulation {
  const simulation = createFallbackLine(content);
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

function runUntilFallback(simulation: Simulation): Simulation {
  for (let tick = 0; tick < 1_000; tick += 1) {
    simulation.tickSteps(1);
    const [left, right] =
      splitterSnapshot(simulation).branchDiagnostics;
    if (
      left.status === "target-full" &&
      right.status === "accepting"
    ) {
      return simulation;
    }
  }
  throw new Error("Fallback success was not observed");
}

function runUntilBlocked(
  simulation: Simulation,
  blockedTicks: number
): Simulation {
  for (let tick = 0; tick < 2_000; tick += 1) {
    simulation.tickSteps(1);
    if (
      splitterSnapshot(simulation).diagnostic.blockedTicks ===
      blockedTicks
    ) {
      return simulation;
    }
  }
  throw new Error("Blocked splitter was not observed");
}

function requireSavedSplitter(
  save: SaveGame
): Extract<
  SaveGame["buildings"][number],
  { readonly kind: "splitter" }
> {
  const splitter = save.buildings.find(
    (building) => building.kind === "splitter"
  );
  if (!splitter || splitter.kind !== "splitter") {
    throw new Error("Expected saved splitter");
  }
  return splitter;
}

function splitterSnapshot(
  simulation: Simulation
): Extract<BuildingSnapshot, { readonly kind: "splitter" }> {
  return splitterAt(simulation, { x: -1, y: 0 });
}

function splitterAt(
  simulation: Simulation,
  position: { readonly x: number; readonly y: number }
): Extract<BuildingSnapshot, { readonly kind: "splitter" }> {
  const snapshot = simulation.buildingSnapshot(position);
  if (!snapshot || snapshot.kind !== "splitter") {
    throw new Error("Expected splitter snapshot");
  }
  return snapshot;
}
