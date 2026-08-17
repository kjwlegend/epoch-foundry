import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  FOREST_R5_SETTINGS,
  authorForestR5
} from "./world-surface-forest-r5-authoring";
import {
  renderWrappedEdgeDiagnostic,
  writeSpectrumEvidence
} from "./world-surface-forest-r5-evidence";
import {
  grayscaleRgb,
  measureWorldSurfaceRisk,
  tileBImageFromRgb
} from "./world-surface-tile-a-revision-qa";
import {
  measureTileAEdgeDistanceContinuity,
  measureTileASubperiodAutocorrelation
} from "./world-surface-tile-a-r4-qa";
import { measureTileBTextureProfile } from "./world-surface-tile-b-candidate-qa-frequency";
import {
  renderTileBHorizontalStrip,
  renderTileBRepeatedGrid
} from "./world-surface-tile-b-candidate-qa-render";
import { compareTileBWrappedSeams } from "./world-surface-tile-b-candidate-qa-seam";
import { encodeSrgbRgbPng } from "./world-surface-tile-b-png";
import { downsampleTileBMasterFourToRgb } from "./world-surface-tile-b-prototype-qa";
import {
  readTileBImage,
  readTileBToolVersions
} from "./world-surface-tile-b-process";
import {
  createForestR5MetricsReport,
  forestR5Json,
  forestR5Sha256,
  writeForestR5HashManifest
} from "./world-surface-forest-r5-report";

const repositoryRoot = process.cwd();
const candidateRoot = path.resolve(
  "assets/source/sprites/world/world-surface-v1/materials/qa-source/r5-candidates/forest-rootmat"
);
const qaRoot = path.join(candidateRoot, "qa");
const sourceR4Path = path.resolve(
  "assets/source/sprites/world/world-surface-v1/materials/qa-source/revision-4-candidates/forest-rootmat/masters/world.surface.forest-rootmat.tile-a.revision-4.master.png"
);
const synthesizedPath = path.join(
  candidateRoot,
  "source/world.surface.forest-rootmat.tile-a.revision-5.same-family-microquilt.png"
);
const masterPath = path.join(
  candidateRoot,
  "masters/world.surface.forest-rootmat.tile-a.revision-5.master.png"
);
const toolHome = path.resolve(".tmp/world-surface-forest-r5-tool-home");

await mkdir(qaRoot, { recursive: true });
const authoring = await authorForestR5({
  sourceR4Path,
  synthesizedPath,
  masterPath,
  toolHome
});
const [r4, candidate, r4Bytes, candidateBytes, synthesizedBytes, toolVersions] =
  await Promise.all([
    readTileBImage(sourceR4Path),
    readTileBImage(masterPath),
    readFile(sourceR4Path),
    readFile(masterPath),
    readFile(synthesizedPath),
    readTileBToolVersions(toolHome)
  ]);

const r4Preview = downsampleTileBMasterFourToRgb(r4);
const candidatePreview = downsampleTileBMasterFourToRgb(candidate);
const r4Logical = tileBImageFromRgb(224, 224, r4Preview);
const candidateLogical = tileBImageFromRgb(224, 224, candidatePreview);
const candidateGrid = renderTileBRepeatedGrid(candidatePreview, 224, 3, 3);
const candidateGrayGrid = grayscaleRgb(candidateGrid);
const r4Grid = renderTileBRepeatedGrid(r4Preview, 224, 3, 3);
const edgeGrid = renderTileBRepeatedGrid(
  renderWrappedEdgeDiagnostic(candidateLogical),
  224,
  3,
  3
);

await Promise.all([
  writeQa("world.surface.forest-rootmat.tile-a.revision-5.3x3@1x.png", 672, 672, candidateGrid),
  writeQa(
    "world.surface.forest-rootmat.tile-a.revision-5.3x3-grayscale@1x.png",
    672,
    672,
    candidateGrayGrid
  ),
  writeQa(
    "world.surface.forest-rootmat.tile-a.revision-5.3x3-edge-diagnostic@1x.png",
    672,
    672,
    edgeGrid
  ),
  writeQa(
    "world.surface.forest-rootmat.tile-a.revision-4-vs-revision-5.3x3@1x.png",
    1344,
    672,
    renderTileBHorizontalStrip([r4Grid, candidateGrid], 672)
  ),
  writeQa(
    "world.surface.forest-rootmat.tile-a.revision-4-vs-revision-5.3x3-grayscale@1x.png",
    1344,
    672,
    renderTileBHorizontalStrip([grayscaleRgb(r4Grid), candidateGrayGrid], 672)
  )
]);
const spectrumPath = path.join(
  qaRoot,
  "world.surface.forest-rootmat.tile-a.revision-5.spectrum-diagnostic.png"
);
const spectrumCommand = await writeSpectrumEvidence(
  masterPath,
  spectrumPath,
  toolHome
);

