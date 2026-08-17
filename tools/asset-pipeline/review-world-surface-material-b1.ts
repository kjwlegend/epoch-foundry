import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { applyWorldSurfaceTileBEdgeCompatibility } from "./apply-world-surface-tile-b-edge-compatibility";
import {
  materialB1Config,
  materialB1Paths,
  type MaterialB1Id
} from "./world-surface-material-b1-config";
import {
  compareTileBCenterIdentity,
  summarizeTileBBlendBands
} from "./world-surface-tile-b-candidate-qa-identity";
import {
  compareTileBTextureProfiles,
  measureTileBTextureProfile
} from "./world-surface-tile-b-candidate-qa-frequency";
import { summarizeTileBEdgeFrequencyContinuity } from "./world-surface-tile-b-candidate-qa-edge-frequency";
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
  grayscaleRgb,
  measureWorldSurfaceRisk,
  tileBImageFromRgb
} from "./world-surface-tile-a-revision-qa";
import {
  compareTileBPrototypeEdges,
  downsampleTileBMasterFourToRgb,
  renderTileBABInterleave
} from "./world-surface-tile-b-prototype-qa";
import { readTileBImage } from "./world-surface-tile-b-process";

const materialId = parseMaterialId(process.argv[2]);
const config = materialB1Config(materialId);
const paths = materialB1Paths(config);
const qaRoot = path.join(config.candidateRoot, "qa");
const blend = {
  edgeLockPixels: 1,
  fullSynthesisInsetPixels: 48,
  frequencyCompensation: config.blendFrequencyCompensation
} as const;
await mkdir(qaRoot, { recursive: true });

const edgeCompatibility = await applyWorldSurfaceTileBEdgeCompatibility({
  tileAPath: config.tileAPath,
  authoredTileBPath: paths.frequencyBalancedMaster,
  outputPath: paths.finalMaster,
  blend
});
const [tileA, authoredTileB, finalTileB] = await Promise.all([
  readTileBImage(config.tileAPath),
  readTileBImage(paths.authoredMaster),
  readTileBImage(paths.finalMaster)
]);
const tileAPreview = downsampleTileBMasterFourToRgb(tileA);
const authoredPreview = downsampleTileBMasterFourToRgb(authoredTileB);
const finalPreview = downsampleTileBMasterFourToRgb(finalTileB);
const prefix = `world.surface.${materialId}`;
const blindTiles = config.blindOrder.map((entry) =>
  entry === "tile-a" ? tileAPreview : finalPreview
);
const tileBGrid = renderTileBRepeatedGrid(finalPreview, 224, 3, 3);
const interleave = renderTileBABInterleave(tileAPreview, finalPreview, 224);
const blindStrip = renderTileBHorizontalStrip(blindTiles, 224);

await Promise.all([
  writeRgb(`${prefix}.tile-a.reference@1x.png`, 224, 224, tileAPreview),
  writeRgb(`${prefix}.tile-b.b1.authored-periodic@1x.png`, 224, 224, authoredPreview),
  writeRgb(`${prefix}.tile-b.b1.edge-compatible@1x.png`, 224, 224, finalPreview),
  writeRgb(
    `${prefix}.tile-b.b1.3x3@1x.png`,
    672,
    672,
    tileBGrid
  ),
  writeRgb(
    `${prefix}.tile-b.b1.3x3-grayscale@1x.png`,
    672,
    672,
    grayscaleRgb(tileBGrid)
  ),
  writeRgb(
    `${prefix}.tile-a-b1.4x4-interleave@1x.png`,
    896,
    896,
    interleave
  ),
  writeRgb(
    `${prefix}.tile-a-b1.4x4-interleave-grayscale@1x.png`,
    896,
    896,
    grayscaleRgb(interleave)
  ),
  writeRgb(
    `${prefix}.a-vs-authored-vs-compatible@1x.png`,
    672,
    224,
    renderTileBHorizontalStrip([tileAPreview, authoredPreview, finalPreview], 224)
  ),
  writeRgb(
    `${prefix}.blind-x-y@1x.png`,
    448,
    224,
    blindStrip
  ),
  writeRgb(
    `${prefix}.blind-x-y-grayscale@1x.png`,
    448,
    224,
    grayscaleRgb(blindStrip)
  )
]);
const spectrumEvidence = await writeSpectrumEvidence(prefix);
const logicalRisk = measureWorldSurfaceRisk(
  tileBImageFromRgb(224, 224, finalPreview)
);
const neutralVisualSafety = {
  applicable: materialId === "neutral-loam",
  limits: {
    lumaSpreadMaximum: 0.05,
    orientationShareMaximum: 0.12,
    strongBrightLocalPeakFractionMaximum: 0.005,
    moderateBrightRidgeFractionMaximum: 0.03,
    quietAreaFractionMinimum: 0.75
  },
  passed:
    materialId !== "neutral-loam" ||
    (logicalRisk.luminance.p95MinusP05 <= 0.05 &&
      logicalRisk.orientation.dominantBinShare <= 0.12 &&
      logicalRisk.strongBrightLocalPeakFraction <= 0.005 &&
      logicalRisk.moderateBrightRidgeFraction <= 0.03 &&
      logicalRisk.quietAreaFraction >= 0.75)
};

