import {
  FRONTIER_CONTINUITY_CHECKPOINT_IDS,
  OUTPOST_TARGET,
  type MvpEventChannels,
  type MvpFrontierContinuityCheckpoint,
  type MvpFrontierContinuityEvidence
} from "./mvp-domain-benchmark-fixture";
import { sameJson } from "./mvp-domain-benchmark-model";
import {
  createDomainSimulation,
  drainEventChannels,
  emptyEventChannels,
  encodeCombinedSave,
  exactUtf8EncodeSaveHash,
  placeOutpostRoute,
  prepareQualified,
  removeOutpostRoute,
  restoreCombinedSave,
  runOneTick,
  supplySnapshot
} from "./mvp-domain-benchmark-domain-support";

export function runFrontierContinuityProbe(): MvpFrontierContinuityEvidence {
  let simulation = createDomainSimulation();
  const channels = emptyEventChannels();
  prepareQualified(simulation, channels);
  const transition = simulation.authorizeFrontierTransition();
  if (!transition || !transition.ok) {
    throw new Error(`Frontier transition failed: ${transition?.reason ?? "unavailable"}`);
  }
  drainEventChannels(simulation, channels);
  const frontierBaseCursor = channels.base.length;
  const frontierCivilizationCursor = channels.civilization.length;

  const checkpoints: MvpFrontierContinuityCheckpoint[] = [];
  const postFrontierEventTypes = { base: [], civilization: [] } as MvpEventTypes;
  addCheckpoint("frontier-activated");

  removeOutpostRoute(simulation);
  drainEventChannels(simulation, channels);
  appendNewEventTypes(
    channels,
    postFrontierEventTypes,
    frontierBaseCursor,
    frontierCivilizationCursor
  );

  const graceSearchLimit = 1_000;
  let graceSearchTicks = 0;
  while (
    supplySnapshot(simulation)?.status !== "grace" &&
    graceSearchTicks < graceSearchLimit
  ) {
    runContinuityTick();
    graceSearchTicks += 1;
  }
  if (supplySnapshot(simulation)?.status !== "grace") {
    throw new Error("Public Simulation did not enter supply grace after route removal");
  }
  const graceTicksObserved: number[] = [];
  for (let index = 0; index < 80; index += 1) {
    if (supplySnapshot(simulation)?.status !== "grace") break;
    graceTicksObserved.push(supplySnapshot(simulation)?.graceTicks ?? 0);
    if (index < 79) runContinuityTick();
  }
  addCheckpoint("outage-grace-ticks-1-to-80");

  runContinuityTick();
  const outageTick81PausedOrLost =
    supplySnapshot(simulation)?.status === "paused" &&
    postFrontierEventTypes.civilization.includes("settlement.supply-lost");
  addCheckpoint("outage-tick-81-paused-lost");

  const pausedSnapshot = simulation.snapshot();
  const pausedCivilizationSnapshot = simulation.civilizationSnapshot();
  const pausedSerialized = encodeCombinedSave(simulation);
  simulation = restoreCombinedSave(pausedSerialized);
  const restoredEvents = simulation.drainCivilizationEvents();
  const restoredBaseEvents = simulation.drainEvents();
  const restorePreservedFrontier =
    sameJson(simulation.snapshot(), pausedSnapshot) &&
    sameJson(simulation.civilizationSnapshot(), pausedCivilizationSnapshot);
  const restoreEmittedNoEraOrGrantEvents =
    restoredEvents.length === 0 &&
    restoredBaseEvents.length === 0 &&
    postFrontierEventTypes.civilization.every(
      (type) =>
        type !== "era.transition-authorized" &&
        type !== "era.activated" &&
        type !== "content.unlocked"
    );
  addCheckpoint("v8-restore-paused-lost");

  const beforeRecoveryStatus = supplySnapshot(simulation)?.status;
  const recoveryBaseCursor = channels.base.length;
  const recoveryCivilizationCursor = channels.civilization.length;
  placeOutpostRoute(simulation);
  drainEventChannels(simulation, channels);
  appendNewEventTypes(
    channels,
    postFrontierEventTypes,
    recoveryBaseCursor,
    recoveryCivilizationCursor
  );
  let recoveryTicks = 0;
  while (
    supplySnapshot(simulation)?.status === "paused" &&
    recoveryTicks < 1_000
  ) {
    runContinuityTick();
    recoveryTicks += 1;
  }
  const afterRecoveryStatus = supplySnapshot(simulation)?.status;
  const supplyRecoveredOnlyAfterRecoveryDelivery =
    beforeRecoveryStatus === "paused" && afterRecoveryStatus !== "paused";
  addCheckpoint("supply-recovered");

  const status =
    checkpoints.length === FRONTIER_CONTINUITY_CHECKPOINT_IDS.length &&
    graceTicksObserved.length === 80 &&
    graceTicksObserved.every((value, index) => value === index + 1) &&
    outageTick81PausedOrLost &&
    restorePreservedFrontier &&
    restoreEmittedNoEraOrGrantEvents &&
    supplyRecoveredOnlyAfterRecoveryDelivery
      ? "PASS"
      : "FAIL";
  return {
    status,
    measured: true,
    checkpoints,
    outageGraceTicksObserved: graceTicksObserved,
    outageTick81PausedOrLost,
    restorePreservedFrontier,
    restoreEmittedNoEraOrGrantEvents,
    supplyRecoveredOnlyAfterRecoveryDelivery,
    noCrossChannelOrderingClaim: true,
    reason:
      "Combined public Simulation continuity was measured with the same MVP content/options for physical route loss, grace, pause, V8 restore, and physical recovery. Base and Civilization event channels remain separate; browser/runtime gates remain insufficient evidence."
  };

  function runContinuityTick(): void {
    const baseStart = channels.base.length;
    const civilizationStart = channels.civilization.length;
    runOneTick(simulation, channels);
    appendNewEventTypes(
      channels,
      postFrontierEventTypes,
      baseStart,
      civilizationStart
    );
  }

  function addCheckpoint(
    id: (typeof FRONTIER_CONTINUITY_CHECKPOINT_IDS)[number]
  ): void {
    const serialized = encodeCombinedSave(simulation);
    const snapshot = simulation.civilizationSnapshot();
    if (!snapshot) throw new Error("Combined Simulation has no Civilization snapshot");
    const supply = supplySnapshot(simulation);
    checkpoints.push({
      domain: "Simulation",
      evidenceScope: "diagnostic-only-public-combined-v8",
      id,
      tick: simulation.tick,
      stateHash: exactUtf8EncodeSaveHash(serialized),
      hashInput: "exact-utf8-Simulation-serializeSaveGameV8-bytes",
      activeEraId: snapshot.activeEraId,
      readyEraId: snapshot.readyEraId,
      capabilityIds: snapshot.grantedCapabilityIds,
      objectiveIds: snapshot.activeObjectiveIds,
      supplyStatus: supply?.status ?? "missing",
      supplyQualifiedTicks: supply?.qualificationTicks ?? 0,
      graceTicks: supply?.graceTicks ?? 0,
      baseEventTypesSinceFrontierActivation: [...postFrontierEventTypes.base],
      civilizationEventTypesSinceFrontierActivation: [...postFrontierEventTypes.civilization],
      noCrossChannelOrderingClaim: true
    });
  }
}

type MvpEventTypes = {
  readonly base: string[];
  readonly civilization: string[];
};

function appendNewEventTypes(
  channels: MvpEventChannels,
  target: MvpEventTypes,
  baseStart = 0,
  civilizationStart = 0
): void {
  for (const event of channels.base.slice(baseStart)) target.base.push(event.type);
  for (const event of channels.civilization.slice(civilizationStart)) {
    target.civilization.push(event.type);
  }
}
