import { SIMULATION_CONTENT } from "@fluxloom/content";
import {
  Simulation,
  encodeSave
} from "@fluxloom/sim";
import {
  MVP_HUB_POSITION,
  MVP_OUTPOST_POSITION,
  MVP_PLAYABLE_BOUNDS,
  type MvpGateEvidence
} from "./mvp-era-transition-contract";
import type { MvpRequirementId } from "./mvp-era-transition-contract";
import { createMissingSaveEvidenceV2 } from "./mvp-save-evidence-contract";

const BASELINE_SEED = 0x4f1a2b3c;

export function inspectMvpBaselineRuntime(): MvpGateEvidence {
  const simulation = new Simulation(
    BASELINE_SEED,
    SIMULATION_CONTENT
  );
  const initial = simulation.snapshot();
  const outOfBounds = simulation.checkBuildingPlacement(
    "building.belt",
    { x: MVP_PLAYABLE_BOUNDS.maxX + 1, y: 0 },
    1
  );
  const firstReplay = runBaselineReplay();
  const secondReplay = runBaselineReplay();
  const originBuilding = simulation.getBuilding(
    MVP_HUB_POSITION
  );
  const unlocked = new Set(
    initial.progression.unlockedContentIds
  );

  return {
    source: "baseline-runtime",
    adapterError: null,
    provenance: {
      verification: "baseline-observation",
      probeId: "baseline-519f85e",
      measuredAtIso: null,
      measuredRequirements: [] as readonly MvpRequirementId[]
    },
    scenario: {
      scenarioId: null,
      scenarioVersion: null,
      bounds: null,
      cellCount: null,
      hubPosition: originBuilding
        ? originBuilding.position
        : null,
      outpostPosition: null,
      seed: simulation.seed,
      seedFrozen: false,
      validatorPassed: false,
      outOfBoundsRejectedAtomically: !outOfBounds.ok
    },
    civilization: {
      technologyCompleted: unlocked.has(
        "technology.fireseed.basic-construction"
      )
        ? "technology.fireseed.basic-construction"
        : null,
      headquartersBuildingId: originBuilding?.buildingId ?? null,
      headquartersPosition: originBuilding?.position ?? null,
      headquartersLevelId: null,
      headquartersCostPlanks: null,
      headquartersCompletionTicks: null,
      headquartersAwakened: false,
      settlementId: null,
      settlementPosition: null,
      settlementStageId: null,
      settlementCostPlanks: null,
      settlementCompletionTicks: null,
      supplyRatePerMinute: null,
      supplyWindowTicks: null,
      supplyQualificationTicks: null,
      supplyGraceTicks: null,
      deterministicInterruptionRecovery: false,
      sixPlankBuildNotSustained: null,
      restoredBeforeQualificationRejected: null,
      activeEraBeforeConfirm: null,
      activeEraAfterConfirm: null,
      transitionAuthorizationTick: null,
      activationTick: null,
      confirmationRequired: false,
      capabilityIds: [],
      objectiveIds: [],
      events: [],
      frontierContinuityCheckpoints: [],
      frontierActiveEraAfterOutage: null,
      frontierOutageNoEraRollback: null,
      frontierOutageTicks: null,
      frontierOutagePausedOrLost: null,
      frontierV8RestoreActiveEra: null,
      frontierV8RestoreCapabilityIds: null,
      frontierV8RestoreObjectiveIds: null,
      frontierV8RestoreReadiness: null,
      frontierV8RestoreEvents: null
    },
    save: createMissingSaveEvidenceV2(),
    replay: {
      sameSeedReplay: firstReplay === secondReplay,
      sameCommandReplay: firstReplay === secondReplay,
      stateHash: null,
      hashSource: "unavailable",
      hashAlgorithm: null,
      hashInput: null,
      eventSequence: [],
      eventPaths: [],
      checkpoints: []
    },
      web: {
      coverage: "missing",
      browserAvailable: false,
      environment: null,
      blankCalibrationSamples: null,
      pausedCalibrationSamples: null,
      variants: [],
      audio: {
        coverage: "missing",
        factoryNoThrow: null,
        handleEventsNoThrow: null,
        contextNoThrow: null,
        nodeNoThrow: null,
        connectNoThrow: null,
        startNoThrow: null,
        resumeNoThrow: null,
        closeNoThrow: null,
        mutePreferenceStableOnDeviceFailure: null,
        frontierDrainPreservesProjection: null,
        frontierDrainPreservesTerminalState: null,
        nextFrameContinues: null
      }
    },
      performance: {
        sim: {
          coverage: "missing",
          simUps: null,
          simTickAvgMs: null,
          simTickP50Ms: null,
          simTickP95Ms: null,
          simTickP99Ms: null,
          simTickMaxMs: null,
          simWarmupSamples: null,
          simSamples: null,
          commandCount: null,
          eventCount: null
        },
        browser: {
          coverage: "missing",
          frameP95Ms: null,
          repeatedFrameOver50Ms: null,
          longTaskOver100Ms: null,
          longTaskCausalLayer: null,
          inputLatencyP95ByPath: null,
          inputLatencyMaxByPath: null
        },
        pixi: {
          coverage: "missing",
          sampleCount: null,
          provenance: null,
          updateP95Ms: null,
          renderP95Ms: null,
          drawCallsP95: null,
          visibleObjectsP95: null,
          texturePagesP95: null,
          textureLoadTimeP95Ms: null,
          estimatedGpuMemoryBytesP95: null
        },
        instrumentationParity: {
          coverage: "missing",
          sampleCount: null,
          provenance: null,
          seedOn: null,
          seedOff: null,
          commandSequenceOn: null,
          commandSequenceOff: null,
          stateHashOn: null,
          stateHashOff: null,
          eventsOn: null,
          eventsOff: null,
          hashInputScopeOn: null,
          hashInputScopeOff: null,
          saveInputScopeOn: null,
          saveInputScopeOff: null
        },
        memory: {
          coverage: "missing",
          soakDurationMinutes: null,
          heapBaselineBytes: null,
          heapPeakBytes: null,
          heapEndBytes: null,
          gcObserved: null,
          pixiPoolObserved: null,
          textureCountObserved: null,
          domNodeTrendObserved: null,
          listenerTrendObserved: null,
          noContinuousLinearGrowth: null
        },
        proxyOnly: false
      },
      scope: {
        candidateManifestPresent: false,
        excludedFeatureViolations: [],
        formalAssetsIncluded: false,
        formalAudioIncluded: false,
        homepageIncluded: false
      }
  };

}

function runBaselineReplay(): string {
  const simulation = new Simulation(
    BASELINE_SEED,
    SIMULATION_CONTENT
  );
  const first = simulation.placeBuilding(
    "building.belt",
    { x: 1, y: 0 },
    3
  );
  const second = simulation.placeBuilding(
    "building.belt",
    { x: 2, y: 0 },
    3
  );
  if (!first.ok || !second.ok) {
    throw new Error(
      "Baseline replay setup could not place its fixed belt commands"
    );
  }
  simulation.tickSteps(80);
  return encodeSave(simulation.toSave());
}
