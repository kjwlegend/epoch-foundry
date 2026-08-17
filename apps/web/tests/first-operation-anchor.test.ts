import type {
  BuildingOperatingState,
  BuildingSnapshot,
  Direction
} from "@fluxloom/sim";
import { describe, expect, it } from "vitest";
import {
  firstOperationAnchorPlacement,
  inverseWorldZoom,
  resolveFirstOperationAnchor
} from "../src/presentation/renderer/first-operation-anchor-model";
describe("first operation anchor", () => {
  it("derives a non-downstream receiver edge in all directions", () => {
    expect(
      [0, 1, 2, 3].map((direction) =>
        firstOperationAnchorPlacement(
          { x: 4, y: 3 },
          direction as Direction
        )
      )
    ).toEqual([
      {
        receiverCell: { x: 4, y: 2 },
        worldEdge: { x: 196, y: 112 },
        rotation: -Math.PI / 2
      },
      {
        receiverCell: { x: 5, y: 3 },
        worldEdge: { x: 280, y: 140 },
        rotation: 0
      },
      {
        receiverCell: { x: 4, y: 4 },
        worldEdge: { x: 252, y: 224 },
        rotation: Math.PI / 2
      },
      {
        receiverCell: { x: 3, y: 3 },
        worldEdge: { x: 168, y: 196 },
        rotation: Math.PI
      }
    ]);
  });

  it("appears only for a selected blocked extractor in candidate art", () => {
    const blocked = extractor("blocked-output");
    expect(
      resolveFirstOperationAnchor(
        [blocked],
        blocked.position,
        true
      )
    ).not.toBeNull();
    expect(
      resolveFirstOperationAnchor(
        [blocked],
        blocked.position,
        false
      )
    ).toBeNull();
    expect(
      resolveFirstOperationAnchor([blocked], null, true)
    ).toBeNull();
    expect(
      resolveFirstOperationAnchor(
        [blocked],
        { x: 8, y: 8 },
        true
      )
    ).toBeNull();
    expect(
      resolveFirstOperationAnchor(
        [belt("blocked-output")],
        blocked.position,
        true
      )
    ).toBeNull();
  });

  it("disappears after recovery or disconnection", () => {
    for (const state of [
      "moving",
      "ready-to-output",
      "disconnected-output"
    ] as const) {
      const recovered = extractor(state);
      expect(
        resolveFirstOperationAnchor(
          [recovered],
          recovered.position,
          true
        )
      ).toBeNull();
    }
  });

  it("keeps a constant screen size through inverse world zoom", () => {
    expect(inverseWorldZoom(0.5)).toBe(2);
    expect(inverseWorldZoom(1)).toBe(1);
    expect(inverseWorldZoom(2)).toBe(0.5);
    expect(inverseWorldZoom(0)).toBe(1);
    expect(inverseWorldZoom(Number.NaN)).toBe(1);
  });
});

function extractor(
  state: BuildingOperatingState,
  direction: Direction = 1
): BuildingSnapshot {
  return {
    buildingId: "building.extractor",
    kind: "extractor",
    position: { x: 4, y: 3 },
    direction,
    sourceStates: [
      {
        position: { x: 4, y: 3 },
        cycleTicks: 0
      }
    ],
    outputQueue: [],
    diagnostic: {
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
    }
  };
}

function belt(
  state: BuildingOperatingState
): BuildingSnapshot {
  return {
    buildingId: "building.belt",
    kind: "belt",
    position: { x: 4, y: 3 },
    direction: 1,
    item: null,
    diagnostic: {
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
    }
  };
}
