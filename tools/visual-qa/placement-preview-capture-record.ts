import type {
  PlacementPreviewAuthority
} from "./placement-preview-page-state";

export interface PlacementPreviewCaptureRecord {
  readonly id: string;
  readonly stateId: string;
  readonly stateLabel: string;
  readonly zoomId: string;
  readonly file: string;
  readonly sha256: string;
  readonly productionBuild: true;
  readonly productionEntrypointSha256: string;
  readonly browser: string;
  readonly seed: number;
  readonly tick: number;
  readonly viewport: {
    readonly width: number;
    readonly height: number;
  };
  readonly deviceScaleFactor: number;
  readonly zoom: number;
  readonly profile: {
    readonly id: string;
    readonly visionDeficiency: string;
    readonly prefersContrast: string;
    readonly actualPrefersContrastMore: boolean;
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
  readonly target: {
    readonly x: number;
    readonly y: number;
  } | null;
  readonly authorityBeforeScreenshot: PlacementPreviewAuthority;
  readonly authorityAfterScreenshot: PlacementPreviewAuthority;
  readonly saveSha256Before: string;
  readonly saveSha256After: string;
  readonly consoleErrors: readonly string[];
  readonly pageErrors: readonly string[];
  readonly fontStatus: string;
}
