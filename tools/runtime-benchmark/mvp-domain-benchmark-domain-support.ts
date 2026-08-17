import { createHash } from "node:crypto";
import {
  MVP_CIVILIZATION_DEFINITION,
  MVP_SCENARIO,
  MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
  MVP_SIMULATION_CONTENT,
  validateMvpContentAndScenario
} from "@fluxloom/content";
import {
  Simulation,
  directionFromDelta,
  type CivilizationEventEnvelope,
  type CivilizationSnapshot,
  type Direction,
  type DomainEventEnvelope,
  type SimulationSnapshot
} from "@fluxloom/sim";
import {
  HQ_PROJECT,
  OUTPOST_PROJECT,
  OUTPOST_TARGET,
  type MvpBaseEventEvidence,
  type MvpCivilizationEventEvidence,
  type MvpEventChannels
} from "./mvp-domain-benchmark-fixture";

export type DomainCommandResult = {
  readonly ok: boolean;
  readonly reason?: string;
};

export function createDomainSimulation(): Simulation {
  return new Simulation(
    MVP_SCENARIO.seed,
    MVP_SIMULATION_CONTENT,
    MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS
  );
}

/** Places the only public MVP wood-to-HQ route using public commands. */
export function placeHeadquartersRoute(simulation: Simulation): void {
  const route = validatedWoodRoute();
  const source = route[0];
  const hub = MVP_SCENARIO.hub.position;
  if (!source || source.y !== hub.y || source.x >= hub.x) {
    throw new Error("Public MVP validator returned an unusable wood source");
  }
  place(simulation, "building.extractor", source, 1);
  for (let x = source.x + 1; x < hub.x; x += 1) {
    place(simulation, "building.belt", { x, y: source.y }, 1);
  }
}

export function replaceRouteBeltWithProcessor(simulation: Simulation): void {
  const route = validatedWoodRoute();
  const processorSlot = route[1];
  if (!processorSlot) {
    throw new Error("Public MVP route is missing the processor slot");
  }
  removeHeadquartersTail(simulation);
  if (!simulation.removeBuilding(processorSlot)) {
    throw new Error("Public MVP route is missing the processor slot");
  }
  place(
    simulation,
    "building.processor.material-converter",
    processorSlot,
    1
  );
  placeHeadquartersTail(simulation);
}

export function placeOutpostRoute(simulation: Simulation): void {
  const route = validatedWoodRoute();
  for (let index = 2; index < route.length - 1; index += 1) {
    const cell = route[index];
    const next = route[index + 1];
    if (!cell || !next) throw new Error("Public MVP wood route is incomplete");
    const direction = directionFromDelta(next.x - cell.x, next.y - cell.y);
    if (direction === null) {
      throw new Error(`Public MVP wood route has a non-adjacent step at ${cell.x},${cell.y}`);
    }
    place(simulation, "building.belt", cell, direction);
  }
}

export function removeOutpostRoute(simulation: Simulation): void {
  const route = validatedWoodRoute();
  for (let index = 2; index < route.length - 1; index += 1) {
    const cell = route[index];
    if (cell) simulation.removeBuilding(cell);
  }
}

export function prepareQualified(
  simulation: Simulation,
  channels: MvpEventChannels
): void {
  placeHeadquartersRoute(simulation);
  drainEventChannels(simulation, channels);
  advanceUntil(
    simulation,
    channels,
    () => simulation.snapshot().progression.completedObjectiveIds.length > 0,
    "public wood objective"
  );
  replaceRouteBeltWithProcessor(simulation);
  drainEventChannels(simulation, channels);
  requireSuccess(
    simulation.authorizeCivilizationConstruction(HQ_PROJECT.projectId)
  );
  drainEventChannels(simulation, channels);
  advanceUntil(
    simulation,
    channels,
    () =>
      simulation.civilizationSnapshot()?.headquarters.levelId ===
      MVP_CIVILIZATION_DEFINITION.headquarters.awakenedLevelId,
    "HQ awakening"
  );
  removeHeadquartersTail(simulation);
  placeOutpostRoute(simulation);
  drainEventChannels(simulation, channels);
  requireSuccess(
    simulation.authorizeCivilizationConstruction(OUTPOST_PROJECT.projectId)
  );
  drainEventChannels(simulation, channels);
  advanceUntil(
    simulation,
    channels,
    () => simulation.civilizationSnapshot()?.settlement.stageId ===
      MVP_CIVILIZATION_DEFINITION.settlement.outpostStageId,
    "outpost construction"
  );
  advanceUntil(
    simulation,
    channels,
    () => supplySnapshot(simulation)?.status === "qualified",
    "outpost sustained qualification"
  );
}

