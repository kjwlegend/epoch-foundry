import { Graphics } from "pixi.js";
import { describe, expect, it } from "vitest";
import { materialPaletteForResource } from "../src/presentation/renderer/material-palette";
import {
  COPPER_FORK_DRAWING_CONTRACT,
  drawCopperFork
} from "../src/presentation/renderer/resource-copper-drawing";
import {
  drawIronOutcrop,
  IRON_OUTCROP_DRAWING_CONTRACT
} from "../src/presentation/renderer/resource-iron-drawing";
import { projectResourceNodeWorldModels } from "../src/presentation/renderer/resource-node-world-model";

describe("iron and copper body drawing contracts", () => {
  it("keeps iron a dark, layered, multi-block fault mass", () => {
    const contract = IRON_OUTCROP_DRAWING_CONTRACT;
    const ironPalette = materialPaletteForResource("resource-node.iron-surface");

    expect(contract.dominantBodyColor).not.toBe(ironPalette.base);
    expect(relativeLuminance(contract.dominantBodyColor)).toBeLessThan(0.42);
    expect(relativeLuminance(contract.narrowRidgeColor)).toBeLessThan(
      relativeLuminance(ironPalette.light)
    );
    expect(contract.lightFacetMaximumAlpha).toBeLessThanOrEqual(0.6);
    expect(contract.faultBlockCount).toBeGreaterThanOrEqual(3);
    expect(contract.strataLineCount).toBeGreaterThanOrEqual(4);

    const graphics = new Graphics();
    drawIronOutcrop(graphics, model("resource-node.iron-surface"), ironPalette);
    const bounds = graphics.getLocalBounds();
    graphics.destroy();

    expect(bounds.width / bounds.height).toBeGreaterThan(1.45);
    expect(bounds.height).toBeGreaterThanOrEqual(44);
  });

  it("keeps copper a load-bearing fork with faceted cut ends", () => {
    const contract = COPPER_FORK_DRAWING_CONTRACT;

    expect(contract.trunkFillWidth).toBeGreaterThanOrEqual(10);
    expect(contract.trunkOutlineWidth).toBeGreaterThan(
      contract.branchOutlineWidth
    );
    expect(contract.trunkFillWidth).toBeGreaterThan(contract.branchFillWidth);
    expect(contract.baseWidth).toBeGreaterThanOrEqual(42);
    expect(contract.terminalRadius).toBeGreaterThanOrEqual(6.5);
    expect(contract.terminalShape).toBe("faceted-cross-section");

    const graphics = new Graphics();
    drawCopperFork(
      graphics,
      model("resource-node.copper-vein"),
      materialPaletteForResource("resource-node.copper-vein")
    );
    const bounds = graphics.getLocalBounds();
    graphics.destroy();

    expect(bounds.width / bounds.height).toBeLessThan(0.9);
    expect(bounds.height).toBeGreaterThanOrEqual(67);
  });
});

function model(
  resourceNodeId: "resource-node.iron-surface" | "resource-node.copper-vein"
) {
  return projectResourceNodeWorldModels([
    { position: { x: 0, y: 0 }, resourceNodeId }
  ])[0]!;
}

function relativeLuminance(color: number): number {
  const red = (color >> 16) & 0xff;
  const green = (color >> 8) & 0xff;
  const blue = color & 0xff;
  return (red * 0.2126 + green * 0.7152 + blue * 0.0722) / 255;
}
