import {
  MVP_CIVILIZATION_DEFINITION,
  MVP_SCENARIO,
  MVP_SIMULATION_CONTENT,
  validateMvpContentAndScenario
} from "@fluxloom/content";
import {
  DOMAIN_REPLAY_CHECKPOINT_IDS,
  FRONTIER_CONTINUITY_CHECKPOINT_IDS,
  MVP_DOMAIN_FIXTURE,
  SIM_TICK_BUDGET_MS,
  type MvpValidatorEvidence
} from "./mvp-domain-benchmark-fixture";
import {
  compareDomainCollectionRuns,
  runDomainDeterministicReplay
} from "./mvp-domain-benchmark-deterministic-replay";
import { runFrontierContinuityProbe } from "./mvp-domain-benchmark-continuity";
import {
  buildOwnerRequests,
  diagnosticSimObservation,
  diagnosticSimShape,
  fullPlayablePerfBlockers,
  aggregateStatus,
  replayStatusFor,
  roundStatistics
} from "./mvp-domain-benchmark-evaluation";
import {
  contentVersionEvidence,
  readBenchmarkEnvironment,
  unavailableWebEnvironment
} from "./mvp-domain-benchmark-environment";
import {
  measureDomainSaveStages,
  measureV7Protection
} from "./mvp-domain-benchmark-save";
import { summarizeMvpSamples } from "./mvp-domain-benchmark-model";
import { incompleteReport } from "./mvp-domain-benchmark-report-incomplete";
import type { MvpDomainBenchmarkReport } from "./mvp-domain-benchmark-report-model";

export { TOOL_SOURCE_BASELINE_COMMIT } from "./mvp-domain-benchmark-environment";
export type { MvpDomainBenchmarkReport } from "./mvp-domain-benchmark-report-model";

export async function runMvpDomainBenchmark(): Promise<MvpDomainBenchmarkReport> {
  const environment = readBenchmarkEnvironment();
  let validator: MvpValidatorEvidence;
  try {
    const evidence = validateMvpContentAndScenario(
      MVP_CIVILIZATION_DEFINITION,
      MVP_SCENARIO,
      MVP_SIMULATION_CONTENT
    );
    if (evidence === null || typeof evidence !== "object") {
      throw new Error("MVP Content validator returned false or no evidence");
    }
    validator = {
      status: "PASS",
      cellCount: evidence.cellCount,
      bounds: evidence.bounds,
      outpostAnchor: evidence.outpostAnchor
    };
  } catch (error) {
    validator = {
      status: "FAIL",
      cellCount: null,
      bounds: null,
      outpostAnchor: null
    };
    return incompleteReport(
      environment,
      `MVP Content validator failed: ${errorMessage(error)}`,
      validator
    );
  }

  try {
    const measuredRun = runDomainDeterministicReplay(true);
    const untimedRun = runDomainDeterministicReplay(false);
    const instrumentationParity = compareDomainCollectionRuns(
      measuredRun,
      untimedRun
    );
    const frontierContinuity = runFrontierContinuityProbe();
    const save = measureDomainSaveStages(measuredRun);
    const v7Protection = measureV7Protection();
    const tick = summarizeMvpSamples(measuredRun.tickSamples);
    const simObservation = diagnosticSimObservation(tick);
    const replayStatus = replayStatusFor(
      measuredRun,
      instrumentationParity,
      frontierContinuity
    );
    const fullPlayableBlockers = fullPlayablePerfBlockers();
    const ownerRequests = buildOwnerRequests({
      save,
      replayStatus,
      frontierContinuity,
      fullPlayableBlockers
    });
    return {
      status: aggregateStatus([
        validator.status === "PASS" ? "PASS" : "FAIL",
        simObservation.status,
        replayStatus,
        frontierContinuity.status,
        save.status,
        v7Protection.status,
        "INSUFFICIENT-EVIDENCE"
      ]),
      measuredAt: new Date().toISOString(),
      command: process.argv,
      hashContract: {
        algorithm: "sha256",
        input: "exact-utf8-Simulation-serializeSaveGameV8-bytes",
        publicCombinedNote:
          "The public combined Simulation route, replay and V8 measurements use MVP_SIMULATION_CONTENT and MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS. Domain-only measurements remain diagnostic-only because Web/Pixi/input, native IndexedDB, first-render and memory gates are unavailable."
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
        status: replayStatus,
        domainOnly: true,
        diagnosticOnly: true,
        notAcceptanceEvidence: true,
        measured: true,
        commandCount: measuredRun.commandCount,
        eventCount: measuredRun.eventCount,
        commandSequence: measuredRun.commandSequence,
        checkpoints: measuredRun.checkpoints,
        finalStateHash: measuredRun.finalStateHash,
        finalSaveBytes: new TextEncoder().encode(measuredRun.finalSerialized).byteLength,
        baseEventOrderValid: measuredRun.baseEventOrderValid,
        civilizationEventOrderValid: measuredRun.civilizationEventOrderValid,
        baseEventSequence: measuredRun.baseEvents,
        civilizationEventSequence: measuredRun.civilizationEvents,
        baseEventSegmentStartIndices: measuredRun.baseEventSegmentStartIndices,
        civilizationEventSegmentStartIndices:
          measuredRun.civilizationEventSegmentStartIndices,
        noCrossRestoreEventIdAuthority: true,
        noCrossChannelOrderingClaim: true,
        frontierContinuity,
        instrumentationParity,
        reason:
          "Measured public combined Simulation deterministic replay with a real physical validator-derived route and identical content/options for save/restore. Base and Civilization event channels are reported separately with no total-order claim. Domain-only measurements are diagnostic-only and not acceptance evidence while Web/Pixi/input, native IndexedDB, first-render, memory and acceptance-manifest gates remain incomplete."
      },
      sim: {
        status: simObservation.status,
        ...diagnosticSimShape,
        sampleTicks: measuredRun.tickSamples.length,
        tick: roundStatistics(tick),
        p95BudgetMs: SIM_TICK_BUDGET_MS,
        observedBelowBudget: simObservation.observedBelowBudget,
        diagnosticThresholdObservation: simObservation.thresholdObservation,
        commandCount: measuredRun.commandCount,
        eventCount: measuredRun.eventCount
      },
      save,
      v7Protection,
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
        blockers: [
          "No ten-minute browser soak route exposes heap, GC, Pixi pool, texture, DOM-node or listener trends."
        ]
      },
      ownerRequests
    };
  } catch (error) {
    return incompleteReport(
      environment,
      `MVP domain benchmark execution failed: ${errorMessage(error)}`,
      validator
    );
  }
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? `${error.name}: ${error.message}` : String(error);
}
