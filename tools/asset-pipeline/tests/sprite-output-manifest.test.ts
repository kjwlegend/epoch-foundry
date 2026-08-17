import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import type {
  SpriteAssetSetDefinition,
  SpriteAuthoringManifest,
  SpriteFrameDefinition,
  ValidatedSpriteSourceSet
} from "../sprite-authoring-v1/sprite-authoring-model";
import { packSpriteAtlas } from "../sprite-authoring-v1/sprite-atlas-packer";
import type { TrimmedSpriteRaster } from "../sprite-authoring-v1/sprite-raster-trim";
import {
  createSpriteCandidateOutput,
  createSpriteHashLedger,
  type CreateSpriteCandidateOutputInput
} from "../sprite-authoring-v1/sprite-output-manifest";

describe("sprite-authoring-v1 output manifests and hash ledgers", () => {
  it("emits byte-identical candidate files after every input collection is reordered", () => {
    const first = createSpriteCandidateOutput(fixture(false));
    const second = createSpriteCandidateOutput(fixture(true));

    expect(first.serialized).toEqual(second.serialized);
    expect(outputBytes(first.files)).toEqual(outputBytes(second.files));
    expect(first.spriteSetManifest.status).toBe("candidate");
    expect(first.spriteSetManifest.promotion).toEqual({
      status: "not-promoted",
      runtimeManifestChanged: false
    });
    expect(first.buildReport.status).toBe("candidate");
    expect(first.buildReport.determinism.ordering).toBe("unicode-code-point");
    expect(first.hashLedger.excludedSelfFiles).toEqual([
      "hashes.json",
      "hashes.sha256"
    ]);
    expect(first.hashLedger.files.map(({ path }) => path)).not.toContain(
      "hashes.json"
    );
    expect(first.hashLedger.files.map(({ path }) => path)).not.toContain(
      "hashes.sha256"
    );
    expect(first.hashLedger.files.map(({ path }) => path)).toEqual([
      "build-report.json",
      "epoch-machines@1x.png",
      "epoch-machines@2x.png",
      "qa/contact-sheet.json",
      "qa/\uE000.json",
      "qa/😀.json",
      "sprite-set-manifest.json"
    ]);
    expect(first.serialized.hashesSha256.split("\n").filter(Boolean)).toHaveLength(7);
    for (const entry of first.hashLedger.files) {
      const file = first.files.find(({ path }) => path === entry.path);
      expect(file).toBeDefined();
      expect(entry.sha256).toBe(sha256(file?.content ?? new Uint8Array()));
      expect(first.serialized.hashesSha256).toContain(
        `${entry.sha256}  ${entry.path}\n`
      );
    }
  });

  it("records complete 1x/2x runtime-facing frame and atlas metadata", () => {
    const output = createSpriteCandidateOutput(fixture(false));
    expect(output.spriteSetManifest.atlases).toMatchObject([
      {
        atlasGroup: "epoch-machines",
        density: 1,
        file: "epoch-machines@1x.png",
        size: { width: 256, height: 256 },
        padding: 4,
        extrusion: 4
      },
      {
        atlasGroup: "epoch-machines",
        density: 2,
        file: "epoch-machines@2x.png",
        size: { width: 256, height: 256 },
        padding: 8,
        extrusion: 8
      }
    ]);
    const frame = output.spriteSetManifest.frames[0];
    expect(frame).toMatchObject({
      frameId: "asset.building.fixture.active.fixed.0000",
      assetSetId: "asset.building.fixture",
      state: "active",
      direction: "fixed",
      index: 0,
      durationMs: 100,
      events: [
        { eventId: "event.machine.spark", offsetMs: 10 },
        { eventId: "event.machine.intake", offsetMs: 40 }
      ]
    });
    expect(frame?.variants).toMatchObject([
      {
        density: 1,
        atlasGroup: "epoch-machines",
        atlasFile: "epoch-machines@1x.png",
        sourceSize: { width: 8, height: 8 },
        spriteSourceRect: { x: 1, y: 1, width: 6, height: 6 },
        pivotWithinTrim: { x: 3, y: 3 }
      },
      {
        density: 2,
        atlasGroup: "epoch-machines",
        atlasFile: "epoch-machines@2x.png",
        sourceSize: { width: 16, height: 16 },
        spriteSourceRect: { x: 2, y: 2, width: 12, height: 12 },
        pivotWithinTrim: { x: 6, y: 6 }
      }
    ]);
    for (const variant of frame?.variants ?? []) {
      expect(variant.packedRect.width).toBe(6 * variant.density);
      expect(variant.packedRect.height).toBe(6 * variant.density);
    }
    expect(output.buildReport.counts).toEqual({
      assetSets: 1,
      sourceFrames: 2,
      trimmedRasters: 4,
      packedAtlases: 2,
      packedFrames: 4,
      hashedFiles: 7,
      bundleFiles: 9
    });
  });

  it.each([
    "/absolute.bin",
    "C:/absolute.bin",
    "../escape.bin",
    "nested/../../escape.bin",
    "nested\\frame.bin"
  ])("rejects unsafe ledger path %s", (unsafePath) => {
    expect(() =>
      createSpriteHashLedger([{ path: unsafePath, content: "unsafe" }])
    ).toThrow(/Invalid sprite output path/);
  });

  it("fails closed on duplicate paths and ledger self-reference", () => {
    expect(() =>
      createSpriteHashLedger([
        { path: "qa/report.json", content: "one" },
        { path: "qa/report.json", content: "two" }
      ])
    ).toThrow(/Duplicate sprite output path/);
    expect(() =>
      createSpriteHashLedger([{ path: "hashes.json", content: "self" }])
    ).toThrow(/cannot hash itself/);
    expect(() =>
      createSpriteHashLedger([{ path: "hashes.sha256", content: "self" }])
    ).toThrow(/cannot hash itself/);
  });

  it("rejects non-lowercase or false expected SHA-256 values", () => {
    const digest = sha256(Buffer.from("content"));
    expect(() =>
      createSpriteHashLedger([
        { path: "frame.bin", content: "content", expectedSha256: digest.toUpperCase() }
      ])
    ).toThrow(/lowercase SHA-256/);
    expect(() =>
      createSpriteHashLedger([
        { path: "frame.bin", content: "content", expectedSha256: "0".repeat(64) }
      ])
    ).toThrow(/Output hash mismatch/);

    const input = fixture(false);
    expect(() =>
      createSpriteCandidateOutput({
        ...input,
        sourceSet: {
          ...input.sourceSet,
          manifestSha256: input.sourceSet.manifestSha256.toUpperCase()
        }
      })
    ).toThrow(/lowercase SHA-256/);
  });
});

