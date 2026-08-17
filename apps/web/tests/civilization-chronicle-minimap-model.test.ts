import { describe, expect, it } from "vitest";
import type {
  RuntimeMinimapStructure
} from "../src/application/runtime-view";
import {
  CHRONICLE_MINIMAP_VIEWBOX,
  minimapEraAccent,
  minimapPointToWorld,
  minimapResourceCategory,
  minimapTransportSegments,
  moveMinimapViewportCenter,
  projectMinimapPoint,
  projectMinimapViewport
} from "../src/ui/v5/civilization-chronicle-minimap-model";

const WORLD = { minX: -50, maxX: 49, minY: -50, maxY: 49 };

describe("Civilization Chronicle minimap projection", () => {
  it("projects real world cells and clips the camera frame to the approved map inset", () => {
    expect(projectMinimapPoint({ x: -50, y: -50 }, WORLD)).toEqual({
      x: 8.18,
      y: 7.51
    });
    const southeast = projectMinimapPoint({ x: 49, y: 49 }, WORLD);
    expect(southeast.x).toBeCloseTo(241.82);
    expect(southeast.y).toBeCloseTo(108.49);

    const viewport = projectMinimapViewport(
      { minX: -70, maxX: 8, minY: -12, maxY: 80 },
      WORLD
    );
    expect(viewport.x).toBe(CHRONICLE_MINIMAP_VIEWBOX.insetX);
    expect(viewport.y).toBeCloseTo(45.76);
    expect(viewport.width).toBeCloseTo(139.24);
    expect(viewport.height).toBeCloseTo(63.24);
  });

  it("maps pointer and keyboard navigation back through the same world bounds", () => {
    expect(minimapPointToWorld(0, 0, 250, 116, WORLD)).toEqual({
      x: -50,
      y: -50
    });
    expect(minimapPointToWorld(250, 116, 250, 116, WORLD)).toEqual({
      x: 49,
      y: 49
    });
    expect(moveMinimapViewportCenter(
      { minX: 42, maxX: 58, minY: -70, maxY: -40 },
      { x: 5, y: -5 },
      WORLD
    )).toEqual({ x: 49, y: -50 });
  });

  it("draws transport only from real directed adjacent topology", () => {
    const structures: RuntimeMinimapStructure[] = [
      structure(0, 0, 1, "transport"),
      structure(1, 0, 2, "transport"),
      structure(1, 1, 0, "building"),
      structure(8, 8, 1, "transport")
    ];
    expect(minimapTransportSegments(structures)).toEqual([
      {
        key: "0,0>1,0",
        start: { x: 0, y: 0 },
        end: { x: 1, y: 0 }
      },
      {
        key: "1,0>1,1",
        start: { x: 1, y: 0 },
        end: { x: 1, y: 1 }
      }
    ]);
  });

  it("uses resource categories and the queried era for visual accents", () => {
    expect(minimapResourceCategory("resource-node.forest")).toBe("organic");
    expect(minimapResourceCategory("resource-node.fireseed.fiber-grass"))
      .toBe("organic");
    expect(minimapResourceCategory("resource-node.fireseed.moss-gel"))
      .toBe("organic");
    expect(minimapResourceCategory("resource-node.frontier.hardwood"))
      .toBe("organic");
    expect(minimapResourceCategory("resource-node.fireseed.river-clay"))
      .toBe("mineral");
    expect(minimapResourceCategory("resource-node.fireseed.flint"))
      .toBe("mineral");
    expect(minimapResourceCategory("resource-node.fireseed.salt-crystal"))
      .toBe("mineral");
    for (const nodeId of [
      "resource-node.frontier.limestone",
      "resource-node.frontier.quartz-sand",
      "resource-node.frontier.sulfur-clay",
      "resource-node.frontier.mineral-fiber"
    ]) {
      expect(minimapResourceCategory(nodeId)).toBe("mineral");
    }
    expect(minimapResourceCategory("resource-node.iron-surface")).toBe("mineral");
    expect(minimapResourceCategory("resource-node.coal-layer")).toBe("fuel");
    expect(minimapResourceCategory("resource-node.gold-surface")).toBe("precious");
    expect(() => minimapResourceCategory("resource-node.removed"))
      .toThrow("Unknown minimap resource node resource-node.removed");
    expect(minimapEraAccent("era.fireseed")).toBe("#c27a2c");
    expect(minimapEraAccent("era.frontier")).toBe("#4d8588");
  });
});

function structure(
  x: number,
  y: number,
  direction: 0 | 1 | 2 | 3,
  kind: "building" | "transport"
): RuntimeMinimapStructure {
  return {
    position: { x, y },
    buildingId: kind === "transport" ? "building.belt" : "building.extractor",
    kind,
    direction
  };
}
