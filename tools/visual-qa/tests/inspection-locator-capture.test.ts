import { describe, expect, it } from "vitest";
import {
  createInspectionLocatorCapturePlans,
  inspectionLocatorCoverageFailures,
  INSPECTION_LOCATOR_PROFILES,
  INSPECTION_LOCATOR_SCENARIOS,
  INSPECTION_LOCATOR_SURFACES,
  noOpInspectionLocatorProfiles
} from "../inspection-locator-capture-config";
import {
  assertInspectionLocatorByteDeterminism
} from "../inspection-locator-gate-validation";
import {
  assertInspectionLocatorAuthority,
  type InspectionLocatorAuthority
} from "../inspection-locator-page-state";

describe("inspection locator active-state capture", () => {
  it("builds exactly two fixtures by two zoom-0.5 surfaces by four profiles", () => {
    const plans = createInspectionLocatorCapturePlans();

    expect(plans).toHaveLength(16);
    expect(new Set(plans.map(({ id }) => id)).size).toBe(16);
    expect(
      new Set(plans.map(({ filename }) => filename)).size
    ).toBe(16);
    expect(
      INSPECTION_LOCATOR_SCENARIOS.map(
        ({ fixture, slotIndex, targetPosition }) => ({
          fixtureId: fixture.id,
          failureIndex:
            fixture.groundTruth.firstFailureIndex,
          slotIndex,
          targetPosition
        })
      )
    ).toEqual([
      {
        fixtureId: "extractor-blocked-output",
        failureIndex: 1,
        slotIndex: 1,
        targetPosition: { x: -5, y: 0 }
      },
      {
        fixtureId: "processor-invalid-input",
        failureIndex: 0,
        slotIndex: 0,
        targetPosition: { x: -4, y: 4 }
      }
    ]);
    expect(INSPECTION_LOCATOR_SURFACES).toEqual([
      {
        id: "desktop-zoom-050",
        viewport: { width: 1440, height: 900 },
        zoomControl: "min",
        expectedZoom: 0.5
      },
      {
        id: "mobile-zoom-050",
        viewport: { width: 390, height: 844 },
        zoomControl: "min",
        expectedZoom: 0.5
      }
    ]);
    expect(
      INSPECTION_LOCATOR_PROFILES.map(({ id }) => id)
    ).toEqual([
      "default",
      "achromatopsia",
      "contrast-more",
      "reduced-motion"
    ]);
    expect(
      plans.every(
        ({ surface }) => surface.expectedZoom === 0.5
      )
    ).toBe(true);
  });

  it("detects missing, duplicate, unexpected, and no-op cells", () => {
    const plans = createInspectionLocatorCapturePlans();
    const captures = plans.map((plan) => {
      const base = `${plan.fixture.id}:${plan.surface.id}`;
      return {
        id: plan.id,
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

    expect(inspectionLocatorCoverageFailures(captures)).toEqual(
      []
    );
    expect(noOpInspectionLocatorProfiles(captures)).toEqual(
      []
    );
    expect(
      inspectionLocatorCoverageFailures(captures.slice(1))
    ).toEqual([
      `${plans[0]?.fixture.id}:${plans[0]?.surface.id}:${plans[0]?.profile.id}:missing`
    ]);
    expect(
      inspectionLocatorCoverageFailures([
        ...captures,
        captures[0]!
      ])
    ).toEqual([
      `${plans[0]?.fixture.id}:${plans[0]?.surface.id}:${plans[0]?.profile.id}:duplicate-2`
    ]);
    expect(
      inspectionLocatorCoverageFailures([
        ...captures,
        {
          id: "unexpected",
          stateId: "unexpected",
          surfaceId: "desktop-zoom-050",
          profile: { id: "default" },
          sha256: "unexpected"
        }
      ])
    ).toEqual([
      "unexpected:desktop-zoom-050:default:unexpected"
    ]);

    const noOp = captures.map((capture) =>
      capture.stateId === "extractor-blocked-output" &&
      capture.surfaceId === "desktop-zoom-050" &&
      capture.profile.id === "contrast-more"
        ? {
            ...capture,
            sha256:
              "extractor-blocked-output:desktop-zoom-050:default"
          }
        : capture
    );
    expect(noOpInspectionLocatorProfiles(noOp)).toEqual([
      "extractor-blocked-output:desktop-zoom-050:contrast-more:no-op"
    ]);
  });

  it("requires every screenshot hash to match in the second pass", () => {
    const first = [
      { id: "a", sha256: "hash-a" },
      { id: "b", sha256: "hash-b" }
    ];
    expect(() =>
      assertInspectionLocatorByteDeterminism(first, [
        ...first
      ])
    ).not.toThrow();
    expect(() =>
      assertInspectionLocatorByteDeterminism(first, [
        { id: "a", sha256: "changed" },
        { id: "c", sha256: "hash-c" }
      ])
    ).toThrow(/not byte deterministic.*changed.*missing.*unexpected/);
  });

  it("rejects locator state that changes selection or leaves the large inspector", () => {
    const plan = createInspectionLocatorCapturePlans()[0]!;
    const valid: InspectionLocatorAuthority = {
      locatorCount: 1,
      slotIndex: 1,
      position: "-5,0",
      failure: true,
      failureText: "第一故障：第一接收格已占用",
      selectedPosition: "-6,0",
      inspectionFocusPosition: "-5,0",
      buildingInspectorCount: 0,
      localFlowDiagnosticCount: 0,
      worldZoom: 0.5
    };

    expect(() =>
      assertInspectionLocatorAuthority(plan, valid)
    ).not.toThrow();
    expect(() =>
      assertInspectionLocatorAuthority(plan, {
        ...valid,
        selectedPosition: "-5,0"
      })
    ).toThrow(/changed runtime selection/);
    expect(() =>
      assertInspectionLocatorAuthority(plan, {
        ...valid,
        buildingInspectorCount: 1
      })
    ).toThrow(/left the large inspector mounted/);
  });
});
