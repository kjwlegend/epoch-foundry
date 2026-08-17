import { describe, expect, it } from "vitest";
import {
  resolveBuildingFootprint,
  resolveBuildingOutputTarget,
  resolveBuildingSpatialLayout,
  resolveGridOffset,
  type Direction,
  type SimBuildingDefinition
} from "../src";

const OUTPUT_PORT = {
  id: "output.front",
  kind: "output",
  side: "front",
  offset: { right: 0, back: -1 }
} as const;

describe("building spatial layout", () => {
  it.each([
    {
      name: "1x1",
      footprint: [{ right: 0, back: 0 }],
      expected: [
        [{ x: 10, y: 20 }],
        [{ x: 10, y: 20 }],
        [{ x: 10, y: 20 }],
        [{ x: 10, y: 20 }]
      ]
    },
    {
      name: "1x2",
      footprint: [
        { right: 0, back: 0 },
        { right: 0, back: 1 }
      ],
      expected: [
        [{ x: 10, y: 20 }, { x: 10, y: 21 }],
        [{ x: 10, y: 20 }, { x: 9, y: 20 }],
        [{ x: 10, y: 20 }, { x: 10, y: 19 }],
        [{ x: 10, y: 20 }, { x: 11, y: 20 }]
      ]
    },
    {
      name: "2x2",
      footprint: [
        { right: 0, back: 0 },
        { right: 1, back: 0 },
        { right: 0, back: 1 },
        { right: 1, back: 1 }
      ],
      expected: [
        [
          { x: 10, y: 20 },
          { x: 11, y: 20 },
          { x: 10, y: 21 },
          { x: 11, y: 21 }
        ],
        [
          { x: 10, y: 20 },
          { x: 10, y: 21 },
          { x: 9, y: 20 },
          { x: 9, y: 21 }
        ],
        [
          { x: 10, y: 20 },
          { x: 9, y: 20 },
          { x: 10, y: 19 },
          { x: 9, y: 19 }
        ],
        [
          { x: 10, y: 20 },
          { x: 10, y: 19 },
          { x: 11, y: 20 },
          { x: 11, y: 19 }
        ]
      ]
    }
  ])("resolves $name in all four directions", ({ footprint, expected }) => {
    const definition = spatialDefinition(footprint);
    const anchor = { x: 10, y: 20 };
    const outputTargets = [
      { x: 10, y: 19 },
      { x: 11, y: 20 },
      { x: 10, y: 21 },
      { x: 9, y: 20 }
    ];

    for (const direction of [0, 1, 2, 3] as const) {
      const result = resolveBuildingSpatialLayout(
        definition,
        anchor,
        direction
      );
      expect(result).toEqual({
        ok: true,
        layout: {
          anchor,
          direction,
          footprint: expected[direction],
          portTargets: [
            {
              portId: "output.front",
              kind: "output",
              side: "front",
              position: outputTargets[direction]
            }
          ],
          outputTarget: outputTargets[direction]
        }
      });
    }
  });

  it("keeps the existing focused helpers compatible at negative coordinates", () => {
    const definition = spatialDefinition([
      { right: 0, back: 0 },
      { right: 0, back: 1 }
    ]);
    const anchor = { x: -10, y: -20 };

    expect(resolveGridOffset(anchor, 3, { right: 0, back: 1 })).toEqual({
      x: -9,
      y: -20
    });
    expect(resolveBuildingFootprint(definition, anchor, 3)).toEqual([
      anchor,
      { x: -9, y: -20 }
    ]);
    expect(resolveBuildingOutputTarget(definition, anchor, 3)).toEqual({
      x: -11,
      y: -20
    });
  });

  it("canonicalizes negative zero in anchors and derived cells", () => {
    const definition = spatialDefinition([
      { right: 0, back: 0 },
      { right: 0, back: 1 }
    ]);
    expect(
      resolveGridOffset(
        { x: -0, y: -0 },
        2,
        { right: 0, back: 0 }
      )
    ).toEqual({ x: 0, y: 0 });
    expect(
      resolveBuildingSpatialLayout(
        definition,
        { x: -0, y: -0 },
        2
      )
    ).toEqual({
      ok: true,
      layout: {
        anchor: { x: 0, y: 0 },
        direction: 2,
        footprint: [
          { x: 0, y: 0 },
          { x: 0, y: -1 }
        ],
        portTargets: [
          {
            portId: "output.front",
            kind: "output",
            side: "front",
            position: { x: 0, y: 1 }
          }
        ],
        outputTarget: { x: 0, y: 1 }
      }
    });
  });

  it("rejects unsafe anchors, footprint cells, and output targets", () => {
    const max = Number.MAX_SAFE_INTEGER;
    const oneByOne = spatialDefinition([{ right: 0, back: 0 }]);
    const wide = spatialDefinition([
      { right: 0, back: 0 },
      { right: 1, back: 0 }
    ]);

    expect(
      resolveBuildingSpatialLayout(
        oneByOne,
        { x: max + 1, y: 0 },
        0
      )
    ).toEqual({
      ok: false,
      reason: "unsafe-coordinate",
      position: { x: max + 1, y: 0 }
    });
    expect(
      resolveBuildingSpatialLayout(wide, { x: max, y: 0 }, 0)
    ).toEqual({
      ok: false,
      reason: "unsafe-coordinate",
      position: { x: max + 1, y: 0 }
    });
    expect(
      resolveBuildingSpatialLayout(oneByOne, { x: max, y: 0 }, 1)
    ).toEqual({
      ok: false,
      reason: "unsafe-coordinate",
      position: { x: max + 1, y: 0 }
    });
    expect(
      resolveBuildingSpatialLayout(
        wide,
        { x: -max, y: 0 },
        2
      )
    ).toEqual({
      ok: false,
      reason: "unsafe-coordinate",
      position: { x: -max - 1, y: 0 }
    });
  });
});

function spatialDefinition(
  footprint: SimBuildingDefinition["footprint"]
): Pick<SimBuildingDefinition, "footprint" | "ports"> {
  return {
    footprint,
    ports: [OUTPUT_PORT]
  };
}
