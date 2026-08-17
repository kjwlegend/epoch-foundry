import {
  renderGoldR11BedMaster,
  renderGoldR11MicrotileMasterSheet
} from "./world-surface-gold-r11-authoring";
import { GOLD_R11 } from "./world-surface-gold-r11-config";
import type { GoldR10SourceAnalysis } from "./world-surface-gold-r10-source-inputs";
import { loadGoldR10SourceAnalysis } from "./world-surface-gold-r10-source-inputs";
import {
  GOLD_R10_WINDOWS,
  createGoldR10Metrics,
  type GoldR10Window
} from "./world-surface-gold-r10-report";
import {
  downsampleNeutralR7FourToOne,
  splitNeutralR7LogicalFrames
} from "./world-surface-neutral-r7-images";
import { renderR7CompositeWindow } from "./world-surface-r7-mosaic";
import { sha256R7 } from "./world-surface-r7-output-files";
import { encodeR7SrgbPng } from "./world-surface-r7-png";

export const GOLD_R11_WINDOWS: readonly GoldR10Window[] = GOLD_R10_WINDOWS;

export function createGoldR11Metrics(
  input: Parameters<typeof createGoldR10Metrics>[0]
) {
  const inherited = createGoldR10Metrics(input);
  return {
    ...inherited,
    candidateId: GOLD_R11.candidateId,
    status: inherited.automatedPassed
      ? "author-mechanical-gates-passed-independent-pending"
      : "author-source-qa-failed",
    humanApproved: false,
    format: {
      ...inherited.format,
      microtileWeight: GOLD_R11.microtileWeight
    },
    authoringIdentityContract: {
      nativeScale: "1x",
      sizeHierarchyMasterRadiusPixels: {
        large: [23, 39],
        medium: [12, 23],
        small: [5, 12]
      },
      correspondingLogicalRadiusPixels: {
        large: [5.75, 9.75],
        medium: [3, 5.75],
        small: [1.25, 3]
      },
      volumeCues: [
        "irregular rounded silhouette",
        "pebble-local broken highlight arc",
        "pebble-local opposing facet shade",
        "dark contact ring"
      ],
      sharedWorldLightDirection: false,
      normalCompositeIdentityMustNotDependOnHue: true
    },
    legacyCellMeanCorrelation: {
      ...inherited.legacyCellMeanCorrelation,
      role: "historical alarm only; not the R11 raw pixel gate"
    },
    visualGate: {
      authorDecision: inherited.automatedPassed
        ? "author-contact-inspected-independent-pending"
        : "author-source-qa-fail",
      independentDecision: "not-performed",
      numericChecksCannotOverrideVisualFailure: true,
      nativeContactEvidence:
        "qa/world.surface.gold-gravel.six-window.color-grayscale-contact@1x.png",
      authorFinding: inherited.automatedPassed
        ? "The author sees mixed-scale rounded gravel in both native color and grayscale, but this is not independent approval."
        : "Mechanical failure prevents an author visual conclusion.",
      disclosedDiagnosticRisk:
        "Exact shared edge signatures remain visible in isolated microtile and high-gain diagnostics; any trace into normal composites fails independent review.",
      requiredVisualQuestions: [
        "Does native color and grayscale immediately read as golden rounded gravel rather than brown soil, mud, coins, or resource nodes?",
        "Do large, medium, and infill pebble tiers survive without a shared light direction?",
        "Can a reviewer trace a 56 px grid, repeated constellation, road, vein, or fixed edge band from diagnostics into normal composites?"
      ]
    }
  };
}

export async function measureGoldR11Reproducibility(
  analysis: GoldR10SourceAnalysis,
  firstBed: ReturnType<typeof renderGoldR11BedMaster>,
  firstSheet: ReturnType<typeof renderGoldR11MicrotileMasterSheet>
) {
  const secondAnalysis = await loadGoldR10SourceAnalysis();
  const secondBed = renderGoldR11BedMaster(secondAnalysis);
  const secondSheet = renderGoldR11MicrotileMasterSheet(secondAnalysis);
  const firstLogicalBed = downsampleNeutralR7FourToOne(firstBed);
  const secondLogicalBed = downsampleNeutralR7FourToOne(secondBed);
  const firstFrames = splitNeutralR7LogicalFrames(downsampleNeutralR7FourToOne(firstSheet));
  const secondFrames = splitNeutralR7LogicalFrames(downsampleNeutralR7FourToOne(secondSheet));
  const window = {
    seed: GOLD_R11.evidenceSeeds[0],
    originCellX: -19,
    originCellY: 100_000,
    widthCells: 8,
    heightCells: 8
  };
  const first = renderR7CompositeWindow(firstLogicalBed, firstFrames, window, GOLD_R11.microtileWeight);
  const second = renderR7CompositeWindow(secondLogicalBed, secondFrames, window, GOLD_R11.microtileWeight);
  const checks = {
    sourceDescriptor: digestJson(analysis) === digestJson(secondAnalysis),
    bedMaster: sha256R7(firstBed.rgb) === sha256R7(secondBed.rgb),
    microtileMasterSheet: sha256R7(firstSheet.rgb) === sha256R7(secondSheet.rgb),
    representativeMosaic: sha256R7(first.rgb) === sha256R7(second.rgb),
    representativeEncodedPng: sha256R7(encodeR7SrgbPng(first)) === sha256R7(encodeR7SrgbPng(second))
  };
  return { checks, passed: Object.values(checks).every(Boolean) };
}

function digestJson(value: unknown): string {
  return sha256R7(Buffer.from(JSON.stringify(value)));
}

