import { describe, expect, it } from "vitest";
import type {
  BuildingState,
  SimBuildingDefinition
} from "../src/public-api";
import {
  isWorldPositionRevealed,
  projectWorldExploration
} from "../src/world/world-exploration";

const buildings = [
  {
    id: "building.hub",
    runtimeKind: "hub",
    explorationRevealRadiusCells: 10
  },
  {
    id: "building.fireseed.scouting-outpost",
    runtimeKind: "passive",
    explorationRevealRadiusCells: 5
  },
  {
    id: "building.belt",
    runtimeKind: "belt",
    explorationRevealRadiusCells: 1
  }
] as unknown as readonly SimBuildingDefinition[];

describe("world exploration projection", () => {
  it("gives ordinary buildings a small reveal and the outpost a larger one", () => {
    const snapshot = projectWorldExploration(
      buildings,
      [
        passive("building.fireseed.scouting-outpost", 20, -10),
        belt(12, 0)
      ],
      { minX: -50, maxX: 49, minY: -50, maxY: 49 }
    );

    expect(snapshot.revealAreas).toEqual([
      {
        sourceBuildingId: "building.fireseed.scouting-outpost",
        anchor: { x: 20, y: -10 },
        bounds: { minX: 15, maxX: 25, minY: -15, maxY: -5 }
      },
      {
        sourceBuildingId: "building.hub",
        anchor: { x: 0, y: 0 },
        bounds: { minX: -10, maxX: 10, minY: -10, maxY: 10 }
      },
      {
        sourceBuildingId: "building.belt",
        anchor: { x: 12, y: 0 },
        bounds: { minX: 11, maxX: 13, minY: -1, maxY: 1 }
      }
    ]);
    expect(isWorldPositionRevealed({ x: 13, y: 1 }, snapshot)).toBe(true);
    expect(isWorldPositionRevealed({ x: 14, y: 1 }, snapshot)).toBe(false);
    expect(isWorldPositionRevealed({ x: 25, y: -5 }, snapshot)).toBe(true);
    expect(isWorldPositionRevealed({ x: 26, y: -5 }, snapshot)).toBe(false);
    expect(snapshot.grid).toMatchObject({ width: 100, height: 100 });
    expect(snapshot.grid?.revealedCells).toHaveLength(10_000);
    expect(snapshot.revision).toMatch(/^[0-9a-f]{8}$/);
    expect(projectWorldExploration(
      buildings,
      [passive("building.fireseed.scouting-outpost", 20, -10), belt(12, 0)],
      { minX: -50, maxX: 49, minY: -50, maxY: 49 }
    ).revision).toBe(snapshot.revision);
  });

  it("refogs the outpost area when the building no longer exists", () => {
    const snapshot = projectWorldExploration(
      buildings,
      [],
      { minX: -50, maxX: 49, minY: -50, maxY: 49 }
    );

    expect(snapshot.revealAreas).toHaveLength(1);
    expect(isWorldPositionRevealed({ x: 20, y: -10 }, snapshot)).toBe(false);
  });
});

function passive(
  buildingId: `building.${string}`,
  x: number,
  y: number
): BuildingState {
  return {
    buildingId,
    kind: "passive",
    position: { x, y },
    direction: 0,
    item: null
  };
}

function belt(x: number, y: number): BuildingState {
  return {
    buildingId: "building.belt",
    kind: "belt",
    position: { x, y },
    direction: 0,
    item: null
  };
}
