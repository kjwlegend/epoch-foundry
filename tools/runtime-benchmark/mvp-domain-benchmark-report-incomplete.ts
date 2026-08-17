import {
  DOMAIN_REPLAY_CHECKPOINT_IDS,
  FRONTIER_CONTINUITY_CHECKPOINT_IDS,
  LOAD_TOTAL_BUDGET_MS,
  MVP_DOMAIN_FIXTURE,
  SAVE_TOTAL_BUDGET_MS,
  SIM_TICK_BUDGET_MS,
  SIM_UPS,
  WARMUP_TICKS
} from "./mvp-domain-benchmark-fixture";
import {
  summarizeMvpSamples
} from "./mvp-domain-benchmark-model";
import {
  contentVersionEvidence,
  unavailableWebEnvironment
} from "./mvp-domain-benchmark-environment";
import type { MvpValidatorEvidence } from "./mvp-domain-benchmark-fixture";
import type { MvpDomainBenchmarkReport } from "./mvp-domain-benchmark-report-model";

export function incompleteReport(
  environment: MvpDomainBenchmarkReport["environment"],
  reason: string,
  validator: MvpValidatorEvidence
): MvpDomainBenchmarkReport {
  const fullPlayableBlockers = [
    reason,
    "Full playable performance gate is IE because physical transport-to-supply wiring, production composition, browser Save V8 stages, headed Pixi/input and browser soak are absent."
  ];
  return {
    status: validator.status === "FAIL" ? "FAIL" : "INSUFFICIENT-EVIDENCE",
    measuredAt: new Date().toISOString(),
    command: process.argv,
    hashContract: {
      algorithm: "sha256",
      input: "exact-utf8-Simulation-serializeSaveGameV8-bytes",
      publicCombinedNote:
        "No combined public Simulation evidence is emitted when the route run is incomplete."
    },
    environment,
    fixture: {
      gateId: MVP_DOMAIN_FIXTURE.gateId,
      scenarioId: MVP_DOMAIN_FIXTURE.scenarioId,
      scenarioVersion: MVP_DOMAIN_FIXTURE.scenarioVersion,
      seed: MVP_DOMAIN_FIXTURE.seed,
      contentVersion: MVP_DOMAIN_FIXTURE.contentVersion,
      rulesetVersion: MVP_DOMAIN_FIXTURE.rulesetVersion,
      contentVersionEvidence: contentVersionEvidence(),
      saveSchemaVersion: MVP_DOMAIN_FIXTURE.saveSchemaVersion,
      worldGenerationVersion: MVP_DOMAIN_FIXTURE.worldGenerationVersion,
      validator,
      acceptanceManifestStatus: "planned",
      acceptanceReady: false,
      expectedStateHash: null,
      expectedCheckpointTicks: null,
      replayCheckpointIds: DOMAIN_REPLAY_CHECKPOINT_IDS,
      frontierContinuityCheckpointIds: FRONTIER_CONTINUITY_CHECKPOINT_IDS
    },
    replay: {
      status: "INSUFFICIENT-EVIDENCE",
      domainOnly: true,
      diagnosticOnly: true,
      notAcceptanceEvidence: true,
      measured: false,
      commandCount: 0,
      eventCount: 0,
      commandSequence: [],
      checkpoints: [],
      finalStateHash: null,
      finalSaveBytes: null,
      baseEventOrderValid: false,
      civilizationEventOrderValid: false,
      baseEventSequence: [],
      civilizationEventSequence: [],
      baseEventSegmentStartIndices: [],
      civilizationEventSegmentStartIndices: [],
      noCrossRestoreEventIdAuthority: true,
      noCrossChannelOrderingClaim: true,
      frontierContinuity: {
        status: "INSUFFICIENT-EVIDENCE",
        measured: false,
        checkpoints: [],
        outageGraceTicksObserved: [],
        outageTick81PausedOrLost: false,
        restorePreservedFrontier: false,
        restoreEmittedNoEraOrGrantEvents: false,
        supplyRecoveredOnlyAfterRecoveryDelivery: false,
        noCrossChannelOrderingClaim: true,
        reason
      },
      instrumentationParity: {
        status: "INSUFFICIENT-EVIDENCE",
        harnessSelfCheck: "FAIL",
        coverage: "harness-self-check-only",
        h1EqualsH2: false,
        seedOn: MVP_DOMAIN_FIXTURE.seed,
        seedOff: MVP_DOMAIN_FIXTURE.seed,
        commandSequenceOn: [],
        commandSequenceOff: [],
        stateHashOn: "",
        stateHashOff: "",
        baseEventsOn: [],
        baseEventsOff: [],
        civilizationEventsOn: [],
        civilizationEventsOff: [],
        baseEventSegmentStartIndicesOn: [],
        baseEventSegmentStartIndicesOff: [],
        civilizationEventSegmentStartIndicesOn: [],
        civilizationEventSegmentStartIndicesOff: [],
        hashInputScopeOn: "exact-utf8-Simulation-serializeSaveGameV8-bytes",
        hashInputScopeOff: "exact-utf8-Simulation-serializeSaveGameV8-bytes",
        saveInputScopeOn: "public-combined-Simulation-with-MVP-options",
        saveInputScopeOff: "public-combined-Simulation-with-MVP-options",
        productionInstrumentationSwitch: "missing"
      },
      reason
    },
    sim: {
      status: "INSUFFICIENT-EVIDENCE",
      diagnosticOnly: true,
      notAcceptanceEvidence: true,
      thresholdEvaluation: "not-evaluated-public-domain-input",
      ups: SIM_UPS,
      warmupSamples: WARMUP_TICKS,
      sampleTicks: 0,
      tick: summarizeMvpSamples([]),
      p95BudgetMs: SIM_TICK_BUDGET_MS,
      observedBelowBudget: null,
      diagnosticThresholdObservation: {
        p95Ms: null,
        budgetMs: SIM_TICK_BUDGET_MS,
        belowBudget: null,
        overBudget: null
      },
      commandCount: 0,
      eventCount: 0
    },
    save: {
      status: "INSUFFICIENT-EVIDENCE",
      coverage: "domain-only",
      diagnosticOnly: true,
      notAcceptanceEvidence: true,
      thresholdEvaluation: "not-evaluated-public-domain-input",
      iterations: 0,
      save: {
        totalDomainP95Ms: null,
        encodeP95Ms: null,
        validateP95Ms: null,
        idbCommitP95Ms: null,
        hardBudgetMs: SAVE_TOTAL_BUDGET_MS
      },
      load: {
        totalDomainP95Ms: null,
        readP95Ms: null,
        decodeP95Ms: null,
        validateP95Ms: null,
        constructP95Ms: null,
        firstRenderP95Ms: null,
        hardBudgetMs: LOAD_TOTAL_BUDGET_MS
      },
      reason
    },
    v7Protection: {
      status: "INSUFFICIENT-EVIDENCE",
      inputVariant: "whitespace-and-key-order-variant",
      rawBytesPreserved: false,
      rejectedByV8Boundary: false,
      errorType: null
    },
    fullPlayablePerfGate: {
      status: "INSUFFICIENT-EVIDENCE",
      blockers: fullPlayableBlockers
    },
    web: {
      status: "INSUFFICIENT-EVIDENCE",
      environment: unavailableWebEnvironment(),
      blockers: fullPlayableBlockers
    },
    memory: {
      status: "INSUFFICIENT-EVIDENCE",
      blockers: [reason]
    },
    ownerRequests: [
      {
        owner: "AG-04",
        priority: "P0",
        reason,
        requestedBoundary: "Repair or expose the missing domain public API without substituting a proxy."
      },
      {
        owner: "AG-05",
        priority: "P1",
        reason: "Full playable performance gate is IE.",
        requestedBoundary: "Expose the QA-only browser composition boundary after the domain candidate is executable."
      },
      {
        owner: "AG-11",
        priority: "P1",
        reason: "No PASS is possible while the domain validator or execution is incomplete.",
        requestedBoundary: "Keep the independent verdict fail-closed and attach the raw failure."
      }
    ]
  };
}
