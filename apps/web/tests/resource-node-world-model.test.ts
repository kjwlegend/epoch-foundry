import type { ResourceNodeSnapshot } from "@fluxloom/sim";
import { Graphics } from "pixi.js";
import { describe, expect, it } from "vitest";
import { CELL_SIZE } from "../src/presentation/camera/world-camera";
import {
  materialPaletteForResource
} from "../src/presentation/renderer/material-palette";
import {
  drawResourceWorldObject,
  drawResourceWorldObjectBody
} from "../src/presentation/renderer/resource-drawing";
import {
  projectResourceNodeWorldModels,
  RESOURCE_NODE_WORLD_PRESENTATION_VERSION,
  resourceWorldVisualKind
} from "../src/presentation/renderer/resource-node-world-model";

const RESOURCE_IDS = [
  "resource-node.forest",
  "resource-node.iron-surface",
  "resource-node.copper-vein",
  "resource-node.coal-layer",
  "resource-node.gold-surface"
] as const;

describe("resource node world projection", () => {
  it("gives all five resources shape-first silhouettes and one projection contract", () => {
    const models = projectResourceNodeWorldModels(
      RESOURCE_IDS.map((resourceNodeId, index) =>
        node(index * 2, 0, resourceNodeId)
      )
    );

    expect(new Set(models.map(({ visualKind }) => visualKind))).toHaveLength(
      5
    );
    expect(
      new Set(
        models.map(({ silhouetteProfile }) =>
          silhouetteProfile.join(",")
        )
      )
    ).toHaveLength(5);
    expect(RESOURCE_NODE_WORLD_PRESENTATION_VERSION).toBe(2);
    expect(
      new Set(models.map(({ objectIdentity }) => objectIdentity.silhouetteMass))
    ).toHaveLength(5);
    expect(
      new Set(models.map(({ objectIdentity }) => objectIdentity.surfaceStructure))
    ).toHaveLength(5);
    for (const model of models) {
      expect(model.contactShadow).toMatchObject({
        offsetX: 4,
        offsetY: 6
      });
      expect(model.contactShadow.radiusX).toBeGreaterThan(0);
      expect(model.contactShadow.radiusY).toBeGreaterThan(0);
      expect(model.bedPolygon.length).toBeGreaterThanOrEqual(16);
      expect(model.bedPolygon.length % 2).toBe(0);
      expect(model.groundContact.skirtPolygon).toHaveLength(
        model.bedPolygon.length
      );
      expect(model.groundContact.edgeDebris.length).toBeGreaterThanOrEqual(
        4
      );
      expect(new Set(model.silhouetteProfile).size).toBeGreaterThan(3);
      expect(model.silhouetteProfile).toHaveLength(12);
      expect(model.objectIdentity.nominalWidth).toBeGreaterThanOrEqual(58);
      expect(model.objectIdentity.nominalWidth).toBeLessThanOrEqual(CELL_SIZE * 1.2);
      expect(model.objectIdentity.nominalHeight).toBeGreaterThanOrEqual(40);
      expect(model.objectIdentity.nominalHeight).toBeLessThanOrEqual(CELL_SIZE * 1.1);
      expect(model.objectIdentity.contactShadowRadiusX).toBeGreaterThan(
        model.objectIdentity.contactShadowRadiusY
      );
    }

    for (let first = 0; first < models.length; first += 1) {
      for (let second = first + 1; second < models.length; second += 1) {
        const left = models[first]!;
        const right = models[second]!;
        expect(profileDistance(left.silhouetteProfile, right.silhouetteProfile))
          .toBeGreaterThanOrEqual(0.5);
      }
    }
  });

  it("locks five grayscale mass and surface identities without color pads", () => {
    const models = projectResourceNodeWorldModels(
      RESOURCE_IDS.map((resourceNodeId, index) =>
        node(index * 2, 0, resourceNodeId)
      )
    );

    expect(Object.fromEntries(models.map((model) => [
      model.visualKind,
      {
        mass: model.objectIdentity.silhouetteMass,
        surface: model.objectIdentity.surfaceStructure
      }
    ]))).toEqual({
      "timber-stand": {
        mass: "staggered-columns",
        surface: "growth-rings"
      },
      "iron-outcrop": {
        mass: "horizontal-slab",
        surface: "laminated-facets"
      },
      "copper-fork": {
        mass: "branching-y",
        surface: "raised-vein"
      },
      "coal-cluster": {
        mass: "porous-mound",
        surface: "pores-and-cracks"
      },
      "gold-crown": {
        mass: "crystal-crown",
        surface: "notched-crystal"
      }
    });
  });

  it("uses gold-surface as the sole gold family and rejects unknown nodes", () => {
    expect(resourceWorldVisualKind("resource-node.gold-surface")).toBe(
      "gold-crown"
    );
    expect(() => resourceWorldVisualKind("resource-node.removed"))
      .toThrow("Unknown resource node resource-node.removed");
  });

  it("is deterministic, input-order invariant, and removes halo duplicates", () => {
    const nodes = [
      node(3, -2, "resource-node.iron-surface"),
      node(-4, 1, "resource-node.forest"),
      node(3, -2, "resource-node.iron-surface"),
      node(9, 5, "resource-node.gold-surface")
    ];
    const before = structuredClone(nodes);
    const forward = projectResourceNodeWorldModels(nodes);
    const reverse = projectResourceNodeWorldModels([...nodes].reverse());

    expect(reverse).toEqual(forward);
    expect(forward).toHaveLength(3);
    expect(nodes).toEqual(before);
  });

  it("keeps local beds finite and close to the mineable cell at world extremes", () => {
    const models = projectResourceNodeWorldModels([
      node(-100_000, 100_000, "resource-node.copper-vein"),
      node(100_000, -100_000, "resource-node.coal-layer")
    ]);

    for (const model of models) {
      for (const value of model.bedPolygon) {
        expect(Number.isFinite(value)).toBe(true);
      }
      for (const value of model.groundContact.skirtPolygon) {
        expect(Number.isFinite(value)).toBe(true);
      }
      for (let index = 0; index < model.bedPolygon.length; index += 2) {
        expect(Math.abs(model.bedPolygon[index]! - model.x)).toBeLessThanOrEqual(
          CELL_SIZE * 0.53
        );
        expect(
          Math.abs(model.bedPolygon[index + 1]! - model.y)
        ).toBeLessThanOrEqual(CELL_SIZE * 0.53);
      }
    }
  });

  it("draws each family as a compact world object that machines can cover", () => {
    const models = projectResourceNodeWorldModels(
      RESOURCE_IDS.map((resourceNodeId) => node(0, 0, resourceNodeId))
    );

    for (const model of models) {
      const graphics = new Graphics();
      drawResourceWorldObject(graphics, model);
      const bounds = graphics.getLocalBounds();

      expect(bounds.width).toBeGreaterThan(20);
      expect(bounds.height).toBeGreaterThan(20);
      expect(bounds.width).toBeLessThanOrEqual(CELL_SIZE * 1.4);
      expect(bounds.height).toBeLessThanOrEqual(CELL_SIZE * 1.4);
      graphics.destroy();
    }
  });

  it("keeps body-only silhouettes distinct at the standard world scale", () => {
    const models = projectResourceNodeWorldModels(
      RESOURCE_IDS.map((resourceNodeId) => node(0, 0, resourceNodeId))
    );
    const ratios = Object.fromEntries(models.map((model) => {
      const graphics = new Graphics();
      drawResourceWorldObjectBody(graphics, model);
      const bounds = graphics.getLocalBounds();
      graphics.destroy();
      expect(bounds.width).toBeLessThanOrEqual(CELL_SIZE * 1.35);
      expect(bounds.height).toBeLessThanOrEqual(CELL_SIZE * 1.25);
      expect(bounds.width).toBeGreaterThan(50);
      expect(bounds.height).toBeGreaterThan(36);
      return [model.visualKind, bounds.width / bounds.height];
    }));

    expect(ratios["iron-outcrop"]).toBeGreaterThan(1.45);
    expect(ratios["coal-cluster"]).toBeGreaterThan(1.5);
    expect(ratios["copper-fork"]).toBeLessThan(0.9);
    expect(ratios["gold-crown"]).toBeGreaterThan(0.95);
    expect(ratios["gold-crown"]).toBeLessThan(1.25);
    expect(ratios["timber-stand"]).toBeGreaterThan(1.2);
    expect(ratios["timber-stand"]).toBeLessThan(1.45);
  });
});

function profileDistance(
  first: readonly number[],
  second: readonly number[]
): number {
  return first.reduce(
    (distance, value, index) =>
      distance + Math.abs(value - second[index]!),
    0
  ) / first.length;
}

function node(
  x: number,
  y: number,
  resourceNodeId: ResourceNodeSnapshot["resourceNodeId"]
): ResourceNodeSnapshot {
  return { position: { x, y }, resourceNodeId };
}
