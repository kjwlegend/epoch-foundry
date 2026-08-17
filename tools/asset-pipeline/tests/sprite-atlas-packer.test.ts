import { describe, expect, it } from "vitest";
import { packSpriteAtlas } from "../sprite-authoring-v1/sprite-atlas-packer";
import type { SpriteRaster } from "../sprite-authoring-v1/sprite-atlas-model";

describe("sprite-authoring-v1 atlas packer", () => {
  it("uses code-point order and produces byte-identical output for shuffled input", () => {
    const rasters = [
      raster("asset.z.0000", "clamp"),
      raster("asset.a.2.0000", "clamp"),
      raster("asset.a.10.0000", "clamp")
    ];
    const first = packSpriteAtlas(rasters, 1);
    const second = packSpriteAtlas([...rasters].reverse(), 1);
    expect(first.frames).toEqual(second.frames);
    expect([...first.rgba]).toEqual([...second.rgba]);
    expect(first.frames.map(({ frameId }) => frameId)).toEqual([
      "asset.a.10.0000",
      "asset.a.2.0000",
      "asset.z.0000"
    ]);
    expect(first.width).toBe(256);
    expect(first.padding).toBe(4);
    expect(first.extrusion).toBe(4);
  });

  it("clamps ordinary sprite edges and leaves padding transparent", () => {
    const atlas = packSpriteAtlas([raster("asset.sprite.test.0000", "clamp")], 1);
    const frame = atlas.frames[0];
    if (!frame) throw new Error("Missing packed frame");
    expect(pixel(atlas.rgba, atlas.width, frame.x - 4, frame.y - 4)).toEqual(
      pixel(atlas.rgba, atlas.width, frame.x, frame.y)
    );
    expect(
      pixel(
        atlas.rgba,
        atlas.width,
        frame.x + frame.width + 3,
        frame.y + frame.height + 3
      )
    ).toEqual(
      pixel(
        atlas.rgba,
        atlas.width,
        frame.x + frame.width - 1,
        frame.y + frame.height - 1
      )
    );
    expect(pixel(atlas.rgba, atlas.width, 0, 0)).toEqual([0, 0, 0, 0]);
  });

  it("wraps seamless tile extrusion from the opposite edge", () => {
    const atlas = packSpriteAtlas([raster("asset.tile.test.0000", "wrap")], 1);
    const frame = atlas.frames[0];
    if (!frame) throw new Error("Missing packed frame");
    expect(pixel(atlas.rgba, atlas.width, frame.x - 1, frame.y)).toEqual(
      pixel(atlas.rgba, atlas.width, frame.x + frame.width - 1, frame.y)
    );
    expect(pixel(atlas.rgba, atlas.width, frame.x, frame.y - 1)).toEqual(
      pixel(atlas.rgba, atlas.width, frame.x, frame.y + frame.height - 1)
    );
  });

  it("scales padding and extrusion with density", () => {
    const atlas = packSpriteAtlas([raster("asset.sprite.test.0000", "clamp", 2)], 2);
    expect(atlas.padding).toBe(8);
    expect(atlas.extrusion).toBe(8);
  });

  it("fails closed on mixed groups, duplicate IDs, dirty alpha, and overflow", () => {
    const otherGroup = { ...raster("asset.b.0000", "clamp"), atlasGroup: "other" };
    expect(() =>
      packSpriteAtlas([raster("asset.a.0000", "clamp"), otherGroup], 1)
    ).toThrow(/one atlasGroup/);
    expect(() =>
      packSpriteAtlas([
        raster("asset.same.0000", "clamp"),
        raster("asset.same.0000", "clamp")
      ], 1)
    ).toThrow(/must be unique/);

    const dirty = raster("asset.dirty.0000", "clamp");
    dirty.rgba.set([2, 3, 4, 0], 0);
    expect(() => packSpriteAtlas([dirty], 1)).toThrow(/RGB under transparent alpha/);

    const huge: SpriteRaster = {
      frameId: "asset.huge.0000",
      atlasGroup: "test-core",
      density: 1,
      width: 2040,
      height: 2040,
      edgeMode: "clamp",
      rgba: new Uint8Array(2040 * 2040 * 4)
    };
    expect(() => packSpriteAtlas([huge], 1)).toThrow(/exceeds 2048px/);
  });
});

function raster(
  frameId: string,
  edgeMode: "clamp" | "wrap",
  density: 1 | 2 = 1
): SpriteRaster & { rgba: Uint8Array } {
  const width = 2 * density;
  const height = 2 * density;
  const rgba = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const offset = (y * width + x) * 4;
      rgba[offset] = 20 + x * 10;
      rgba[offset + 1] = 40 + y * 10;
      rgba[offset + 2] = 80 + x + y;
      rgba[offset + 3] = 255;
    }
  }
  return {
    frameId,
    atlasGroup: "test-core",
    density,
    width,
    height,
    edgeMode,
    rgba
  };
}

function pixel(
  rgba: Uint8Array,
  width: number,
  x: number,
  y: number
): readonly [number, number, number, number] {
  const offset = (y * width + x) * 4;
  return [
    rgba[offset] ?? 0,
    rgba[offset + 1] ?? 0,
    rgba[offset + 2] ?? 0,
    rgba[offset + 3] ?? 0
  ];
}

