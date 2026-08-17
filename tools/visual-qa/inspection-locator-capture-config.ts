import type { GridPosition } from "@fluxloom/sim";
import {
  LOCAL_FLOW_DIAGNOSTIC_PROFILES,
  LOCAL_FLOW_DIAGNOSTIC_SURFACES,
  type LocalFlowDiagnosticProfile,
  type LocalFlowDiagnosticSurface
} from "./local-flow-diagnostic-capture-config";
import {
  LOCAL_FLOW_DIAGNOSTIC_FIXTURE_DEFINITIONS,
  type LocalFlowDiagnosticFixtureDefinition,
  type LocalFlowDiagnosticFixtureId
} from "./local-flow-diagnostic-fixtures";

export type InspectionLocatorFixtureId =
  | "extractor-blocked-output"
  | "processor-invalid-input";

export interface InspectionLocatorScenario {
  readonly fixture:
    LocalFlowDiagnosticFixtureDefinition & {
      readonly id: InspectionLocatorFixtureId;
    };
  readonly slotIndex: 0 | 1;
  readonly targetPosition: GridPosition;
  readonly expectedFailureCopy: string;
}

export interface InspectionLocatorCapturePlan {
  readonly id: string;
  readonly filename: string;
  readonly fixture: LocalFlowDiagnosticFixtureDefinition;
  readonly scenario: InspectionLocatorScenario;
  readonly surface: LocalFlowDiagnosticSurface;
  readonly profile: LocalFlowDiagnosticProfile;
}

export interface InspectionLocatorCaptureIdentity {
  readonly id: string;
  readonly stateId: string;
  readonly surfaceId: string;
  readonly profile: { readonly id: string };
  readonly sha256: string;
}

export const INSPECTION_LOCATOR_SCENARIOS:
  readonly InspectionLocatorScenario[] = [
    scenario(
      "extractor-blocked-output",
      1,
      { x: -5, y: 0 },
      "第一接收格已占用"
    ),
    scenario(
      "processor-invalid-input",
      0,
      { x: -4, y: 4 },
      "该机器不接收此材料"
    )
  ];

export const INSPECTION_LOCATOR_SURFACES:
  readonly LocalFlowDiagnosticSurface[] =
  LOCAL_FLOW_DIAGNOSTIC_SURFACES.filter(
    ({ id }) =>
      id === "desktop-zoom-050" ||
      id === "mobile-zoom-050"
  );

export const INSPECTION_LOCATOR_PROFILES =
  LOCAL_FLOW_DIAGNOSTIC_PROFILES;

export function createInspectionLocatorCapturePlans():
  readonly InspectionLocatorCapturePlan[] {
  return INSPECTION_LOCATOR_SCENARIOS.flatMap((entry) =>
    INSPECTION_LOCATOR_SURFACES.flatMap((surface) =>
      INSPECTION_LOCATOR_PROFILES.map((profile) => ({
        id: `${entry.fixture.id}--slot-${entry.slotIndex}--${surface.id}--${profile.id}`,
        filename: `${entry.fixture.id}--slot-${entry.slotIndex}--${surface.id}--${profile.id}.png`,
        fixture: entry.fixture,
        scenario: entry,
        surface,
        profile
      }))
    )
  );
}

export function inspectionLocatorCoverageFailures(
  captures: readonly InspectionLocatorCaptureIdentity[]
): readonly string[] {
  const expected = new Set(
    createInspectionLocatorCapturePlans().map(planKey)
  );
  const counts = new Map<string, number>();
  for (const capture of captures) {
    const key = captureKey(capture);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const failures: string[] = [];
  for (const key of [...expected].sort()) {
    const count = counts.get(key) ?? 0;
    if (count === 0) failures.push(`${key}:missing`);
    if (count > 1) failures.push(`${key}:duplicate-${count}`);
  }
  for (const key of [...counts.keys()].sort()) {
    if (!expected.has(key)) failures.push(`${key}:unexpected`);
  }
  return failures;
}

export function noOpInspectionLocatorProfiles(
  captures: readonly InspectionLocatorCaptureIdentity[]
): readonly string[] {
  const failures: string[] = [];
  for (const scenarioValue of INSPECTION_LOCATOR_SCENARIOS) {
    for (const surface of INSPECTION_LOCATOR_SURFACES) {
      const group = captures.filter(
        ({ stateId, surfaceId }) =>
          stateId === scenarioValue.fixture.id &&
          surfaceId === surface.id
      );
      const defaultHash = group.find(
        ({ profile }) => profile.id === "default"
      )?.sha256;
      if (!defaultHash) {
        failures.push(
          `${scenarioValue.fixture.id}:${surface.id}:missing-default`
        );
        continue;
      }
      for (const profile of INSPECTION_LOCATOR_PROFILES) {
        if (!profile.requiresStaticDifferenceFromDefault) continue;
        const capture = group.find(
          (candidate) => candidate.profile.id === profile.id
        );
        if (!capture) {
          failures.push(
            `${scenarioValue.fixture.id}:${surface.id}:${profile.id}:missing`
          );
        } else if (capture.sha256 === defaultHash) {
          failures.push(
            `${scenarioValue.fixture.id}:${surface.id}:${profile.id}:no-op`
          );
        }
      }
    }
  }
  return failures;
}

function scenario(
  id: InspectionLocatorFixtureId,
  slotIndex: 0 | 1,
  targetPosition: GridPosition,
  expectedFailureCopy: string
): InspectionLocatorScenario {
  const fixture =
    LOCAL_FLOW_DIAGNOSTIC_FIXTURE_DEFINITIONS.find(
      (candidate) => candidate.id === id
    );
  if (!fixture || !isInspectionLocatorFixture(fixture)) {
    throw new Error(`Missing locator fixture ${id}`);
  }
  if (fixture.groundTruth.firstFailureIndex !== slotIndex) {
    throw new Error(`${id} locator slot is not the first failure`);
  }
  return {
    fixture,
    slotIndex,
    targetPosition: { ...targetPosition },
    expectedFailureCopy
  };
}

function isInspectionLocatorFixture(
  fixture: LocalFlowDiagnosticFixtureDefinition
): fixture is LocalFlowDiagnosticFixtureDefinition & {
  readonly id: InspectionLocatorFixtureId;
} {
  return (
    fixture.id === "extractor-blocked-output" ||
    fixture.id === "processor-invalid-input"
  );
}

function planKey(plan: InspectionLocatorCapturePlan): string {
  return `${plan.fixture.id}:${plan.surface.id}:${plan.profile.id}`;
}

function captureKey(
  capture: InspectionLocatorCaptureIdentity
): string {
  return `${capture.stateId}:${capture.surfaceId}:${capture.profile.id}`;
}

export function isInspectionLocatorFixtureId(
  value: LocalFlowDiagnosticFixtureId
): value is InspectionLocatorFixtureId {
  return (
    value === "extractor-blocked-output" ||
    value === "processor-invalid-input"
  );
}
