import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import {
  neutralB2Config,
  neutralB2Paths
} from "../world-surface-neutral-b2-config";
import {
  compareTileBTextureProfiles,
  measureTileBTextureProfile
} from "../world-surface-tile-b-candidate-qa-frequency";
import { compareTileBWrappedSeams } from "../world-surface-tile-b-candidate-qa-seam";
import {
  measureTileASubperiodAutocorrelation
} from "../world-surface-tile-a-r4-qa";
import { measureTileB2EdgeDistanceContinuity } from "../world-surface-tile-b2-edge-distance-qa";
import { compareTileBOppositeEdges } from "../world-surface-tile-b-prototype-qa";
import { readTileBImage } from "../world-surface-tile-b-process";
import type { TileBImageData } from "../world-surface-tile-b-types";

const EXPECTED_FINAL_SHA256 =
  "5077cec9cb33fe0a80eb310d48f03854e0732ca84b32e1786e78db364e6796c0";

describe("neutral-loam independent Tile-B B2 candidate", () => {
  it("locks deterministic identity and the 896px opaque sRGB contract", async () => {
    const [png, image] = await Promise.all([
      readFile(neutralB2Paths.finalMaster),
      readTileBImage(neutralB2Paths.finalMaster)
    ]);
    expect(createHash("sha256").update(png).digest("hex")).toBe(
      EXPECTED_FINAL_SHA256
    );
    expect(image.width).toBe(896);
    expect(image.height).toBe(896);
    expect(image.colorSpace).toBe("sRGB");
    expect(image.sourceDepth).toBe(8);
    expect(png[24]).toBe(8);
    expect(png[25]).toBe(2);
    expect(png.toString("latin1")).toContain("sRGB");
    expect(png.toString("latin1")).not.toContain("tRNS");
  });

  it("passes self-centered edge, exact-opposite, profile, seam, and repetition gates", async () => {
    const [tileA, tileB] = await Promise.all([
      readTileBImage(neutralB2Config.tileAPath),
      readTileBImage(neutralB2Paths.finalMaster)
    ]);
    expect(measureTileB2EdgeDistanceContinuity(tileB).passed).toBe(true);
    expect(compareTileBTextureProfiles(
      measureTileBTextureProfile(tileA),
      measureTileBTextureProfile(tileB)
    ).passed).toBe(true);
    expect(compareTileBWrappedSeams(tileB).passed).toBe(true);
    expect(measureTileASubperiodAutocorrelation(tileB).passed).toBe(true);
    for (const metric of Object.values(compareTileBOppositeEdges(tileB))) {
      expect(metric.mismatchChannels).toBe(0);
      expect(metric.maximumAbsoluteDelta).toBe(0);
    }
  });

  it("rejects a smoothed rectangular outer ring without a Tile-A baseline", () => {
    const stationary = buildImage(896, 896, (x, y) => hashNoise(x, y));
    const framed = buildImage(896, 896, (x, y) => {
      const distance = Math.min(x, y, 895 - x, 895 - y);
      return distance <= 17 ? 108 : hashNoise(x, y);
    });
    expect(measureTileB2EdgeDistanceContinuity(stationary).passed).toBe(true);
    expect(measureTileB2EdgeDistanceContinuity(framed).passed).toBe(false);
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