function fixture(shuffled: boolean): CreateSpriteCandidateOutputInput {
  const definitions = frameDefinitions();
  const asset = assetSet();
  const manifest: SpriteAuthoringManifest = {
    schemaVersion: 1,
    sourceSetId: "source.sprite.fixture",
    atlasSetId: "atlas.sprite.fixture",
    status: "source-candidate",
    sourceScale: 4,
    licenseRef: "license.epoch-fixture",
    provenanceRef: "provenance.md",
    rendering: {
      colorSpace: "sRGB",
      alphaMode: "straight",
      outputDensities: [1, 2],
      maxAtlasEdge: 2048,
      rotation: false,
      paddingLogicalPixels: 4,
      extrusionLogicalPixels: 4,
      mipmaps: false
    },
    assetSets: [asset],
    frames: shuffled ? [...definitions].reverse() : definitions
  };
  const sourceSet: ValidatedSpriteSourceSet = {
    sourceRoot: "/validated/source",
    manifestPath: "/validated/source/authoring-manifest.json",
    manifestSha256: "c".repeat(64),
    manifest,
    frames: definitions.map((definition, index) => ({
      definition,
      absolutePath: `/validated/source/${definition.source.file}`,
      bytes: sourceBytes(index)
    }))
  };
  const rasters = definitions.flatMap((definition, index) => [
    trimmedRaster(definition.frameId, 1, 50 + index),
    trimmedRaster(definition.frameId, 2, 50 + index)
  ]);
  const atlas1 = packSpriteAtlas(rasters.filter(({ density }) => density === 1), 1);
  const atlas2 = packSpriteAtlas(rasters.filter(({ density }) => density === 2), 2);
  const atlases = [
    { path: "epoch-machines@1x.png", content: Uint8Array.from([1, 10, 1]), atlas: atlas1 },
    { path: "epoch-machines@2x.png", content: Uint8Array.from([2, 10, 2]), atlas: atlas2 }
  ];
  const additionalFiles = [
    { path: "qa/😀.json", content: "emoji\n" },
    { path: "qa/\uE000.json", content: "private-use\n" },
    { path: "qa/contact-sheet.json", content: "{}\n" }
  ];
  if (!shuffled) return { sourceSet, rasters, atlases, additionalFiles };
  return {
    sourceSet: { ...sourceSet, frames: [...sourceSet.frames].reverse() },
    rasters: [...rasters].reverse(),
    atlases: [...atlases].reverse().map((entry) => ({
      ...entry,
      atlas: { ...entry.atlas, frames: [...entry.atlas.frames].reverse() }
    })),
    additionalFiles: [...additionalFiles].reverse()
  };
}

