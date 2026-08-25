import type {
  TechnologyCommand,
  TechnologyCommandFailureReason,
  TechnologyCommandResult,
  TechnologyContributionState,
  TechnologyEvent,
  TechnologyEventEnvelope,
  TechnologyGateSnapshot,
  TechnologyId,
  TechnologyItemStack,
  TechnologyResearchCatalog,
  TechnologyResearchDefinition,
  TechnologyResearchRun,
  TechnologyResearchSnapshot,
  TechnologyResearchState,
  TechnologyResearchTimingState
} from "../domain/technology-model";

interface TechnologyDelivery {
  readonly deliveryId: string;
  readonly technologyId: TechnologyId;
  readonly itemId: `item.${string}`;
  readonly amount: number;
}
import { validateTechnologyResearchCatalog } from "./technology-catalog-validation";
import {
  technologyAvailabilityFailure,
  technologyResearchSnapshot
} from "./technology-queries";
import {
  createTechnologyResearchTimingState,
  validateTechnologyResearchState,
  validateTechnologyResearchTimingState
} from "./technology-state";

export type TechnologyTransactionResult = TechnologyCommandResult & {
  readonly state: TechnologyResearchState;
  readonly timingState: TechnologyResearchTimingState;
};

export interface TechnologyResearchControllerPort {
  readonly state: () => TechnologyResearchState;
  readonly timingState: () => TechnologyResearchTimingState;
  readonly snapshot: (gates: TechnologyGateSnapshot) => TechnologyResearchSnapshot;
  readonly execute: (
    command: TechnologyCommand,
    tick: number,
    gates: TechnologyGateSnapshot
  ) => TechnologyTransactionResult;
}

export function createTechnologyResearchController(
  catalog: TechnologyResearchCatalog,
  state: TechnologyResearchState,
  timingState?: TechnologyResearchTimingState
): TechnologyResearchControllerPort {
  const authority = new TechnologyResearchController(catalog, state, timingState);
  return Object.freeze({
    state: () => authority.state(),
    timingState: () => authority.timingState(),
    snapshot: (gates: TechnologyGateSnapshot) => authority.snapshot(gates),
    execute: (
      command: TechnologyCommand,
      tick: number,
      gates: TechnologyGateSnapshot
    ) => authority.execute(command, tick, gates)
  });
}

export class TechnologyResearchController {
  private stateValue: TechnologyResearchState;
  private timingValue: TechnologyResearchTimingState;
  private readonly catalog: TechnologyResearchCatalog;

  constructor(
    catalog: TechnologyResearchCatalog,
    state: TechnologyResearchState,
    timingState?: TechnologyResearchTimingState
  ) {
    this.catalog = validateTechnologyResearchCatalog(catalog);
    this.stateValue = validateTechnologyResearchState(state, this.catalog);
    this.timingValue = validateTechnologyResearchTimingState(
      timingState ?? createTechnologyResearchTimingState(this.catalog, this.stateValue),
      this.catalog,
      this.stateValue
    );
  }

  state(): TechnologyResearchState {
    return this.stateValue;
  }

  timingState(): TechnologyResearchTimingState {
    return this.timingValue;
  }

  snapshot(gates: TechnologyGateSnapshot): TechnologyResearchSnapshot {
    return technologyResearchSnapshot(
      this.stateValue,
      this.catalog,
      gates,
      this.timingValue
    );
  }

  execute(
    command: TechnologyCommand,
    tick: number,
    gates: TechnologyGateSnapshot
  ): TechnologyTransactionResult {
    if (!validTick(tick)) return this.failure("invalid-tick", gates);
    if (command.type === "technology.select") {
      return this.select(command.technologyId, tick, gates);
    }
    if (command.type === "technology.pause") {
      return this.pause(command.technologyId, tick, gates);
    }
    if (command.type === "technology.queue") {
      return this.queue(command.technologyId, tick, gates);
    }
    if (command.type === "technology.cancel") {
      return this.cancel(command.technologyId, tick, gates);
    }
    return this.failure("invalid-command", gates);
  }

  activeRun(): TechnologyResearchRun | null {
    const activeTechnologyId = this.timingValue.activeTechnologyId;
    return activeTechnologyId
      ? this.timingValue.runs.find(
          ({ technologyId }) => technologyId === activeTechnologyId
        ) ?? null
      : null;
  }