const candidateRisk = measureWorldSurfaceRisk(candidateLogical);
const r4Risk = measureWorldSurfaceRisk(r4Logical);
const candidateTexture = measureTileBTextureProfile(candidate);
const r4Texture = measureTileBTextureProfile(r4);
const sameFamilyRatios = {
  lumaSpread: ratio(
    candidateRisk.luminance.p95MinusP05,
    r4Risk.luminance.p95MinusP05
  ),
  micro: ratio(
    candidateTexture.frequencyEnergy.micro,
    r4Texture.frequencyEnergy.micro
  ),
  meso: ratio(
    candidateTexture.frequencyEnergy.meso,
    r4Texture.frequencyEnergy.meso
  ),
  macro: ratio(
    candidateTexture.frequencyEnergy.macro,
    r4Texture.frequencyEnergy.macro
  ),
  broad: ratio(
    candidateTexture.frequencyEnergy.broad,
    r4Texture.frequencyEnergy.broad
  )
};
const seams = {
  master4x: compareTileBWrappedSeams(candidate),
  logical1x: compareTileBWrappedSeams(candidateLogical)
};
const subperiodAutocorrelation = measureTileASubperiodAutocorrelation(
  candidateLogical
);
const edgeDistanceContinuity = measureTileAEdgeDistanceContinuity(candidate);
const formatPassed =
  candidate.width === 896 &&
  candidate.height === 896 &&
  candidate.sourceDepth === 8 &&
  candidateBytes[25] === 2 &&
  candidateBytes.includes(Buffer.from("sRGB"));
const limits = {
  lumaSpreadMaximum: 0.14,
  orientationShareMaximum: 0.12,
  strongBrightLocalPeakFractionMaximum: 0.012,
  moderateBrightRidgeFractionMaximum: 0.12,
  quietAreaFractionMinimum: 0.28,
  sameFamilyMicroRatioMinimum: 0.7,
  sameFamilyMesoRatioMinimum: 0.7,
  sameFamilyMacroRatioMinimum: 0.6
} as const;
const automatedGates = {
  format: formatPassed,
  seamP95Master4x: seams.master4x.passed,
  seamP95Logical1x: seams.logical1x.passed,
  lumaSpread: candidateRisk.luminance.p95MinusP05 <= limits.lumaSpreadMaximum,
  direction:
    candidateRisk.orientation.dominantBinShare <= limits.orientationShareMaximum,
  quietArea: candidateRisk.quietAreaFraction >= limits.quietAreaFractionMinimum,
  brightPointCompetition:
    candidateRisk.strongBrightLocalPeakFraction <=
    limits.strongBrightLocalPeakFractionMaximum,
  ridgeCompetition:
    candidateRisk.moderateBrightRidgeFraction <=
    limits.moderateBrightRidgeFractionMaximum,
  sameFamilyMicroIdentity:
    sameFamilyRatios.micro >= limits.sameFamilyMicroRatioMinimum,
  sameFamilyMesoIdentity:
    sameFamilyRatios.meso >= limits.sameFamilyMesoRatioMinimum,
  sameFamilyMacroIdentity:
    sameFamilyRatios.macro >= limits.sameFamilyMacroRatioMinimum,
  subperiodAutocorrelation: subperiodAutocorrelation.passed,
  edgeDistanceGradientFrequencyContinuity: edgeDistanceContinuity.passed
};
const automatedPassed = Object.values(automatedGates).every(Boolean);

const processingReport = {
  schemaVersion: 1,
  candidateId: "world.surface.forest-rootmat.tile-a.revision-5",
  sourceOnly: true,
  runtimeApproved: false,
  promotionApproved: false,
  aaaApproved: false,
  sourceR4: { path: relative(sourceR4Path), sha256: forestR5Sha256(r4Bytes) },
  sameMaterialOnly: true,
  imageGenerationCalls: 0,
  settings: FOREST_R5_SETTINGS,
  authoring: {
    gmicCommand: authoring.gmicCommand.map(relativeArgument),
    environment: Object.fromEntries(
      Object.entries(authoring.toolEnvironment).map(([key, value]) => [
        key,
        relativeArgument(value)
      ])
    ),
    fiberMaskCoverage: authoring.fiberMaskCoverage
  },
  toolVersions,
  outputs: {
    synthesized: {
      path: relative(synthesizedPath),
      sha256: forestR5Sha256(synthesizedBytes)
    },
    master: { path: relative(masterPath), sha256: forestR5Sha256(candidateBytes) }
  },
  spectrumCommand: spectrumCommand.map(relativeArgument)
};
await writeFile(
  path.join(candidateRoot, "processing-report.json"),
  forestR5Json(processingReport)
);

const metricsReport = createForestR5MetricsReport({
  candidatePath: relative(masterPath),
  candidateSha256: forestR5Sha256(candidateBytes),
  format: {
    passed: formatPassed,
    dimensions: [candidate.width, candidate.height],
    bitDepth: candidate.sourceDepth,
    colorSpace: candidate.colorSpace,
    explicitSrgbChunk: candidateBytes.includes(Buffer.from("sRGB"))
  },
  r4Risk,
  candidateRisk,
  r4Texture,
  candidateTexture,
  sameFamilyRatios,
  seams,
  subperiodAutocorrelation,
  edgeDistanceContinuity,
  limits,
  automatedGates,
  automatedPassed
});
await writeFile(
  path.join(candidateRoot, "metrics-report.json"),
  forestR5Json(metricsReport)
);
await writeForestR5HashManifest(candidateRoot);
console.log(
  forestR5Json({
    candidate: relative(masterPath),
    sha256: forestR5Sha256(candidateBytes),
    automatedPassed,
    authorVisualReview: metricsReport.authorVisualReview.status,
    runtimeApproved: false,
    promotionApproved: false,
    aaaApproved: false
  })
);

async function writeQa(
  name: string,
  width: number,
  height: number,
  pixels: Uint8Array
): Promise<void> {
  await writeFile(path.join(qaRoot, name), encodeSrgbRgbPng(width, height, pixels));
}

function relative(filePath: string): string {
  return path.relative(repositoryRoot, filePath);
}

function relativeArgument(value: string): string {
  return path.isAbsolute(value) ? relative(value) : value;
}

function ratio(value: number, baseline: number): number {
  return Number((baseline === 0 ? 0 : value / baseline).toFixed(6));
}
