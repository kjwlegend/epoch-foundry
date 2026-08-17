import type {
  BuildingOperatingState,
  BuildingSnapshot,
  Direction
} from "@fluxloom/sim";
import { CONTENT_CATALOG } from "@fluxloom/content";
import { describe, expect, it } from "vitest";
import { queryFocusedRoute } from "../src/presentation/renderer/route-focus-query";

describe("queryFocusedRoute", () => {
  it("follows the selected line upstream and into the research core", () => {
    const route = queryFocusedRoute(
      [
        belt(-3, 0, 1),
        belt(-2, 0, 1),
        belt(-1, 0, 1),
        belt(4, 4, 2)
      ],
      { x: -2, y: 0 },
      CONTENT_CATALOG
    );

    expect(route).toMatchObject({
      includesHub: true,
      positions: [
        { x: -3, y: 0 },
        { x: -2, y: 0 },
        { x: -1, y: 0 }
      ]
    });
    expect(route?.connections).toHaveLength(3);
    expect(
      route?.connections.at(-1)
    ).toMatchObject({
      to: { x: 0, y: 0 },
      targetPresent: true,
      reachesHub: true
    });
  });

  it("shows a disconnected output without merging an unrelated line", () => {
    const route = queryFocusedRoute(
      [
        belt(2, 2, 1, "disconnected-output"),
        belt(2, 3, 1)
      ],
      { x: 2, y: 2 },
      CONTENT_CATALOG
    );

    expect(route?.positions).toEqual([{ x: 2, y: 2 }]);
    expect(route?.connections).toEqual([
      expect.objectContaining({
        to: { x: 3, y: 2 },
        targetPresent: false,
        sourceState: "disconnected-output"
      })
    ]);
  });

  it("starts from the core and discovers every connected incoming line", () => {
    const route = queryFocusedRoute(
      [
        belt(-2, 0, 1),
        belt(-1, 0, 1),
        belt(0, -2, 2),
        belt(0, -1, 2),
        belt(5, 5, 1)
      ],
      { x: 0, y: 0 },
      CONTENT_CATALOG
    );

    expect(route?.includesHub).toBe(true);
    expect(route?.positions).toHaveLength(4);
    expect(route?.connections).toHaveLength(4);
  });

  it("returns null when the selection is not a visible route node", () => {
    expect(
      queryFocusedRoute(
        [belt(1, 1, 1)],
        { x: 8, y: 8 },
        CONTENT_CATALOG
      )
    ).toBeNull();
    expect(
      queryFocusedRoute([], null, CONTENT_CATALOG)
    ).toBeNull();
  });
});

function belt(
  x: number,
  y: number,
  direction: Direction,
  state: BuildingOperatingState = "moving"
): BuildingSnapshot {
  return {
    buildingId: "building.belt",
    kind: "belt",
    position: { x, y },
    direction,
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
