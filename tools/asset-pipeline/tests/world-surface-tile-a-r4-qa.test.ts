import { describe, expect, it } from "vitest";
import {
  measureTileAEdgeDistanceContinuity,
  measureTileASubperiodAutocorrelation
} from "../world-surface-tile-a-r4-qa";
import type { TileBImageData } from "../world-surface-tile-b-types";

describe("Tile-A Revision 4 QA", () => {
  it("accepts stationary edge frequency and rejects a smoothed outer frame", () => {
    const stationary = buildImage(896, 896, (x, y) => hashNoise(x, y));
    const framed = buildImage(896, 896, (x, y) => {
      const distance = Math.min(x, y, 895 - x, 895 - y);
      return distance <= 31 ? 112 : hashNoise(x, y);
    });

    expect(measureTileAEdgeDistanceContinuity(stationary).passed).toBe(true);
    expect(measureTileAEdgeDistanceContinuity(framed).passed).toBe(false);
  });

  it("rejects a repeated half-period even when the pixels look noisy", () => {
    const repeatedHalf = buildImage(224, 224, (x, y) =>
      hashNoise(x % 112, y)
    );
    const report = measureTileASubperiodAutocorrelation(repeatedHalf);

    expect(report.correlations.halfX).toBeGreaterThan(0.99);
    expect(report.passed).toBe(false);
  });
});

function buildImage(
  width: number,
  height: number,
  valueAt: (x: number, y: number) => number
): TileBImageData {
  const rgba = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const pixel = y * width + x;
      const value = valueAt(x, y);
      rgba[pixel * 4] = value;
      rgba[pixel * 4 + 1] = value;
      rgba[pixel * 4 + 2] = value;
      rgba[pixel * 4 + 3] = 255;
    }
  }
  return {
    width,
    height,
    rgba,
    colorSpace: "sRGB",
    sourceChannels: "srgba",
    sourceDepth: 8
  };
}

function hashNoise(x: number, y: number): number {
  let value = Math.imul(x + 1, 0x45d9f3b) ^ Math.imul(y + 1, 0x119de1f3);
  value ^= value >>> 16;
  value = Math.imul(value, 0x45d9f3b);
  value ^= value >>> 16;
  return 72 + ((value >>> 0) % 80);
}