const tileAProfile = measureTileBTextureProfile(tileA);
const tileBProfile = measureTileBTextureProfile(finalTileB);
const textureProfileComparison = compareTileBTextureProfiles(tileAProfile, tileBProfile);
const blendBands = summarizeTileBBlendBands(
  finalTileB,
  blend.edgeLockPixels,
  blend.fullSynthesisInsetPixels
);
const edgeDistanceFrequencyContinuity = summarizeTileBEdgeFrequencyContinuity(
  tileA,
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
const exactEdgesPassed = Object.values(
  edgeCompatibility.metrics.matchingSourceEdges
).every(({ mismatchChannels, maximumAbsoluteDelta }) =>
  mismatchChannels === 0 && maximumAbsoluteDelta === 0
);
const identityPassed =
  identity.centerMeanAbsoluteRgbDelta >= config.identityCenterDeltaMinimum &&
  identity.centerChangedPixelRatio >= 0.95 &&
  Math.abs(identity.coarseLuminanceCorrelation) <= 0.8;
const automatedGatesPassed =
  textureProfileComparison.passed &&
  blendBands.passed &&
  edgeDistanceFrequencyContinuity.passed &&
  neutralVisualSafety.passed &&
  wrappedSeams.passed &&
  exactEdgesPassed &&
  identityPassed;

const report = {
  schemaVersion: 1,
  candidateId: config.candidateId,
  candidateStatus: "isolated-source-candidate",
  runtimeApproved: false,
  reviewedOn: "2026-08-02",
  sources: {
    tileA: relative(config.tileAPath),
    independentlyAuthoredTileB: relative(paths.authoredMaster),
    frequencyBalancedTileB: relative(paths.frequencyBalancedMaster),
    finalEdgeCompatibleTileB: relative(paths.finalMaster)
  },
  edgeCompatibility: {
    ...edgeCompatibility,
    tileAPath: relative(edgeCompatibility.tileAPath),
    authoredTileBPath: relative(edgeCompatibility.authoredTileBPath),
    outputPath: relative(edgeCompatibility.outputPath),
    exactOnePixelEdgesPassed: exactEdgesPassed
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
      centerMeanAbsoluteRgbDeltaMinimum: config.identityCenterDeltaMinimum,
      centerChangedPixelRatioMinimum: 0.95,
      absoluteCoarseLuminanceCorrelationMaximum: 0.8
    },
    passed: identityPassed
  },
  wrappedSeams,
  blendBands,
  edgeDistanceFrequencyContinuity,
  spectrumEvidence,
  logicalRisk,
  neutralVisualSafety,
  interleaveAdjacency: {
    aEastToBWest: compareTileBPrototypeEdges(tileA, "east", finalTileB, "west"),
    bEastToAWest: compareTileBPrototypeEdges(finalTileB, "east", tileA, "west"),
    aSouthToBNorth: compareTileBPrototypeEdges(tileA, "south", finalTileB, "north"),
    bSouthToANorth: compareTileBPrototypeEdges(finalTileB, "south", tileA, "north")
  },
  automatedGatesPassed,
  authorVisualReview: {
    status: automatedGatesPassed
      ? "conditional-pass-isolated-source-only"
      : "rejected-automated-gate-failed",
    report: "AUTHOR-QA.md",
    intendedReads: config.visualIntent,
    evidence: [
      `qa/${prefix}.tile-b.b1.3x3@1x.png`,
      `qa/${prefix}.tile-b.b1.3x3-grayscale@1x.png`,
      `qa/${prefix}.tile-a-b1.4x4-interleave@1x.png`,
      `qa/${prefix}.tile-a-b1.4x4-interleave-grayscale@1x.png`,
      `qa/${prefix}.a-vs-authored-vs-compatible@1x.png`,
      `qa/${prefix}.blind-x-y@1x.png`,
      `qa/${prefix}.tile-a-vs-b1.spectrum.png`
    ]
  },
  blindReviewMap: {
    warning: "Read only after inspecting the blind sheet.",
    X: config.blindOrder[0] === "tile-a" ? "stable Tile-A" : "Tile-B B1 edge-compatible",
    Y: config.blindOrder[1] === "tile-a" ? "stable Tile-A" : "Tile-B B1 edge-compatible"
  },
  maskSafety: "Scalar-array edge compatibility; no alpha mask; corresponding Tile-A edge bytes asserted before write.",
  nonGoals: [
    "No stable Tile-A replacement",
    "No runtime atlas or manifest integration",
    "No simulation, content, progression, save, or UI change",
    "No claim of final AAA or runtime approval"
  ]
};
await writeFile(path.join(config.candidateRoot, "metrics-report.json"), stableJson(report));
await writeHashes();
console.log(stableJson({
  candidateRoot: config.candidateRoot,
  outputSha256: edgeCompatibility.outputSha256,
  automatedGatesPassed,
  authorVisualReview: automatedGatesPassed
    ? "conditional-pass-isolated-source-only"
    : "rejected-automated-gate-failed",
  runtimeApproved: false
}));

