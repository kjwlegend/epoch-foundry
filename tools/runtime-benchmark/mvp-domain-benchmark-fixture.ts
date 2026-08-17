import {
  MVP_CIVILIZATION_DEFINITION,
  MVP_SCENARIO,
  MVP_SIMULATION_CONTENT
} from "@fluxloom/content";
import type {
  CivilizationEventEnvelope,
  CivilizationSnapshot,
  DomainEventEnvelope,
  SaveGameV8,
  SimulationSnapshot,
  Simulation
} from "@fluxloom/sim";

export const SIM_UPS = 20;
export const SIM_TICK_BUDGET_MS = 50;
export const SAVE_TOTAL_BUDGET_MS = 50;
export const LOAD_TOTAL_BUDGET_MS = 500;
export const WARMUP_TICKS = 20;
export const SAMPLE_TICKS = 400;
export const CONTINUATION_TICKS = 2_000;
export const SAVE_SAMPLE_ITERATIONS = 20;

export const HQ_PROJECT = MVP_CIVILIZATION_DEFINITION.headquarters.project;
export const OUTPOST_PROJECT = MVP_CIVILIZATION_DEFINITION.settlement.project;
export const OUTPOST_TARGET =
  MVP_CIVILIZATION_DEFINITION.settlement.sustainedSupply.targetId;
export const PLANK = "item.wood-plank";

/**
 * This sequence describes only public Simulation commands. It deliberately
 * does not contain a direct delivery command or a fabricated SaveGame V8.
 */
export const DOMAIN_REPLAY_COMMAND_SEQUENCE = [
  "route.place:building.extractor@validator.woodRoute[0]:facing-east",
  "route.place:building.belt@public-source-to-hub:facing-east",
  "simulation.tick:until-objective+20-warmup",
  "route.replace:building.belt@validator.woodRoute[1]->building.processor.material-converter",
  "checkpoint:before-construction",
  `construction.authorize:${HQ_PROJECT.projectId}`,
  "simulation.tick:remaining-sample-to-420+until-HQ-awakened",
  "route.remove:public-source-to-hub-tail-derived-from-validator-source-and-hub",
  "route.rebuild:building.belt@validator.woodRoute[2..length-2]:direction-from-adjacent-cells",
  "route.receiver:validator.woodRoute[last]:left-empty-for-public-bridge",
  `construction.authorize:${OUTPOST_PROJECT.projectId}`,
  "simulation.tick:until-outpost-qualified",
  "route.remove:validator.woodRoute[2..length-2]",
  "simulation.tick:until-grace-and-paused",
  "route.rebuild:validator.woodRoute[2..length-2]:physical-recovery",
  "simulation.tick:until-qualified",
  "transition.authorize:era.fireseed->era.frontier",
  "save:Simulation.serializeSaveGameV8",
  "save:Simulation.fromSaveGameV8:identical-MVP-options",
  "simulation.tick:2000-continuation"
] as const;

export const DOMAIN_REPLAY_CHECKPOINT_IDS = [
  "before-construction",
  "supply-interrupted",
  "supply-recovered-qualified",
  "before-era-confirm",
  "frontier-active-same-tick",
  "v8-round-trip",
  "continued-2000-ticks"
] as const;

export const FRONTIER_CONTINUITY_CHECKPOINT_IDS = [
  "frontier-activated",
  "outage-grace-ticks-1-to-80",
  "outage-tick-81-paused-lost",
  "v8-restore-paused-lost",
  "supply-recovered"
] as const;

export const MVP_DOMAIN_FIXTURE = Object.freeze({
  gateId: "perf.mvp-100x100-era-transition.v1",
  scenarioId: MVP_SCENARIO.id,
  scenarioVersion: MVP_SCENARIO.version,
  seed: MVP_SCENARIO.seed,
  contentVersion: MVP_SIMULATION_CONTENT.contentVersion,
  rulesetVersion: MVP_SIMULATION_CONTENT.rulesetVersion,
  saveSchemaVersion: 8,
  worldGenerationVersion: MVP_SCENARIO.worldGenerationVersion,
  warmupTicks: WARMUP_TICKS,
  sampleTicks: SAMPLE_TICKS,
  continuationTicks: CONTINUATION_TICKS,
  expectedStateHash: null,
  expectedCheckpointTicks: null,
  acceptanceManifestStatus: "planned" as const,
  acceptanceReady: false,
  physicalRoute: "public-hq-and-outpost-route" as const
});

export interface MvpBounds {
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
}

export interface MvpBaseEventEvidence {
  readonly eventId: number;
  readonly tick: number;
  readonly sequenceInTick: number;
  readonly type: string;
  readonly event: unknown;
}

export interface MvpCivilizationEventEvidence {
  readonly eventId: number;
  readonly tick: number;
  readonly sequenceInTick: number;
  readonly type: string;
  readonly event: unknown;
}

export interface MvpDomainCheckpoint {
  readonly domain: "Simulation";
  readonly evidenceScope: "diagnostic-only-public-combined-v8";
  readonly id: (typeof DOMAIN_REPLAY_CHECKPOINT_IDS)[number];
  readonly tick: number;
  readonly commandCountAtCheckpoint: number;
  readonly stateHash: string;
  readonly hashInput: "exact-utf8-Simulation-serializeSaveGameV8-bytes";
  readonly saveBytes: number;
  readonly baseEventCountAtCheckpoint: number;
  readonly civilizationEventCountAtCheckpoint: number;
  readonly activeEraId: string;
  readonly readyEraId: string | null;
  readonly headquartersLevelId: string;
  readonly settlementStageId: string;
  readonly supplyStatus: string;
  readonly supplyQualifiedTicks: number;
}

