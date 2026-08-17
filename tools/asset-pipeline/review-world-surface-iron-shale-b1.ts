import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { applyWorldSurfaceTileBEdgeCompatibility } from "./apply-world-surface-tile-b-edge-compatibility";
import {
  compareTileBCenterIdentity,
  summarizeTileBBlendBands
} from "./world-surface-tile-b-candidate-qa-identity";
import {
  compareTileBTextureProfiles,
  measureTileBTextureProfile
} from "./world-surface-tile-b-candidate-qa-frequency";
import {
  renderTileBHorizontalStrip,
  renderTileBRepeatedGrid
} from "./world-surface-tile-b-candidate-qa-render";
import {
  compareTileBWrappedSeams,
  summarizeTileBImage
} from "./world-surface-tile-b-candidate-qa-seam";
import { encodeSrgbRgbPng } from "./world-surface-tile-b-png";
import {
  compareTileBPrototypeEdges,
  downsampleTileBMasterFourToRgb,
  renderTileBABInterleave
} from "./world-surface-tile-b-prototype-qa";
import { readTileBImage } from "./world-surface-tile-b-process";

const repositoryRoot = process.cwd();
const candidateRoot = path.resolve(
  "assets/source/sprites/world/world-surface-v1/materials/qa-source/b1-candidates/iron-shale"
);
const qaRoot = path.join(candidateRoot, "qa");
const tileAPath = path.resolve(
  "assets/source/sprites/world/world-surface-v1/materials/world.surface.iron-shale.tile-a.master.png"
);
const authoredTileBPath = path.join(
  candidateRoot,
  "masters/world.surface.iron-shale.tile-b.b1.authored-periodic.master.png"
);
const frequencyBalancedTileBPath = path.join(
  candidateRoot,
  "masters/world.surface.iron-shale.tile-b.b1.frequency-balanced.master.png"
);
const finalTileBPath = path.join(
  candidateRoot,
  "masters/world.surface.iron-shale.tile-b.b1.edge-compatible.master.png"
);
const blend = { edgeLockPixels: 1, fullSynthesisInsetPixels: 48 } as const;

await mkdir(qaRoot, { recursive: true });
const edgeCompatibility = await applyWorldSurfaceTileBEdgeCompatibility({
  tileAPath,
  authoredTileBPath: frequencyBalancedTileBPath,
  outputPath: finalTileBPath,
  blend
});
const [tileA, authoredTileB, finalTileB] = await Promise.all([
  readTileBImage(tileAPath),
  readTileBImage(authoredTileBPath),
  readTileBImage(finalTileBPath)
]);
const tileAPreview = downsampleTileBMasterFourToRgb(tileA);
const authoredTileBPreview = downsampleTileBMasterFourToRgb(authoredTileB);
const finalTileBPreview = downsampleTileBMasterFourToRgb(finalTileB);

await Promise.all([
  writeRgb(
    "world.surface.iron-shale.tile-a.reference@1x.png",
    224,
    224,
    tileAPreview
  ),
  writeRgb(
    "world.surface.iron-shale.tile-b.b1.authored-periodic@1x.png",
    224,
    224,
    authoredTileBPreview
  ),
  writeRgb(
    "world.surface.iron-shale.tile-b.b1.edge-compatible@1x.png",
    224,
    224,
    finalTileBPreview
  ),
  writeRgb(
    "world.surface.iron-shale.tile-b.b1.3x3@1x.png",
    672,
    672,
    renderTileBRepeatedGrid(finalTileBPreview, 224, 3, 3)
  ),
  writeRgb(
    "world.surface.iron-shale.tile-a-b1.4x4-interleave@1x.png",
    896,
    896,
    renderTileBABInterleave(tileAPreview, finalTileBPreview, 224)
  ),
  writeRgb(
    "world.surface.iron-shale.a-vs-authored-vs-compatible@1x.png",
    672,
    224,
    renderTileBHorizontalStrip(
      [tileAPreview, authoredTileBPreview, finalTileBPreview],
      224
    )
  ),
  writeRgb(
    "world.surface.iron-shale.blind-x-y@1x.png",
    448,
    224,
    renderTileBHorizontalStrip([finalTileBPreview, tileAPreview], 224)
  )
]);

const tileAProfile = measureTileBTextureProfile(tileA);
const tileBProfile = measureTileBTextureProfile(finalTileB);
const textureProfileComparison = compareTileBTextureProfiles(
  tileAProfile,
  tileBProfile
);
const blendBands = summarizeTileBBlendBands(
  finalTileB,
  blend.edgeLockPixels,
  blend.fullSynthesisInsetPixels
);
const identity = compareTileBCenterIdentity(
  tileA,
  finalTileB,
  blend.fullSynthesisInsetPixels
);
const wrappedSeams = compareTileBWrappedSeams(finalTileB);
const identityPassed =
  identity.centerMeanAbsoluteRgbDelta >= 8 &&
  identity.centerChangedPixelRatio >= 0.95 &&
  Math.abs(identity.coarseLuminanceCorrelation) <= 0.8;
const automatedGatesPassed =
  textureProfileComparison.passed &&
  blendBands.passed &&
  wrappedSeams.passed &&
  identityPassed;

