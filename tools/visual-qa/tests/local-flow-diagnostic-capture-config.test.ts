import { describe, expect, it } from "vitest";
import {
  LOCAL_FLOW_DIAGNOSTIC_CAPTURE_ENVIRONMENT,
  LOCAL_FLOW_DIAGNOSTIC_PROFILES,
  LOCAL_FLOW_DIAGNOSTIC_SURFACES,
  createLocalFlowDiagnosticCapturePlans,
  localFlowCaptureCoverageFailures,
  noOpLocalFlowDiagnosticProfiles
} from "../local-flow-diagnostic-capture-config";
import {
  LOCAL_FLOW_DIAGNOSTIC_FIXTURE_DEFINITIONS
} from "../local-flow-diagnostic-fixtures";

describe("local-flow diagnostic capture matrix", () => {
  it("builds the exact 12 x 4 x 4 capture plan", () => {
    const plans = createLocalFlowDiagnosticCapturePlans();

    expect(plans).toHaveLength(192);
    expect(new Set(plans.map(({ id }) => id)).size).toBe(192);
    expect(
      new Set(plans.map(({ filename }) => filename)).size
    ).toBe(192);
    for (const fixture of
      LOCAL_FLOW_DIAGNOSTIC_FIXTURE_DEFINITIONS) {
      expect(
        plans.filter(
          (plan) => plan.fixture.id === fixture.id
        )
      ).toHaveLength(16);
    }
    for (const surface of LOCAL_FLOW_DIAGNOSTIC_SURFACES) {
      expect(
        plans.filter(
          (plan) => plan.surface.id === surface.id
        )
      ).toHaveLength(48);
    }
    for (const profile of LOCAL_FLOW_DIAGNOSTIC_PROFILES) {
      expect(
        plans.filter(
          (plan) => plan.profile.id === profile.id
        )
      ).toHaveLength(48);
    }
  });

  it("fixes DPR1, procedural art, surfaces, and media profiles", () => {
    expect(
      LOCAL_FLOW_DIAGNOSTIC_CAPTURE_ENVIRONMENT
    ).toEqual({
      deviceScaleFactor: 1,
      locale: "zh-CN",
      colorScheme: "dark",
      machineArt: "procedural",
      extractorArt: "rotated-v0"
    });
    expect(LOCAL_FLOW_DIAGNOSTIC_SURFACES).toEqual([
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
    ]);
    expect(
      LOCAL_FLOW_DIAGNOSTIC_PROFILES.map(
        ({
          id,
          visionDeficiency,
          prefersContrast,
          reducedMotion
        }) => ({
          id,
          visionDeficiency,
          prefersContrast,
          reducedMotion
        })
      )
    ).toEqual([
      {
        id: "default",
        visionDeficiency: "none",
        prefersContrast: "no-preference",
        reducedMotion: "no-preference"
      },
      {
        id: "achromatopsia",
        visionDeficiency: "achromatopsia",
        prefersContrast: "no-preference",
        reducedMotion: "no-preference"
      },
      {
        id: "contrast-more",
        visionDeficiency: "none",
        prefersContrast: "more",
        reducedMotion: "no-preference"
      },
      {
        id: "reduced-motion",
        visionDeficiency: "none",
        prefersContrast: "no-preference",
        reducedMotion: "reduce"
      }
    ]);
  });

  it("rejects missing, duplicate, unexpected, and no-op capture cells", () => {
    const plans = createLocalFlowDiagnosticCapturePlans();
    const captures = plans.map((plan) => {
      const base = `${plan.fixture.id}:${plan.surface.id}`;
      return {
        stateId: plan.fixture.id,
        surfaceId: plan.surface.id,
        profile: { id: plan.profile.id },
        sha256:
          plan.profile.id === "achromatopsia"
            ? `${base}:achromatopsia`
            : plan.profile.id === "contrast-more"
              ? `${base}:contrast-more`
              : `${base}:default`
      };
    });
    expect(localFlowCaptureCoverageFailures(captures)).toEqual(
      []
    );
    expect(noOpLocalFlowDiagnosticProfiles(captures)).toEqual(
      []
    );

    expect(
      localFlowCaptureCoverageFailures(captures.slice(1))
    ).toEqual([
      `${plans[0]?.fixture.id}:${plans[0]?.surface.id}:${plans[0]?.profile.id}:missing`
    ]);
    expect(
      localFlowCaptureCoverageFailures([
        ...captures,
        captures[0]!
      ])
    ).toEqual([
      `${plans[0]?.fixture.id}:${plans[0]?.surface.id}:${plans[0]?.profile.id}:duplicate-2`
    ]);
    expect(
      localFlowCaptureCoverageFailures([
        ...captures,
        {
          stateId: "unexpected",
          surfaceId: "desktop-zoom-100",
          profile: { id: "default" }
        }
      ])
    ).toEqual([
      "unexpected:desktop-zoom-100:default:unexpected"
    ]);

    const noOpContrast = captures.map((capture) =>
      capture.stateId === "extractor-regrowing" &&
      capture.surfaceId === "desktop-zoom-100" &&
      capture.profile.id === "contrast-more"
        ? {
            ...capture,
            sha256:
              "extractor-regrowing:desktop-zoom-100:default"
          }
        : capture
    );
    expect(
      noOpLocalFlowDiagnosticProfiles(noOpContrast)
    ).toEqual([
      "extractor-regrowing:desktop-zoom-100:contrast-more:no-op"
    ]);
  });
});
