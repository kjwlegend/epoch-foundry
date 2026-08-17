import type { GridPosition } from "@fluxloom/sim";

export const M33_F5_FIXTURE_SEED = 0x4f1a2b3c;
export const M33_F5_SCHEMA_VERSION = 7;
export const M33_F5_DISTRIBUTION_VERSION = 4;
export const M33_F5_CONTENT_VERSION = "materials.1.3.0";
export const M33_F5_RULESET_VERSION = "materials.1.3.0";

export const M33_F5_TASK_IDS = [
  "m33-f5-t1-new-workshop",
  "m33-f5-t2-forestry",
  "m33-f5-t3-surface-comparison",
  "m33-f5-t4-block-and-recover",
  "m33-f5-t6-throughput"
] as const;

export type M33F5TaskId = (typeof M33_F5_TASK_IDS)[number];

export interface M33F5CameraSuggestion {
  readonly center: GridPosition;
  readonly zoom: number;
  readonly focusPosition: GridPosition;
  readonly openInspector: boolean;
}

export interface M33F5PublicAssertion {
  readonly id: string;
  readonly expectation: string;
}

export interface M33F5FixtureDefinition {
  readonly id: M33F5TaskId;
  readonly task: "T1" | "T2" | "T3" | "T4" | "T6";
  readonly title: string;
  readonly filename: `${M33F5TaskId}.save.json`;
  readonly camera: M33F5CameraSuggestion;
  readonly initialFacts: readonly string[];
  readonly publicAssertions: readonly M33F5PublicAssertion[];
}

export interface M33F5Qualification {
  readonly status: "ready" | "blocked";
  readonly capabilityGaps: readonly M33F5CapabilityGap[];
}

export interface M33F5CapabilityGap {
  readonly id: string;
  readonly measuredFacts: {
    readonly surfaceTheoreticalPerMinute: number;
    readonly stableActualPerMinute: number;
    readonly beltCapacityPerMinute: number;
  };
  readonly missingCapabilities: readonly [
    "split-routing",
    "parallel-processor-routing"
  ];
  readonly protocolConsequence: string;
  readonly resolutionGate: string;
}

export interface M33F5FixtureManifestEntry
  extends M33F5FixtureDefinition {
  readonly schemaVersion: number;
  readonly contentVersion: string;
  readonly rulesetVersion: string;
  readonly distributionVersion: number;
  readonly seed: number;
  readonly tick: number;
  readonly saveBytes: number;
  readonly saveSha256: string;
  readonly artifactRole:
    | "executable-task-start"
    | "capability-gap-evidence";
  readonly qualification: M33F5Qualification;
}

export interface M33F5FixtureManifest {
  readonly format: "fluxloom-m33-f5-fixture-manifest";
  readonly manifestVersion: 1;
  readonly protocol: string;
  readonly packId: "m3-3-f5-prep-02";
  readonly seed: number;
  readonly schemaVersion: number;
  readonly contentVersion: string;
  readonly rulesetVersion: string;
  readonly distributionVersion: number;
  readonly artifactCount: 5;
  readonly executableFixtureCount: 4;
  readonly capabilityGapEvidenceCount: 1;
  readonly allFixturesQualified: boolean;
  readonly fixtures: readonly M33F5FixtureManifestEntry[];
}
