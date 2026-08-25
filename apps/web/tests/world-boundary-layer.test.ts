import { Container } from "pixi.js";
import { describe, expect, it } from "vitest";
import { CELL_SIZE } from "../src/presentation/camera/world-camera";
import {
  projectWorldBoundary,
  WorldBoundaryLayer
} from "../src/presentation/renderer/world-boundary-layer";

describe("world boundary presentation", () => {
  it("projects inclusive 100 by 100 cell bounds to an exact world rectangle", () => {
    expect(projectWorldBoundary({
      minX: -50,
      maxX: 49,
      minY: -50,
      maxY: 49
    })).toEqual({
      left: -50.5 * CELL_SIZE,
      top: -50.5 * CELL_SIZE,
      width: 100 * CELL_SIZE,
      height: 100 * CELL_SIZE
    });
  });

  it("fails closed for absent or malformed world authority", () => {
    expect(projectWorldBoundary(null)).toBeNull();
    expect(projectWorldBoundary({
      minX: 1,
      maxX: 0,
      minY: 0,
      maxY: 1
    })).toBeNull();
    expect(projectWorldBoundary({
      minX: 0.5,
      maxX: 1,
      minY: 0,
      maxY: 1
    })).toBeNull();
  });

  it("owns one mask for the whole playable stack and updates only on change", () => {
    const world = new Container();
    const playableWorld = new Container();
    const boundary = new WorldBoundaryLayer();
    world.addChild(playableWorld);
    boundary.attachTo(world, playableWorld);

    const bounds = { minX: -50, maxX: 49, minY: -50, maxY: 49 };
    expect(boundary.draw(bounds)).toBe(true);
    expect(boundary.draw(bounds)).toBe(false);
    expect(playableWorld.mask).toBe(world.getChildByLabel(
      "world-playable-boundary-mask"
    ));
    expect(world.getChildByLabel(
      "world-playable-boundary-edge"
    )).toBeDefined();

    world.destroy({ children: true });
  });
});