  runForTechnology(technologyId: TechnologyId): TechnologyResearchRun | null {
    return this.timingValue.runs.find(
      (run) => run.technologyId === technologyId
    ) ?? null;
  }

  bindActiveReservation(
    reservationId: string,
    funded: boolean,
    tick: number,
    gates: TechnologyGateSnapshot
  ): TechnologyTransactionResult {
    if (!validTick(tick)) return this.failure("invalid-tick", gates);
    const active = this.activeRun();
    if (!active) return this.failure("technology-not-scheduled", gates);
    if (active.reservationId !== null && active.reservationId !== reservationId) {
      return this.failure("reservation-invalid", gates);
    }
    const shouldStart = funded && active.runState === "selected";
    const nextRun: TechnologyResearchRun = {
      ...active,
      reservationId,
      runState: shouldStart ? "researching" : active.runState
    };
    const events: TechnologyEvent[] = shouldStart
      ? [{
          type: "technology.started",
          technologyId: active.technologyId,
          durationTicks: active.durationTicksAtStart
        }]
      : [];
    this.commitTiming(
      replaceRun(this.timingValue, nextRun),
      events.length,
      tick,
      events
    );
    return this.success(
      events.map((event, index) => this.envelopeFromCommitted(event, tick, index, events.length)),
      gates
    );
  }

  activeResearchCompletesOnNextTick(): boolean {
    const active = this.activeRun();
    return Boolean(
      active?.runState === "researching" &&
      active.elapsedTicks + 1 === active.durationTicksAtStart
    );
  }

  advanceActiveResearch(
    tick: number,
    gates: TechnologyGateSnapshot
  ): TechnologyTransactionResult {
    if (!validTick(tick)) return this.failure("invalid-tick", gates);
    const active = this.activeRun();
    if (!active || active.runState !== "researching") {
      return this.success([], gates);
    }
    if (active.elapsedTicks + 1 >= active.durationTicksAtStart) {
      return this.failure("invalid-command", gates);
    }
    this.timingValue = validateTechnologyResearchTimingState(
      replaceRun(this.timingValue, {
        ...active,
        elapsedTicks: active.elapsedTicks + 1
      }),
      this.catalog,
      this.stateValue
    );
    return this.success([], gates);
  }

  completeActiveResearch(
    reservedItems: readonly TechnologyItemStack[],
    tick: number,
    gates: TechnologyGateSnapshot
  ): TechnologyTransactionResult {
    if (!validTick(tick)) return this.failure("invalid-tick", gates);
    const active = this.activeRun();
    if (
      !active ||
      active.runState !== "researching" ||
      active.elapsedTicks + 1 !== active.durationTicksAtStart
    ) {
      return this.failure("invalid-command", gates);
    }
    const definition = this.definition(active.technologyId);
    if (!definition || definition.durationTicks !== active.durationTicksAtStart) {
      return this.failure("technology-definition-mismatch", gates);
    }
    const legacy = this.stateValue.contributions.find(
      ({ technologyId }) => technologyId === active.technologyId
    )?.items ?? [];
    const completedItems = mergeStacks(legacy, reservedItems);
    if (!stacksExactlyEqual(definition.materialCosts, completedItems)) {
      return this.failure("reservation-invalid", gates);
    }
    const contributions = replaceContribution(
      this.stateValue.contributions,
      active.technologyId,
      completedItems
    );
    const completedTechnologyIds = [
      ...this.stateValue.completedTechnologyIds,
      active.technologyId
    ].sort(compareAscii);
    const remainingRuns = this.timingValue.runs.filter(
      ({ technologyId }) => technologyId !== active.technologyId
    );
    const queue = [...this.timingValue.queueTechnologyIds];
    const nextTechnologyId = queue.shift() ?? null;
    const nextRuns = nextTechnologyId
      ? activateRun(remainingRuns, nextTechnologyId, this.catalog)
      : remainingRuns;
    const events: TechnologyEvent[] = [
      { type: "technology.completed", technologyId: active.technologyId },
      {
        type: "content.unlocked",
        technologyId: active.technologyId,
        grants: definition.grants
      }
    ];
    this.stateValue = validateTechnologyResearchState(
      {
        ...this.stateValue,
        selectedTechnologyId: nextTechnologyId,
        contributions,
        completedTechnologyIds,
        nextEventId: this.stateValue.nextEventId + events.length
      },
      this.catalog
    );
    this.timingValue = validateTechnologyResearchTimingState(
      {
        ...this.timingValue,
        activeTechnologyId: nextTechnologyId,
        queueTechnologyIds: queue,
        runs: nextRuns
      },
      this.catalog,
      this.stateValue
    );
    return this.success(
      events.map((event, index) => this.envelopeFromCommitted(event, tick, index, events.length)),
      gates
    );
  }

