import type {
  MvpFrontierContinuityEvidence,
  MvpInstrumentationEvidence,
  MvpReplayRun,
  MvpValidatorEvidence,
  MvpV7ProtectionEvidence
} from "./mvp-domain-benchmark-fixture";
import type { MvpBenchmarkStatus, MvpSampleStatistics } from "./mvp-domain-benchmark-model";
import type { MvpSaveStageReport } from "./mvp-domain-benchmark-save";

export interface MvpContentVersionEvidence {
  readonly publicSimulationContentVersion: string;
  readonly mvpDefinitionContentVersion: string;
  readonly publicSimulationRulesetVersion: string;
  readonly mvpDefinitionRulesetVersion: string;
  readonly publicContentVersionCompatible: boolean;
  readonly publicRulesetVersionCompatible: boolean;
  readonly publicVersionCompatible: boolean;
}

export interface MvpWebEnvironment {
  readonly status: "unavailable";
  readonly measured: false;
  readonly browser: null;
  readonly headed: null;
  readonly gpu: null;
  readonly webgl: null;
  readonly viewport: null;
}

export interface MvpReportEnvironment {
  readonly node: string;
  readonly platform: NodeJS.Platform;
  readonly arch: string;
  readonly cpu: string | null;
  readonly candidateHead: string | null;
  readonly toolSourceBaselineCommit: string;
  readonly toolSourceBaselineRelation:
    | "aee806c-ancestor"
    | "not-ancestor"
    | "unavailable";
  readonly toolSourceBaselineProductionManifestLock:
    "zero" | "present" | "unavailable";
  readonly toolSourceBaselineProductionManifestLockPaths: readonly string[];
  readonly toolSourceBaselineProductionManifestLockScope:
    | "tool-source-baseline-to-candidate-head-tree-diff"
    | "unavailable";
  readonly workspaceProductionManifestLockDiff:
    "zero" | "present" | "unavailable";
  readonly workspaceProductionManifestLockDiffPaths: readonly string[];
  readonly workspaceProductionManifestLockDiffScope:
    | "staged-unstaged-untracked-relative-to-head"
    | "unavailable";
}

export interface MvpOwnerRequest {
  readonly owner: "AG-04" | "AG-05" | "AG-11";
  readonly priority: "P0" | "P1";
  readonly reason: string;
  readonly requestedBoundary: string;
}

export interface MvpDomainBenchmarkReport {
  readonly status: MvpBenchmarkStatus;
  readonly measuredAt: string;
  readonly command: readonly string[];
  readonly hashContract: {
    readonly algorithm: "sha256";
    readonly input: "exact-utf8-Simulation-serializeSaveGameV8-bytes";
    readonly publicCombinedNote: string;
  };
  readonly environment: MvpReportEnvironment;
  readonly fixture: {
    readonly gateId: string;
    readonly scenarioId: string;
    readonly scenarioVersion: number;
    readonly seed: number;
    readonly contentVersion: string;
    readonly rulesetVersion: string;
    readonly contentVersionEvidence: MvpContentVersionEvidence;
    readonly saveSchemaVersion: number;
    readonly worldGenerationVersion: number;
    readonly validator: MvpValidatorEvidence;
    readonly acceptanceManifestStatus: "planned";
    readonly acceptanceReady: false;
    readonly expectedStateHash: null;
    readonly expectedCheckpointTicks: null;
    readonly replayCheckpointIds: readonly string[];
    readonly frontierContinuityCheckpointIds: readonly string[];
  };
  readonly replay: {
    readonly status: MvpBenchmarkStatus;
    readonly domainOnly: true;
    readonly diagnosticOnly: true;
    readonly notAcceptanceEvidence: true;
    readonly measured: boolean;
    readonly commandCount: number;
    readonly eventCount: number;
    readonly commandSequence: readonly string[];
    readonly checkpoints: MvpReplayRun["checkpoints"];
    readonly finalStateHash: string | null;
    readonly finalSaveBytes: number | null;
    readonly baseEventOrderValid: boolean;
    readonly civilizationEventOrderValid: boolean;
    readonly baseEventSequence: MvpReplayRun["baseEvents"];
    readonly civilizationEventSequence: MvpReplayRun["civilizationEvents"];
    readonly baseEventSegmentStartIndices: readonly number[];
    readonly civilizationEventSegmentStartIndices: readonly number[];
    readonly noCrossRestoreEventIdAuthority: true;
    readonly noCrossChannelOrderingClaim: true;
    readonly frontierContinuity: MvpFrontierContinuityEvidence;
    readonly instrumentationParity: MvpInstrumentationEvidence;
    readonly reason: string;
  };
  readonly sim: {
    readonly status: MvpBenchmarkStatus;
    readonly diagnosticOnly: true;
    readonly notAcceptanceEvidence: true;
    readonly thresholdEvaluation: "not-evaluated-public-domain-input";
    readonly ups: number;
    readonly warmupSamples: number;
    readonly sampleTicks: number;
    readonly tick: MvpSampleStatistics;
    readonly p95BudgetMs: number;
    readonly observedBelowBudget: boolean | null;
    readonly diagnosticThresholdObservation: {
      readonly p95Ms: number | null;
      readonly budgetMs: number;
      readonly belowBudget: boolean | null;
      readonly overBudget: boolean | null;
    };
    readonly commandCount: number;
    readonly eventCount: number;
  };
  readonly save: MvpSaveStageReport;
  readonly v7Protection: MvpV7ProtectionEvidence;
  readonly fullPlayablePerfGate: {
    readonly status: "INSUFFICIENT-EVIDENCE";
    readonly blockers: readonly string[];
  };
  readonly web: {
    readonly status: "INSUFFICIENT-EVIDENCE";
    readonly environment: MvpWebEnvironment;
    readonly blockers: readonly string[];
  };
  readonly memory: {
    readonly status: "INSUFFICIENT-EVIDENCE";
    readonly blockers: readonly string[];
  };
  readonly ownerRequests: readonly MvpOwnerRequest[];
}
