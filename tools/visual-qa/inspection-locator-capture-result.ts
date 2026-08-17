import path from "node:path";
import type {
  RendererArtStatus
} from "./capture-browser-state";
import type {
  InspectionLocatorCapturePlan
} from "./inspection-locator-capture-config";
import type {
  InspectionLocatorCaptureRecord
} from "./inspection-locator-capture-record";
import type {
  InspectionLocatorContactSheetCapture
} from "./inspection-locator-contact-sheet";
import type {
  InspectionLocatorAuthority
} from "./inspection-locator-page-state";
import type {
  LocalFlowBrowserMedia
} from "./local-flow-diagnostic-browser-readiness";
import type {
  LocalFlowProductionCaptureIdentity
} from "./local-flow-diagnostic-browser-capture";
import type {
  LocalFlowDiagnosticFixture
} from "./local-flow-diagnostic-fixtures";
import type {
  LocalFlowDiagnosticAuthority
} from "./local-flow-diagnostic-page-state";

export interface InspectionLocatorCaptureResult {
  readonly record: InspectionLocatorCaptureRecord;
  readonly contactSheetInput: InspectionLocatorContactSheetCapture;
}

interface InspectionLocatorCaptureResultInput {
  readonly stagingRoot: string;
  readonly absolutePath: string;
  readonly plan: InspectionLocatorCapturePlan;
  readonly fixture: LocalFlowDiagnosticFixture;
  readonly production: LocalFlowProductionCaptureIdentity;
  readonly screenshotSha256: string;
  readonly tick: number;
  readonly selectedPositionBeforeActivation: string;
  readonly media: LocalFlowBrowserMedia;
  readonly art: RendererArtStatus;
  readonly candidateAtlasRequestCount: number;
  readonly diagnosticAuthority: LocalFlowDiagnosticAuthority;
  readonly authorityBeforeScreenshot:
    InspectionLocatorAuthority;
  readonly authorityAfterScreenshot:
    InspectionLocatorAuthority;
  readonly installedSaveSha256Before: string;
  readonly installedSaveSha256After: string;
  readonly consoleErrors: readonly string[];
  readonly pageErrors: readonly string[];
  readonly fontStatus: string;
}

export function createInspectionLocatorCaptureResult({
  stagingRoot,
  absolutePath,
  plan,
  fixture,
  production,
  screenshotSha256,
  tick,
  selectedPositionBeforeActivation,
  media,
  art,
  candidateAtlasRequestCount,
  diagnosticAuthority,
  authorityBeforeScreenshot,
  authorityAfterScreenshot,
  installedSaveSha256Before,
  installedSaveSha256After,
  consoleErrors,
  pageErrors,
  fontStatus
}: InspectionLocatorCaptureResultInput):
  InspectionLocatorCaptureResult {
  return {
    record: {
      id: plan.id,
      stateId: fixture.id,
      stateLabel: fixture.label,
      surfaceId: plan.surface.id,
      file: path.relative(stagingRoot, absolutePath),
      sha256: screenshotSha256,
      productionBuild: true,
      productionEntrypointSha256:
        production.entrypointSha256,
      productionBuildSha256: production.buildSha256,
      browser: production.browser,
      fixtureSchemaVersion: 5,
      fixtureSaveSha256: fixture.saveSha256,
      seed: fixture.seed,
      tick,
      selectedPositionBeforeActivation,
      locatorSlotIndex: plan.scenario.slotIndex,
      locatorPosition: { ...plan.scenario.targetPosition },
      viewport: plan.surface.viewport,
      fullPage: false,
      deviceScaleFactor: 1,
      zoom: 0.5,
      profile: {
        id: plan.profile.id,
        visionDeficiency:
          plan.profile.visionDeficiency,
        prefersContrast: plan.profile.prefersContrast,
        reducedMotion: plan.profile.reducedMotion,
        actualPrefersContrastMore: media.contrastMore,
        actualPrefersReducedMotion: media.reducedMotion
      },
      requestedArt: {
        machine: art.requestedMachineArt,
        extractor: art.requestedExtractorArt
      },
      actualArt: {
        machine: art.actualMachineArt,
        extractor: art.actualExtractorArt,
        fallback: art.fallback
      },
      candidateAtlasRequestCount,
      diagnosticAuthorityBeforeActivation:
        diagnosticAuthority,
      authorityBeforeScreenshot,
      authorityAfterScreenshot,
      installedSaveSha256Before,
      installedSaveSha256After,
      consoleErrors,
      pageErrors,
      fontStatus
    },
    contactSheetInput: {
      stateId: fixture.id,
      stateLabel: fixture.label,
      surfaceId: plan.surface.id,
      profileId: plan.profile.id,
      profileLabel: plan.profile.label,
      absolutePath
    }
  };
}
