import { describe, expect, it } from "vitest";
import type { Direction, GridPosition } from "@fluxloom/sim";
import {
  beltItemLocalPosition,
  beltPathTangent,
  createBeltPathGeometry,
} from "../src/presentation/renderer/belt-path-geometry";
import type { BeltTopologySegment } from "../src/presentation/renderer/belt-topology";

describe("continuous belt path geometry", () => {
  it("extends a connected straight track to both cell edges", () => {
    const geometry = createBeltPathGeometry(
      segment({
        outputDirection: 1,
        incomingSides: [3],
        outputConnected: true,
        pathKind: "straight",
      }),
    );

    expect(geometry.branches).toEqual([
      {
        start: { x: -28, y: 0 },
        control: null,
        end: { x: 28, y: 0 },
        role: "main",
      },
    ]);
    expect(geometry.inputCapped).toBe(false);
    expect(geometry.outputCapped).toBe(false);
  });

  it("uses a center-controlled curve with aligned entry and exit tangents", () => {
    const geometry = createBeltPathGeometry(
      segment({
        outputDirection: 2,
        incomingSides: [3],
        outputConnected: true,
        pathKind: "corner",
      }),
    );
    const branch = geometry.branches[0]!;

    expect(branch).toEqual({
      start: { x: -28, y: 0 },
      control: { x: 0, y: 0 },
      end: { x: 0, y: 28 },
      role: "main",
    });
    expect(beltPathTangent(branch, 0)).toEqual({
      x: 1,
      y: 0,
    });
    expect(beltPathTangent(branch, 1)).toEqual({
      x: 0,
      y: 1,
    });
  });

  it("moves a turn item along the same curve instead of a diagonal chord", () => {
    const corner = segment({
      outputDirection: 2,
      incomingSides: [3],
      outputConnected: true,
      pathKind: "corner",
    });

    expect(beltItemLocalPosition(corner, 0)).toEqual({
      x: -28,
      y: 0,
    });
    expect(beltItemLocalPosition(corner, 0.5)).toEqual({
      x: -7,
      y: 7,
    });
    expect(beltItemLocalPosition(corner, 1)).toEqual({
      x: 0,
      y: 28,
    });
  });

  it("creates real incoming branches and one output for a merge", () => {
    const merge = createBeltPathGeometry(
      segment({
        outputDirection: 0,
        incomingSides: [1, 2, 3],
        outputConnected: false,
        pathKind: "merge",
      }),
    );

    expect(merge.branches).toEqual([
      {
        start: { x: 28, y: 0 },
        control: { x: 12, y: 0 },
        end: { x: 0, y: -8 },
        role: "merge-input",
      },
      {
        start: { x: 0, y: 28 },
        control: null,
        end: { x: 0, y: -8 },
        role: "merge-input",
      },
      {
        start: { x: -28, y: 0 },
        control: { x: -12, y: 0 },
        end: { x: 0, y: -8 },
        role: "merge-input",
      },
      {
        start: { x: 0, y: -8 },
        control: null,
        end: { x: 0, y: -21 },
        role: "merge-output",
      },
    ]);
    expect(merge.outputCapped).toBe(true);
  });

  it("moves a merge item from a real stable input through the collector to the output", () => {
    const merge = segment({
      outputDirection: 0,
      incomingSides: [1, 2, 3],
      outputConnected: true,
      pathKind: "merge",
    });

    const start = beltItemLocalPosition(merge, 0);
    const midpoint = beltItemLocalPosition(merge, 0.5);
    const end = beltItemLocalPosition(merge, 1);

    expect(start).toEqual({ x: 0, y: 28 });
    expect(midpoint.x).toBeCloseTo(0, 8);
    expect(midpoint.y).toBeCloseTo(0, 8);
    expect(end).toEqual({ x: 0, y: -28 });
    expect(distance(start, end)).toBeGreaterThanOrEqual(32);
    expect(distance(start, midpoint)).toBeGreaterThanOrEqual(12);
    expect(distance(midpoint, end)).toBeGreaterThanOrEqual(12);
  });

  it("uses a real side branch when a merge has no rear input", () => {
    const merge = segment({
      outputDirection: 0,
      incomingSides: [1, 3],
      outputConnected: true,
      pathKind: "merge",
    });

    expect(beltItemLocalPosition(merge, 0)).toEqual({
      x: 28,
      y: 0,
    });
    expect(beltItemLocalPosition(merge, 1)).toEqual({
      x: 0,
      y: -28,
    });
  });

  it("keeps a disconnected merge output branch long enough for a readable cap", () => {
    const geometry = createBeltPathGeometry(
      segment({
        outputDirection: 0,
        incomingSides: [1, 2, 3],
        outputConnected: false,
        pathKind: "merge",
      }),
    );
    const output = geometry.branches.find(
      (branch) => branch.role === "merge-output",
    );

    expect(output).toBeDefined();
    expect(distance(output!.start, output!.end)).toBeGreaterThanOrEqual(12);
  });

  it("caps an isolated belt without inventing upstream or downstream links", () => {
    const isolated = createBeltPathGeometry(
      segment({
        outputDirection: 3,
        incomingSides: [],
        outputConnected: false,
        pathKind: "straight",
      }),
    );

    expect(isolated.branches[0]).toEqual({
      start: { x: 21, y: 0 },
      control: null,
      end: { x: -21, y: 0 },
      role: "main",
    });
    expect(isolated.inputCapped).toBe(true);
    expect(isolated.outputCapped).toBe(true);
  });

  it("does not duplicate a merge output branch for an opposed input", () => {
    const geometry = createBeltPathGeometry(
      segment({
        outputDirection: 1,
        incomingSides: [1, 2],
        outputConnected: true,
        pathKind: "merge",
      }),
    );

    expect(geometry.branches).toHaveLength(2);
    expect(geometry.branches).toEqual([
      {
        start: { x: 0, y: 28 },
        control: { x: 0, y: 12 },
        end: { x: 8, y: 0 },
        role: "merge-input",
      },
      {
        start: { x: 8, y: 0 },
        control: null,
        end: { x: 28, y: 0 },
        role: "merge-output",
      },
    ]);
  });
});

function segment({
  position = { x: 0, y: 0 },
  outputDirection,
  incomingSides,
  outputConnected,
  pathKind,
}: {
  readonly position?: GridPosition;
  readonly outputDirection: Direction;
  readonly incomingSides: readonly Direction[];
  readonly outputConnected: boolean;
  readonly pathKind: BeltTopologySegment["pathKind"];
}): BeltTopologySegment {
  return {
    position,
    outputDirection,
    incomingSides,
    pathKind,
    outputConnection: outputConnected ? "belt" : "none",
    outputConnected,
  };
}

function distance(
  start: { readonly x: number; readonly y: number },
  end: { readonly x: number; readonly y: number },
): number {
  return Math.hypot(end.x - start.x, end.y - start.y);
}
