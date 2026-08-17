import type { SpriteAuthoringManifest } from "./sprite-authoring-model";
import {
  createPackedAtlasQa,
  encodePackedAtlasQa
} from "./sprite-contact-sheet";
import type { VerifiedSpriteAtlasContract } from "./sprite-atlas-contract-verifier";
import type { SpriteBundleFile } from "./sprite-bundle-file-verifier";
import { requiredBundleFile } from "./sprite-bundle-file-verifier";
import type { SpriteSetManifest } from "./sprite-output-manifest-model";
import { parseCanonicalJson, assertSameSet } from "./sprite-verifier-values";

export const REQUIRED_SPRITE_QA_FILES = [
  "qa/contact-sheet.png",
  "qa/contact-sheet.json",
  "qa/state-direction-matrix.png",
  "qa/alpha-edge-sheet.png",
  "qa/atlas-map.png",
  "qa/tile-seam-sheet.png"
] as const;

/**
 * Rebuilds the complete packed-atlas QA bundle from verified candidate
 * metadata and decoded atlas pixels. Exact byte parity makes every page,
 * lookup rectangle and mapping field independently reproducible.
 */
export function verifyPackedAtlasQaBundle(
  files: ReadonlyMap<string, SpriteBundleFile>,
  manifest: SpriteSetManifest,
  contract: VerifiedSpriteAtlasContract,
  sourceScale: number
): readonly string[] {
  for (const filename of REQUIRED_SPRITE_QA_FILES) requiredBundleFile(files, filename);
  const contactJson = requiredBundleFile(files, "qa/contact-sheet.json");
  parseCanonicalJson(contactJson.bytes, "qa/contact-sheet.json");

  const sourceManifest = reconstructSourceManifest(manifest, sourceScale);
  const expected = encodePackedAtlasQa(createPackedAtlasQa({
    manifest: sourceManifest,
    atlases: contract.atlases,
    frameVariants: contract.frameVariants
  }));
  const expectedPaths = new Set(expected.map(({ path }) => path));
  const actualPaths = new Set(
    [...files.keys()].filter((filename) =>
      filename.startsWith("qa/") && filename !== "qa/rasterization-records.json"
    )
  );
  assertSameSet(actualPaths, expectedPaths, "packed-atlas QA file set");
  for (const output of expected) {
    const actual = requiredBundleFile(files, output.path);
    if (!actual.bytes.equals(output.content)) {
      throw new Error(`Packed-atlas QA byte mismatch: ${output.path}`);
    }
  }
  return Object.freeze(expected.map(({ path }) => path));
}

function reconstructSourceManifest(
  manifest: SpriteSetManifest,
  sourceScale: number
): SpriteAuthoringManifest {
  return {
    schemaVersion: 1,
    sourceSetId: manifest.sourceSetId,
    atlasSetId: manifest.atlasSetId,
    status: "source-candidate",
    sourceScale,
    licenseRef: manifest.licenseRef,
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
    assetSets: manifest.assetSets.map((asset) => ({
      assetSetId: asset.assetSetId,
      family: asset.family,
      kind: asset.kind,
      atlasGroup: asset.atlasGroup,
      logicalSize: [asset.logicalSize.width, asset.logicalSize.height],
      footprint: [asset.footprint.width, asset.footprint.height],
      anchor: [asset.anchor.x, asset.anchor.y],
      pivot: [asset.pivot.x, asset.pivot.y],
      trim: asset.trim,
      edgeMode: asset.edgeMode,
      coverage: asset.coverage.map((coverage) => ({
        state: coverage.state,
        directions: [...coverage.directions],
        frameCount: coverage.frameCount,
        playback: coverage.playback,
        reducedMotionFrame: coverage.reducedMotionFrame
      }))
    })),
    frames: manifest.frames.map((frame) => ({
      frameId: frame.frameId,
      assetSetId: frame.assetSetId,
      state: frame.state,
      direction: frame.direction,
      index: frame.index,
      durationMs: frame.durationMs,
      source: { ...frame.source },
      events: frame.events.map((event) => ({ ...event }))
    }))
  };
}
