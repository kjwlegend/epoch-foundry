import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import {
  materialB1Config,
  materialB1Paths,
  type MaterialB1Id
} from "../world-surface-material-b1-config";
import {
  compareTileBCenterIdentity,
  summarizeTileBBlendBands
} from "../world-surface-tile-b-candidate-qa-identity";
import {
  compareTileBTextureProfiles,
  measureTileBTextureProfile
} from "../world-surface-tile-b-candidate-qa-frequency";
import { summarizeTileBEdgeFrequencyContinuity } from "../world-surface-tile-b-candidate-qa-edge-frequency";
import { compareTileBWrappedSeams } from "../world-surface-tile-b-candidate-qa-seam";
import { readTileBImage } from "../world-surface-tile-b-process";

const EXPECTED_HASHES = {
  "neutral-loam": "f5a000a87a8e4e6516b0dd8d09310905a31d19ab5c9b867c40639f2c7e0ba724",
  "copper-clay": "dc56b7ed7ebc3f407cb7579b608cb264b083a42b9d006f7ef472a0ec35ae82a7",
  "coal-silt": "b6e013d8f7acd474453d742933a99ad625eb57f3cf33a93cf978217e3e909f87"
} as const satisfies Partial<Record<MaterialB1Id, string>>;

describe("neutral-loam independent Tile-B B1 candidate", () => {
  it("locks source identity and passes the quiet-neutral source gates", async () => {
    const config = materialB1Config("neutral-loam");
    const finalPath = materialB1Paths(config).finalMaster;
    const [png, tileA, tileB] = await Promise.all([
      readFile(finalPath),
      readTileBImage(config.tileAPath),
      readTileBImage(finalPath)
    ]);
    expect(createHash("sha256").update(png).digest("hex")).toBe(
      EXPECTED_HASHES["neutral-loam"]
    );
    expect(tileB.width).toBe(896);
    expect(tileB.height).toBe(896);
    expect(tileB.colorSpace).toBe("sRGB");
    expect(tileB.sourceDepth).toBe(8);
    expect(png[24]).toBe(8);
    expect(png[25]).toBe(2);
    expect(png.toString("latin1")).toContain("sRGB");
    expect(png.toString("latin1")).not.toContain("tRNS");
    expect(compareTileBTextureProfiles(
      measureTileBTextureProfile(tileA),
      measureTileBTextureProfile(tileB)
    ).passed).toBe(true);
    const identity = compareTileBCenterIdentity(tileA, tileB, 48);
    expect(identity.centerMeanAbsoluteRgbDelta).toBeGreaterThanOrEqual(
      config.identityCenterDeltaMinimum
    );
    expect(identity.centerChangedPixelRatio).toBeGreaterThanOrEqual(0.95);
    expect(Math.abs(identity.coarseLuminanceCorrelation)).toBeLessThanOrEqual(0.8);
    expect(compareTileBWrappedSeams(tileB).passed).toBe(true);
    expect(summarizeTileBBlendBands(tileB, 1, 48).passed).toBe(true);
    expect(
      summarizeTileBEdgeFrequencyContinuity(tileA, tileB, 1, 48).passed
    ).toBe(true);
    for (const edge of ["north", "east", "south", "west"] as const) {
      expect(edgeBytes(tileB, edge)).toEqual(edgeBytes(tileA, edge));
    }
  }, 15_000);
});

describe("copper and coal independent Tile-B B1 candidates", () => {
  for (const materialId of ["copper-clay", "coal-silt"] as const) {
    it(`${materialId} locks deterministic source identity and image contract`, async () => {
      const config = materialB1Config(materialId);
      const finalPath = materialB1Paths(config).finalMaster;
      const png = await readFile(finalPath);
      const image = await readTileBImage(finalPath);
      expect(createHash("sha256").update(png).digest("hex")).toBe(
        EXPECTED_HASHES[materialId]
      );
      expect(image.width).toBe(896);
      expect(image.height).toBe(896);
      expect(image.colorSpace).toBe("sRGB");
      expect(image.sourceDepth).toBe(8);
      expect(png[24]).toBe(8);
      expect(png[25]).toBe(2);
      expect(png.toString("latin1")).not.toContain("tRNS");
    });

    it(`${materialId} passes profile, identity, P95 seam, blend, and exact-edge gates`, async () => {
      const config = materialB1Config(materialId);
      const finalPath = materialB1Paths(config).finalMaster;
      const [tileA, tileB] = await Promise.all([
        readTileBImage(config.tileAPath),
        readTileBImage(finalPath)
      ]);
      expect(compareTileBTextureProfiles(
        measureTileBTextureProfile(tileA),
        measureTileBTextureProfile(tileB)
      ).passed).toBe(true);
      const identity = compareTileBCenterIdentity(tileA, tileB, 48);
      expect(identity.centerMeanAbsoluteRgbDelta).toBeGreaterThanOrEqual(8);
      expect(identity.centerChangedPixelRatio).toBeGreaterThanOrEqual(0.95);
      expect(Math.abs(identity.coarseLuminanceCorrelation)).toBeLessThanOrEqual(0.8);
      expect(compareTileBWrappedSeams(tileB).passed).toBe(true);
      expect(summarizeTileBBlendBands(tileB, 1, 48).passed).toBe(true);
      for (const edge of ["north", "east", "south", "west"] as const) {
        expect(edgeBytes(tileB, edge)).toEqual(edgeBytes(tileA, edge));
      }
    });
  }
});

describe("edge-distance frequency regression", () => {
  for (const materialId of ["copper-clay", "coal-silt"] as const) {
    it(`${materialId} exposes the low-detail blend frame missed by mean-luma QA`, async () => {
      const config = materialB1Config(materialId);
      const [tileA, tileB] = await Promise.all([
        readTileBImage(config.tileAPath),
        readTileBImage(materialB1Paths(config).finalMaster)
      ]);
      expect(summarizeTileBBlendBands(tileB, 1, 48).passed).toBe(true);
      expect(
        summarizeTileBEdgeFrequencyContinuity(tileA, tileB, 1, 48).passed
      ).toBe(false);
    });
  }
});

function edgeBytes(
  image: Awaited<ReturnType<typeof readTileBImage>>,
  edge: "north" | "east" | "south" | "west"
): Uint8Array {
  const length = edge === "north" || edge === "south" ? image.width : image.height;
  const bytes = new Uint8Array(length * 3);
  for (let index = 0; index < length; index += 1) {
    const x = edge === "west" ? 0 : edge === "east" ? image.width - 1 : index;
    const y = edge === "north" ? 0 : edge === "south" ? image.height - 1 : index;
    const source = (y * image.width + x) * 4;
    bytes[index * 3] = image.rgba[source] ?? 0;
    bytes[index * 3 + 1] = image.rgba[source + 1] ?? 0;
    bytes[index * 3 + 2] = image.rgba[source + 2] ?? 0;
  }
  return bytes;
}
