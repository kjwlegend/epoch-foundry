import { describe, expect, it } from "vitest";
import { downsampleSpriteMaster } from "../sprite-authoring-v1/sprite-raster-resample";

describe("sprite-authoring-v1 linear-light resampling", () => {
  it("averages opaque colors in linear light instead of sRGB", () => {
    const source = solidMaster(4, 4, [0, 0, 0, 255]);
    for (let y = 0; y < 4; y += 1) {
      for (let x = 2; x < 4; x += 1) setPixel(source.rgba, 4, x, y, [255, 255, 255, 255]);
    }
    const result = downsampleSpriteMaster(source, [1, 1], 4, 1);
    expect([...result.rgba]).toEqual([188, 188, 188, 255]);
  });

  it("does not leak RGB from fully transparent samples", () => {
    const source = solidMaster(4, 4, [255, 0, 255, 0]);
    setPixel(source.rgba, 4, 0, 0, [0, 128, 255, 255]);
    const result = downsampleSpriteMaster(source, [1, 1], 4, 1);
    expect(result.rgba[0]).toBe(0);
    expect(result.rgba[1]).toBe(128);
    expect(result.rgba[2]).toBe(255);
    expect(result.rgba[3]).toBe(16);
  });

  it("renders 1x and 2x directly from the same 4x master", () => {
    const source = solidMaster(8, 4, [32, 96, 160, 255]);
    const one = downsampleSpriteMaster(source, [2, 1], 4, 1);
    const two = downsampleSpriteMaster(source, [2, 1], 4, 2);
    expect([one.width, one.height]).toEqual([2, 1]);
    expect([two.width, two.height]).toEqual([4, 2]);
    expect([...downsampleSpriteMaster(source, [2, 1], 4, 2).rgba]).toEqual([...two.rgba]);
  });

  it("fails closed on mismatched dimensions and invalid scales", () => {
    const source = solidMaster(4, 4, [0, 0, 0, 255]);
    expect(() => downsampleSpriteMaster(source, [2, 1], 4, 1)).toThrow(
      /dimensions do not match/
    );
    expect(() => downsampleSpriteMaster(source, [1, 1], 3, 1)).toThrow(
      /integer >= 4/
    );
  });
});

function solidMaster(
  width: number,
  height: number,
  color: readonly [number, number, number, number]
) {
  const rgba = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) setPixel(rgba, width, x, y, color);
  }
  return { width, height, rgba };
}

function setPixel(
  rgba: Uint8Array,
  width: number,
  x: number,
  y: number,
  color: readonly [number, number, number, number]
): void {
  rgba.set(color, (y * width + x) * 4);
}

