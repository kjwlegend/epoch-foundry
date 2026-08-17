import { describe, expect, it } from "vitest";
import {
  resourceNodeDrawKey
} from "../src/presentation/renderer/world-layers";

describe("world resource reveal redraw key", () => {
  it("changes when an authoritative Frontier node becomes visible", () => {
    const fireseed = [node("resource-node.forest", 0, 0)];
    const frontier = [
      node("resource-node.frontier.limestone", 20, -18),
      ...fireseed
    ];
    expect(resourceNodeDrawKey(frontier)).not.toBe(
      resourceNodeDrawKey(fireseed)
    );
    expect(resourceNodeDrawKey([...frontier].reverse())).toBe(
      resourceNodeDrawKey(frontier)
    );
  });
});

function node(resourceNodeId: `resource-node.${string}`, x: number, y: number) {
  return { resourceNodeId, position: { x, y } };
}
