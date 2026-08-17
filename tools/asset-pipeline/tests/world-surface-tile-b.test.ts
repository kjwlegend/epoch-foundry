import { createHash } from "node:crypto";
import {
  mkdtemp,
  readFile,
  rm,
  writeFile
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { generateWorldSurfaceTileB } from "../generate-world-surface-tile-b";
import { applyWorldSurfaceTileBEdgeCompatibility } from "../apply-world-surface-tile-b-edge-compatibility";
import {
  blendTileBCenterIntoSource,
  tileBBlendWeight
} from "../world-surface-tile-b-blend";
import { encodeSrgbRgbPng } from "../world-surface-tile-b-png";
import { readTileBImage } from "../world-surface-tile-b-process";
import { stableGmicSeed } from "../world-surface-tile-b-seed";
import type {
  TileBGenerationResult,
  TileBImageData
} from "../world-surface-tile-b-types";

const FIXTURE_SIZE = 64;
const SYNTHESIS = {
  scales: 1,
  patchSize: 5,
  blendingSize: 3,
  precision: 1
} as const;
const BLEND = {
  edgeLockPixels: 4,
  fullSynthesisInsetPixels: 16
} as const;

let temporaryRoot = "";
let sourcePath = "";
let sameSeedAPath = "";
let sameSeedBPath = "";
let otherSeedPath = "";
let sameSeedIntermediatePath = "";
let sameSeedA: TileBGenerationResult;
let sameSeedB: TileBGenerationResult;
let otherSeed: TileBGenerationResult;

beforeAll(async () => {
  temporaryRoot = await mkdtemp(
    path.join(tmpdir(), "fluxloom-tile-b-fixture-")
  );
  sourcePath = path.join(temporaryRoot, "fixture-a.png");
  sameSeedAPath = path.join(temporaryRoot, "fixture-b-seed-a.png");
  sameSeedBPath = path.join(temporaryRoot, "fixture-b-seed-a-repeat.png");
  otherSeedPath = path.join(temporaryRoot, "fixture-b-seed-b.png");
  sameSeedIntermediatePath = path.join(
    temporaryRoot,
    "fixture-b-periodized.png"
  );
  await writeFile(
    sourcePath,
    encodeSrgbRgbPng(FIXTURE_SIZE, FIXTURE_SIZE, syntheticFixtureRgb())
  );
  sameSeedA = await generateWorldSurfaceTileB({
    sourcePath,
    outputPath: sameSeedAPath,
    keepPeriodizedIntermediatePath: sameSeedIntermediatePath,
    seed: "fixture-seed-a",
    synthesis: SYNTHESIS,
    blend: BLEND
  });
  sameSeedB = await generateWorldSurfaceTileB({
    sourcePath,
    outputPath: sameSeedBPath,
    seed: "fixture-seed-a",
    synthesis: SYNTHESIS,
    blend: BLEND
  });
  otherSeed = await generateWorldSurfaceTileB({
    sourcePath,
    outputPath: otherSeedPath,
    seed: "fixture-seed-b",
    synthesis: SYNTHESIS,
    blend: BLEND
  });
}, 120_000);

afterAll(async () => {
  if (temporaryRoot) {
    await rm(temporaryRoot, { recursive: true, force: true });
  }
});

describe("world-surface Tile-B deterministic generator", () => {
  it("maps stable seed values without Math.random or process ordering", () => {
    expect(stableGmicSeed("fixture-seed-a")).toBe(1_009_848_432);
    expect(stableGmicSeed("fixture-seed-a")).toBe(
      stableGmicSeed("fixture-seed-a")
    );
    expect(stableGmicSeed("fixture-seed-b")).not.toBe(
      stableGmicSeed("fixture-seed-a")
    );
  });

  it("rebuilds the same seed to byte-identical final and periodized outputs", async () => {
    expect(await readFile(sameSeedAPath)).toEqual(
      await readFile(sameSeedBPath)
    );
    expect(sameSeedA.outputSha256).toBe(sameSeedB.outputSha256);
    expect(sameSeedA.periodizedIntermediateSha256).toBe(
      sameSeedB.periodizedIntermediateSha256
    );
    expect(sameSeedA.gmicSeed).toBe(sameSeedB.gmicSeed);
  });

  it("changes the fully synthesized center for a different seed", async () => {
    const first = await readTileBImage(sameSeedAPath);
    const second = await readTileBImage(otherSeedPath);
    let changedChannels = 0;
    for (let y = BLEND.fullSynthesisInsetPixels; y < FIXTURE_SIZE - BLEND.fullSynthesisInsetPixels; y += 1) {
      for (let x = BLEND.fullSynthesisInsetPixels; x < FIXTURE_SIZE - BLEND.fullSynthesisInsetPixels; x += 1) {
        const offset = (y * FIXTURE_SIZE + x) * 4;
        for (let channel = 0; channel < 3; channel += 1) {
          if (first.rgba[offset + channel] !== second.rgba[offset + channel]) {
            changedChannels += 1;
          }
        }
      }
    }
    expect(changedChannels).toBeGreaterThan(100);
    expect(sameSeedA.outputSha256).not.toBe(otherSeed.outputSha256);
  });

  it("keeps all four output edges byte-exact with the corresponding Tile-A edges", async () => {
    const source = await readTileBImage(sourcePath);
    const output = await readTileBImage(sameSeedAPath);
    expect(edgeBytes(output, "north")).toEqual(edgeBytes(source, "north"));
    expect(edgeBytes(output, "east")).toEqual(edgeBytes(source, "east"));
    expect(edgeBytes(output, "south")).toEqual(edgeBytes(source, "south"));
    expect(edgeBytes(output, "west")).toEqual(edgeBytes(source, "west"));
    expect(Object.values(sameSeedA.metrics.matchingSourceEdges)).toEqual([
      { mismatchChannels: 0, maximumAbsoluteDelta: 0 },
      { mismatchChannels: 0, maximumAbsoluteDelta: 0 },
      { mismatchChannels: 0, maximumAbsoluteDelta: 0 },
      { mismatchChannels: 0, maximumAbsoluteDelta: 0 }
    ]);
  });

  it("emits 8-bit opaque sRGB RGB with the requested dimensions", async () => {
    const png = await readFile(sameSeedAPath);
    const decoded = await readTileBImage(sameSeedAPath);
    expect(decoded.width).toBe(FIXTURE_SIZE);
    expect(decoded.height).toBe(FIXTURE_SIZE);
    expect(decoded.colorSpace).toBe("sRGB");
    expect(decoded.sourceDepth).toBe(8);
    expect(png[24]).toBe(8);
    expect(png[25]).toBe(2);
    expect(png.toString("latin1")).toContain("sRGB");
    expect(png.toString("latin1")).not.toContain("tRNS");
    for (let offset = 3; offset < decoded.rgba.length; offset += 4) {
      expect(decoded.rgba[offset]).toBe(255);
    }
  });

  it("records the required G'MIC operations, tool versions, and fail-closed state", () => {
    expect(sameSeedA.commands.gmic).toContain("-syntexturize_matchpatch");
    expect(sameSeedA.commands.gmic).toContain("-periodize");
    expect(sameSeedA.commands.gmic).toContain("-crop");
    expect(sameSeedA.commands.gmic).toContain(String(sameSeedA.gmicSeed));
    expect(sameSeedA.tools.gmic).toMatch(/Version 4\.0\.3/);
    expect(sameSeedA.tools.imageMagick).toMatch(/^Version: ImageMagick/);
    expect(sameSeedA.commands.environment).toEqual({
      HOME: "<TEMP_TOOL_HOME>",
      OMP_NUM_THREADS: "1",
      GMIC_THREADS: "1",
      LC_ALL: "C"
    });
    expect(sameSeedA.maskImplementation).toBe("scalar-array-no-alpha");
    expect(sameSeedA.runtimeApproved).toBe(false);
  });

  it("crops the doubled periodize result back to size with exact opposite edges", async () => {
    const periodized = await readTileBImage(sameSeedIntermediatePath);
    expect(periodized.width).toBe(FIXTURE_SIZE);
    expect(periodized.height).toBe(FIXTURE_SIZE);
    expect(edgeBytes(periodized, "north")).toEqual(
      edgeBytes(periodized, "south")
    );
    expect(edgeBytes(periodized, "west")).toEqual(
      edgeBytes(periodized, "east")
    );
  });

  it("uses a scalar edge-lock mask and rejects transparent source pixels", () => {
    expect(tileBBlendWeight(0, 32, 64, 64, BLEND)).toBe(0);
    expect(tileBBlendWeight(4, 32, 64, 64, BLEND)).toBe(0);
    expect(tileBBlendWeight(32, 32, 64, 64, BLEND)).toBe(1);
    const transparent = syntheticFixtureImage();
    transparent.rgba[3] = 254;
    expect(() =>
      blendTileBCenterIntoSource(
        transparent,
        syntheticFixtureImage(),
        BLEND
      )
    ).toThrow(/must be fully opaque/);
  });

  it("does not modify the synthetic Tile-A fixture", async () => {
    const expected = encodeSrgbRgbPng(
      FIXTURE_SIZE,
      FIXTURE_SIZE,
      syntheticFixtureRgb()
    );
    expect(sha256(await readFile(sourcePath))).toBe(sha256(expected));
  });

  it("edge-locks an independently authored Tile-B without changing its center", async () => {
    const authoredPath = path.join(temporaryRoot, "fixture-authored-b.png");
    const outputPath = path.join(temporaryRoot, "fixture-authored-b-compatible.png");
    const authoredRgb = syntheticFixtureRgb();
    for (let y = 0; y < FIXTURE_SIZE; y += 1) {
      for (let x = 0; x < FIXTURE_SIZE; x += 1) {
        const offset = (y * FIXTURE_SIZE + x) * 3;
        authoredRgb[offset] = ((authoredRgb[offset] ?? 0) + 73) % 256;
        authoredRgb[offset + 1] =
          ((authoredRgb[offset + 1] ?? 0) + 31) % 256;
        authoredRgb[offset + 2] =
          ((authoredRgb[offset + 2] ?? 0) + 109) % 256;
      }
    }
    await writeFile(
      authoredPath,
      encodeSrgbRgbPng(FIXTURE_SIZE, FIXTURE_SIZE, authoredRgb)
    );
    const result = await applyWorldSurfaceTileBEdgeCompatibility({
      tileAPath: sourcePath,
      authoredTileBPath: authoredPath,
      outputPath,
      blend: BLEND
    });
    const [source, authored, output] = await Promise.all([
      readTileBImage(sourcePath),
      readTileBImage(authoredPath),
      readTileBImage(outputPath)
    ]);
    expect(edgeBytes(output, "north")).toEqual(edgeBytes(source, "north"));
    expect(edgeBytes(output, "east")).toEqual(edgeBytes(source, "east"));
    expect(edgeBytes(output, "south")).toEqual(edgeBytes(source, "south"));
    expect(edgeBytes(output, "west")).toEqual(edgeBytes(source, "west"));
    const centerOffset =
      ((FIXTURE_SIZE / 2) * FIXTURE_SIZE + FIXTURE_SIZE / 2) * 4;
    expect(output.rgba.subarray(centerOffset, centerOffset + 3)).toEqual(
      authored.rgba.subarray(centerOffset, centerOffset + 3)
    );
    expect(result.maskImplementation).toBe("scalar-array-no-alpha");
    expect(result.runtimeApproved).toBe(false);
  });
});

function syntheticFixtureImage(): TileBImageData {
  const rgb = syntheticFixtureRgb();
  const rgba = new Uint8Array(FIXTURE_SIZE * FIXTURE_SIZE * 4);
  for (let pixel = 0; pixel < FIXTURE_SIZE * FIXTURE_SIZE; pixel += 1) {
    rgba[pixel * 4] = rgb[pixel * 3] ?? 0;
    rgba[pixel * 4 + 1] = rgb[pixel * 3 + 1] ?? 0;
    rgba[pixel * 4 + 2] = rgb[pixel * 3 + 2] ?? 0;
    rgba[pixel * 4 + 3] = 255;
  }
  return {
    width: FIXTURE_SIZE,
    height: FIXTURE_SIZE,
    rgba,
    colorSpace: "sRGB",
    sourceChannels: "srgba",
    sourceDepth: 8
  };
}

function syntheticFixtureRgb(): Uint8Array {
  const rgb = new Uint8Array(FIXTURE_SIZE * FIXTURE_SIZE * 3);
  for (let y = 0; y < FIXTURE_SIZE; y += 1) {
    for (let x = 0; x < FIXTURE_SIZE; x += 1) {
      const offset = (y * FIXTURE_SIZE + x) * 3;
      rgb[offset] = (x * 11 + y * 3 + ((x * y) % 17) * 7) % 256;
      rgb[offset + 1] = (x * 5 + y * 13 + ((x + y) % 19) * 9) % 256;
      rgb[offset + 2] = (x * 17 + y * 7 + ((x * 3 + y * 5) % 23) * 5) % 256;
    }
  }
  return rgb;
}

function edgeBytes(
  image: TileBImageData,
  edge: "north" | "east" | "south" | "west"
): Uint8Array {
  const length = edge === "north" || edge === "south" ? image.width : image.height;
  const output = new Uint8Array(length * 3);
  for (let index = 0; index < length; index += 1) {
    const x = edge === "west" ? 0 : edge === "east" ? image.width - 1 : index;
    const y = edge === "north" ? 0 : edge === "south" ? image.height - 1 : index;
    const sourceOffset = (y * image.width + x) * 4;
    output.set(image.rgba.subarray(sourceOffset, sourceOffset + 3), index * 3);
  }
  return output;
}

function sha256(value: Buffer): string {
  return createHash("sha256").update(value).digest("hex");
}
