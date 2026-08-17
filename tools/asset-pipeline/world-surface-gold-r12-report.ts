import { GOLD_R12 } from "./world-surface-gold-r12-config";
import type { GoldR12StampDefinition } from "./world-surface-gold-r12-stamps";
import type { NeutralR9WindowCorrelation } from "./world-surface-neutral-r9-correlation";
import { NEUTRAL_R9_PEARSON_FORMULA } from "./world-surface-neutral-r9-correlation";
import type { R7RgbImage } from "./world-surface-r7-corner-model";
import { renderR7CompositeWindow, type R7Window } from "./world-surface-r7-mosaic";
import {
  measureR7CaseFrequency,
  measureR7EdgeCompatibility,
  measureR7EdgeDistanceEnergy,
  measureR7ImageIdentity,
  measureR7MosaicSeams
} from "./world-surface-r7-qa";

export interface GoldR12Window extends R7Window {
  readonly id: string;
}

export const GOLD_R12_WINDOWS: readonly GoldR12Window[] = [
  { id: "seed-474f4c44--origin-x0-y0", seed: 0x474f4c44, originCellX: 0, originCellY: 0, widthCells: 64, heightCells: 64 },
  { id: "seed-474f4c44--negative-x-211-y-307", seed: 0x474f4c44, originCellX: -211, originCellY: -307, widthCells: 64, heightCells: 64 },
  { id: "seed-474f4c44--far-x-100000-y100000", seed: 0x474f4c44, originCellX: -100_000, originCellY: 100_000, widthCells: 64, heightCells: 64 },
  { id: "seed-52494654--origin-x0-y0", seed: 0x52494654, originCellX: 0, originCellY: 0, widthCells: 64, heightCells: 64 },
  { id: "seed-52494654--negative-x-211-y-307", seed: 0x52494654, originCellX: -211, originCellY: -307, widthCells: 64, heightCells: 64 },
  { id: "seed-52494654--far-x-100000-y100000", seed: 0x52494654, originCellX: -100_000, originCellY: 100_000, widthCells: 64, heightCells: 64 }
];