  acceptTechnologyDelivery(
    delivery: TechnologyDelivery,
    tick: number,
    gates: TechnologyGateSnapshot
  ): TechnologyTransactionResult {
    const preflight = this.deliveryPreflight(delivery, tick, gates);
    if (preflight.failure !== null) {
      return this.failure(preflight.failure, gates);
    }
    const definition = preflight.definition!;
    const cost = definition.materialCosts.find(
      ({ itemId }) => itemId === delivery.itemId
    )!;
    const currentEntry = this.stateValue.contributions.find(
      ({ technologyId }) => technologyId === definition.id
    );
    const contributedBefore =
      currentEntry?.items.find(({ itemId }) => itemId === delivery.itemId)
        ?.amount ?? 0;
    const contributedAmount = contributedBefore + delivery.amount;
    const contributions = updateContribution(
      this.stateValue.contributions,
      definition.id,
      delivery.itemId,
      contributedAmount
    );
    const event: TechnologyEvent = {
      type: "technology.contribution-accepted",
      deliveryId: delivery.deliveryId,
      technologyId: definition.id,
      itemId: delivery.itemId,
      amount: delivery.amount,
      contributedAmount,
      requiredAmount: cost.amount
    };
    const envelope = this.envelope(event, tick, 0);
    this.stateValue = validateTechnologyResearchState(
      {
        ...this.stateValue,
        contributions,
        acceptedDeliveryIds: [
          ...this.stateValue.acceptedDeliveryIds,
          delivery.deliveryId
        ].sort(compareAscii),
        nextEventId: this.stateValue.nextEventId + 1
      },
      this.catalog
    );
    this.timingValue = validateTechnologyResearchTimingState(
      this.timingValue,
      this.catalog,
      this.stateValue
    );
    return this.success([envelope], gates);
  }

  private select(
    technologyId: TechnologyId,
    tick: number,
    gates: TechnologyGateSnapshot
  ): TechnologyTransactionResult {
    const failure = this.schedulingFailure(technologyId, gates);
    if (failure) return this.failure(failure, gates);
    if (this.timingValue.activeTechnologyId === technologyId) {
      return this.success([], gates);
    }
    const previousTechnologyId = this.timingValue.activeTechnologyId;
    let queue = this.timingValue.queueTechnologyIds.filter(
      (candidate) => candidate !== technologyId
    );
    let runs = [...this.timingValue.runs];
    const events: TechnologyEvent[] = [];
    if (previousTechnologyId) {
      const previous = runs.find(
        (run) => run.technologyId === previousTechnologyId
      );
      if (!previous) return this.failure("queue-node-invalid", gates);
      runs = replaceRunArray(runs, { ...previous, runState: "paused" });
      queue = [previousTechnologyId, ...queue.filter(
        (candidate) => candidate !== previousTechnologyId
      )];
      events.push({
        type: "technology.paused",
        technologyId: previousTechnologyId,
        reason: "player-switched"
      });
    }
    runs = activateRun(runs, technologyId, this.catalog);
    events.push({
      type: "technology.selection-changed",
      previousTechnologyId,
      technologyId
    });
    this.commitStateAndTiming(
      {
        ...this.stateValue,
        selectedTechnologyId: technologyId,
        nextEventId: this.stateValue.nextEventId + events.length
      },
      {
        ...this.timingValue,
        activeTechnologyId: technologyId,
        queueTechnologyIds: queue,
        runs
      }
    );
    return this.success(
      events.map((event, index) => this.envelopeFromCommitted(event, tick, index, events.length)),
      gates
    );
  }

