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
    explorationRevealRadiusCells: 2
  }
] as unknown as readonly SimBuildingDefinition[];

describe("world exploration projection", () => {
  it("reveals the headquarters area and an exact 5 by 5 outpost area", () => {
    const snapshot = projectWorldExploration(
      buildings,
      [passive("building.fireseed.scouting-outpost", 20, -10)],
      { minX: -50, maxX: 49, minY: -50, maxY: 49 }
    );

    expect(snapshot.revealAreas).toEqual([
      {
        sourceBuildingId: "building.fireseed.scouting-outpost",
        anchor: { x: 20, y: -10 },
        bounds: { minX: 18, maxX: 22, minY: -12, maxY: -8 }
      },
      {
        sourceBuildingId: "building.hub",
        anchor: { x: 0, y: 0 },
        bounds: { minX: -10, maxX: 10, minY: -10, maxY: 10 }
      }
    ]);
    expect(isWorldPositionRevealed({ x: 22, y: -8 }, snapshot)).toBe(true);
    expect(isWorldPositionRevealed({ x: 23, y: -8 }, snapshot)).toBe(false);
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
