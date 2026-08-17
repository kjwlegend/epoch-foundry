import type { ResourceNodeSnapshot } from "@fluxloom/sim";
import { describe, expect, it } from "vitest";
import {
  canonicalResourceNodesForPresentation
} from "../src/presentation/renderer/resource-node-presentation-order";

const NODES = [
  node(2, 1, "resource-node.iron-ore"),
  node(-1, 0, "resource-node.coal"),
  node(0, 0, "resource-node.wood"),
  node(-1, 0, "resource-node.coal")
] as const;

describe("resource node presentation order", () => {
  it("is stable under reversal and removes repeated halo entries", () => {
    const forward = canonicalResourceNodesForPresentation(NODES);
    const reverse = canonicalResourceNodesForPresentation(
      [...NODES].reverse()
    );

    expect(reverse).toEqual(forward);
    expect(forward).toEqual([
      node(-1, 0, "resource-node.coal"),
      node(0, 0, "resource-node.wood"),
      node(2, 1, "resource-node.iron-ore")
    ]);
  });
});

function node(
  x: number,
  y: number,
  resourceNodeId: ResourceNodeSnapshot["resourceNodeId"]
): ResourceNodeSnapshot {
  return {
    position: { x, y },
    resourceNodeId
  };
}
