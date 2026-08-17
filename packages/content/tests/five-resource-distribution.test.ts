import { describe, expect, it } from "vitest";
import {
  resourceAt,
  resourceNodesInBounds
} from "@fluxloom/sim";
import {
  CONTENT_CATALOG,
  SIMULATION_CONTENT
} from "../src";

const WORLD_BOUNDS = {
  minX: -50,
  maxX: 49,
  minY: -50,
  maxY: 49
} as const;

const GUARANTEED_SOURCES = [
  [-6, 0, "resource-node.forest"],
  [0, -6, "resource-node.fireseed.fiber-grass"],
  [6, 0, "resource-node.fireseed.river-clay"],
  [-1, 8, "resource-node.fireseed.flint"],
  [-1, 9, "resource-node.fireseed.flint"],
  [-10, -2, "resource-node.fireseed.moss-gel"],
  [-10, -1, "resource-node.fireseed.moss-gel"],
  [8, -9, "resource-node.fireseed.salt-crystal"],
  [9, -9, "resource-node.fireseed.salt-crystal"],
  [8, -8, "resource-node.fireseed.salt-crystal"],
  [9, -8, "resource-node.fireseed.salt-crystal"]
] as const;

describe("finite 100x100 distribution V11", () => {
  it("uses the exact finite 100x100 generation contract", () => {
    expect(CONTENT_CATALOG.resourceDistribution).toMatchObject({
      version: 11,
      worldBounds: WORLD_BOUNDS,
      generatedClusterSize: 2
    });
    expect(CONTENT_CATALOG.resourceDistribution.farField).toBeUndefined();
    expect(resourceAt({ x: -51, y: 0 }, 0, SIMULATION_CONTENT)).toBeNull();
    expect(resourceAt({ x: 50, y: 0 }, 0, SIMULATION_CONTENT)).toBeNull();
  });

  it("keeps every frozen guarantee reachable for every seed", () => {
    for (const seed of [0, 1, 9988, 2_147_483_647]) {
      for (const [x, y, resourceNodeId] of GUARANTEED_SOURCES) {
        expect(resourceAt({ x, y }, seed, SIMULATION_CONTENT)).toBe(
          resourceNodeId
        );
      }
    }
  });

  it("guarantees every current resource without assuming equal patch sizes", () => {
    const expectedIds = new Set(
      CONTENT_CATALOG.resourceNodes.map(({ id }) => id)
    );
    for (const seed of [0, 1, 9988, 2_147_483_647]) {
      const nodes = resourceNodesInBounds(
        WORLD_BOUNDS,
        seed,
        SIMULATION_CONTENT
      );
      for (const resourceNodeId of expectedIds) {
        expect(nodes.filter((node) =>
          node.resourceNodeId === resourceNodeId
        ).length).toBeGreaterThan(0);
      }
    }
  });

  it("is byte-stable for repeated fixed seeds", () => {
    const expected = [
      [0, 587, "a567b7b4"],
      [1, 552, "fedbc38c"],
      [9988, 529, "04ecabcc"],
      [2_147_483_647, 493, "9a6d9fc8"]
    ] as const;
    for (const [seed, count, digest] of expected) {
      const first = resourceNodesInBounds(
        WORLD_BOUNDS,
        seed,
        SIMULATION_CONTENT
      );
      const second = resourceNodesInBounds(
        WORLD_BOUNDS,
        seed,
        SIMULATION_CONTENT
      );
      expect(second).toEqual(first);
      expect(first).toHaveLength(count);
      expect(fnv1a(JSON.stringify(first))).toBe(digest);
    }
  });
});

function fnv1a(value: string): string {
  let hash = 2_166_136_261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16_777_619);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}
