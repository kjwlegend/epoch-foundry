import type {
  LocalFlowDiagnosticAuthority
} from "./local-flow-diagnostic-page-state";
import type {
  InspectionLocatorAuthority
} from "./inspection-locator-page-state";

export interface InspectionLocatorCaptureRecord {
  readonly id: string;
  readonly stateId: string;
  readonly stateLabel: string;
  readonly surfaceId: string;
  readonly file: string;
  readonly sha256: string;
  readonly productionBuild: true;
  readonly productionEntrypointSha256: string;
  readonly productionBuildSha256: string;
  readonly browser: string;
  readonly fixtureSchemaVersion: 5;
  readonly fixtureSaveSha256: string;
  readonly seed: number;
  readonly tick: number;
  readonly selectedPositionBeforeActivation: string;
  readonly locatorSlotIndex: 0 | 1;
  readonly locatorPosition: {
    readonly x: number;
    readonly y: number;
  };
  readonly viewport: {
    readonly width: number;
    readonly height: number;
  };
  readonly fullPage: false;
  readonly deviceScaleFactor: 1;
  readonly zoom: 0.5;
  readonly profile: {
    readonly id: string;
    readonly visionDeficiency: string;
    readonly prefersContrast: string;
    readonly reducedMotion: string;
    readonly actualPrefersContrastMore: boolean;
    readonly actualPrefersReducedMotion: boolean;
  };
  readonly requestedArt: {
    readonly machine: string | null;
    readonly extractor: string | null;
  };
  readonly actualArt: {
    readonly machine: string | null;
    readonly extractor: string | null;
    readonly fallback: string | null;
  };
  readonly candidateAtlasRequestCount: number;
  readonly diagnosticAuthorityBeforeActivation:
    LocalFlowDiagnosticAuthority;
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
