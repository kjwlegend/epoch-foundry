import { performance } from "node:perf_hooks";
import { Simulation } from "@fluxloom/sim";
import {
  CONTINUATION_TICKS,
  DOMAIN_REPLAY_CHECKPOINT_IDS,
  DOMAIN_REPLAY_COMMAND_SEQUENCE,
  HQ_PROJECT,
  MVP_DOMAIN_FIXTURE,
  OUTPOST_PROJECT,
  OUTPOST_TARGET,
  SAMPLE_TICKS,
  SIM_UPS,
  WARMUP_TICKS,
  type MvpCivilizationEventEvidence,
  type MvpDomainCheckpoint,
  type MvpInstrumentationEvidence,
  type MvpReplayRun
} from "./mvp-domain-benchmark-fixture";
import { sameJson } from "./mvp-domain-benchmark-model";
import { validateSegmentedEventOrder } from "./mvp-domain-benchmark-evaluation";
import {
  advanceUntil,
  createDomainSimulation,
  drainEventChannels,
  emptyEventChannels,
  encodeCombinedSave,
  exactUtf8EncodeSaveHash,
  placeHeadquartersRoute,
  placeOutpostRoute,
  removeHeadquartersTail,
  removeOutpostRoute,
  replaceRouteBeltWithProcessor,
  restoreCombinedSave,
  runOneTick,
  supplySnapshot
} from "./mvp-domain-benchmark-domain-support";

