import {
  downsampleR7FourToOne,
  renderForestR7BedMaster,
  renderForestR7MicrotileMasterSheet,
  splitForestR7LogicalFrames
} from "./world-surface-forest-r7-authoring";
import { FOREST_R7_WINDOWS } from "./world-surface-forest-r7-build-config";
import type { R7RgbImage } from "./world-surface-r7-corner-model";
import {
  renderR7CompositeWindow,
  type R7Window
} from "./world-surface-r7-mosaic";
import { encodeR7SrgbPng } from "./world-surface-r7-png";
import {
  measureR7CaseFrequency,
  measureR7EdgeCompatibility,
  measureR7EdgeDistanceEnergy,
  measureR7ImageIdentity,
  measureR7MosaicSeams
} from "./world-surface-r7-qa";
import { sha256R7 } from "./world-surface-r7-source-writer";

export function createForestR7Metrics(input: {
  readonly bedMaster: R7RgbImage;
  readonly microtileMasterSheet: R7RgbImage;
  readonly masterFrames: readonly R7RgbImage[];
  readonly logicalFrames: readonly R7RgbImage[];
  readonly primaryComposite: R7RgbImage;
  readonly overlapReports: readonly { readonly passed: boolean }[];
  readonly autocorrelation: readonly {
    readonly x56: number;
    readonly y56: number;
    readonly x112: number;
    readonly y112: number;
    readonly x224: number;
    readonly y224: number;
  }[];
  readonly reproducibility: ReturnType<typeof measureForestR7Reproducibility>;
  readonly explicitSrgbRgbOpaque: boolean;
}) {
  const caseFrequency = measureR7CaseFrequency(FOREST_R7_WINDOWS);
  const edgeCompatibility = measureR7EdgeCompatibility(
    input.masterFrames,
    input.logicalFrames
  );
  const mosaicSeams = measureR7MosaicSeams(input.primaryComposite);
  const edgeDistanceEnergy = measureR7EdgeDistanceEnergy(input.logicalFrames);
  const seedDiversityPassed = FOREST_R7_WINDOWS.slice(0, 3).every(
    (_, index) => caseFrequency[index]?.caseMapSha256 !== caseFrequency[index + 3]?.caseMapSha256
  );
  const caseDistributionPassed = caseFrequency.every(
    (entry) => entry.distinctCases === 16 && entry.minimumShare >= 0.04 && entry.maximumShare <= 0.085
  );
  const autocorrelationAlarmPassed = input.autocorrelation.every((entry) =>
    [entry.x56, entry.y56, entry.x112, entry.y112, entry.x224, entry.y224].every(
      (value) => Math.abs(value) <= 0.24
    )
  );
  const automatedGates = {
    sourceDimensions:
      input.bedMaster.width === 448 &&
      input.bedMaster.height === 448 &&
      input.microtileMasterSheet.width === 896 &&
      input.microtileMasterSheet.height === 896,
    explicitSrgbRgbOpaque: input.explicitSrgbRgbOpaque,
    deterministicByteInputs: input.reproducibility.passed,
    exactAllLegalCaseEdges:
      edgeCompatibility.master4x.passed && edgeCompatibility.logical1x.passed,
    adjacentWindowOverlap: input.overlapReports.every((entry) => entry.passed),
    allCasesPresentWithoutStrongBias: caseDistributionPassed,
    distinctSeedCaseMaps: seedDiversityPassed,
    seamJumpAndRun: mosaicSeams.passed,
    edgeDistanceGradientAndFrequency: edgeDistanceEnergy.passed,
    autocorrelationAlarm: autocorrelationAlarmPassed
  };
  const automatedPassed = Object.values(automatedGates).every(Boolean);
  return {
    schemaVersion: 1,
    candidateId: "world.surface.forest-rootmat.r7-corner-family",
    status: automatedPassed ? "author-source-qa-passed" : "author-source-qa-failed",
    sourceOnly: true,
    promotionApproved: false,
    runtimeApproved: false,
    aaaCertified: false,
    independentVisualFirstRequired: true,
    format: {
      bedMaster: [448, 448],
      microtileMasterSheet: [896, 896],
      logicalBed: [112, 112],
      logicalFrame: [56, 56],
      channels: "RGB",
      implicitAlpha: 255,
      colorSpace: "sRGB"
    },
    edgeCompatibility,
    overlapReports: input.overlapReports,
    caseFrequency,
    mosaicSeams,
    edgeDistanceEnergy,
    autocorrelation: input.autocorrelation,
    identity: measureR7ImageIdentity(input.primaryComposite),
    reproducibility: input.reproducibility,
    automatedGates,
    automatedPassed,
    visualGate: {
      authorVisualFirst: automatedPassed ? "pass-with-limitations" : "fail",
      independentDecision: "not-performed",
      numericChecksCannotOverrideVisualFailure: true
    }
  };
}

export function measureForestR7Reproducibility(
  firstBed: R7RgbImage,
  firstSheet: R7RgbImage,
  firstLogicalBed: R7RgbImage,
  firstFrames: readonly R7RgbImage[]
) {
  const secondBed = renderForestR7BedMaster();
  const secondSheet = renderForestR7MicrotileMasterSheet();
  const secondLogicalBed = downsampleR7FourToOne(secondBed);
  const secondFrames = splitForestR7LogicalFrames(downsampleR7FourToOne(secondSheet));
  const representativeWindow: R7Window = {
    seed: 0x4f524553,
    originCellX: -17,
    originCellY: 100_000,
    widthCells: 8,
    heightCells: 8
  };
  const firstWindow = renderR7CompositeWindow(
    firstLogicalBed,
    firstFrames,
    representativeWindow
  );
  const secondWindow = renderR7CompositeWindow(
    secondLogicalBed,
    secondFrames,
    representativeWindow
  );
  const checks = {
    bedMaster: sha256R7(firstBed.rgb) === sha256R7(secondBed.rgb),
    microtileMasterSheet: sha256R7(firstSheet.rgb) === sha256R7(secondSheet.rgb),
    representativeMosaic: sha256R7(firstWindow.rgb) === sha256R7(secondWindow.rgb),
    representativeEncodedPng:
      sha256R7(encodeR7SrgbPng(firstWindow)) === sha256R7(encodeR7SrgbPng(secondWindow))
  };
  return { checks, passed: Object.values(checks).every(Boolean) };
}

export function createForestR7ProcessingReport(input: {
  readonly imageHashes: Readonly<Record<string, string>>;
  readonly reproducibility: ReturnType<typeof measureForestR7Reproducibility>;
}) {
  return {
    schemaVersion: 1,
    candidateId: "world.surface.forest-rootmat.r7-corner-family",
    createdAt: "2026-08-02",
    sourceOnly: true,
    promotionApproved: false,
    runtimeApproved: false,
    aaaCertified: false,
    generator: "tools/asset-pipeline/build-world-surface-forest-r7.ts",
    model: "tools/asset-pipeline/world-surface-r7-corner-model.ts",
    authoring: "tools/asset-pipeline/world-surface-forest-r7-authoring.ts",
    nodeVersion: process.version,
    inputs: {
      externalRasterInputs: 0,
      gameAssetInputs: 0,
      imageGenerationCalls: 0,
      failedR4ToR6PixelInputs: 0
    },
    generationVersion: 7,
    materialSeed: "0x46523731",
    evidenceSeeds: ["0x4f524553", "0x524f4f54"],
    windows: FOREST_R7_WINDOWS.map(({ id, ...window }) => ({ id, ...window })),
    imageHashes: input.imageHashes,
    reproducibility: input.reproducibility
  };
}
