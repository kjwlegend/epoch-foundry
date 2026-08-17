import { describe, expect, it } from "vitest";
import { V5WorldEnvironmentLayer } from
  "../src/presentation/renderer/v5-world-environment-layer";

describe("V5WorldEnvironmentLayer", () => {
  it("leaves resource identity exclusively to published node sprites", () => {
    const layer = new V5WorldEnvironmentLayer();

    layer.draw(
      { minX: -8, maxX: 8, minY: -8, maxY: 8 },
      9988,
      [{
        position: { x: 6, y: 0 },
        resourceNodeId: "resource-node.fireseed.river-clay",
        extractionUnlocked: false
      }],
      new Map()
    );

    expect(layer.container.children.map(({ label }) => label))
      .not.toContain("v5-world-resource-clusters");
  });
});