export interface MvpFrontierContinuityCheckpoint {
  readonly domain: "Simulation";
  readonly evidenceScope: "diagnostic-only-public-combined-v8";
  readonly id: (typeof FRONTIER_CONTINUITY_CHECKPOINT_IDS)[number];
  readonly tick: number;
  readonly stateHash: string;
  readonly hashInput: "exact-utf8-Simulation-serializeSaveGameV8-bytes";
  readonly activeEraId: string;
  readonly readyEraId: string | null;
  readonly capabilityIds: readonly string[];
  readonly objectiveIds: readonly string[];
  readonly supplyStatus: string;
  readonly supplyQualifiedTicks: number;
  readonly graceTicks: number;
  readonly baseEventTypesSinceFrontierActivation: readonly string[];
  readonly civilizationEventTypesSinceFrontierActivation: readonly string[];
  readonly noCrossChannelOrderingClaim: true;
}

export interface MvpEventChannels {
  readonly base: MvpBaseEventEvidence[];
  readonly civilization: MvpCivilizationEventEvidence[];
}

export interface MvpInstrumentationEvidence {
  readonly status: "FAIL" | "INSUFFICIENT-EVIDENCE";
  readonly harnessSelfCheck: "PASS" | "FAIL";
  readonly coverage: "harness-self-check-only";
  readonly h1EqualsH2: boolean;
  readonly seedOn: number;
  readonly seedOff: number;
  readonly commandSequenceOn: readonly string[];
  readonly commandSequenceOff: readonly string[];
  readonly stateHashOn: string;
  readonly stateHashOff: string;
  readonly baseEventsOn: readonly MvpBaseEventEvidence[];
  readonly baseEventsOff: readonly MvpBaseEventEvidence[];
  readonly civilizationEventsOn: readonly MvpCivilizationEventEvidence[];
  readonly civilizationEventsOff: readonly MvpCivilizationEventEvidence[];
  readonly baseEventSegmentStartIndicesOn: readonly number[];
  readonly baseEventSegmentStartIndicesOff: readonly number[];
  readonly civilizationEventSegmentStartIndicesOn: readonly number[];
  readonly civilizationEventSegmentStartIndicesOff: readonly number[];
  readonly hashInputScopeOn: "exact-utf8-Simulation-serializeSaveGameV8-bytes";
  readonly hashInputScopeOff: "exact-utf8-Simulation-serializeSaveGameV8-bytes";
  readonly saveInputScopeOn: "public-combined-Simulation-with-MVP-options";
  readonly saveInputScopeOff: "public-combined-Simulation-with-MVP-options";
  readonly productionInstrumentationSwitch: "missing";
}

export interface MvpReplayRun {
  readonly instrumentationCollectionEnabled: boolean;
  readonly seed: number;
  readonly commandSequence: readonly string[];
  readonly checkpoints: readonly MvpDomainCheckpoint[];
  readonly baseEvents: readonly MvpBaseEventEvidence[];
  readonly civilizationEvents: readonly MvpCivilizationEventEvidence[];
  readonly baseEventOrderValid: boolean;
  readonly civilizationEventOrderValid: boolean;
  readonly baseEventSegmentStartIndices: readonly number[];
  readonly civilizationEventSegmentStartIndices: readonly number[];
  readonly noCrossRestoreEventIdAuthority: true;
  readonly noCrossChannelOrderingClaim: true;
  readonly commandCount: number;
  readonly eventCount: number;
  readonly baseEventCount: number;
  readonly civilizationEventCount: number;
  readonly tickSamples: readonly number[];
  readonly finalStateHash: string;
  readonly finalSave: SaveGameV8;
  readonly finalSerialized: string;
  readonly finalSnapshot: SimulationSnapshot;
  readonly finalCivilizationSnapshot: CivilizationSnapshot | null;
  readonly finalSimulation: Simulation;
  readonly physicalRouteStatus: "PASS";
}

export interface MvpDomainSaveMeasurements {
  readonly iterations: number;
  readonly saveTotalP95Ms: number | null;
  readonly encodeP95Ms: number | null;
  readonly validateP95Ms: number | null;
  readonly loadTotalP95Ms: number | null;
  readonly decodeP95Ms: number | null;
  readonly loadValidateP95Ms: number | null;
  readonly constructP95Ms: number | null;
}

export interface MvpV7ProtectionEvidence {
  readonly status: "PASS" | "FAIL" | "INSUFFICIENT-EVIDENCE";
  readonly inputVariant: "whitespace-and-key-order-variant";
  readonly rawBytesPreserved: boolean;
  readonly rejectedByV8Boundary: boolean;
  readonly errorType: string | null;
}

export interface MvpFrontierContinuityEvidence {
  readonly status: "PASS" | "FAIL" | "INSUFFICIENT-EVIDENCE";
  readonly measured: boolean;
  readonly checkpoints: readonly MvpFrontierContinuityCheckpoint[];
  readonly outageGraceTicksObserved: readonly number[];
  readonly outageTick81PausedOrLost: boolean;
  readonly restorePreservedFrontier: boolean;
  readonly restoreEmittedNoEraOrGrantEvents: boolean;
  readonly supplyRecoveredOnlyAfterRecoveryDelivery: boolean;
  readonly noCrossChannelOrderingClaim: true;
  readonly reason: string;
}

export interface MvpValidatorEvidence {
  readonly status: "PASS" | "FAIL";
  readonly cellCount: number | null;
  readonly bounds: MvpBounds | null;
  readonly outpostAnchor: { readonly x: number; readonly y: number } | null;
}

export type PublicBaseEventEnvelope = DomainEventEnvelope;
export type PublicCivilizationEventEnvelope = CivilizationEventEnvelope;
