import type {
  BuildingSnapshot,
  Direction,
  GridPosition
} from "@fluxloom/sim";
import { describe, expect, it } from "vitest";
import {
  alignBeltRouteDistanceOffsets,
  projectBeltRouteDistances
} from "../src/presentation/renderer/belt-route-distance";
import {
  projectBeltTopology
} from "../src/presentation/renderer/belt-topology";

describe("belt route-distance projection", () => {
  it("keeps one accumulated distance across straight and corner cell seams", () => {
    const buildings = [
      belt({ x: 0, y: 0 }, 1),
      belt({ x: 1, y: 0 }, 2),
      belt({ x: 1, y: 1 }, 2)
    ];
    const projection = projectBeltRouteDistances(
      projectBeltTopology(buildings)
    );
    const branches = projection.branches
      .filter(({ metric }) => metric.branch.role === "main")
      .sort(
        (first, second) =>
          first.routeDistanceAtStart - second.routeDistanceAtStart
      );

    expect(new Set(branches.map(({ routeId }) => routeId)).size).toBe(1);
    expect(branches).toHaveLength(3);
    for (let index = 1; index < branches.length; index += 1) {
      const previous = branches[index - 1]!;
      const current = branches[index]!;
      expect(current.routeDistanceAtStart).toBeCloseTo(
        previous.routeDistanceAtStart + previous.metric.length,
        6
      );
    }
  });

  it("ends real incoming routes at a merge and starts one downstream route", () => {
    const buildings = [
      belt({ x: 1, y: 0 }, 3),
      belt({ x: 0, y: 1 }, 0),
      belt({ x: 0, y: 0 }, 0),
      belt({ x: 0, y: -1 }, 0)
    ];
    const projection = projectBeltRouteDistances(
      projectBeltTopology(buildings)
    );
    const mergeBranches = projection.branchesByCell.get("0,0") ?? [];
    const inputs = mergeBranches.filter(
      ({ metric }) => metric.branch.role === "merge-input"
    );
    const output = mergeBranches.find(
      ({ metric }) => metric.branch.role === "merge-output"
    );

    expect(inputs).toHaveLength(2);
    expect(new Set(inputs.map(({ routeId }) => routeId)).size).toBe(2);
    expect(output?.routeDistanceAtStart).toBe(0);
    expect(inputs.some(({ routeId }) => routeId === output?.routeId)).toBe(false);
  });

  it("chooses one stable origin for a directed cycle", () => {
    const buildings = [
      belt({ x: 0, y: 0 }, 1),
      belt({ x: 1, y: 0 }, 2),
      belt({ x: 1, y: 1 }, 3),
      belt({ x: 0, y: 1 }, 0)
    ];
    const projection = projectBeltRouteDistances(
      projectBeltTopology(buildings)
    );

    expect(new Set(projection.branches.map(({ routeId }) => routeId)).size).toBe(1);
    expect(Math.min(...projection.branches.map(({ routeDistanceAtStart }) => routeDistanceAtStart))).toBe(0);
    expect(projection.branches.every(({ routeLength }) => routeLength > 0)).toBe(true);
  });

  it("keeps overlapping branch phase when the camera reveals upstream cells", () => {
    const first = projectBeltRouteDistances(
      projectBeltTopology([
        belt({ x: 1, y: 0 }, 1),
        belt({ x: 2, y: 0 }, 1)
      ])
    );
    const firstOffsets = alignBeltRouteDistanceOffsets(
      first,
      null
    );
    const expanded = projectBeltRouteDistances(
      projectBeltTopology([
        belt({ x: 0, y: 0 }, 1),
        belt({ x: 1, y: 0 }, 1),
        belt({ x: 2, y: 0 }, 1)
      ])
    );
    const expandedOffsets = alignBeltRouteDistanceOffsets(
      expanded,
      first,
      firstOffsets
    );

    for (const previous of first.branches.filter(
      ({ id }) => id === "2,0:main:0"
    )) {
      const next = expanded.branches.find(({ id }) => id === previous.id);
      expect(next).toBeDefined();
      const previousEffective =
        previous.routeDistanceAtStart +
        (firstOffsets.get(previous.routeId) ?? 0);
      const nextEffective =
        next!.routeDistanceAtStart +
        (expandedOffsets.get(next!.routeId) ?? 0);
      expect(nextEffective).toBeCloseTo(previousEffective, 6);
    }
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
    diagnostic: {
      state: "ready",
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