export function createGoldR12Metrics(input: {
  readonly bedMaster: R7RgbImage;
  readonly microtileMasterSheet: R7RgbImage;
  readonly masterFrames: readonly R7RgbImage[];
  readonly logicalFrames: readonly R7RgbImage[];
  readonly composites: readonly R7RgbImage[];
  readonly decodedCorrelations: readonly NeutralR9WindowCorrelation[];
  readonly overlapReports: readonly { readonly passed: boolean }[];
  readonly repetitions: {
    readonly duplicateBlocks: { readonly passed: boolean };
    readonly constellation: { readonly passed: boolean };
  };
  readonly stamps: readonly GoldR12StampDefinition[];
  readonly reproducibility: Record<string, unknown> & { readonly passed: boolean };
  readonly explicitSrgbRgbOpaque: boolean;
  readonly licenseRecordPresent: boolean;
  readonly bedLogical: R7RgbImage;
  readonly microtileOnly: R7RgbImage;
}) {
  const caseFrequency = measureR7CaseFrequency(GOLD_R12_WINDOWS);
  const edgeCompatibility = measureR7EdgeCompatibility(input.masterFrames, input.logicalFrames);
  const finalScatterSeamDiagnostic = input.composites.map((image, index) => ({
    id: GOLD_R12_WINDOWS[index]?.id,
    ...measureR7MosaicSeams(image)
  }));
  const baseCaseMosaicSeams = GOLD_R12_WINDOWS.map((window) => ({
    id: window.id,
    ...measureR7MosaicSeams(
      renderR7CompositeWindow(input.bedLogical, input.logicalFrames, window, GOLD_R12.microtileWeight)
    )
  }));
  const edgeDistanceEnergy = measureR7EdgeDistanceEnergy(input.logicalFrames);
  const rawMaximum = Math.max(...input.decodedCorrelations.map(
    (entry) => entry.rawDecoded8BitGrayscale.maximumAbsoluteCorrelation
  ));
  const transformedMaximum = Math.max(...input.decodedCorrelations.map(
    (entry) => entry.transformedDiagnostic.maximumAbsoluteCorrelation
  ));
  const baseIdentity = measureR7ImageIdentity(input.bedLogical);
  const microtileIdentity = measureR7ImageIdentity(input.microtileOnly);
  const caseDistributionPassed = caseFrequency.every(
    (entry) => entry.distinctCases === 16 && entry.minimumShare >= 0.04 && entry.maximumShare <= 0.085
  );
  const silhouettes = new Set(input.stamps.map((stamp) => stamp.silhouetteSha256));
  const automatedGates = {
    internalOriginalLicenseRecord: input.licenseRecordPresent,
    sourceDimensions:
      input.bedMaster.width === 448 && input.bedMaster.height === 448 &&
      input.microtileMasterSheet.width === 896 && input.microtileMasterSheet.height === 896,
    explicitSrgbRgbOpaque: input.explicitSrgbRgbOpaque,
    deterministicByteInputs: input.reproducibility.passed,
    atLeastTwentyFourDistinctAnalyticStamps:
      input.stamps.length >= 24 && silhouettes.size === input.stamps.length,
    exactAllLegalCaseEdges: edgeCompatibility.master4x.passed && edgeCompatibility.logical1x.passed,
    adjacentWindowOverlap: input.overlapReports.every((entry) => entry.passed),
    allSixWindowsContainAllCasesWithoutStrongBias: caseDistributionPassed,
    distinctSeedCaseMaps: caseFrequency.slice(0, 3).every(
      (entry, index) => entry.caseMapSha256 !== caseFrequency[index + 3]?.caseMapSha256
    ),
    baseCaseSeamJumpAndRun: baseCaseMosaicSeams.every((entry) => entry.passed),
    edgeDistanceGradientAndFrequency: edgeDistanceEnergy.passed,
    quietBedAndCaseContinuity:
      baseIdentity.luminance.p95 - baseIdentity.luminance.p05 <= 10 &&
      microtileIdentity.luminance.p95 - microtileIdentity.luminance.p05 <= 14,
    rawDecodedPearson56_112_224: rawMaximum < GOLD_R12.correlationLimitExclusive,
    disclosedTransformedPearson56_112_224: transformedMaximum < GOLD_R12.correlationLimitExclusive,
    exactSeparated56BlockDuplicatesZero: input.repetitions.duplicateBlocks.passed,
    nonAdjacentConstellationBelowLockedThreshold: input.repetitions.constellation.passed
  };
  const automatedPassed = Object.values(automatedGates).every(Boolean);
  return {
    schemaVersion: 1,
    candidateId: GOLD_R12.candidateId,
    status: automatedPassed
      ? "author-mechanical-gates-passed-independent-pending"
      : "author-source-qa-failed",
    sourceOnly: true,
    authorMechanicalPassed: automatedPassed,
    sourceOnlyPass: false,
    promotionApproved: false,
    runtimeApproved: false,
    atlasApproved: false,
    humanApproved: false,
    aaaCertified: false,
    format: {
      bedMaster: [448, 448],
      microtileMasterSheet: [896, 896],
      logicalBed: [112, 112],
      logicalFrame: [56, 56],
      channels: "RGB",
      implicitAlpha: 255,
      colorSpace: "sRGB",
      microtileWeight: GOLD_R12.microtileWeight,
      blendSpace: "linear-color"
    },
    stamps: {
      count: input.stamps.length,
      distinctSilhouetteHashes: silhouettes.size,
      stableIds: input.stamps.map((stamp) => stamp.id)
    },
    scatterAuthority: {
      inputs: ["worldSeed", "integer owner coordinate"],
      neighborhoodOwnership: true,
      deterministicRejectionDistance: true,
      derivedVariation: ["stamp variant", "rotation", "scale", "brightness"],
      forbiddenInputs: ["Math.random", "wall clock", "viewport", "frame", "load order"]
    },
    edgeCompatibility,
    overlapReports: input.overlapReports,
    caseFrequency,
    mosaicSeams: {
      mandatoryBaseCaseContinuity: baseCaseMosaicSeams,
      finalScatterHeuristicDiagnostic: finalScatterSeamDiagnostic,
      finalAuthority:
        "exact negative-coordinate overlap is mandatory; legitimate world-space stamp silhouettes may cross a 56px diagnostic scanline"
    },
    edgeDistanceEnergy,
    baseLayerIdentity: { bed: baseIdentity, microtileOnly: microtileIdentity },
    rawPearsonGate: {
      ...NEUTRAL_R9_PEARSON_FORMULA,
      windows: input.decodedCorrelations,
      maximumAbsoluteRawCorrelation: round6(rawMaximum),
      maximumAbsoluteTransformedCorrelation: round6(transformedMaximum),
      limitExclusive: GOLD_R12.correlationLimitExclusive,
      rawGatePassed: rawMaximum < GOLD_R12.correlationLimitExclusive
    },
    repetitionGates: input.repetitions,
    identity: measureR7ImageIdentity(input.composites[0]!),
    reproducibility: input.reproducibility,
    automatedGates,
    automatedPassed,
    independentVisualFirst: {
      required: true,
      performed: false,
      decision: "not-performed",
      numericChecksCannotOverrideVisualFailure: true
    }
  };
}

function round6(value: number): number {
  return Number(value.toFixed(6));
}