  private queue(
    technologyId: TechnologyId,
    tick: number,
    gates: TechnologyGateSnapshot
  ): TechnologyTransactionResult {
    const failure = this.schedulingFailure(technologyId, gates);
    if (failure) return this.failure(failure, gates);
    if (
      this.timingValue.activeTechnologyId === technologyId ||
      this.timingValue.queueTechnologyIds.includes(technologyId)
    ) {
      return this.failure("technology-already-queued", gates);
    }
    const event: TechnologyEvent = { type: "technology.queued", technologyId };
    this.commitStateAndTiming(
      { ...this.stateValue, nextEventId: this.stateValue.nextEventId + 1 },
      {
        ...this.timingValue,
        queueTechnologyIds: [...this.timingValue.queueTechnologyIds, technologyId]
      }
    );
    return this.success([
      this.envelopeFromCommitted(event, tick, 0, 1)
    ], gates);
  }

  private pause(
    technologyId: TechnologyId,
    tick: number,
    gates: TechnologyGateSnapshot
  ): TechnologyTransactionResult {
    if (this.stateValue.completedTechnologyIds.includes(technologyId)) {
      return this.failure("technology-completed", gates);
    }
    if (this.timingValue.activeTechnologyId !== technologyId) {
      return this.failure("technology-not-scheduled", gates);
    }
    const activeRun = this.runForTechnology(technologyId);
    if (!activeRun) return this.failure("queue-node-invalid", gates);
    const event: TechnologyEvent = {
      type: "technology.paused",
      technologyId,
      reason: "player-paused"
    };
    this.commitStateAndTiming(
      {
        ...this.stateValue,
        selectedTechnologyId: null,
        nextEventId: this.stateValue.nextEventId + 1
      },
      {
        ...this.timingValue,
        activeTechnologyId: null,
        queueTechnologyIds: [
          technologyId,
          ...this.timingValue.queueTechnologyIds.filter(
            (candidate) => candidate !== technologyId
          )
        ],
        runs: replaceRunArray(this.timingValue.runs, {
          ...activeRun,
          runState: "paused"
        })
      }
    );
    return this.success([
      this.envelopeFromCommitted(event, tick, 0, 1)
    ], gates);
  }

  private cancel(
    technologyId: TechnologyId,
    tick: number,
    gates: TechnologyGateSnapshot
  ): TechnologyTransactionResult {
    if (this.stateValue.completedTechnologyIds.includes(technologyId)) {
      return this.failure("technology-completed", gates);
    }
    const active = this.timingValue.activeTechnologyId === technologyId;
    const queued = this.timingValue.queueTechnologyIds.includes(technologyId);
    if (!active && !queued) {
      return this.failure("technology-not-scheduled", gates);
    }
    let queue = this.timingValue.queueTechnologyIds.filter(
      (candidate) => candidate !== technologyId
    );
    let runs = this.timingValue.runs.filter(
      (run) => run.technologyId !== technologyId
    );
    let nextTechnologyId = this.timingValue.activeTechnologyId;
    if (active) {
      nextTechnologyId = queue.shift() ?? null;
      if (nextTechnologyId) {
        runs = activateRun(runs, nextTechnologyId, this.catalog);
      }
    }
    const event: TechnologyEvent = { type: "technology.cancelled", technologyId };
    this.commitStateAndTiming(
      {
        ...this.stateValue,
        selectedTechnologyId: nextTechnologyId,
        nextEventId: this.stateValue.nextEventId + 1
      },
      {
        ...this.timingValue,
        activeTechnologyId: nextTechnologyId,
        queueTechnologyIds: queue,
        runs
      }
    );
    return this.success([
      this.envelopeFromCommitted(event, tick, 0, 1)
    ], gates);
  }

  private schedulingFailure(
    technologyId: TechnologyId,
    gates: TechnologyGateSnapshot
  ): TechnologyCommandFailureReason | null {
    const definition = this.definition(technologyId);
    if (!definition) return "unknown-technology";
    if (this.stateValue.completedTechnologyIds.includes(technologyId)) {
      return "technology-completed";
    }
    return technologyAvailabilityFailure(
      definition,
      new Set(this.stateValue.completedTechnologyIds),
      gates,
      this.catalog
    );
  }

