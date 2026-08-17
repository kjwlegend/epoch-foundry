import {
  type AccessibilityProfile
} from "./accessibility-capture-config";
import {
  PLACEMENT_PREVIEW_STATES,
  type PlacementPreviewState
} from "./placement-preview-states";
import type {
  RendererArtStatus
} from "./capture-browser-state";
import type {
  VisualCaptureExtractorArt,
  VisualCaptureMachineArt
} from "./visual-capture-config";

export {
  createPlacementPreviewFixture
} from "./placement-preview-fixture";
export {
  PLACEMENT_PREVIEW_STATES
} from "./placement-preview-states";

export interface PlacementPreviewZoom {
  readonly id: "zoom-100" | "zoom-050";
  readonly control: "default" | "min";
  readonly expectedZoom: 1 | 0.5;
}

export interface PlacementPreviewCapturePlan {
  readonly id: string;
  readonly filename: string;
  readonly state: PlacementPreviewState;
  readonly profile: AccessibilityProfile;
  readonly zoom: PlacementPreviewZoom;
}

export type PlacementPreviewArtMode =
  | "candidate-v0"
  | "procedural";

export interface PlacementPreviewCaptureEnvironment {
  readonly viewport: {
    readonly width: number;
    readonly height: number;
  };
  readonly deviceScaleFactor: number;
  readonly locale: string;
  readonly colorScheme: "dark";
  readonly reducedMotion: "reduce";
  readonly artMode: PlacementPreviewArtMode;
  readonly machineArt: VisualCaptureMachineArt;
  readonly extractorArt: VisualCaptureExtractorArt;
}

const PLACEMENT_PREVIEW_BASE_ENVIRONMENT = {
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 2,
  locale: "zh-CN",
  colorScheme: "dark" as const,
  reducedMotion: "reduce" as const
};

export const PLACEMENT_PREVIEW_CAPTURE_ENVIRONMENT =
  createPlacementPreviewCaptureEnvironment("candidate-v0");

export function placementPreviewArtModeFromEnvironment(
  environment: NodeJS.ProcessEnv = process.env
): PlacementPreviewArtMode {
  const value =
    environment.FLUXLOOM_PLACEMENT_PREVIEW_ART ??
    "candidate-v0";
  if (value !== "candidate-v0" && value !== "procedural") {
    throw new Error(
      "FLUXLOOM_PLACEMENT_PREVIEW_ART must be candidate-v0 or procedural"
    );
  }
  return value;
}

export function createPlacementPreviewCaptureEnvironment(
  artMode = placementPreviewArtModeFromEnvironment()
): PlacementPreviewCaptureEnvironment {
  return {
    ...PLACEMENT_PREVIEW_BASE_ENVIRONMENT,
    artMode,
    machineArt:
      artMode === "candidate-v0"
        ? "candidate-v0"
        : "procedural",
    extractorArt:
      artMode === "candidate-v0"
        ? "turntable-v2"
        : "rotated-v0"
  };
}

export function expectedPlacementPreviewArtStatus(
  environment: PlacementPreviewCaptureEnvironment
): RendererArtStatus {
  return {
    requestedMachineArt: environment.machineArt,
    actualMachineArt: environment.machineArt,
    requestedExtractorArt: environment.extractorArt,
    actualExtractorArt: environment.extractorArt,
    fallback: null
  };
}

export function assertPlacementPreviewArtStatus(
  actual: RendererArtStatus,
  environment: PlacementPreviewCaptureEnvironment,
  captureId: string
): void {
  const expected = expectedPlacementPreviewArtStatus(environment);
  if (JSON.stringify(actual) === JSON.stringify(expected)) {
    return;
  }
  throw new Error(
    `${captureId} renderer art status mismatch: ${JSON.stringify({
      expected,
      actual
    })}`
  );
}

export const PLACEMENT_PREVIEW_PROFILES:
  readonly AccessibilityProfile[] = [
    {
      id: "default",
      label: "Default vision",
      visionDeficiency: "none",
      prefersContrast: "no-preference"
    },
    {
      id: "achromatopsia",
      label: "Achromatopsia",
      visionDeficiency: "achromatopsia",
      prefersContrast: "no-preference"
    },
    {
      id: "contrast-more",
      label: "Prefers contrast: more",
      visionDeficiency: "none",
      prefersContrast: "more"
    }
  ];

export const PLACEMENT_PREVIEW_ZOOMS:
  readonly PlacementPreviewZoom[] = [
    {
      id: "zoom-100",
      control: "default",
      expectedZoom: 1
    },
    {
      id: "zoom-050",
      control: "min",
      expectedZoom: 0.5
    }
  ];

export function createPlacementPreviewCapturePlans():
  readonly PlacementPreviewCapturePlan[] {
  return PLACEMENT_PREVIEW_STATES.flatMap((state) =>
    PLACEMENT_PREVIEW_ZOOMS.flatMap((zoom) =>
      PLACEMENT_PREVIEW_PROFILES.map((profile) => ({
        id: `${state.id}--${zoom.id}--${profile.id}`,
        filename: `${state.id}--${zoom.id}--${profile.id}.png`,
        state,
        zoom,
        profile
      }))
    )
  );
}

export function noOpPlacementPreviewProfiles(
  captures: readonly {
    readonly stateId: string;
    readonly zoomId: string;
    readonly sha256: string;
    readonly profile: { readonly id: string };
  }[]
): readonly string[] {
  const failures: string[] = [];
  for (const state of PLACEMENT_PREVIEW_STATES) {
    for (const zoom of PLACEMENT_PREVIEW_ZOOMS) {
      const group = captures.filter(
        ({ stateId, zoomId }) =>
          stateId === state.id && zoomId === zoom.id
      );
      const defaultHash = group.find(
        ({ profile }) => profile.id === "default"
      )?.sha256;
      if (!defaultHash) {
        failures.push(`${state.id}:${zoom.id}:missing-default`);
        continue;
      }
      for (const profile of PLACEMENT_PREVIEW_PROFILES) {
        if (profile.id === "default") continue;
        const hash = group.find(
          (capture) => capture.profile.id === profile.id
        )?.sha256;
        if (!hash) {
          failures.push(
            `${state.id}:${zoom.id}:${profile.id}:missing`
          );
        } else if (hash === defaultHash) {
          failures.push(
            `${state.id}:${zoom.id}:${profile.id}:no-op`
          );
        }
      }
    }
  }
  return failures;
}