export function runDomainDeterministicReplay(
  instrumentationCollectionEnabled: boolean
): MvpReplayRun {
  let simulation = createDomainSimulation();
  const channels = emptyEventChannels();
  const baseEventSegmentStartIndices = [0];
  const civilizationEventSegmentStartIndices = [0];
  const checkpoints: MvpDomainCheckpoint[] = [];
  const tickSamples: number[] = [];
  const commandSequence = [...DOMAIN_REPLAY_COMMAND_SEQUENCE];
  let commandCount = 0;
  let totalTicks = 0;

  placeHeadquartersRoute(simulation);
  drainEventChannels(simulation, channels);
  commandCount += 1;
  runTicks(283);

  replaceRouteBeltWithProcessor(simulation);
  drainEventChannels(simulation, channels);
  commandCount += 1;
  addCheckpoint("before-construction");
  runCivilizationCommand(() =>
    simulation.authorizeCivilizationConstruction(HQ_PROJECT.projectId)
  );
  commandCount += 1;
  runTicks(WARMUP_TICKS + SAMPLE_TICKS - totalTicks);
  advanceUntil(
    simulation,
    channels,
    () =>
      simulation.civilizationSnapshot()?.headquarters.levelId ===
      "headquarters-level.fireseed-awakened",
    "HQ awakening"
  );

  removeHeadquartersTail(simulation);
  placeOutpostRoute(simulation);
  drainEventChannels(simulation, channels);
  commandCount += 1;
  runCivilizationCommand(() =>
    simulation.authorizeCivilizationConstruction(OUTPOST_PROJECT.projectId)
  );
  commandCount += 1;
  advanceUntil(
    simulation,
    channels,
    () => simulation.civilizationSnapshot()?.settlement.established === true,
    "outpost construction"
  );
  advanceUntil(
    simulation,
    channels,
    () => supplySnapshot(simulation)?.status === "qualified",
    "outpost sustained qualification"
  );

  removeOutpostRoute(simulation);
  drainEventChannels(simulation, channels);
  commandCount += 1;
  advanceUntil(
    simulation,
    channels,
    () => supplySnapshot(simulation)?.status === "grace",
    "outpost outage grace"
  );
  addCheckpoint("supply-interrupted");
  advanceUntil(
    simulation,
    channels,
    () => supplySnapshot(simulation)?.status === "paused",
    "outpost outage pause"
  );
  placeOutpostRoute(simulation);
  drainEventChannels(simulation, channels);
  commandCount += 1;
  advanceUntil(
    simulation,
    channels,
    () => supplySnapshot(simulation)?.status === "qualified",
    "outpost supply recovery"
  );
  addCheckpoint("supply-recovered-qualified");
  addCheckpoint("before-era-confirm");
  commandCount += 1;
  runCivilizationCommand(() => simulation.authorizeFrontierTransition());
  addCheckpoint("frontier-active-same-tick");

  const roundTripSerialized = encodeCombinedSave(simulation);
  const baseRestoreBoundary = channels.base.length;
  const civilizationRestoreBoundary = channels.civilization.length;
  const restored = restoreCombinedSave(roundTripSerialized);
  if (encodeCombinedSave(restored) !== roundTripSerialized) {
    throw new Error("Public combined SaveGame V8 round-trip changed exact bytes");
  }
  simulation = restored;
  baseEventSegmentStartIndices.push(baseRestoreBoundary);
  civilizationEventSegmentStartIndices.push(civilizationRestoreBoundary);
  addCheckpoint("v8-round-trip");
  runTicks(CONTINUATION_TICKS);
  addCheckpoint("continued-2000-ticks");

  const finalSerialized = encodeCombinedSave(simulation);
  const finalSave = simulation.toSaveGameV8();
  if (!finalSave) throw new Error("Public combined SaveGame V8 value is unavailable");
  return {
    instrumentationCollectionEnabled,
    seed: MVP_DOMAIN_FIXTURE.seed,
    commandSequence,
    checkpoints,
    baseEvents: channels.base,
    civilizationEvents: channels.civilization,
    baseEventOrderValid: validateSegmentedEventOrder(
      channels.base,
      baseEventSegmentStartIndices,
      2
    ),
    civilizationEventOrderValid: validateSegmentedEventOrder(
      channels.civilization,
      civilizationEventSegmentStartIndices,
      2
    ),
    baseEventSegmentStartIndices,
    civilizationEventSegmentStartIndices,
    noCrossRestoreEventIdAuthority: true,
    noCrossChannelOrderingClaim: true,
    commandCount,
    eventCount: channels.base.length + channels.civilization.length,
    baseEventCount: channels.base.length,
    civilizationEventCount: channels.civilization.length,
    tickSamples,
    finalStateHash: exactUtf8EncodeSaveHash(finalSerialized),
    finalSave,
    finalSerialized,
    finalSnapshot: simulation.snapshot(),
    finalCivilizationSnapshot: simulation.civilizationSnapshot(),
    finalSimulation: simulation,
    physicalRouteStatus: "PASS"
  };

  function runCivilizationCommand(
    apply: () => ReturnType<Simulation["authorizeCivilizationConstruction"]>
  ): void {
    const result = apply();
    if (!result) throw new Error("Public Simulation civilization bridge is unavailable");
    if (!result.ok) throw new Error(`Public Simulation command failed: ${result.reason}`);
    const buffered = simulation.drainCivilizationEvents();
    if (!sameJson(buffered, result.events)) {
      throw new Error("Public Civilization command events differ from its event channel");
    }
    appendCivilizationEvents(channels.civilization, buffered);
  }

  function runTicks(count: number): void {
    for (let index = 0; index < count; index += 1) {
      const shouldSample =
        instrumentationCollectionEnabled &&
        totalTicks >= WARMUP_TICKS &&
        totalTicks < WARMUP_TICKS + SAMPLE_TICKS;
      const startedAt = shouldSample ? performance.now() : 0;
      runOneTick(simulation, channels);
      if (shouldSample) tickSamples.push(performance.now() - startedAt);
      totalTicks += 1;
    }
  }

  function addCheckpoint(
    id: (typeof DOMAIN_REPLAY_CHECKPOINT_IDS)[number]
  ): void {
    const serialized = encodeCombinedSave(simulation);
    const save = simulation.toSaveGameV8();
    const civilization = simulation.civilizationSnapshot();
    if (!save || !civilization) throw new Error("Public combined checkpoint is unavailable");
    const supply = supplySnapshot(simulation);
    checkpoints.push({
      domain: "Simulation",
      evidenceScope: "diagnostic-only-public-combined-v8",
      id,
      tick: simulation.tick,
      commandCountAtCheckpoint: commandCount,
      stateHash: exactUtf8EncodeSaveHash(serialized),
      hashInput: "exact-utf8-Simulation-serializeSaveGameV8-bytes",
      saveBytes: new TextEncoder().encode(serialized).byteLength,
      baseEventCountAtCheckpoint: channels.base.length,
      civilizationEventCountAtCheckpoint: channels.civilization.length,
      activeEraId: civilization.activeEraId,
      readyEraId: civilization.readyEraId,
      headquartersLevelId: civilization.headquarters.levelId,
      settlementStageId: civilization.settlement.stageId,
      supplyStatus: supply?.status ?? "missing",
      supplyQualifiedTicks: supply?.qualificationTicks ?? 0
    });
  }
}