  private deliveryPreflight(
    delivery: TechnologyDelivery,
    tick: number,
    gates: TechnologyGateSnapshot
  ): {
    readonly failure: TechnologyCommandFailureReason | null;
    readonly definition: TechnologyResearchDefinition | null;
  } {
    if (!validTick(tick)) return { failure: "invalid-tick", definition: null };
    if (typeof delivery.deliveryId !== "string" || delivery.deliveryId.length === 0) {
      return { failure: "invalid-delivery-id", definition: null };
    }
    if (this.stateValue.acceptedDeliveryIds.includes(delivery.deliveryId)) {
      return { failure: "duplicate-delivery", definition: null };
    }
    if (!Number.isSafeInteger(delivery.amount) || delivery.amount <= 0) {
      return { failure: "invalid-amount", definition: null };
    }
    const activeTechnologyId = this.timingValue.activeTechnologyId;
    if (activeTechnologyId === null) {
      return { failure: "research-target-not-selected", definition: null };
    }
    if (delivery.technologyId !== activeTechnologyId) {
      return { failure: "wrong-research-target", definition: null };
    }
    const definition = this.definition(delivery.technologyId);
    if (!definition) return { failure: "unknown-technology", definition: null };
    if (this.stateValue.completedTechnologyIds.includes(definition.id)) {
      return { failure: "technology-completed", definition };
    }
    const availability = technologyAvailabilityFailure(
      definition,
      new Set(this.stateValue.completedTechnologyIds),
      gates,
      this.catalog
    );
    if (availability !== null) return { failure: availability, definition };
    const cost = definition.materialCosts.find(
      ({ itemId }) => itemId === delivery.itemId
    );
    if (!cost) return { failure: "unsupported-item", definition };
    const contributed =
      this.stateValue.contributions
        .find(({ technologyId }) => technologyId === definition.id)
        ?.items.find(({ itemId }) => itemId === delivery.itemId)?.amount ?? 0;
    if (contributed + delivery.amount > cost.amount) {
      return { failure: "excess-amount", definition };
    }
    return { failure: null, definition };
  }

  private definition(technologyId: TechnologyId) {
    return this.catalog.definitions.find(({ id }) => id === technologyId) ?? null;
  }

  private commitStateAndTiming(
    state: TechnologyResearchState,
    timing: TechnologyResearchTimingState
  ): void {
    this.stateValue = validateTechnologyResearchState(state, this.catalog);
    this.timingValue = validateTechnologyResearchTimingState(
      timing,
      this.catalog,
      this.stateValue
    );
  }

  private commitTiming(
    timing: TechnologyResearchTimingState,
    eventCount: number,
    _tick: number,
    _events: readonly TechnologyEvent[]
  ): void {
    if (eventCount > 0) {
      this.stateValue = validateTechnologyResearchState({
        ...this.stateValue,
        nextEventId: this.stateValue.nextEventId + eventCount
      }, this.catalog);
    }
    this.timingValue = validateTechnologyResearchTimingState(
      timing,
      this.catalog,
      this.stateValue
    );
  }

  private envelope(
    event: TechnologyEvent,
    tick: number,
    sequenceInCommand: number
  ): TechnologyEventEnvelope {
    return Object.freeze({
      eventId: this.stateValue.nextEventId + sequenceInCommand,
      tick,
      sequenceInCommand,
      event
    });
  }

  private envelopeFromCommitted(
    event: TechnologyEvent,
    tick: number,
    sequenceInCommand: number,
    committedEventCount: number
  ): TechnologyEventEnvelope {
    return Object.freeze({
      eventId: this.stateValue.nextEventId - committedEventCount + sequenceInCommand,
      tick,
      sequenceInCommand,
      event
    });
  }

  private success(
    events: readonly TechnologyEventEnvelope[],
    gates: TechnologyGateSnapshot
  ): TechnologyTransactionResult {
    return {
      ok: true,
      events: Object.freeze([...events]),
      snapshot: this.snapshot(gates),
      state: this.stateValue,
      timingState: this.timingValue
    };
  }