export function removeHeadquartersTail(simulation: Simulation): void {
  const route = validatedWoodRoute();
  const source = route[0];
  const hub = MVP_SCENARIO.hub.position;
  if (!source || source.y !== hub.y || source.x + 2 >= hub.x) {
    throw new Error("Public MVP validator returned an unusable HQ tail");
  }
  for (let x = source.x + 2; x < hub.x; x += 1) {
    if (!simulation.removeBuilding({ x, y: source.y })) {
      throw new Error(`Public HQ tail is missing an occupied belt at ${x},${source.y}`);
    }
  }
}

function placeHeadquartersTail(simulation: Simulation): void {
  const route = validatedWoodRoute();
  const source = route[0];
  const hub = MVP_SCENARIO.hub.position;
  if (!source || source.y !== hub.y || source.x + 2 >= hub.x) {
    throw new Error("Public MVP validator returned an unusable HQ tail");
  }
  for (let x = source.x + 2; x < hub.x; x += 1) {
    place(simulation, "building.belt", { x, y: source.y }, 1);
  }
}

export function advanceUntil(
  simulation: Simulation,
  channels: MvpEventChannels,
  predicate: () => boolean,
  label: string,
  maxTicks = 4_000
): void {
  for (let index = 0; index <= maxTicks; index += 1) {
    if (predicate()) return;
    runOneTick(simulation, channels);
  }
  throw new Error(`Public Simulation route did not reach ${label}`);
}

export function requireSuccess(result: DomainCommandResult | null): void {
  if (!result) throw new Error("Public Simulation command is unavailable");
  if (!result.ok) {
    throw new Error(`Public Simulation command failed: ${result.reason ?? "unknown"}`);
  }
}

export function emptyEventChannels(): MvpEventChannels {
  return { base: [], civilization: [] };
}

export function drainEventChannels(
  simulation: Simulation,
  channels: MvpEventChannels
): void {
  appendBaseEvents(channels.base, simulation.drainEvents());
  appendCivilizationEvents(
    channels.civilization,
    simulation.drainCivilizationEvents()
  );
}

export function runOneTick(
  simulation: Simulation,
  channels: MvpEventChannels
): void {
  simulation.tickSteps(1);
  drainEventChannels(simulation, channels);
}

export function supplySnapshot(
  simulation: Simulation
): NonNullable<ReturnType<Simulation["civilizationSnapshot"]>>["supplyTargets"][number] | null {
  return simulation.civilizationSnapshot()?.supplyTargets.find(
    (target) => target.targetId === OUTPOST_TARGET
  ) ?? null;
}

function validatedWoodRoute(): readonly { readonly x: number; readonly y: number }[] {
  const evidence = validateMvpContentAndScenario(
    MVP_CIVILIZATION_DEFINITION,
    MVP_SCENARIO,
    MVP_SIMULATION_CONTENT
  );
  if (!evidence.woodRoute || evidence.woodRoute.length < 3) {
    throw new Error("Public MVP validator did not return a usable wood route");
  }
  return evidence.woodRoute;
}

export function encodeCombinedSave(simulation: Simulation): string {
  const serialized = simulation.serializeSaveGameV8();
  if (!serialized) throw new Error("Public combined Simulation V8 is unavailable");
  return serialized;
}

export function restoreCombinedSave(serialized: string): Simulation {
  return Simulation.fromSaveGameV8(
    serialized,
    MVP_SIMULATION_CONTENT,
    MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS
  );
}

export function exactUtf8EncodeSaveHash(serialized: string): string {
  return createHash("sha256")
    .update(new TextEncoder().encode(serialized))
    .digest("hex");
}

function place(
  simulation: Simulation,
  buildingId:
    | "building.extractor"
    | "building.belt"
    | "building.processor.material-converter",
  position: { readonly x: number; readonly y: number },
  direction: Direction
): void {
  const result = simulation.placeBuilding(buildingId, position, direction);
  if (!result.ok) {
    throw new Error(`Public MVP route placement failed: ${JSON.stringify(result)}`);
  }
}

function appendBaseEvents(
  target: MvpBaseEventEvidence[],
  envelopes: readonly DomainEventEnvelope[]
): void {
  for (const envelope of envelopes) {
    target.push({
      eventId: envelope.eventId,
      tick: envelope.tick,
      sequenceInTick: envelope.sequenceInTick,
      type: envelope.event.type,
      event: envelope.event
    });
  }
}

function appendCivilizationEvents(
  target: MvpCivilizationEventEvidence[],
  envelopes: readonly CivilizationEventEnvelope[]
): void {
  for (const envelope of envelopes) {
    target.push({
      eventId: envelope.eventId,
      tick: envelope.tick,
      sequenceInTick: envelope.sequenceInTick,
      type: envelope.event.type,
      event: envelope.event
    });
  }
}
