import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { lockWorldSurfaceTileBOppositeEdges } from "./lock-world-surface-tile-b-opposite-edges";
import {
  neutralB2Config,
  neutralB2Paths
} from "./world-surface-neutral-b2-config";
import { compareTileBCenterIdentity } from "./world-surface-tile-b-candidate-qa-identity";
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
import {
  measureTileASubperiodAutocorrelation
} from "./world-surface-tile-a-r4-qa";
import {
  grayscaleRgb,
  measureWorldSurfaceRisk,
  tileBImageFromRgb
} from "./world-surface-tile-a-revision-qa";
import { measureTileB2EdgeDistanceContinuity } from "./world-surface-tile-b2-edge-distance-qa";
import { encodeSrgbRgbPng } from "./world-surface-tile-b-png";
import {
  compareTileBPrototypeEdges,
  downsampleTileBMasterFourToRgb,
  renderTileBABInterleave
} from "./world-surface-tile-b-prototype-qa";
import { readTileBImage } from "./world-surface-tile-b-process";
import type { TileBImageData } from "./world-surface-tile-b-types";

await mkdir(neutralB2Paths.qaRoot, { recursive: true });
const edgeCompatibility = await lockWorldSurfaceTileBOppositeEdges({
  authoredTileBPath: neutralB2Paths.chromaMatchedMaster,
  outputPath: neutralB2Paths.finalMaster
});
const [tileA, authoredTileB, finalTileB] = await Promise.all([
  readTileBImage(neutralB2Config.tileAPath),
  readTileBImage(neutralB2Paths.chromaMatchedMaster),
  readTileBImage(neutralB2Paths.finalMaster)
]);
const tileAPreview = downsampleTileBMasterFourToRgb(tileA);
const authoredPreview = downsampleTileBMasterFourToRgb(authoredTileB);
const tileBPreview = downsampleTileBMasterFourToRgb(finalTileB);
const bOnly = renderTileBRepeatedGrid(tileBPreview, 224, 3, 3);
const interleave = renderTileBABInterleave(tileAPreview, tileBPreview, 224);
const blindTiles = neutralB2Config.blindOrder.map((entry) =>
  entry === "tile-a" ? tileAPreview : tileBPreview
);
const blind = renderTileBHorizontalStrip(blindTiles, 224);
const prefix = "world.surface.neutral-loam";

await Promise.all([
  writeRgb(`${prefix}.tile-a.reference@1x.png`, 224, 224, tileAPreview),
  writeRgb(`${prefix}.tile-b.b2.authored@1x.png`, 224, 224, authoredPreview),
  writeRgb(`${prefix}.tile-b.b2.exact-opposite-edges@1x.png`, 224, 224, tileBPreview),
  writeRgb(`${prefix}.tile-b.b2.3x3@1x.png`, 672, 672, bOnly),
  writeRgb(
    `${prefix}.tile-b.b2.3x3-grayscale@1x.png`,
    672,
    672,
    grayscaleRgb(bOnly)
  ),
  writeRgb(`${prefix}.tile-a-b2.4x4-interleave@1x.png`, 896, 896, interleave),
  writeRgb(
    `${prefix}.tile-a-b2.4x4-interleave-grayscale@1x.png`,
    896,
    896,
    grayscaleRgb(interleave)
  ),
  writeRgb(`${prefix}.blind-x-y@1x.png`, 448, 224, blind),
  writeRgb(
    `${prefix}.blind-x-y-grayscale@1x.png`,
    448,
    224,
    grayscaleRgb(blind)
  ),
  writeRgb(
    `${prefix}.a-vs-authored-vs-exact-edge@1x.png`,
    672,
    224,
    renderTileBHorizontalStrip(
      [tileAPreview, authoredPreview, tileBPreview],
      224
    )
  ),
  writeRgb(
    `${prefix}.tile-b.b2.edge-distance-energy.png`,
    finalTileB.width,
    finalTileB.height,
    renderEdgeDistanceEnergy(finalTileB)
  )
]);