async function writeRgb(
  filename: string,
  width: number,
  height: number,
  pixels: Uint8Array
): Promise<void> {
  await writeFile(path.join(qaRoot, filename), encodeSrgbRgbPng(width, height, pixels));
}

async function writeSpectrumEvidence(prefix: string): Promise<object> {
  const tileASpectrum = path.join(qaRoot, `${prefix}.tile-a.reference.spectrum.png`);
  const tileBSpectrum = path.join(
    qaRoot,
    `${prefix}.tile-b.b1.edge-compatible.spectrum.png`
  );
  const comparison = path.join(qaRoot, `${prefix}.tile-a-vs-b1.spectrum.png`);
  const commands = [
    spectrumCommand(config.tileAPath, tileASpectrum),
    spectrumCommand(paths.finalMaster, tileBSpectrum)
  ] as const;
  await run(commands[0][0] ?? "gmic", commands[0].slice(1));
  await run(commands[1][0] ?? "gmic", commands[1].slice(1));
  const comparisonCommand = [
    "magick",
    tileASpectrum,
    tileBSpectrum,
    "+append",
    "-strip",
    "-colorspace",
    "sRGB",
    "-type",
    "TrueColor",
    "-depth",
    "8",
    comparison
  ];
  await run(comparisonCommand[0] ?? "magick", comparisonCommand.slice(1));
  return {
    method: "G'MIC luminance FFT magnitude, log normalized and centered",
    size: [256, 256],
    commands: [...commands, comparisonCommand].map((command) =>
      command.map((entry) => (path.isAbsolute(entry) ? relative(entry) : entry))
    ),
    files: [
      relative(tileASpectrum),
      relative(tileBSpectrum),
      relative(comparison)
    ]
  };
}

function spectrumCommand(input: string, output: string): readonly string[] {
  return [
    "gmic",
    input,
    "resize",
    "256,256,1,3,5",
    "luminance",
    "+fft",
    "append[-2,-1]",
    "c",
    "norm[-1]",
    "log[-1]",
    "shift[-1]",
    "50%,50%,0,0,2",
    "normalize[-1]",
    "0,255",
    "output[-1]",
    output
  ];
}

async function run(executable: string, argumentsValue: readonly string[]): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const child = spawn(executable, argumentsValue, {
      env: {
        ...process.env,
        HOME: path.resolve(".tmp/world-surface-material-b1-tool-home"),
        OMP_NUM_THREADS: "1",
        GMIC_THREADS: "1",
        LC_ALL: "C"
      },
      stdio: ["ignore", "ignore", "pipe"]
    });
    const errorChunks: Buffer[] = [];
    child.stderr.on("data", (chunk: Buffer) => errorChunks.push(chunk));
    child.on("error", reject);
    child.on("close", (code) =>
      code === 0
        ? resolve()
        : reject(
            new Error(`${executable} exited ${code}: ${Buffer.concat(errorChunks)}`)
          )
    );
  });
}

async function writeHashes(): Promise<void> {
  const files = (await readdir(config.candidateRoot, { recursive: true, withFileTypes: true }))
    .filter((entry) => entry.isFile() && entry.name !== "hashes.json")
    .map((entry) => path.join(entry.parentPath, entry.name))
    .sort();
  const entries = await Promise.all(files.map(async (filePath) => ({
    path: path.relative(config.candidateRoot, filePath),
    sha256: sha256(await readFile(filePath))
  })));
  await writeFile(
    path.join(config.candidateRoot, "hashes.json"),
    stableJson({ schemaVersion: 1, runtimeApproved: false, files: entries })
  );
}

function parseMaterialId(value: string | undefined): MaterialB1Id {
  if (
    value !== "neutral-loam" &&
    value !== "copper-clay" &&
    value !== "coal-silt"
  ) {
    throw new Error("Expected material id neutral-loam, copper-clay, or coal-silt");
  }
  return value;
}

function relative(filePath: string): string {
  return path.relative(process.cwd(), filePath);
}

function sha256(value: Buffer): string {
  return createHash("sha256").update(value).digest("hex");
}

function stableJson(value: unknown): string {
  return `${JSON.stringify(value, null, 2)}\n`;
}
