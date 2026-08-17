import type { ResourceNodeSnapshot } from "@fluxloom/sim";
import { describe, expect, it } from "vitest";
import { CELL_SIZE } from "../src/presentation/camera/world-camera";
import {
  RESOURCE_GROUND_HALO_CELLS,
  RESOURCE_GROUND_PRESENTATION_VERSION,
  projectResourceGroundField,
  type ResourceGroundFieldModel,
  type ResourceGroundProjectionContext
} from "../src/presentation/renderer/resource-ground-model";

describe("resource ground field", () => {
  it("keeps nearby deposits as independently anchored resource basins", () => {
    const nodes: ResourceNodeSnapshot[] = [
      node(0, 0, "resource-node.copper-vein"),
      node(2, 1, "resource-node.copper-vein"),
      node(1, 0, "resource-node.coal-layer"),
      node(5, 0, "resource-node.copper-vein")
    ];

    const field = projectResourceGroundField(nodes, context(71));

    expect(field.patches).toHaveLength(4);
    expect(field).toEqual({ patches: field.patches });

    const copperOnly = projectResourceGroundField(
      [nodes[0]!],
      context(71)
    );
    expect(
      field.patches.find(
        ({ resourceNodeId, x, y }) =>
          resourceNodeId === "resource-node.copper-vein" &&
          x === 0 &&
          y === 0
      )
    ).toEqual(copperOnly.patches[0]);
  });

  it("projects stable, resource-specific geological boundaries", () => {
    const resourceNodeIds = [
      "resource-node.forest",
      "resource-node.iron-surface",
      "resource-node.copper-vein",
      "resource-node.coal-layer",
      "resource-node.gold-surface"
    ] as const;
    const projections = resourceNodeIds.map((resourceNodeId) =>
      projectResourceGroundField(
        [node(-2, 4, resourceNodeId)],
        context(71)
      )
    );
    const repeated = resourceNodeIds.map((resourceNodeId) =>
      projectResourceGroundField(
        [node(-2, 4, resourceNodeId)],
        context(71)
      )
    );
    const patches = projections.flatMap(({ patches }) => patches);

    expect(repeated).toEqual(projections);
    expect(new Set(patches.map(({ visualKind }) => visualKind))).toHaveLength(
      5
    );
    expect(
      new Set(
        patches.map(({ outerPolygon }) =>
          outerPolygon.map((value) => Math.round(value)).join(",")
        )
      )
    ).toHaveLength(5);
    for (const patch of patches) {
      expect(patch.outerPolygon.length).toBeGreaterThanOrEqual(18);
      expect(patch.outerPolygon).not.toEqual(patch.innerPolygon);
      expect(maximumRadius(patch.basinPolygon, patch.x, patch.y)).toBeGreaterThan(
        maximumRadius(patch.outerPolygon, patch.x, patch.y) * 1.18
      );
      expect(maximumRadius(patch.basinPolygon, patch.x, patch.y)).toBeLessThan(
        CELL_SIZE * 2.2
      );
    }
    const copper = patches.find(
      ({ visualKind }) => visualKind === "forked-vein"
    );
    expect(copper).toBeDefined();
    expect(polygonAspect(copper?.basinPolygon ?? [])).toBeLessThan(
      polygonAspect(copper?.innerPolygon ?? [])
    );
  });

  it("is invariant to input order and duplicate authoritative nodes", () => {
    const nodes = [
      node(3, -2, "resource-node.iron-surface"),
      node(1, -1, "resource-node.copper-vein"),
      node(2, 0, "resource-node.iron-surface"),
      node(3, -2, "resource-node.iron-surface"),
      node(4, 0, "resource-node.iron-surface"),
      node(-1, 1, "resource-node.forest")
    ];

    const projected = projectResourceGroundField(
      nodes,
      context(2_047)
    );
    const reordered = projectResourceGroundField(
      [...nodes].reverse(),
      context(2_047)
    );

    expect(reordered).toEqual(projected);
    expect(projected.patches).toHaveLength(5);
    expect(
      new Set(
        projected.patches.map(
          ({ resourceNodeId, x, y }) => `${resourceNodeId}:${x}:${y}`
        )
      ).size
    ).toBe(projected.patches.length);
  });

  it("keeps overlapping projections identical across adjacent halo queries", () => {
    const authoritativeNodes = [
      node(-6, 0, "resource-node.iron-surface"),
      node(-3, 0, "resource-node.iron-surface"),
      node(-1, 0, "resource-node.iron-surface"),
      node(1, 1, "resource-node.iron-surface"),
      node(3, 1, "resource-node.iron-surface"),
      node(6, 1, "resource-node.iron-surface"),
      node(0, -2, "resource-node.copper-vein")
    ];
    const leftNodes = nodesInHorizontalHalo(
      authoritativeNodes,
      -4,
      0
    );
    const rightNodes = nodesInHorizontalHalo(
      authoritativeNodes,
      0,
      4
    );
    const left = projectResourceGroundField(
      leftNodes,
      context(867_530)
    );
    const right = projectResourceGroundField(
      [...rightNodes].reverse(),
      context(867_530)
    );

    expect(patchesAnchoredBetween(left, -1, 1)).toEqual(
      patchesAnchoredBetween(right, -1, 1)
    );
  });

  it("uses world seed and presentation version without changing resource authority", () => {
    const nodes = [
      node(-2, 4, "resource-node.copper-vein"),
      node(0, 5, "resource-node.copper-vein")
    ];
    const first = projectResourceGroundField(nodes, context(19));
    const repeated = projectResourceGroundField(nodes, context(19));
    const otherSeed = projectResourceGroundField(nodes, context(20));
    const otherVersion = projectResourceGroundField(
      nodes,
      context(19, RESOURCE_GROUND_PRESENTATION_VERSION + 1)
    );

    expect(repeated).toEqual(first);
    expect(authorityProjection(otherSeed)).toEqual(
      authorityProjection(first)
    );
    expect(authorityProjection(otherVersion)).toEqual(
      authorityProjection(first)
    );
    expect(otherSeed.patches[0]?.outerPolygon).not.toEqual(
      first.patches[0]?.outerPolygon
    );
    expect(otherVersion.patches[0]?.outerPolygon).not.toEqual(
      first.patches[0]?.outerPolygon
    );
  });

  it("stays finite and repeatable at negative and plus/minus 100,000 cells", () => {
    const nodes = [
      node(-100_000, -100_000, "resource-node.coal-layer"),
      node(-99_999, -99_999, "resource-node.coal-layer"),
      node(100_000, 100_000, "resource-node.coal-layer")
    ];
    const projected = projectResourceGroundField(
      nodes,
      context(-2_147_483_000)
    );
    const repeated = projectResourceGroundField(
      [...nodes].reverse(),
      context(-2_147_483_000)
    );

    expect(repeated).toEqual(projected);
    expect(projected.patches).toHaveLength(3);
    expect(projected.patches[0]).toMatchObject({
      x: -100_000 * CELL_SIZE,
      y: -100_000 * CELL_SIZE
    });
    for (const value of numericProjection(projected)) {
      expect(Number.isFinite(value)).toBe(true);
    }
    const negativeShape = relativeOuterPolygon(
      projected.patches[0]!
    );
    const positiveShape = relativeOuterPolygon(
      projected.patches[2]!
    );
    expect(negativeShape).not.toEqual(positiveShape);
  });

  it("keeps only authoritative resource anchors", () => {
    const field = projectResourceGroundField(
      [
        node(0, 0, "resource-node.iron-surface"),
        node(2, 0, "resource-node.iron-surface")
      ],
      context(1)
    );

    expect(
      field.patches.map(({ x, y, resourceNodeId }) => ({
        x: x / CELL_SIZE,
        y: y / CELL_SIZE,
        resourceNodeId
      }))
    ).toEqual([
      {
        x: 0,
        y: 0,
        resourceNodeId: "resource-node.iron-surface"
      },
      {
        x: 2,
        y: 0,
        resourceNodeId: "resource-node.iron-surface"
      }
    ]);
  });
});