export function compareDomainCollectionRuns(
  on: MvpReplayRun,
  off: MvpReplayRun
): MvpInstrumentationEvidence {
  const equal =
    on.seed === off.seed &&
    sameJson(on.commandSequence, off.commandSequence) &&
    on.finalStateHash === off.finalStateHash &&
    sameJson(on.baseEvents, off.baseEvents) &&
    sameJson(on.civilizationEvents, off.civilizationEvents) &&
    sameJson(on.baseEventSegmentStartIndices, off.baseEventSegmentStartIndices) &&
    sameJson(
      on.civilizationEventSegmentStartIndices,
      off.civilizationEventSegmentStartIndices
    ) &&
    sameJson(
      on.checkpoints.map(({ id, tick, stateHash }) => ({ id, tick, stateHash })),
      off.checkpoints.map(({ id, tick, stateHash }) => ({ id, tick, stateHash }))
    );
  return {
    status: equal ? "INSUFFICIENT-EVIDENCE" : "FAIL",
    harnessSelfCheck: equal ? "PASS" : "FAIL",
    coverage: "harness-self-check-only",
    h1EqualsH2: equal,
    seedOn: on.seed,
    seedOff: off.seed,
    commandSequenceOn: on.commandSequence,
    commandSequenceOff: off.commandSequence,
    stateHashOn: on.finalStateHash,
    stateHashOff: off.finalStateHash,
    baseEventsOn: on.baseEvents,
    baseEventsOff: off.baseEvents,
    civilizationEventsOn: on.civilizationEvents,
    civilizationEventsOff: off.civilizationEvents,
    baseEventSegmentStartIndicesOn: on.baseEventSegmentStartIndices,
    baseEventSegmentStartIndicesOff: off.baseEventSegmentStartIndices,
    civilizationEventSegmentStartIndicesOn: on.civilizationEventSegmentStartIndices,
    civilizationEventSegmentStartIndicesOff: off.civilizationEventSegmentStartIndices,
    hashInputScopeOn: "exact-utf8-Simulation-serializeSaveGameV8-bytes",
    hashInputScopeOff: "exact-utf8-Simulation-serializeSaveGameV8-bytes",
    saveInputScopeOn: "public-combined-Simulation-with-MVP-options",
    saveInputScopeOff: "public-combined-Simulation-with-MVP-options",
    productionInstrumentationSwitch: "missing"
  };
}

// Existing benchmark entrypoint compatibility; evaluation owns the assertion.
export { expectedDomainReplayShape } from "./mvp-domain-benchmark-evaluation";

function appendCivilizationEvents(
  target: MvpCivilizationEventEvidence[],
  events: readonly { readonly eventId: number; readonly tick: number; readonly sequenceInTick: number; readonly event: { readonly type: string } }[]
): void {
  for (const envelope of events) {
    target.push({
      eventId: envelope.eventId,
      tick: envelope.tick,
      sequenceInTick: envelope.sequenceInTick,
      type: envelope.event.type,
      event: envelope.event
    });
  }
}
