import type {
  LocalFlowDiagnosticAuthority
} from "./local-flow-diagnostic-page-state";

export interface LocalFlowDiagnosticCaptureRecord {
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
  readonly fixtureSaveSha256: string;
  readonly seed: number;
  readonly tick: number;
  readonly focusPosition: {
    readonly x: number;
    readonly y: number;
  };
  readonly viewport: {
    readonly width: number;
    readonly height: number;
  };
  readonly fullPage: true;
  readonly fullPageSize: {
    readonly width: number;
    readonly height: number;
  };
  readonly deviceScaleFactor: 1;
  readonly zoom: number;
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
  readonly authorityBeforeScreenshot: LocalFlowDiagnosticAuthority;
  readonly authorityAfterScreenshot: LocalFlowDiagnosticAuthority;
  readonly installedSaveSha256Before: string;
  readonly installedSaveSha256After: string;
  readonly consoleErrors: readonly string[];
  readonly pageErrors: readonly string[];
  readonly fontStatus: string;
}
