import { describe, expect, it } from "vitest";
import type { SpriteAssetSetDefinition } from "../sprite-authoring-v1/sprite-authoring-model";
import type { SpriteRaster } from "../sprite-authoring-v1/sprite-atlas-model";
import { trimSpriteRaster } from "../sprite-authoring-v1/sprite-raster-trim";

describe("sprite-authoring-v1 alpha trimming", () => {
  it("records source rect and pivot on the untrimmed logical canvas", () => {
    const raster = blankRaster();
    setOpaque(raster.rgba, raster.width, 2, 1);
    setOpaque(raster.rgba, raster.width, 3, 2);
    const result = trimSpriteRaster(raster, assetSet(true));
    expect([result.width, result.height]).toEqual([2, 2]);
    expect(result.sourceSize).toEqual([8, 8]);
    expect(result.spriteSourceRect).toEqual({ x: 2, y: 1, width: 2, height: 2 });
    expect(result.pivotWithinTrim).toEqual([2, 3]);
    expect(result.rgba).toHaveLength(16);
  });

  it("keeps untrimmed tile-like rasters byte-for-byte", () => {
    const raster = blankRaster();
    setOpaque(raster.rgba, raster.width, 2, 1);
    const result = trimSpriteRaster(raster, assetSet(false));
    expect(result.spriteSourceRect).toEqual({ x: 0, y: 0, width: 8, height: 8 });
    expect(result.pivotWithinTrim).toEqual([4, 4]);
    expect([...result.rgba]).toEqual([...raster.rgba]);
    expect(result.rgba).not.toBe(raster.rgba);
  });

  it("fails closed on fully transparent or dimensionally false rasters", () => {
    expect(() => trimSpriteRaster(blankRaster(), assetSet(true))).toThrow(
      /fully transparent/
    );
    const wrong = { ...blankRaster(), width: 7, rgba: new Uint8Array(7 * 8 * 4) };
    expect(() => trimSpriteRaster(wrong, assetSet(true))).toThrow(
      /logical source size/
    );
  });
});

function blankRaster(): SpriteRaster & { readonly rgba: Uint8Array } {
  return {
    frameId: "asset.building.test.idle.north.0000",
    atlasGroup: "test-machines",
    density: 1,
    width: 8,
    height: 8,
    edgeMode: "clamp",
    rgba: new Uint8Array(8 * 8 * 4)
  };
}

function assetSet(trim: boolean): SpriteAssetSetDefinition {
  return {
    assetSetId: "asset.building.test",
    family: "building",
    kind: "world-sprite",
    atlasGroup: "test-machines",
    logicalSize: [8, 8],
    footprint: [1, 1],
    anchor: [0.5, 0.5],
    pivot: [4, 4],
    trim,
    edgeMode: "clamp",
    coverage: [
      {
        state: "idle",
        directions: ["north"],
        frameCount: 1,
        playback: "hold",
        reducedMotionFrame: 0
      }
    ]
  };
}

function setOpaque(rgba: Uint8Array, width: number, x: number, y: number): void {
  rgba.set([120, 140, 160, 255], (y * width + x) * 4);
}