const spectrumEvidence = await writeSpectrumEvidence();
const textureProfiles = {
  tileA: measureTileBTextureProfile(tileA),
  tileB: measureTileBTextureProfile(finalTileB)
};
const textureProfileComparison = compareTileBTextureProfiles(
  textureProfiles.tileA,
  textureProfiles.tileB
);
const edgeDistanceContinuity = measureTileB2EdgeDistanceContinuity(finalTileB);
await writeFile(
  path.join(neutralB2Config.candidateRoot, "edge-distance-report.json"),
  stableJson({
    schemaVersion: 1,
    candidateId: neutralB2Config.candidateId,
    baselineNormalizationUsed: false,
    reference: "Tile-B B2 authored center only",
    ...edgeDistanceContinuity,
    runtimeApproved: false
  })
);

const identity = compareTileBCenterIdentity(tileA, finalTileB, 9);
const identityPassed =
  identity.centerMeanAbsoluteRgbDelta >= 6.5 &&
  identity.centerChangedPixelRatio >= 0.95 &&
  Math.abs(identity.coarseLuminanceCorrelation) <= 0.35;
const wrappedSeams = compareTileBWrappedSeams(finalTileB);
const oppositeEdges = edgeCompatibility.exactOppositeEdges as Readonly<
  Record<string, { readonly mismatchChannels: number; readonly maximumAbsoluteDelta: number }>
>;
const exactOppositeEdgesPassed = Object.values(oppositeEdges).every(
  ({ mismatchChannels, maximumAbsoluteDelta }) =>
    mismatchChannels === 0 && maximumAbsoluteDelta === 0
);
const subperiodAutocorrelation = measureTileASubperiodAutocorrelation(finalTileB);
const logicalTileA = tileBImageFromRgb(224, 224, tileAPreview);
const logicalTileB = tileBImageFromRgb(224, 224, tileBPreview);
const logicalSummary = {
  tileA: summarizeTileBImage(logicalTileA),
  tileB: summarizeTileBImage(logicalTileB)
};
const logicalRisk = measureWorldSurfaceRisk(logicalTileB);
const logicalParity = {
  luminanceStandardDeviationRatioBToA: ratio(
    logicalSummary.tileB.luminanceStandardDeviation,
    logicalSummary.tileA.luminanceStandardDeviation
  ),
  localGradientMeanRatioBToA: ratio(
    logicalRisk.localGradient.mean,
    measureWorldSurfaceRisk(logicalTileA).localGradient.mean
  ),
  limits: {
    luminanceStandardDeviationRatioBToA: [0.9, 1.1],
    localGradientMeanRatioBToA: [0.85, 1.15]
  }
};
const logicalParityPassed =
  between(logicalParity.luminanceStandardDeviationRatioBToA, 0.9, 1.1) &&
  between(logicalParity.localGradientMeanRatioBToA, 0.85, 1.15);
const neutralVisualSafety = {
  limits: {
    lumaSpreadMaximum: 0.05,
    orientationShareMaximum: 0.12,
    strongBrightLocalPeakFractionMaximum: 0.005,
    moderateBrightRidgeFractionMaximum: 0.03,
    quietAreaFractionMinimum: 0.75
  },
  passed:
    logicalRisk.luminance.p95MinusP05 <= 0.05 &&
    logicalRisk.orientation.dominantBinShare <= 0.12 &&
    logicalRisk.strongBrightLocalPeakFraction <= 0.005 &&
    logicalRisk.moderateBrightRidgeFraction <= 0.03 &&
    logicalRisk.quietAreaFraction >= 0.75
};
const automatedGatesPassed =
  textureProfileComparison.passed &&
  edgeDistanceContinuity.passed &&
  wrappedSeams.passed &&
  exactOppositeEdgesPassed &&
  subperiodAutocorrelation.passed &&
  identityPassed &&
  logicalParityPassed &&
  neutralVisualSafety.passed;
const authorPassed = neutralB2Config.authorDecision === "pass";
const candidateDecision = automatedGatesPassed && authorPassed ? "PASS" : "FAIL";