function frameDefinitions(): readonly SpriteFrameDefinition[] {
  return [0, 1].map((index) => {
    const bytes = sourceBytes(index);
    return {
      frameId: `asset.building.fixture.active.fixed.${String(index).padStart(4, "0")}`,
      assetSetId: "asset.building.fixture",
      state: "active",
      direction: "fixed" as const,
      index,
      durationMs: 100,
      source: {
        file: `masters/active-${index}.png`,
        sha256: sha256(bytes)
      },
      events: index === 0
        ? [
            { eventId: "event.machine.intake", offsetMs: 40 },
            { eventId: "event.machine.spark", offsetMs: 10 }
          ]
        : []
    };
  });
}

function assetSet(): SpriteAssetSetDefinition {
  return {
    assetSetId: "asset.building.fixture",
    family: "building",
    kind: "world-sprite",
    atlasGroup: "epoch-machines",
    logicalSize: [8, 8],
    footprint: [1, 1],
    anchor: [0.5, 0.5],
    pivot: [4, 4],
    trim: true,
    edgeMode: "clamp",
    coverage: [{
      state: "active",
      directions: ["fixed"],
      frameCount: 2,
      playback: "loop",
      reducedMotionFrame: 0
    }]
  };
}

function trimmedRaster(
  frameId: string,
  density: 1 | 2,
  channel: number
): TrimmedSpriteRaster {
  const width = 6 * density;
  const height = 6 * density;
  const rgba = new Uint8Array(width * height * 4);
  for (let offset = 0; offset < rgba.length; offset += 4) {
    rgba.set([channel, channel + density, 180, 255], offset);
  }
  return {
    frameId,
    atlasGroup: "epoch-machines",
    density,
    width,
    height,
    edgeMode: "clamp",
    rgba,
    sourceSize: [8 * density, 8 * density],
    spriteSourceRect: {
      x: density,
      y: density,
      width,
      height
    },
    pivotWithinTrim: [3 * density, 3 * density]
  };
}

function sourceBytes(index: number): Buffer {
  return Buffer.from(`source-${index}`, "utf8");
}

function outputBytes(
  files: readonly { readonly path: string; readonly content: Uint8Array }[]
): readonly [string, string][] {
  return files.map(({ path, content }) => [path, Buffer.from(content).toString("hex")]);
}

function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}
