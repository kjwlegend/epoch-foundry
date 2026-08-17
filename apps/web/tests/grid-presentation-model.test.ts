import { describe, expect, it } from "vitest";
import type { BuildPreview } from "../src/application/controllers/build-tool-model";
import {
  gridFocusData,
  projectGridPresentation
} from "../src/presentation/renderer/grid-presentation-model";

describe("grid presentation model", () => {
  const visible = {
    minX: -10,
    maxX: 10,
    minY: -6,
    maxY: 6
  };

  it("projects sparse measurement marks instead of a permanent cell lattice", () => {
    const model = projectGridPresentation(visible, null);

    expect(model.mode).toBe("observe");
    expect(model.local).toBeNull();
    expect(model.observation.verticalGuides).toEqual([-8, 0, 8]);
    expect(model.observation.horizontalGuides).toEqual([0]);
    expect(model.observation.marks).not.toHaveLength(0);
    expect(
      model.observation.marks.every(
        ({ boundaryX, boundaryY }) =>
          boundaryX % 4 === 0 && boundaryY % 4 === 0
      )
    ).toBe(true);
  });

  it("fades a clipped local grid outward from the authoritative footprint", () => {
    const model = projectGridPresentation(
      visible,
      placePreview(true)
    );

    expect(model.mode).toBe("place-valid");
    expect(model.local?.focusBounds).toEqual({
      minX: 2,
      maxX: 3,
      minY: 1,
      maxY: 2
    });
    expect(gridFocusData(model)).toBe("2,1;3,1;2,2;3,2");
    expect(
      model.local?.cells.filter(({ distance }) => distance === 0)
    ).toHaveLength(4);
    expect(
      model.local?.cells.some(({ distance }) => distance === 1)
    ).toBe(true);
    expect(
      model.local?.cells.some(({ distance }) => distance === 2)
    ).toBe(true);
    expect(
      model.local?.cells.every(
        ({ position }) =>
          position.x >= visible.minX &&
          position.x <= visible.maxX &&
          position.y >= visible.minY &&
          position.y <= visible.maxY
      )
    ).toBe(true);
  });

  it("retains non-color conflict and port roles from preview facts", () => {
    const preview = placePreview(false);
    const model = projectGridPresentation(visible, preview);

    expect(model.mode).toBe("place-invalid");
    expect(
      model.local?.cells.find(
        ({ position }) => position.x === 3 && position.y === 2
      )?.role
    ).toBe("conflict");
    expect(
      model.local?.cells.find(
        ({ position }) => position.x === 4 && position.y === 1
      )?.role
    ).toBe("port");
  });

  it("distinguishes a demolition target from empty ground", () => {
    const target = projectGridPresentation(
      visible,
      demolishPreview(true)
    );
    const empty = projectGridPresentation(
      visible,
      demolishPreview(false)
    );

    expect(target.mode).toBe("demolish-target");
    expect(empty.mode).toBe("demolish-empty");
    expect(target.local?.cells).toHaveLength(13);
    expect(empty.local?.cells).toHaveLength(13);
  });
});

function placePreview(allowed: true): BuildPreview;
function placePreview(allowed: false): BuildPreview;
function placePreview(allowed: boolean): BuildPreview {
  const spatial = {
    anchor: { x: 2, y: 1 },
    footprint: [
      { x: 2, y: 1 },
      { x: 3, y: 1 },
      { x: 2, y: 2 },
      { x: 3, y: 2 }
    ],
    sourcePositions: [{ x: 2, y: 1 }],
    portTargets: [
      {
        portId: "output.front",
        kind: "output" as const,
        side: "front" as const,
        position: { x: 4, y: 1 },
        status: "empty" as const,
        neighbor: {
          kind: "empty" as const,
          position: { x: 4, y: 1 }
        }
      }
    ],
    outputTarget: { x: 4, y: 1 },
    conflictPosition: allowed ? null : { x: 3, y: 2 }
  };
  return allowed
    ? {
        mode: "place",
        allowed: true,
        reason: null,
        buildingId: "building.extractor.forestry",
        runtimeKind: "extractor",
        spatial
      }
    : {
        mode: "place",
        allowed: false,
        reason: "occupied",
        buildingId: "building.extractor.forestry",
        runtimeKind: "extractor",
        spatial
      };
}

function demolishPreview(allowed: boolean): BuildPreview {
  const spatial = {
    anchor: { x: 0, y: 0 },
    footprint: [{ x: 0, y: 0 }],
    sourcePositions: [],
    portTargets: [],
    outputTarget: null,
    conflictPosition: null
  };
  return allowed
    ? {
        mode: "demolish",
        allowed: true,
        reason: null,
        buildingId: "building.belt",
        runtimeKind: "belt",
        spatial
      }
    : {
        mode: "demolish",
        allowed: false,
        reason: "nothing-to-demolish",
        buildingId: null,
        runtimeKind: null,
        spatial
      };
}