const report = {
  schemaVersion: 1,
  candidateId: neutralB2Config.candidateId,
  candidateStatus: "isolated-source-candidate",
  reviewedOn: "2026-08-02",
  decision: candidateDecision,
  runtimeApproved: false,
  promotionApproved: false,
  promotionProhibitedByTaskScope: true,
  imagegen: {
    builtInCallCount: 1,
    referenceImagesUsed: 0,
    prompt: "generation-prompt.md",
    provenance: "provenance.md"
  },
  sources: {
    tileA: relative(neutralB2Config.tileAPath),
    independentlyAuthoredTileB: relative(neutralB2Paths.chromaMatchedMaster),
    finalExactOppositeEdgeTileB: relative(neutralB2Paths.finalMaster)
  },
  imageContract: {
    width: finalTileB.width,
    height: finalTileB.height,
    colorSpace: finalTileB.colorSpace,
    bitDepth: finalTileB.sourceDepth,
    channels: finalTileB.sourceChannels,
    opaque: await pngIsOpaqueRgb(neutralB2Paths.finalMaster)
  },
  summaries: {
    tileA: summarizeTileBImage(tileA),
    tileB: summarizeTileBImage(finalTileB),
    logical: logicalSummary
  },
  textureProfiles: {
    ...textureProfiles,
    comparison: textureProfileComparison
  },
  logicalParity: { ...logicalParity, passed: logicalParityPassed },
  identity: {
    ...identity,
    limits: {
      centerMeanAbsoluteRgbDeltaMinimum: 6.5,
      centerChangedPixelRatioMinimum: 0.95,
      absoluteCoarseLuminanceCorrelationMaximum: 0.35
    },
    passed: identityPassed
  },
  edgeCompatibility: {
    lockedOuterPixels: edgeCompatibility.lockedOuterPixels,
    exactOppositeEdges: oppositeEdges,
    exactOppositeEdgesPassed,
    baselineNormalizationUsed: false,
    tileAEdgeBorrowingUsed: false
  },
  edgeDistanceContinuity,
  wrappedSeams,
  subperiodAutocorrelation,
  logicalRisk,
  neutralVisualSafety,
  spectrumEvidence,
  interleaveAdjacency: {
    aEastToBWest: compareTileBPrototypeEdges(tileA, "east", finalTileB, "west"),
    bEastToAWest: compareTileBPrototypeEdges(finalTileB, "east", tileA, "west"),
    aSouthToBNorth: compareTileBPrototypeEdges(tileA, "south", finalTileB, "north"),
    bSouthToANorth: compareTileBPrototypeEdges(finalTileB, "south", tileA, "north")
  },
  automatedGatesPassed,
  authorVisualReview: {
    decision: neutralB2Config.authorDecision.toUpperCase(),
    report: "AUTHOR-QA.md",
    failClosed: true,
    reasons: [
      "B-only 3x3 has no whole-cycle diagonal or cloud landmark.",
      "A/B 4x4 does not expose a coarse roughness checker assignment.",
      "The one-pixel exact-opposite-edge lock leaves no low-detail rectangular ring in colour, grayscale, or edge-energy evidence."
    ]
  },
  blindReviewMap: {
    warning: "Read only after inspecting both blind sheets.",
    X: "Tile-B B2",
    Y: "accepted Tile-A"
  },
  evidence: [
    `qa/${prefix}.tile-b.b2.3x3@1x.png`,
    `qa/${prefix}.tile-b.b2.3x3-grayscale@1x.png`,
    `qa/${prefix}.tile-a-b2.4x4-interleave@1x.png`,
    `qa/${prefix}.tile-a-b2.4x4-interleave-grayscale@1x.png`,
    `qa/${prefix}.blind-x-y@1x.png`,
    `qa/${prefix}.blind-x-y-grayscale@1x.png`,
    `qa/${prefix}.tile-a-vs-b2.spectrum.png`,
    `qa/${prefix}.tile-b.b2.edge-distance-energy.png`,
    "edge-distance-report.json"
  ],
  nonGoals: [
    "No promotion, atlas, manifest, runtime, documentation-index, or task-state change",
    "No stable Tile-A or B1 file replacement",
    "No claim of runtime approval"
  ]
};
await writeFile(
  path.join(neutralB2Config.candidateRoot, "metrics-report.json"),
  stableJson(report)
);
await writeHashes();
console.log(
  stableJson({
    candidateRoot: relative(neutralB2Config.candidateRoot),
    finalSha256: edgeCompatibility.outputSha256,
    automatedGatesPassed,
    authorDecision: neutralB2Config.authorDecision,
    candidateDecision,
    runtimeApproved: false,
    promotionApproved: false
  })
);

async function writeRgb(
  filename: string,
  width: number,
  height: number,
  pixels: Uint8Array
): Promise<void> {
  await writeFile(
    path.join(neutralB2Paths.qaRoot, filename),
    encodeSrgbRgbPng(width, height, pixels)
  );
}

