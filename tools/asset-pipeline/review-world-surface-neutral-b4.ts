import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  neutralB4Config,
  neutralB4Paths
} from "./world-surface-neutral-b4-config";
import {
  neutralB4PngIsOpaqueRgb,
  writeNeutralB4Hashes,
  writeNeutralB4Rgb,
  writeNeutralB4Spectrum
} from "./world-surface-neutral-b4-evidence";
import {
  measureNeutralB4Stationarity,
  renderNeutralB4EdgeEnergy,
  renderNeutralB4LowFrequencyDiagnostic
} from "./world-surface-neutral-b4-qa";
import { renderTileBRepeatedGrid } from "./world-surface-tile-b-candidate-qa-render";
import {
  compareTileBWrappedSeams,
  summarizeTileBImage
} from "./world-surface-tile-b-candidate-qa-seam";
import {
  compareTileBOppositeEdges,
  downsampleTileBMasterFourToRgb
} from "./world-surface-tile-b-prototype-qa";
import { readTileBImage } from "./world-surface-tile-b-process";
import {
  grayscaleRgb,
  measureWorldSurfaceRisk,
  tileBImageFromRgb
} from "./world-surface-tile-a-revision-qa";
import { measureTileASubperiodAutocorrelation } from "./world-surface-tile-a-r4-qa";
import { measureTileB2EdgeDistanceContinuity } from "./world-surface-tile-b2-edge-distance-qa";

await Promise.all([
  mkdir(neutralB4Paths.qaRoot, { recursive: true }),
  mkdir(neutralB4Paths.toolHome, { recursive: true })
]);

const [authored, final] = await Promise.all([
  readTileBImage(neutralB4Paths.authoredMaster),
  readTileBImage(neutralB4Paths.finalMaster)
]);
const logicalRgb = downsampleTileBMasterFourToRgb(final);
const logicalImage = tileBImageFromRgb(224, 224, logicalRgb);
const bOnly = renderTileBRepeatedGrid(logicalRgb, 224, 3, 3);
const lowFrequencyTile = renderNeutralB4LowFrequencyDiagnostic(logicalImage);
const lowFrequencyGrid = renderTileBRepeatedGrid(
  lowFrequencyTile,
  224,
  3,
  3
);
const prefix = "world.surface.neutral-loam.tile-b.b4";

await Promise.all([
  writeNeutralB4Rgb(`${prefix}@1x.png`, 224, 224, logicalRgb),
  writeNeutralB4Rgb(`${prefix}.3x3@1x.png`, 672, 672, bOnly),
  writeNeutralB4Rgb(`${prefix}.3x3-grayscale@1x.png`, 672, 672, grayscaleRgb(bOnly)),
  writeNeutralB4Rgb(
    `${prefix}.low-frequency-diagnostic.3x3@1x.png`,
    672,
    672,
    lowFrequencyGrid
  ),
  writeNeutralB4Rgb(
    `${prefix}.edge-energy@4x.png`,
    final.width,
    final.height,
    renderNeutralB4EdgeEnergy(final)
  )
]);

const spectrumPath = path.join(neutralB4Paths.qaRoot, `${prefix}.spectrum.png`);
const fftEvidence = await writeNeutralB4Spectrum(
  neutralB4Paths.finalMaster,
  spectrumPath
);

const exactOppositeEdges = compareTileBOppositeEdges(final) as Readonly<
  Record<
    string,
    {
      readonly mismatchChannels: number;
      readonly maximumAbsoluteDelta: number;
    }
  >
>;
const exactOppositeEdgesPassed = Object.values(exactOppositeEdges).every(
  (metric) => metric.mismatchChannels === 0 && metric.maximumAbsoluteDelta === 0
);
const edgeDistanceContinuity = measureTileB2EdgeDistanceContinuity(final);
const wrappedSeams = compareTileBWrappedSeams(final);
const subperiodAutocorrelation = measureTileASubperiodAutocorrelation(final);
const stationarity = measureNeutralB4Stationarity(logicalImage);
const logicalRisk = measureWorldSurfaceRisk(logicalImage);
const neutralVisualSafety = {
  limits: {
    luminanceP95MinusP05Maximum: 0.055,
    orientationDominantBinShareMaximum: 0.12,
    strongBrightLocalPeakFractionMaximum: 0.005,
    moderateBrightRidgeFractionMaximum: 0.03
  },
  passed:
    logicalRisk.luminance.p95MinusP05 <= 0.055 &&
    logicalRisk.orientation.dominantBinShare <= 0.12 &&
    logicalRisk.strongBrightLocalPeakFraction <= 0.005 &&
    logicalRisk.moderateBrightRidgeFraction <= 0.03
};
const automatedGatesPassed =
  exactOppositeEdgesPassed &&
  edgeDistanceContinuity.passed &&
  wrappedSeams.passed &&
  subperiodAutocorrelation.passed &&
  stationarity.passed &&
  neutralVisualSafety.passed;

