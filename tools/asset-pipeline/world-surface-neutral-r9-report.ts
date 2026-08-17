import { NEUTRAL_R9 } from "./world-surface-neutral-r9-config";
import {
  NEUTRAL_R9_PEARSON_FORMULA,
  type NeutralR9WindowCorrelation
} from "./world-surface-neutral-r9-correlation";
import { measureNeutralR9IdentityStructure } from "./world-surface-neutral-r9-identity-qa";
import type { NeutralR9SourceAnalysis } from "./world-surface-neutral-r9-source-inputs";
import type { R7RgbImage } from "./world-surface-r7-corner-model";
import type { R7Window } from "./world-surface-r7-mosaic";
import {
  measureR7CaseFrequency,
  measureR7CellLuminanceAutocorrelation,
  measureR7EdgeCompatibility,
  measureR7EdgeDistanceEnergy,
  measureR7ImageIdentity,
  measureR7MosaicSeams
} from "./world-surface-r7-qa";

export interface NeutralR9Window extends R7Window {
  readonly id: string;
}

export const NEUTRAL_R9_WINDOWS: readonly NeutralR9Window[] = [
  { id: "seed-4c4f414d--origin-x0-y0", seed: 0x4c4f414d, originCellX: 0, originCellY: 0, widthCells: 64, heightCells: 64 },
  { id: "seed-4c4f414d--negative-x-211-y-307", seed: 0x4c4f414d, originCellX: -211, originCellY: -307, widthCells: 64, heightCells: 64 },
  { id: "seed-4c4f414d--far-x-100000-y100000", seed: 0x4c4f414d, originCellX: -100_000, originCellY: 100_000, widthCells: 64, heightCells: 64 },
  { id: "seed-534f494c--origin-x0-y0", seed: 0x534f494c, originCellX: 0, originCellY: 0, widthCells: 64, heightCells: 64 },
  { id: "seed-534f494c--negative-x-211-y-307", seed: 0x534f494c, originCellX: -211, originCellY: -307, widthCells: 64, heightCells: 64 },
  { id: "seed-534f494c--far-x-100000-y100000", seed: 0x534f494c, originCellX: -100_000, originCellY: 100_000, widthCells: 64, heightCells: 64 }
];

export function createNeutralR9Metrics(input: {
  readonly analysis: NeutralR9SourceAnalysis;
  readonly bedMaster: R7RgbImage;
  readonly microtileMasterSheet: R7RgbImage;
  readonly masterFrames: readonly R7RgbImage[];
  readonly logicalFrames: readonly R7RgbImage[];
  readonly composites: readonly R7RgbImage[];
  readonly decodedCorrelations: readonly NeutralR9WindowCorrelation[];
  readonly overlapReports: readonly { readonly passed: boolean }[];
  readonly reproducibility: Record<string, unknown> & { readonly passed: boolean };
  readonly explicitSrgbRgbOpaque: boolean;
}) {
  const caseFrequency = measureR7CaseFrequency(NEUTRAL_R9_WINDOWS);
  const legacyCellMeanCorrelation = input.composites.map((image, index) => ({
    id: NEUTRAL_R9_WINDOWS[index]?.id,
    ...measureR7CellLuminanceAutocorrelation(image, 64, 64)
  }));
  const edgeCompatibility = measureR7EdgeCompatibility(input.masterFrames, input.logicalFrames);
  const mosaicSeams = input.composites.map((image, index) => ({
    id: NEUTRAL_R9_WINDOWS[index]?.id,
    ...measureR7MosaicSeams(image)
  }));
  const edgeDistanceEnergy = measureR7EdgeDistanceEnergy(input.logicalFrames);
  const rawMaximum = Math.max(...input.decodedCorrelations.map(
    (entry) => entry.rawDecoded8BitGrayscale.maximumAbsoluteCorrelation
  ));
  const transformedMaximum = Math.max(...input.decodedCorrelations.map(
    (entry) => entry.transformedDiagnostic.maximumAbsoluteCorrelation
  ));
  const caseDistributionPassed = caseFrequency.every(
    (entry) => entry.distinctCases === 16 && entry.minimumShare >= 0.04 && entry.maximumShare <= 0.085
  );
  const automatedGates = {
    threeFrozenInputsVerified: input.analysis.descriptors.length === 3,
    sourceRasterOrCoordinateReuseAbsent:
      input.analysis.extractionContract.rasterReuse === "none" &&
      input.analysis.extractionContract.coordinateMapping === "none",
    sourceDimensions:
      input.bedMaster.width === 448 && input.bedMaster.height === 448 &&
      input.microtileMasterSheet.width === 896 && input.microtileMasterSheet.height === 896,
    explicitSrgbRgbOpaque: input.explicitSrgbRgbOpaque,
    deterministicByteInputs: input.reproducibility.passed,
    exactAllLegalCaseEdges: edgeCompatibility.master4x.passed && edgeCompatibility.logical1x.passed,
    adjacentWindowOverlap: input.overlapReports.every((entry) => entry.passed),
    allSixWindowsContainAllCasesWithoutStrongBias: caseDistributionPassed,
    distinctSeedCaseMaps: caseFrequency.slice(0, 3).every(
      (entry, index) => entry.caseMapSha256 !== caseFrequency[index + 3]?.caseMapSha256
    ),
    seamJumpAndRun: mosaicSeams.every((entry) => entry.passed),
    edgeDistanceGradientAndFrequency: edgeDistanceEnergy.passed,
    rawDecodedPearson56_112_224: rawMaximum < NEUTRAL_R9.correlationLimitExclusive,
    disclosedTransformedPearson56_112_224: transformedMaximum < NEUTRAL_R9.correlationLimitExclusive,
    allSixRawWindowsUseFullPixelSampling: input.decodedCorrelations.length === 6 &&
      input.decodedCorrelations.every((entry) => entry.rawDecoded8BitGrayscale.sampleStepPixels === 1)
  };
  const automatedPassed = Object.values(automatedGates).every(Boolean);
  return {
    schemaVersion: 1,
    candidateId: NEUTRAL_R9.candidateId,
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
      colorSpace: "sRGB",
      microtileWeight: NEUTRAL_R9.microtileWeight,
      blendSpace: "linear-color"
    },
    sourceAnalysis: input.analysis,
    edgeCompatibility,
    overlapReports: input.overlapReports,
    caseFrequency,
    mosaicSeams,
    edgeDistanceEnergy,
    rawPearsonGate: {
      ...NEUTRAL_R9_PEARSON_FORMULA,
      windows: input.decodedCorrelations,
      maximumAbsoluteRawCorrelation: round6(rawMaximum),
      maximumAbsoluteTransformedCorrelation: round6(transformedMaximum),
      limitExclusive: NEUTRAL_R9.correlationLimitExclusive,
      bedSubtractionPerformed: false,
      rawGatePassed: rawMaximum < NEUTRAL_R9.correlationLimitExclusive
    },
    legacyCellMeanCorrelation: {
      role: "historical alarm only; not the R9 raw pixel gate",
      values: legacyCellMeanCorrelation
    },
    identity: measureR7ImageIdentity(input.composites[0]!),
    identityStructure: measureNeutralR9IdentityStructure(input.logicalFrames),
    reproducibility: input.reproducibility,
    automatedGates,
    automatedPassed,
    visualGate: {
      authorDecision: automatedPassed ? "author-mechanical-source-only-pass" : "author-source-qa-fail",
      independentDecision: "not-performed",
      numericChecksCannotOverrideVisualFailure: true
    }
  };
}

function round6(value: number): number {
  return Number(value.toFixed(6));
}
