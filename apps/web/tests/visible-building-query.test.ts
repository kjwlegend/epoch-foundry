import { describe, expect, it } from "vitest";
import { queryVisibleBuildings } from "../src/presentation/renderer/visible-building-query";

describe("queryVisibleBuildings", () => {
  const buildings = [
    positioned(-2, -3),
    positioned(2, -3),
    positioned(-4, -1),
    positioned(0, -1),
    positioned(4, -1),
    positioned(-1, 2),
    positioned(1, 2),
    positioned(0, 5)
  ];

  it("returns only buildings inside the inclusive visible rectangle", () => {
    expect(
      queryVisibleBuildings(buildings, {
        minX: -1,
        maxX: 2,
        minY: -1,
        maxY: 2
      })
    ).toEqual([
      positioned(0, -1),
      positioned(-1, 2),
      positioned(1, 2)
    ]);
  });

  it("handles empty input and a range outside the ordered rows", () => {
    expect(
      queryVisibleBuildings([], {
        minX: -1,
        maxX: 1,
        minY: -1,
        maxY: 1
      })
    ).toEqual([]);
    expect(
      queryVisibleBuildings(buildings, {
        minX: -10,
        maxX: 10,
        minY: 20,
        maxY: 30
      })
    ).toEqual([]);
  });

  it("keeps a multi-cell building whose footprint crosses the camera edge", () => {
    const candidates = [
      positioned(-2, -2),
      positioned(3, 0),
      positioned(0, 3)
    ];
    const visible = {
      minX: 0,
      maxX: 2,
      minY: 0,
      maxY: 2
    };
    expect(
      queryVisibleBuildings(candidates, visible, {
        maximumAnchorReach: 1,
        occupiedCells: (building) => [
          building.position,
          {
            x: building.position.x - Math.sign(building.position.x),
            y: building.position.y - Math.sign(building.position.y)
          }
        ]
      })
    ).toEqual([positioned(3, 0), positioned(0, 3)]);
  });
});

function positioned(x: number, y: number) {
  return {
    position: { x, y },
    label: `${x},${y}`
  };
}