function context(
  worldSeed: number,
  presentationVersion = RESOURCE_GROUND_PRESENTATION_VERSION
): ResourceGroundProjectionContext {
  return { worldSeed, presentationVersion };
}

function nodesInHorizontalHalo(
  nodes: readonly ResourceNodeSnapshot[],
  minX: number,
  maxX: number
): ResourceNodeSnapshot[] {
  return nodes.filter(
    ({ position }) =>
      position.x >= minX - RESOURCE_GROUND_HALO_CELLS &&
      position.x <= maxX + RESOURCE_GROUND_HALO_CELLS
  );
}

function patchesAnchoredBetween(
  field: ResourceGroundFieldModel,
  minX: number,
  maxX: number
) {
  return field.patches.filter(
    (patch) =>
      patch.x / CELL_SIZE >= minX &&
      patch.x / CELL_SIZE <= maxX
  );
}

function authorityProjection(field: ResourceGroundFieldModel) {
  return {
    patches: field.patches.map((patch) => ({
      resourceNodeId: patch.resourceNodeId,
      x: patch.x,
      y: patch.y
    }))
  };
}

function numericProjection(field: ResourceGroundFieldModel): number[] {
  return [
    ...field.patches.flatMap((patch) => [
      patch.x,
      patch.y,
      ...patch.basinPolygon,
      ...patch.outerPolygon,
      ...patch.innerPolygon
    ])
  ];
}

function relativeOuterPolygon(
  patch: ResourceGroundFieldModel["patches"][number]
): number[] {
  return patch.outerPolygon.map((value, index) =>
    value - (index % 2 === 0 ? patch.x : patch.y)
  );
}

function maximumRadius(
  polygon: readonly number[],
  centerX: number,
  centerY: number
): number {
  let maximum = 0;
  for (let index = 0; index < polygon.length; index += 2) {
    maximum = Math.max(
      maximum,
      Math.hypot(
        (polygon[index] ?? centerX) - centerX,
        (polygon[index + 1] ?? centerY) - centerY
      )
    );
  }
  return maximum;
}

function polygonAspect(polygon: readonly number[]): number {
  const xs = polygon.filter((_, index) => index % 2 === 0);
  const ys = polygon.filter((_, index) => index % 2 === 1);
  if (xs.length === 0 || ys.length === 0) return Number.POSITIVE_INFINITY;
  const width = Math.max(...xs) - Math.min(...xs);
  const height = Math.max(...ys) - Math.min(...ys);
  return Math.max(width, height) / Math.max(1, Math.min(width, height));
}

function node(
  x: number,
  y: number,
  resourceNodeId: ResourceNodeSnapshot["resourceNodeId"]
): ResourceNodeSnapshot {
  return { position: { x, y }, resourceNodeId };
}