function renderEdgeDistanceEnergy(image: TileBImageData): Uint8Array {
  const luminance = new Float64Array(image.width * image.height);
  for (let pixel = 0; pixel < luminance.length; pixel += 1) {
    const offset = pixel * 4;
    luminance[pixel] =
      (image.rgba[offset] ?? 0) * 0.2126 +
      (image.rgba[offset + 1] ?? 0) * 0.7152 +
      (image.rgba[offset + 2] ?? 0) * 0.0722;
  }
  const output = new Uint8Array(image.width * image.height * 3);
  for (let y = 0; y < image.height; y += 1) {
    for (let x = 0; x < image.width; x += 1) {
      const center = luminance[y * image.width + x] ?? 0;
      const dx =
        (luminance[y * image.width + ((x + 1) % image.width)] ?? 0) - center;
      const dy =
        (luminance[((y + 1) % image.height) * image.width + x] ?? 0) - center;
      const energy = Math.min(255, Math.round(Math.hypot(dx, dy) * 10));
      const offset = (y * image.width + x) * 3;
      output[offset] = energy;
      output[offset + 1] = energy;
      output[offset + 2] = energy;
    }
  }
  return output;
}

async function writeSpectrumEvidence(): Promise<object> {
  const tileASpectrum = path.join(
    neutralB2Paths.qaRoot,
    `${prefix}.tile-a.reference.spectrum.png`
  );
  const tileBSpectrum = path.join(
    neutralB2Paths.qaRoot,
    `${prefix}.tile-b.b2.exact-opposite-edges.spectrum.png`
  );
  const comparison = path.join(
    neutralB2Paths.qaRoot,
    `${prefix}.tile-a-vs-b2.spectrum.png`
  );
  const commands = [
    spectrumCommand(neutralB2Config.tileAPath, tileASpectrum),
    spectrumCommand(neutralB2Paths.finalMaster, tileBSpectrum)
  ] as const;
  await run(commands[0]);
  await run(commands[1]);
  const append = [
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
  await run(append);
  return {
    method: "G'MIC luminance FFT magnitude, log normalized and centered",
    size: [256, 256],
    commands: [...commands, append].map((command) =>
      command.map((value) => (path.isAbsolute(value) ? relative(value) : value))
    ),
    files: [relative(tileASpectrum), relative(tileBSpectrum), relative(comparison)]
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

async function run(command: readonly string[]): Promise<void> {
  const executable = command[0];
  if (!executable) throw new Error("Missing executable");
  await new Promise<void>((resolve, reject) => {
    const child = spawn(executable, command.slice(1), {
      env: {
        ...process.env,
        HOME: neutralB2Paths.toolHome,
        OMP_NUM_THREADS: "1",
        GMIC_THREADS: "1",
        LC_ALL: "C"
      },
      stdio: ["ignore", "ignore", "pipe"]
    });
    const errors: Buffer[] = [];
    child.stderr.on("data", (chunk: Buffer) => errors.push(chunk));
    child.on("error", reject);
    child.on("close", (code) =>
      code === 0
        ? resolve()
        : reject(new Error(`${executable} exited ${code}: ${Buffer.concat(errors)}`))
    );
  });
}

async function pngIsOpaqueRgb(filePath: string): Promise<boolean> {
  const png = await readFile(filePath);
  return (
    png[24] === 8 &&
    png[25] === 2 &&
    png.toString("latin1").includes("sRGB") &&
    !png.toString("latin1").includes("tRNS")
  );
}

async function writeHashes(): Promise<void> {
  const files = (
    await readdir(neutralB2Config.candidateRoot, {
      recursive: true,
      withFileTypes: true
    })
  )
    .filter((entry) => entry.isFile() && entry.name !== "hashes.json")
    .map((entry) => path.join(entry.parentPath, entry.name))
    .sort();
  const entries = await Promise.all(
    files.map(async (filePath) => ({
      path: path.relative(neutralB2Config.candidateRoot, filePath),
      sha256: sha256(await readFile(filePath))
    }))
  );
  await writeFile(
    path.join(neutralB2Config.candidateRoot, "hashes.json"),
    stableJson({ schemaVersion: 1, runtimeApproved: false, files: entries })
  );
}

function ratio(numerator: number, denominator: number): number {
  return Number((denominator === 0 ? 0 : numerator / denominator).toFixed(6));
}

function between(value: number, minimum: number, maximum: number): boolean {
  return value >= minimum && value <= maximum;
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
