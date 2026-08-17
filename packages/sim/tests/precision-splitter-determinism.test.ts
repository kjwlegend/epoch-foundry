import { describe, expect, it } from "vitest";
import {
  Simulation,
  type BuildingSnapshot,
  type Direction
} from "../src";
import {
  TEST_PRECISION_SPLITTER_ID,
  precisionSplitterTestContent
} from "./fixtures/test-precision-splitter-content";

const LAYOUT = [
  ["building.extractor", -6, 0, 1],
  ["building.belt", -5, 0, 1],
  ["building.belt", -4, 0, 1],
  ["building.belt", -3, 0, 1],
  ["building.belt", -2, 0, 1],
  [TEST_PRECISION_SPLITTER_ID, -1, 0, 1],
  ["building.belt", -1, -1, 0],
  ["building.belt", -1, 1, 1],
  ["building.belt", 0, 1, 1],
  ["building.belt", 1, 1, 1]
] as const;

describe("precision splitter deterministic scheduling", () => {
  it("is invariant to legal creation order and advance batching", () => {
    const ordered = build(LAYOUT);
    const reversed = build([...LAYOUT].reverse());
    const batched = build(LAYOUT);

    ordered.tickSteps(100);
    reversed.advance(5);
    for (const seconds of [1.25, 0, 2.5, 1.25]) {
      batched.advance(seconds);
    }

    expect(ordered.tick).toBe(100);
    expect(reversed.serializeSave()).toBe(
      ordered.serializeSave()
    );
    expect(batched.serializeSave()).toBe(
      ordered.serializeSave()
    );
  });

  it("does not advance item, cursor, blockage, or attempts while paused", () => {
    const simulation = build(LAYOUT);
    simulation.tickSteps(120);
    const before = simulation.snapshot();
    const saveBefore = simulation.serializeSave();

    simulation.advance(0);

    expect(simulation.snapshot()).toEqual(before);
    expect(simulation.serializeSave()).toBe(saveBefore);
  });

  it("projects the 400-tick total success rate through batching, pause, restore, and window expiry", () => {
    const stepped = build(LAYOUT);
    const batched = build(LAYOUT);

    stepped.tickSteps(240);
    batched.advance(12);

    const rate = splitterSnapshot(stepped).diagnostic
      .currentRatePerMinute;
    const runtime = stepped
      .toSave()
      .buildingRuntime.find(
        ({ position }) =>
          position.x === -1 && position.y === 0
      );
    if (!runtime) throw new Error("Missing splitter runtime");
    expect(runtime.outputTicks.length).toBeGreaterThan(0);
    expect(rate).toBe(runtime.outputTicks.length * 3);
    expect(
      splitterSnapshot(batched).diagnostic
        .currentRatePerMinute
    ).toBe(rate);

    stepped.advance(0);
    expect(
      splitterSnapshot(stepped).diagnostic
        .currentRatePerMinute
    ).toBe(rate);

    const restored = Simulation.fromSave(
      stepped.toSave(),
      precisionSplitterTestContent()
    );
    expect(
      splitterSnapshot(restored).diagnostic
        .currentRatePerMinute
    ).toBe(rate);

    for (let x = -6; x <= -2; x += 1) {
      stepped.removeBuilding({ x, y: 0 });
      restored.removeBuilding({ x, y: 0 });
    }
    stepped.tickSteps(420);
    restored.advance(21);
    expect(
      splitterSnapshot(stepped).diagnostic
        .currentRatePerMinute
    ).toBe(0);
    expect(restored.serializeSave()).toBe(
      stepped.serializeSave()
    );
  });
});

function build(
  layout: readonly (
    readonly [string, number, number, number]
  )[]
): Simulation {
  const simulation = new Simulation(
    0x4a_77_19,
    precisionSplitterTestContent()
  );
  for (const [buildingId, x, y, direction] of layout) {
    const result = simulation.placeBuilding(
      buildingId as `building.${string}`,
      { x, y },
      direction as Direction
    );
    if (!result.ok) {
      throw new Error(
        `Fixture placement failed for ${buildingId} at ${x},${y}: ${result.reason}`
      );
    }
  }
  simulation.drainEvents();
  return simulation;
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
