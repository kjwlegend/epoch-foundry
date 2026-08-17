import {
  LOCAL_FLOW_DIAGNOSTIC_FIXTURE_DEFINITIONS,
  type LocalFlowDiagnosticFixtureDefinition,
  type LocalFlowDiagnosticFixtureId
} from "./local-flow-diagnostic-fixtures";
import type {
  VisualCaptureExtractorArt,
  VisualCaptureMachineArt
} from "./visual-capture-config";

export type LocalFlowDiagnosticProfileId =
  | "default"
  | "achromatopsia"
  | "contrast-more"
  | "reduced-motion";

export type LocalFlowDiagnosticSurfaceId =
  | "desktop-zoom-100"
  | "desktop-zoom-050"
  | "mobile-zoom-100"
  | "mobile-zoom-050";

export interface LocalFlowDiagnosticProfile {
  readonly id: LocalFlowDiagnosticProfileId;
  readonly label: string;
  readonly visionDeficiency: "none" | "achromatopsia";
  readonly prefersContrast: "no-preference" | "more";
  readonly reducedMotion: "no-preference" | "reduce";
  readonly requiresStaticDifferenceFromDefault: boolean;
}

export interface LocalFlowDiagnosticSurface {
  readonly id: LocalFlowDiagnosticSurfaceId;
  readonly viewport: {
    readonly width: number;
    readonly height: number;
  };
  readonly zoomControl: "default" | "min";
  readonly expectedZoom: 1 | 0.5;
}

export interface LocalFlowDiagnosticCapturePlan {
  readonly id: string;
  readonly filename: string;
  readonly fixture: LocalFlowDiagnosticFixtureDefinition;
  readonly surface: LocalFlowDiagnosticSurface;
  readonly profile: LocalFlowDiagnosticProfile;
}

export interface LocalFlowDiagnosticCaptureEnvironment {
  readonly deviceScaleFactor: 1;
  readonly locale: "zh-CN";
  readonly colorScheme: "dark";
  readonly machineArt: VisualCaptureMachineArt;
  readonly extractorArt: VisualCaptureExtractorArt;
}

export const LOCAL_FLOW_DIAGNOSTIC_CAPTURE_ENVIRONMENT:
  LocalFlowDiagnosticCaptureEnvironment = {
    deviceScaleFactor: 1,
    locale: "zh-CN",
    colorScheme: "dark",
    machineArt: "procedural",
    extractorArt: "rotated-v0"
  };

export const LOCAL_FLOW_DIAGNOSTIC_PROFILES:
  readonly LocalFlowDiagnosticProfile[] = [
    {
      id: "default",
      label: "Default",
      visionDeficiency: "none",
      prefersContrast: "no-preference",
      reducedMotion: "no-preference",
      requiresStaticDifferenceFromDefault: false
    },
    {
      id: "achromatopsia",
      label: "Achromatopsia",
      visionDeficiency: "achromatopsia",
      prefersContrast: "no-preference",
      reducedMotion: "no-preference",
      requiresStaticDifferenceFromDefault: true
    },
    {
      id: "contrast-more",
      label: "High contrast",
      visionDeficiency: "none",
      prefersContrast: "more",
      reducedMotion: "no-preference",
      requiresStaticDifferenceFromDefault: true
    },
    {
      id: "reduced-motion",
      label: "Reduced motion",
      visionDeficiency: "none",
      prefersContrast: "no-preference",
      reducedMotion: "reduce",
      requiresStaticDifferenceFromDefault: false
    }
  ];

export const LOCAL_FLOW_DIAGNOSTIC_SURFACES:
  readonly LocalFlowDiagnosticSurface[] = [
    {
      id: "desktop-zoom-100",
      viewport: { width: 1440, height: 900 },
      zoomControl: "default",
      expectedZoom: 1
    },
    {
      id: "desktop-zoom-050",
      viewport: { width: 1440, height: 900 },
      zoomControl: "min",
      expectedZoom: 0.5
    },
    {
      id: "mobile-zoom-100",
      viewport: { width: 390, height: 844 },
      zoomControl: "default",
      expectedZoom: 1
    },
    {
      id: "mobile-zoom-050",
      viewport: { width: 390, height: 844 },
      zoomControl: "min",
      expectedZoom: 0.5
    }
  ];