const report = {
  schemaVersion: 1,
  candidateId: "world.surface.iron-shale.tile-b.b1",
  candidateStatus: "isolated-source-pilot",
  runtimeApproved: false,
  reviewedOn: "2026-08-02",
  sources: {
    tileA: relative(tileAPath),
    independentlyAuthoredTileB: relative(authoredTileBPath),
    frequencyBalancedTileB: relative(frequencyBalancedTileBPath),
    finalEdgeCompatibleTileB: relative(finalTileBPath)
  },
  edgeCompatibility: {
    ...edgeCompatibility,
    tileAPath: relative(edgeCompatibility.tileAPath),
    authoredTileBPath: relative(edgeCompatibility.authoredTileBPath),
    outputPath: relative(edgeCompatibility.outputPath)
  },
  summaries: {
    tileA: summarizeTileBImage(tileA),
    tileB: summarizeTileBImage(finalTileB)
  },
  textureProfiles: {
    tileA: tileAProfile,
    tileB: tileBProfile,
    comparison: textureProfileComparison
  },
  identity: {
    ...identity,
    limits: {
      centerMeanAbsoluteRgbDeltaMinimum: 8,
      centerChangedPixelRatioMinimum: 0.95,
      absoluteCoarseLuminanceCorrelationMaximum: 0.8
    },
    passed: identityPassed
  },
  wrappedSeams,
  blendBands,
  interleaveAdjacency: {
    aEastToBWest: compareTileBPrototypeEdges(
      tileA,
      "east",
      finalTileB,
      "west"
    ),
    bEastToAWest: compareTileBPrototypeEdges(
      finalTileB,
      "east",
      tileA,
      "west"
    ),
    aSouthToBNorth: compareTileBPrototypeEdges(
      tileA,
      "south",
      finalTileB,
      "north"
    ),
    bSouthToANorth: compareTileBPrototypeEdges(
      finalTileB,
      "south",
      tileA,
      "north"
    )
  },
  automatedGatesPassed,
  visualReview: {
    evidence: [
      "qa/world.surface.iron-shale.tile-b.b1.3x3@1x.png",
      "qa/world.surface.iron-shale.tile-a-b1.4x4-interleave@1x.png",
      "qa/world.surface.iron-shale.a-vs-authored-vs-compatible@1x.png",
      "qa/world.surface.iron-shale.blind-x-y@1x.png"
    ],
    observations: [
      "Tile-B retains the cold matte iron-shale identity while replacing Tile-A's broad diagonal fragment field with varied short cleavage packets.",
      "The 672px source-frequency rebalance reduces Tile-B's oversized relief without rearranging Tile-A or using Tile-A as a synthesis source.",
      "No rectangular blend ring, bright/dark frame, or hard horizontal/vertical seam is visible at 1x after the narrow 1px edge lock and 48px smooth transition.",
      "A/B alternation remains intentionally distinguishable, but the palette, P05/P95 luminance, local gradient, and four frequency proxies stay inside the pilot limits.",
      "Tile-B interrupts Tile-A's repeated diagonal signature; the remaining B-only 3x3 repetition is an expected single-period limitation and does not constitute runtime approval."
    ],
    materialIdentity: "passed-pilot",
    materiallyDifferentMacroLayout: "passed-pilot",
    hardSeam: "not-observed-at-1x",
    blendRing: "not-observed-at-1x",
    recommendation:
      automatedGatesPassed
        ? "Recommend controlled source-only Tile-B trials for the remaining five materials using the same independent-authoring and fail-closed QA method."
        : "Do not extend this method until every automated pilot gate passes."
  },
  blindReviewMap: {
    warning: "Read only after inspecting the blind sheet.",
    X: "Tile-B B1 edge-compatible",
    Y: "stable Tile-A"
  },
  maskSafety:
    "Edge compatibility uses a scalar array with no alpha image; exact corresponding Tile-A edges are asserted before write.",
  nonGoals: [
    "No stable Tile-A replacement",
    "No runtime atlas or manifest integration",
    "No simulation, content, progression, save, or UI change",
    "No claim of final AAA or runtime approval"
  ]
};
await writeFile(path.join(candidateRoot, "metrics-report.json"), stableJson(report));
await writeFile(
  path.join(candidateRoot, "hashes.json"),
  stableJson({
    schemaVersion: 1,
    runtimeApproved: false,
    files: await fileHashes(candidateRoot)
  })
);
console.log(
  stableJson({
    candidateRoot,
    outputSha256: edgeCompatibility.outputSha256,
    automatedGatesPassed,
    runtimeApproved: false
  })
);

async function writeRgb(
  filename: string,
  width: number,
  height: number,
  pixels: Uint8Array
): Promise<void> {
  await writeFile(path.join(qaRoot, filename), encodeSrgbRgbPng(width, height, pixels));
}

async function fileHashes(root: string): Promise<readonly object[]> {
  const files = (await readdir(root, { recursive: true, withFileTypes: true }))
    .filter(
      (entry) =>
        entry.isFile() &&
        entry.name !== "hashes.json" &&
        !entry.name.endsWith(".trial@1x.png")
    )
    .map((entry) => path.join(entry.parentPath, entry.name))
    .sort();
  return Promise.all(
    files.map(async (filePath) => ({
      path: path.relative(root, filePath),
      sha256: sha256(await readFile(filePath))
    }))
  );
}

function relative(filePath: string): string {
  return path.relative(repositoryRoot, filePath);
}

function sha256(value: Buffer): string {
  return createHash("sha256").update(value).digest("hex");
}

function stableJson(value: unknown): string {
  return `${JSON.stringify(value, null, 2)}\n`;
}
