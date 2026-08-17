import type {
  PixelCrop,
  PixelDifference,
  PngArtifact,
  VisiblePixelTarget
} from "./capture-shapez-official-reference-metrics";

export interface PublicHitTarget {
  readonly tagName: string;
  readonly id: string;
  readonly classTokens: readonly string[];
  readonly role: string | null;
  readonly ariaLabel: string | null;
  readonly textPreview: string;
  readonly rect: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
  };
  readonly visible: boolean;
  readonly pointerEvents: string;
  readonly zIndex: string;
}

export interface PublicLoadingOverlay {
  readonly classTokens: readonly string[];
  readonly textPreview: string;
  readonly visible: boolean;
  readonly pointerEvents: string;
  readonly opacity: string;
  readonly zIndex: string;
}

export interface PublicUiSnapshot {
  readonly elapsedMs: number;
  readonly bodyId: string;
  readonly bodyClassTokens: readonly string[];
  readonly viewportCanvasCount: number;
  readonly visibleLoadingOverlays: readonly PublicLoadingOverlay[];
  readonly toolHitTarget: PublicHitTarget | null;
  readonly worldHitTarget: PublicHitTarget | null;
}

export interface PublicUiReadinessEvidence {
  readonly readyAfterMs: number;
  readonly stableChecksRequired: number;
  readonly pollingIntervalMs: number;
  readonly stateChanges: readonly PublicUiSnapshot[];
  readonly finalSnapshot: PublicUiSnapshot;
}

export interface OfficialSceneSetupEvidence {
  readonly menuButtonCount: number;
  readonly mainCanvasIndex: number;
  readonly publicUiReadiness: PublicUiReadinessEvidence;
  readonly extractorToolHitTarget: PublicHitTarget;
  readonly beltToolHitTarget: PublicHitTarget;
  readonly resourceCellPixelTarget: VisiblePixelTarget;
  readonly extractorPlacementPixelDifference: PixelDifference;
  readonly beltPlacementPixelDifference: PixelDifference;
  readonly motionRegion: PixelCrop;
  readonly actions: readonly unknown[];
  readonly internalStateAccessed: false;
}

export interface MotionVideoArtifact {
  readonly file: string;
  readonly sha256: string;
  readonly bytes: number;
  readonly mimeType: string;
  readonly requestedDurationMs: number;
  readonly observedDurationMs: number;
  readonly targetFps: number;
  readonly canvasCaptureStreamUsed: true;
  readonly browserMediaRecorderUsed: true;
}

export interface MotionFrameArtifact extends PngArtifact {
  readonly frameIndex: number;
  readonly targetOffsetMs: number;
  readonly observedOffsetMs: number;
  readonly capturedAt: string;
}

export interface MotionTransition extends PixelDifference {
  readonly fromFrame: number;
  readonly toFrame: number;
  readonly elapsedMs: number;
}

export interface MotionSeriesMetrics {
  readonly requestedDurationMs: number;
  readonly observedDurationMs: number;
  readonly requestedIntervalMs: number;
  readonly transitionCount: number;
  readonly changedTransitionCount: number;
  readonly maximumMismatchRatio: number;
  readonly meanMismatchRatio: number;
  readonly transitions: readonly MotionTransition[];
  readonly region: PixelCrop | null;
}

export interface OfficialBrowserCapture {
  readonly capturedAt: string;
  readonly pageUrl: string;
  readonly browserPerformanceOriginMs: number;
  readonly bundleEvidence: {
    readonly url: string;
    readonly status: number;
    readonly resourceType: string;
    readonly headers: Readonly<Record<string, string>>;
    readonly performanceEntry: unknown;
    readonly responseBodyRead: false;
    readonly responseBodyStored: false;
  };
  readonly canvasInventory: readonly unknown[];
  readonly sceneSetupEvidence: OfficialSceneSetupEvidence;
  readonly staticMedia: PngArtifact & {
    readonly representativeFrameIndex: number;
  };
  readonly motionVideo: MotionVideoArtifact;
  readonly motionFrames: readonly MotionFrameArtifact[];
  readonly motionPixelMetrics: MotionSeriesMetrics;
  readonly routeMotionPixelMetrics: MotionSeriesMetrics;
  readonly runtimeErrors: {
    readonly page: readonly unknown[];
    readonly console: readonly unknown[];
    readonly request: readonly unknown[];
  };
}