await writeFile(
  path.join(neutralB4Config.candidateRoot, "edge-distance-report.json"),
  stableJson({
    schemaVersion: 1,
    candidateId: neutralB4Config.candidateId,
    reference: "Tile-B B4 authored center only",
    tileAEdgeBorrowingUsed: false,
    baselineNormalizationUsed: false,
    ...edgeDistanceContinuity,
    runtimeApproved: false,
    promotionApproved: false
  })
);

const report = {
  schemaVersion: 1,
  candidateId: neutralB4Config.candidateId,
  candidateStatus: "isolated-source-only-author-candidate",
  decision: automatedGatesPassed
    ? "READY_FOR_INDEPENDENT_VISUAL_REVIEW"
    : "FAIL_AUTOMATED_AUTHOR_GATE",
  decisionScope: "source-only-author-screen",
  sourceOnlyPassed: false,
  independentReviewCompleted: false,
  runtimeApproved: false,
  promotionApproved: false,
  aaaApproved: false,
  imageContract: {
    width: final.width,
    height: final.height,
    logicalSize: [224, 224],
    bitDepth: final.sourceDepth,
    colorSpace: final.colorSpace,
    channels: final.sourceChannels,
    opaqueRgbWithSrgbChunk: await neutralB4PngIsOpaqueRgb(neutralB4Paths.finalMaster)
  },
  sourceBoundaries: {
    tileASpatialPixelsUsed: false,
    tileAEdgeBorrowingUsed: false,
    baselineNormalizationUsed: false,
    inheritedB2SpatialPixelsUsed: false,
    inheritedB2GlobalRgbMeanOnly: true,
    fullTileBroadFieldIncluded: false,
    minimumLogicalFourierFrequencyCyclesPerTile: 18,
    maximumLogicalFourierWavelengthPixels: 12.444444
  },
  summaries: {
    authored: summarizeTileBImage(authored),
    final: summarizeTileBImage(final),
    logical: summarizeTileBImage(logicalImage)
  },
  exactOppositeEdges: {
    metrics: exactOppositeEdges,
    passed: exactOppositeEdgesPassed
  },
  wrappedSeams,
  edgeDistanceContinuity,
  subperiodAutocorrelation,
  stationarity,
  logicalRisk,
  neutralVisualSafety,
  fftEvidence: {
    ...fftEvidence,
    authorGate: "visual inspection for diffuse non-axial energy and empty low-frequency core"
  },
  automatedGatesPassed,
  requiredVisualOrder: [
    `qa/${prefix}.3x3@1x.png`,
    `qa/${prefix}.3x3-grayscale@1x.png`,
    `qa/${prefix}.low-frequency-diagnostic.3x3@1x.png`,
    `qa/${prefix}.spectrum.png`,
    `qa/${prefix}.edge-energy@4x.png`
  ],
  nonGoals: [
    "No A/B interleave or Tile-A comparison in this author package",
    "No stable-slot promotion, atlas, manifest, generated runtime asset, or Web change",
    "No runtime or AAA approval"
  ]
};
await writeFile(
  path.join(neutralB4Config.candidateRoot, "metrics-report.json"),
  stableJson(report)
);
await writeNeutralB4Hashes();

console.log(
  stableJson({
    candidateRoot: relative(neutralB4Config.candidateRoot),
    finalSha256: sha256(await readFile(neutralB4Paths.finalMaster)),
    automatedGatesPassed,
    reviewStatus: report.decision,
    runtimeApproved: false,
    promotionApproved: false
  })
);

function relative(filePath: string): string {
  return path.relative(process.cwd(), filePath);
}

function sha256(value: Uint8Array): string {
  return createHash("sha256").update(value).digest("hex");
}

function stableJson(value: unknown): string {
  return `${JSON.stringify(value, null, 2)}\n`;
}