export function createLocalFlowDiagnosticCapturePlans():
  readonly LocalFlowDiagnosticCapturePlan[] {
  return LOCAL_FLOW_DIAGNOSTIC_FIXTURE_DEFINITIONS.flatMap(
    (fixture) =>
      LOCAL_FLOW_DIAGNOSTIC_SURFACES.flatMap((surface) =>
        LOCAL_FLOW_DIAGNOSTIC_PROFILES.map((profile) => ({
          id: `${fixture.id}--${surface.id}--${profile.id}`,
          filename: `${fixture.id}--${surface.id}--${profile.id}.png`,
          fixture,
          surface,
          profile
        }))
      )
  );
}

export interface LocalFlowCaptureIdentity {
  readonly stateId: string;
  readonly surfaceId: string;
  readonly profile: { readonly id: string };
}

export function localFlowCaptureCoverageFailures(
  captures: readonly LocalFlowCaptureIdentity[]
): readonly string[] {
  const expectedKeys = new Set(
    createLocalFlowDiagnosticCapturePlans().map(planKey)
  );
  const counts = new Map<string, number>();
  for (const capture of captures) {
    const key = captureKey(capture);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const failures: string[] = [];
  for (const key of [...expectedKeys].sort()) {
    const count = counts.get(key) ?? 0;
    if (count === 0) failures.push(`${key}:missing`);
    if (count > 1) failures.push(`${key}:duplicate-${count}`);
  }
  for (const key of [...counts.keys()].sort()) {
    if (!expectedKeys.has(key)) failures.push(`${key}:unexpected`);
  }
  return failures;
}

export function noOpLocalFlowDiagnosticProfiles(
  captures: readonly (
    LocalFlowCaptureIdentity & {
      readonly sha256: string;
    }
  )[]
): readonly string[] {
  const failures: string[] = [];
  for (const fixture of LOCAL_FLOW_DIAGNOSTIC_FIXTURE_DEFINITIONS) {
    for (const surface of LOCAL_FLOW_DIAGNOSTIC_SURFACES) {
      const group = captures.filter(
        ({ stateId, surfaceId }) =>
          stateId === fixture.id && surfaceId === surface.id
      );
      const defaultHash = group.find(
        ({ profile }) => profile.id === "default"
      )?.sha256;
      if (!defaultHash) {
        failures.push(
          `${fixture.id}:${surface.id}:missing-default`
        );
        continue;
      }
      for (const profile of LOCAL_FLOW_DIAGNOSTIC_PROFILES) {
        if (!profile.requiresStaticDifferenceFromDefault) {
          continue;
        }
        const capture = group.find(
          (candidate) =>
            candidate.profile.id === profile.id
        );
        if (!capture) {
          failures.push(
            `${fixture.id}:${surface.id}:${profile.id}:missing`
          );
        } else if (capture.sha256 === defaultHash) {
          failures.push(
            `${fixture.id}:${surface.id}:${profile.id}:no-op`
          );
        }
      }
    }
  }
  return failures;
}

function planKey(
  plan: LocalFlowDiagnosticCapturePlan
): string {
  return `${plan.fixture.id}:${plan.surface.id}:${plan.profile.id}`;
}

function captureKey(
  capture: LocalFlowCaptureIdentity
): string {
  return `${capture.stateId}:${capture.surfaceId}:${capture.profile.id}`;
}

export function isLocalFlowDiagnosticFixtureId(
  value: string
): value is LocalFlowDiagnosticFixtureId {
  return LOCAL_FLOW_DIAGNOSTIC_FIXTURE_DEFINITIONS.some(
    ({ id }) => id === value
  );
}