  private failure(
    reason: TechnologyCommandFailureReason,
    gates: TechnologyGateSnapshot
  ): TechnologyTransactionResult {
    return {
      ok: false,
      reason,
      events: [],
      snapshot: this.snapshot(gates),
      state: this.stateValue,
      timingState: this.timingValue
    };
  }
}

function activateRun(
  runs: readonly TechnologyResearchRun[],
  technologyId: TechnologyId,
  catalog: TechnologyResearchCatalog
): TechnologyResearchRun[] {
  const existing = runs.find((run) => run.technologyId === technologyId);
  if (existing) {
    return replaceRunArray(runs, { ...existing, runState: "selected" });
  }
  const definition = catalog.definitions.find(({ id }) => id === technologyId);
  if (!definition?.durationTicks) {
    throw new Error(`Technology ${technologyId} lacks duration authority`);
  }
  return [...runs, {
    technologyId,
    reservationId: null,
    durationTicksAtStart: definition.durationTicks,
    elapsedTicks: 0,
    runState: "selected" as const
  }].sort((first, second) => compareAscii(first.technologyId, second.technologyId));
}

function replaceRun(
  timing: TechnologyResearchTimingState,
  run: TechnologyResearchRun
): TechnologyResearchTimingState {
  return { ...timing, runs: replaceRunArray(timing.runs, run) };
}

function replaceRunArray(
  runs: readonly TechnologyResearchRun[],
  run: TechnologyResearchRun
): TechnologyResearchRun[] {
  return [
    ...runs.filter(({ technologyId }) => technologyId !== run.technologyId),
    run
  ].sort((first, second) => compareAscii(first.technologyId, second.technologyId));
}

function updateContribution(
  contributions: readonly TechnologyContributionState[],
  technologyId: TechnologyId,
  itemId: TechnologyDelivery["itemId"],
  amount: number
): TechnologyContributionState[] {
  const byTechnology = new Map(
    contributions.map((entry) => [
      entry.technologyId,
      new Map(entry.items.map((stack) => [stack.itemId, stack.amount]))
    ])
  );
  const items = byTechnology.get(technologyId) ?? new Map();
  items.set(itemId, amount);
  byTechnology.set(technologyId, items);
  return [...byTechnology]
    .map(([id, itemMap]) => ({
      technologyId: id,
      items: [...itemMap]
        .map(([contributionItemId, contributionAmount]) => ({
          itemId: contributionItemId,
          amount: contributionAmount
        }))
        .sort((first, second) => compareAscii(first.itemId, second.itemId))
    }))
    .sort((first, second) => compareAscii(first.technologyId, second.technologyId));
}

function replaceContribution(
  contributions: readonly TechnologyContributionState[],
  technologyId: TechnologyId,
  items: readonly TechnologyItemStack[]
): TechnologyContributionState[] {
  return [
    ...contributions.filter((entry) => entry.technologyId !== technologyId),
    { technologyId, items: [...items].sort((a, b) => compareAscii(a.itemId, b.itemId)) }
  ].sort((a, b) => compareAscii(a.technologyId, b.technologyId));
}

function mergeStacks(
  first: readonly TechnologyItemStack[],
  second: readonly TechnologyItemStack[]
): TechnologyItemStack[] {
  const amounts = new Map<string, number>();
  for (const stack of [...first, ...second]) {
    amounts.set(stack.itemId, (amounts.get(stack.itemId) ?? 0) + stack.amount);
  }
  return [...amounts].map(([itemId, amount]) => ({
    itemId: itemId as `item.${string}`,
    amount
  })).sort((a, b) => compareAscii(a.itemId, b.itemId));
}

function stacksExactlyEqual(
  required: readonly TechnologyItemStack[],
  actual: readonly TechnologyItemStack[]
): boolean {
  return JSON.stringify([...required].sort((a, b) => compareAscii(a.itemId, b.itemId))) ===
    JSON.stringify([...actual].sort((a, b) => compareAscii(a.itemId, b.itemId)));
}

function validTick(tick: number): boolean {
  return Number.isSafeInteger(tick) && tick >= 0;
}

function compareAscii(first: string, second: string): number {
  return first < second ? -1 : first > second ? 1 : 0;
}
