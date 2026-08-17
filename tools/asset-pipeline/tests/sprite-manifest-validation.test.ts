import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { validateSpriteAuthoringManifestValue } from "../sprite-authoring-v1/sprite-manifest-validation";

const HASH = "a".repeat(64);
const SCHEMA_PATH = path.resolve(
  "tools/asset-pipeline/sprite-authoring-v1/sprite-authoring-v1.schema.json"
);

describe("sprite-authoring-v1 manifest validation", () => {
  it("accepts a complete source candidate and returns deterministic ordering", () => {
    const manifest = validManifest();
    const assetSets = manifest.assetSets as Array<Record<string, unknown>>;
    const coverage = assetSets[0]?.coverage as Array<Record<string, unknown>>;
    if (!coverage[0]) throw new Error("Missing coverage fixture");
    coverage[0].directions = ["north", "east"];
    manifest.frames = [
      frame("north", "masters/extractor.idle.north.master.svg"),
      frame("east", "masters/extractor.idle.east.master.svg")
    ].reverse();

    const accepted = validateSpriteAuthoringManifestValue(manifest);
    expect(accepted.rendering.outputDensities).toEqual([1, 2]);
    expect(accepted.assetSets[0]?.coverage[0]?.directions).toEqual(["east", "north"]);
    expect(accepted.frames.map(({ direction }) => direction)).toEqual(["east", "north"]);
  });

  it("publishes a parseable schema with a closed root", async () => {
    const schema = JSON.parse(await readFile(SCHEMA_PATH, "utf8")) as Record<string, unknown>;
    expect(schema.$schema).toBe("https://json-schema.org/draft/2020-12/schema");
    expect(schema.additionalProperties).toBe(false);
    expect(schema.$defs).toBeTypeOf("object");
  });

  it("rejects promotion flags and unknown fields", () => {
    expect(() =>
      validateSpriteAuthoringManifestValue({
        ...validManifest(),
        runtimeApproved: false
      })
    ).toThrow(/unknown=\[runtimeApproved\]/);
  });

  it("requires the authoritative source scale to divide both output densities", () => {
    expect(() =>
      validateSpriteAuthoringManifestValue({
        ...validManifest(),
        sourceScale: 5
      })
    ).toThrow(/divisible by both output densities/);
  });

  it("bounds source scale and logical raster dimensions before allocation", () => {
    expect(() =>
      validateSpriteAuthoringManifestValue({
        ...validManifest(),
        sourceScale: 10
      })
    ).toThrow(/sourceScale exceeds/);

    const oversized = validManifest();
    const asset = (oversized.assetSets as Array<Record<string, unknown>>)[0];
    if (!asset) throw new Error("Missing asset fixture");
    asset.logicalSize = [513, 56];
    expect(() => validateSpriteAuthoringManifestValue(oversized)).toThrow(
      /logicalSize exceeds/
    );
  });

  it("rejects path traversal, non-master inputs, and Windows separators", () => {
    for (const file of [
      "masters/../concept.png",
      "assets/source/concepts/frame.png",
      "masters\\frame.png"
    ]) {
      const manifest = validManifest();
      const frames = manifest.frames as Array<Record<string, unknown>>;
      const source = frames[0]?.source as Record<string, unknown>;
      source.file = file;
      expect(() => validateSpriteAuthoringManifestValue(manifest)).toThrow(
        /normalized PNG\/SVG path below masters/
      );
    }
  });

  it("rejects an incomplete state-direction-frame matrix", () => {
    const manifest = validManifest();
    const assetSets = manifest.assetSets as Array<Record<string, unknown>>;
    const coverage = assetSets[0]?.coverage as Array<Record<string, unknown>>;
    if (!coverage[0]) throw new Error("Missing coverage fixture");
    coverage[0].directions = ["north", "east"];
    expect(() => validateSpriteAuthoringManifestValue(manifest)).toThrow(
      /Frame coverage mismatch.*east/
    );
  });

  it("rejects false anchors, mixed fixed directions, and trimmed wrap tiles", () => {
    const badPivot = validManifest();
    const badPivotAsset = (badPivot.assetSets as Array<Record<string, unknown>>)[0];
    if (!badPivotAsset) throw new Error("Missing asset fixture");
    badPivotAsset.pivot = [1, 1];
    expect(() => validateSpriteAuthoringManifestValue(badPivot)).toThrow(
      /pivot must equal anchor/
    );

    const mixedDirections = validManifest();
    const mixedAsset = (mixedDirections.assetSets as Array<Record<string, unknown>>)[0];
    const mixedCoverage = mixedAsset?.coverage as Array<Record<string, unknown>>;
    if (!mixedCoverage[0]) throw new Error("Missing coverage fixture");
    mixedCoverage[0].directions = ["fixed", "north"];
    expect(() => validateSpriteAuthoringManifestValue(mixedDirections)).toThrow(
      /cannot mix fixed/
    );

    const badTile = validManifest();
    const tile = (badTile.assetSets as Array<Record<string, unknown>>)[0];
    if (!tile) throw new Error("Missing asset fixture");
    tile.family = "tile";
    tile.kind = "tile";
    tile.edgeMode = "wrap";
    tile.trim = true;
    expect(() => validateSpriteAuthoringManifestValue(badTile)).toThrow(
      /untrimmed tiles/
    );
  });
});

function validManifest(): Record<string, unknown> {
  return {
    schemaVersion: 1,
    sourceSetId: "source.sprite.bright-kinetic-core-v1",
    atlasSetId: "atlas.sprite.bright-kinetic-core-v1",
    status: "source-candidate",
    sourceScale: 4,
    licenseRef: "license.internal-bright-kinetic-core-v1",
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
    assetSets: [
      {
        assetSetId: "asset.building.extractor.basic",
        family: "building",
        kind: "world-sprite",
        atlasGroup: "world-machines-core",
        logicalSize: [56, 56],
        footprint: [1, 1],
        anchor: [0.5, 0.5],
        pivot: [28, 28],
        trim: true,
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
      }
    ],
    frames: [frame("north", "masters/extractor.idle.north.master.svg")]
  };
}

function frame(direction: "north" | "east", file: string): Record<string, unknown> {
  return {
    frameId: `asset.building.extractor.basic.idle.${direction}.0000`,
    assetSetId: "asset.building.extractor.basic",
    state: "idle",
    direction,
    index: 0,
    durationMs: 1000,
    source: { file, sha256: HASH },
    events: []
  };
}
