import type {
  BootstrapBuildingProvenanceState,
  BuildingAffordabilitySnapshot,
  HeadquartersDispatchOrderId,
  HeadquartersDispatchOrderSnapshot,
  HeadquartersDispatchOrderState,
  HeadquartersReservationId,
  HeadquartersReservationPurpose,
  HeadquartersReservationSnapshot,
  HeadquartersReservationState,
  HeadquartersStockpileEvent,
  HeadquartersStockpileEventEnvelope,
  HeadquartersStockpileJournalEntry,
  HeadquartersStockpileSnapshot,
  HeadquartersStockpileState,
  ReservationCancelResult
} from "../domain/headquarters-stockpile-model";
import type {
  BuildingDefinitionId,
  GridPosition,
  ItemId,
  SimItemStackDefinition
} from "../domain/simulation-model";

const JOURNAL_LIMIT = 128;
const CURRENT_BOOTSTRAP_TOKENS = Object.freeze([
  { buildingId: "building.extractor" as BuildingDefinitionId, issued: 1, available: 1 },
  { buildingId: "building.belt" as BuildingDefinitionId, issued: 8, available: 8 }
]);
const LEGACY_BOOTSTRAP_TOKEN_LIMITS = Object.freeze([
  ...CURRENT_BOOTSTRAP_TOKENS,
  { buildingId: "building.processor.material-converter" as BuildingDefinitionId, issued: 1, available: 1 }
]);
const CURRENT_BOOTSTRAP_BUILDING_IDS = new Set<BuildingDefinitionId>(
  CURRENT_BOOTSTRAP_TOKENS.map(({ buildingId }) => buildingId)
);

export interface StockpileTransactionResult<T> {
  readonly ok: true;
  readonly value: T;
  readonly events: readonly HeadquartersStockpileEventEnvelope[];
}

export type BuildingPaymentResult =
  | StockpileTransactionResult<{ readonly funding: "stockpile" | "bootstrap-token" }>
  | { readonly ok: false; readonly missingItems: readonly SimItemStackDefinition[] };

export class HeadquartersStockpileAuthority {
  private stateValue: HeadquartersStockpileState;

  constructor(itemIds: readonly ItemId[], state?: HeadquartersStockpileState) {
    this.stateValue = validateHeadquartersStockpileState(
      state ?? createHeadquartersStockpileState(itemIds),
      itemIds
    );
  }

  state(): HeadquartersStockpileState {
    return cloneState(this.stateValue);
  }

  snapshot(): HeadquartersStockpileSnapshot {
    const reserved = reservedTotals(this.stateValue.reservations);
    const itemIds = Object.keys(this.stateValue.onHandByItem).sort(compareAscii) as ItemId[];
    return Object.freeze({
      capacity: null,
      items: Object.freeze(itemIds.map((itemId) => {
        const onHand = this.stateValue.onHandByItem[itemId] ?? 0;
        const reservedAmount = reserved[itemId] ?? 0;
        return Object.freeze({
          itemId,
          cumulativeDelivered: this.stateValue.cumulativeDeliveredByItem[itemId] ?? 0,
          onHand,
          available: onHand - reservedAmount,
          reserved: reservedAmount,
          consumed: this.stateValue.consumedByItem[itemId] ?? 0,
          dispatched: this.stateValue.dispatchedByItem[itemId] ?? 0
        });
      })),
      bootstrapTokens: Object.freeze(this.stateValue.bootstrapTokens
        .filter(({ buildingId }) => CURRENT_BOOTSTRAP_BUILDING_IDS.has(buildingId))
        .map((token) => Object.freeze({ ...token })))
    });
  }

  reservations(): readonly HeadquartersReservationSnapshot[] {
    return Object.freeze(this.stateValue.reservations.map((reservation) => snapshotReservation(reservation)));
  }

  dispatchOrders(): readonly HeadquartersDispatchOrderSnapshot[] {
    return Object.freeze(this.stateValue.dispatchOrders.map((order) => Object.freeze({
      ...cloneDispatchOrder(order),
      remainingItems: subtractStacks(order.requestedItems, order.dispatchedItems)
    })));
  }

  createDispatchOrder(
    targetId: string,
    requestedItems: readonly SimItemStackDefinition[],
    tick: number
  ): import("../domain/headquarters-stockpile-model").DispatchOrderCommandResult {
    requireTick(tick);
    if (typeof targetId !== "string" || targetId.length === 0) {
      return { ok: false, reason: "invalid-target" };
    }
    let requested: readonly SimItemStackDefinition[];
    try {
      requested = normalizeStacks(requestedItems);
      if (requested.length === 0) throw new Error("empty order");
    } catch {
      return { ok: false, reason: "invalid-items" };
    }
    const state = mutableClone(this.stateValue);
    const orderId = `dispatch-order.v1.${state.nextDispatchOrderOrdinal.toString(36)}` as HeadquartersDispatchOrderId;
    state.nextDispatchOrderOrdinal += 1;
    const reservationId = reservationIdFromOrdinal(state.nextReservationOrdinal++);
    const reservation: HeadquartersReservationState = {
      reservationId,
      createdTick: tick,
      purpose: { kind: "supply-order", orderId },
      requiredItems: requested,
      reservedItems: [],
      legacyConsumedItems: [],
      status: "funding"
    };
    state.reservations.push(reservation);
    state.dispatchOrders.push({
      orderId,
      reservationId,
      createdTick: tick,
      targetId,
      requestedItems: requested,
      dispatchedItems: [],
      status: "funding"
    });
    const events: HeadquartersStockpileEvent[] = [];
    allocateReservations(state, tick, events);
    const funded = state.reservations.find((entry) => entry.reservationId === reservationId)?.status === "funded";
    const orderIndex = state.dispatchOrders.findIndex((entry) => entry.orderId === orderId);
    state.dispatchOrders[orderIndex] = {
      ...state.dispatchOrders[orderIndex]!,
      status: funded ? "funded" : "funding"
    };
    this.commit(state, tick, events);
    return {
      ok: true,
      order: this.dispatchOrders().find((entry) => entry.orderId === orderId)!,
      events: envelopesFromLast(this.stateValue, events, tick)
    };
  }

  cancelDispatchOrder(
    orderId: HeadquartersDispatchOrderId,
    tick: number
  ): import("../domain/headquarters-stockpile-model").DispatchOrderCommandResult {
    const order = this.stateValue.dispatchOrders.find((candidate) => candidate.orderId === orderId);
    if (!order) return { ok: false, reason: "unknown-order" };
    if (order.status === "completed" || order.status === "cancelled") {
      return { ok: false, reason: "order-not-cancellable" };
    }
    const cancelled = this.cancelReservation(order.reservationId, tick);
    if (!cancelled.ok) return { ok: false, reason: "order-not-cancellable" };
    const state = mutableClone(this.stateValue);
    const index = state.dispatchOrders.findIndex((candidate) => candidate.orderId === orderId);
    state.dispatchOrders[index] = { ...state.dispatchOrders[index]!, status: "cancelled" };
    this.stateValue = validateHeadquartersStockpileState(state, Object.keys(state.onHandByItem) as ItemId[]);
    return {
      ok: true,
      order: this.dispatchOrders().find((entry) => entry.orderId === orderId)!,
      events: cancelled.events
    };
  }

  nextDispatchCandidate(): {
    readonly orderId: HeadquartersDispatchOrderId;
    readonly reservationId: HeadquartersReservationId;
    readonly targetId: string;
    readonly itemId: ItemId;
  } | null {
    const orders = this.stateValue.dispatchOrders
      .filter(({ status }) => status === "funded" || status === "dispatching")
      .sort((first, second) => first.createdTick - second.createdTick || compareAscii(first.orderId, second.orderId));
    for (const order of orders) {
      const remaining = [...subtractStacks(order.requestedItems, order.dispatchedItems)]
        .sort((first, second) => compareAscii(first.itemId, second.itemId));
      const itemId = remaining[0]?.itemId;
      if (itemId) return { orderId: order.orderId, reservationId: order.reservationId, targetId: order.targetId, itemId };
    }
    return null;
  }

  recordDispatchAcceptance(
    orderId: HeadquartersDispatchOrderId,
    itemId: ItemId,
    tick: number
  ): StockpileTransactionResult<HeadquartersDispatchOrderSnapshot> | { readonly ok: false; readonly reason: "unknown-order" | "order-not-dispatchable" | "wrong-item" } {
    requireTick(tick);
    const state = mutableClone(this.stateValue);
    const orderIndex = state.dispatchOrders.findIndex((order) => order.orderId === orderId);
    if (orderIndex < 0) return { ok: false, reason: "unknown-order" };
    const order = state.dispatchOrders[orderIndex]!;
    if (order.status !== "funded" && order.status !== "dispatching") {
      return { ok: false, reason: "order-not-dispatchable" };
    }
    const remaining = subtractStacks(order.requestedItems, order.dispatchedItems);
    if (!(remaining.find((stack) => stack.itemId === itemId)?.amount ?? 0)) {
      return { ok: false, reason: "wrong-item" };
    }
    const reservationIndex = state.reservations.findIndex(({ reservationId }) => reservationId === order.reservationId);
    const reservation = state.reservations[reservationIndex]!;
    const reservedAmount = reservation.reservedItems.find((stack) => stack.itemId === itemId)?.amount ?? 0;
    if (reservedAmount <= 0 || (state.onHandByItem[itemId] ?? 0) <= 0) {
      throw new Error(`Dispatch ${orderId} lacks reserved ${itemId}`);
    }
    state.onHandByItem[itemId] = (state.onHandByItem[itemId] ?? 0) - 1;
    state.dispatchedByItem[itemId] = (state.dispatchedByItem[itemId] ?? 0) + 1;
    const reservedItems = decrementStack(reservation.reservedItems, itemId, 1);
    const dispatchedItems = mergeStacks(order.dispatchedItems, [{ itemId, amount: 1 }]);
    const completed = subtractStacks(order.requestedItems, dispatchedItems).length === 0;
    state.reservations[reservationIndex] = {
      ...reservation,
      reservedItems,
      status: completed ? "completed" : "committed"
    };
    state.dispatchOrders[orderIndex] = {
      ...order,
      dispatchedItems,
      status: completed ? "completed" : "dispatching"
    };
    const event: HeadquartersStockpileEvent = {
      type: "headquarters.stockpile-dispatched",
      reservationId: reservation.reservationId,
      orderId,
      itemId,
      amount: 1
    };
    appendJournal(state, tick, "dispatched", itemId, 1, reservation.reservationId);
    this.commit(state, tick, [event]);
    return {
      ok: true,
      value: this.dispatchOrders().find((candidate) => candidate.orderId === orderId)!,
      events: envelopesFromLast(this.stateValue, [event], tick)
    };
  }

  affordability(
    buildingId: BuildingDefinitionId,
    buildCost: readonly SimItemStackDefinition[]
  ): BuildingAffordabilitySnapshot {
    const bootstrapTokenAvailable = this.tokenAvailable(buildingId);
    const missingItems = bootstrapTokenAvailable ? [] : this.missing(buildCost);
    return Object.freeze({
      buildingId,
      buildCost: cloneStacks(buildCost),
      affordable: bootstrapTokenAvailable || missingItems.length === 0,
      bootstrapTokenAvailable,
      missingItems
    });
  }

  receive(itemId: ItemId, amount: number, tick: number): StockpileTransactionResult<HeadquartersStockpileSnapshot> {
    requireAmount(amount, "stockpile receive amount");
    requireTick(tick);
    this.requireItem(itemId);
    const state = mutableClone(this.stateValue);
    state.cumulativeDeliveredByItem[itemId] = (state.cumulativeDeliveredByItem[itemId] ?? 0) + amount;
    state.onHandByItem[itemId] = (state.onHandByItem[itemId] ?? 0) + amount;
    const events: HeadquartersStockpileEvent[] = [
      { type: "headquarters.stockpile-received", itemId, amount }
    ];
    appendJournal(state, tick, "received", itemId, amount, null);
    allocateReservations(state, tick, events);
    this.commit(state, tick, events);
    return { ok: true, value: this.snapshot(), events: envelopesFromLast(this.stateValue, events, tick) };
  }

  ensureReservation(
    purpose: HeadquartersReservationPurpose,
    requiredItems: readonly SimItemStackDefinition[],
    tick: number,
    legacyConsumedItems: readonly SimItemStackDefinition[] = []
  ): StockpileTransactionResult<HeadquartersReservationSnapshot> {
    requireTick(tick);
    const required = normalizeStacks(requiredItems);
    const legacy = normalizeStacks(legacyConsumedItems);
    const existing = this.stateValue.reservations.find((reservation) =>
      activeReservation(reservation) && samePurpose(reservation.purpose, purpose)
    );
    if (existing) return { ok: true, value: snapshotReservation(existing), events: [] };
    const state = mutableClone(this.stateValue);
    const reservationId = reservationIdFromOrdinal(state.nextReservationOrdinal);
    state.nextReservationOrdinal += 1;
    state.reservations.push({
      reservationId,
      createdTick: tick,
      purpose: clonePurpose(purpose),
      requiredItems: required,
      reservedItems: [],
      legacyConsumedItems: legacy,
      status: "funding"
    });
    const events: HeadquartersStockpileEvent[] = [];
    allocateReservations(state, tick, events);
    this.commit(state, tick, events);
    const reservation = this.stateValue.reservations.find((candidate) => candidate.reservationId === reservationId)!;
    return { ok: true, value: snapshotReservation(reservation), events: envelopesFromLast(this.stateValue, events, tick) };
  }

  cancelReservation(reservationId: HeadquartersReservationId, tick: number): ReservationCancelResult {
    requireTick(tick);
    const state = mutableClone(this.stateValue);
    const index = state.reservations.findIndex((reservation) => reservation.reservationId === reservationId);
    if (index < 0) return { ok: false, reason: "unknown-reservation" };
    const reservation = state.reservations[index]!;
    if (!activeReservation(reservation)) return { ok: false, reason: "reservation-not-cancellable" };
    const events: HeadquartersStockpileEvent[] = reservation.reservedItems.map(({ itemId, amount }) => ({
      type: "headquarters.stockpile-released",
      reservationId,
      itemId,
      amount
    }));
    for (const stack of reservation.reservedItems) appendJournal(state, tick, "released", stack.itemId, stack.amount, reservationId);
    state.reservations[index] = { ...reservation, status: "cancelled" };
    allocateReservations(state, tick, events);
    this.commit(state, tick, events);
    return {
      ok: true,
      reservation: snapshotReservation(this.stateValue.reservations[index]!),
      events: envelopesFromLast(this.stateValue, events, tick)
    };
  }

  consumeReservation(reservationId: HeadquartersReservationId, tick: number): StockpileTransactionResult<HeadquartersReservationSnapshot> | { readonly ok: false; readonly reason: "unknown-reservation" | "reservation-not-funded" } {
    requireTick(tick);
    const state = mutableClone(this.stateValue);
    const index = state.reservations.findIndex((reservation) => reservation.reservationId === reservationId);
    if (index < 0) return { ok: false, reason: "unknown-reservation" };
    const reservation = state.reservations[index]!;
    if (reservation.status !== "funded") return { ok: false, reason: "reservation-not-funded" };
    const events: HeadquartersStockpileEvent[] = [];
    for (const { itemId, amount } of reservation.reservedItems) {
      state.onHandByItem[itemId] = (state.onHandByItem[itemId] ?? 0) - amount;
      state.consumedByItem[itemId] = (state.consumedByItem[itemId] ?? 0) + amount;
      events.push({ type: "headquarters.stockpile-consumed", reservationId, itemId, amount });
      appendJournal(state, tick, "consumed", itemId, amount, reservationId);
    }
    state.reservations[index] = { ...reservation, status: "completed" };
    this.commit(state, tick, events);
    return {
      ok: true,
      value: snapshotReservation(this.stateValue.reservations[index]!),
      events: envelopesFromLast(this.stateValue, events, tick)
    };
  }

  payForBuilding(
    buildingId: BuildingDefinitionId,
    position: GridPosition,
    buildCost: readonly SimItemStackDefinition[],
    tick: number
  ): BuildingPaymentResult {
    requireTick(tick);
    const cost = normalizeStacks(buildCost);
    const state = mutableClone(this.stateValue);
    const token = CURRENT_BOOTSTRAP_BUILDING_IDS.has(buildingId)
      ? state.bootstrapTokens.find((candidate) => candidate.buildingId === buildingId)
      : undefined;
    if (token && token.available > 0) {
      token.available -= 1;
      state.bootstrapBuildingProvenance.push({ buildingId, position: { ...position } });
      const reservationId = reservationIdFromOrdinal(state.nextReservationOrdinal++);
      const event: HeadquartersStockpileEvent = {
        type: "building.cost-consumed",
        reservationId,
        buildingId,
        position: { ...position },
        costs: [],
        funding: "bootstrap-token"
      };
      this.commit(state, tick, [event]);
      return { ok: true, value: { funding: "bootstrap-token" }, events: envelopesFromLast(this.stateValue, [event], tick) };
    }
    const missingItems = missingFromState(state, cost);
    if (missingItems.length > 0) return { ok: false, missingItems };
    const reservationId = reservationIdFromOrdinal(state.nextReservationOrdinal++);
    const purpose: HeadquartersReservationPurpose = { kind: "building-placement", buildingId, position: { ...position } };
    state.reservations.push({
      reservationId,
      createdTick: tick,
      purpose,
      requiredItems: cost,
      reservedItems: cost,
      legacyConsumedItems: [],
      status: "completed"
    });
    const events: HeadquartersStockpileEvent[] = [];
    for (const { itemId, amount } of cost) {
      state.onHandByItem[itemId] = (state.onHandByItem[itemId] ?? 0) - amount;
      state.consumedByItem[itemId] = (state.consumedByItem[itemId] ?? 0) + amount;
      events.push(
        { type: "headquarters.stockpile-reserved", reservationId, itemId, amount },
        { type: "headquarters.stockpile-consumed", reservationId, itemId, amount }
      );
      appendJournal(state, tick, "reserved", itemId, amount, reservationId);
      appendJournal(state, tick, "consumed", itemId, amount, reservationId);
    }
    events.push({
      type: "building.cost-consumed",
      reservationId,
      buildingId,
      position: { ...position },
      costs: cost,
      funding: "stockpile"
    });
    this.commit(state, tick, events);
    return { ok: true, value: { funding: "stockpile" }, events: envelopesFromLast(this.stateValue, events, tick) };
  }

  releaseBootstrapTokenForRemovedBuilding(buildingId: BuildingDefinitionId, position: GridPosition): boolean {
    const state = mutableClone(this.stateValue);
    const index = state.bootstrapBuildingProvenance.findIndex((entry) =>
      entry.buildingId === buildingId && samePosition(entry.position, position)
    );
    if (index < 0) return false;
    state.bootstrapBuildingProvenance.splice(index, 1);
    const token = state.bootstrapTokens.find((candidate) => candidate.buildingId === buildingId);
    if (!token || token.available >= token.issued) throw new Error(`Bootstrap token overflow for ${buildingId}`);
    token.available += 1;
    this.stateValue = validateHeadquartersStockpileState(state, Object.keys(state.onHandByItem) as ItemId[]);
    return true;
  }

  private tokenAvailable(buildingId: BuildingDefinitionId): boolean {
    if (!CURRENT_BOOTSTRAP_BUILDING_IDS.has(buildingId)) return false;
    return (this.stateValue.bootstrapTokens.find((token) => token.buildingId === buildingId)?.available ?? 0) > 0;
  }

  private missing(cost: readonly SimItemStackDefinition[]): readonly SimItemStackDefinition[] {
    return missingFromState(mutableClone(this.stateValue), normalizeStacks(cost));
  }

  private requireItem(itemId: ItemId): void {
    if (!(itemId in this.stateValue.onHandByItem)) throw new Error(`Unknown stockpile item ${itemId}`);
  }

  private commit(state: MutableStockpileState, tick: number, events: readonly HeadquartersStockpileEvent[]): void {
    state.nextEventId += events.length;
    this.stateValue = validateHeadquartersStockpileState(state, Object.keys(state.onHandByItem) as ItemId[]);
  }
}

export function createHeadquartersStockpileState(itemIds: readonly ItemId[]): HeadquartersStockpileState {
  const counts = Object.fromEntries([...itemIds].sort(compareAscii).map((itemId) => [itemId, 0]));
  return validateHeadquartersStockpileState({
    cumulativeDeliveredByItem: counts,
    openingHistoricalDeliveredByItem: counts,
    onHandByItem: counts,
    reservations: [],
    dispatchOrders: [],
    nextReservationOrdinal: 0,
    nextDispatchOrderOrdinal: 0,
    nextEventId: 0,
    nextJournalId: 0,
    consumedByItem: counts,
    dispatchedByItem: counts,
    journal: [],
    bootstrapTokens: CURRENT_BOOTSTRAP_TOKENS,
    bootstrapBuildingProvenance: []
  }, itemIds);
}

export function validateHeadquartersStockpileState(value: HeadquartersStockpileState, itemIds: readonly ItemId[]): HeadquartersStockpileState {
  const expected = [...itemIds].sort(compareAscii);
  const knownItems = new Set(expected);
  for (const field of ["cumulativeDeliveredByItem", "openingHistoricalDeliveredByItem", "onHandByItem", "consumedByItem", "dispatchedByItem"] as const) {
    const record = value[field];
    if (Object.keys(record).sort(compareAscii).join("\0") !== expected.join("\0")) throw new Error(`${field} item keys mismatch`);
    for (const amount of Object.values(record)) requireNonNegative(amount, field);
  }
  requireNonNegative(value.nextReservationOrdinal, "nextReservationOrdinal");
  requireNonNegative(value.nextDispatchOrderOrdinal, "nextDispatchOrderOrdinal");
  requireNonNegative(value.nextEventId, "nextEventId");
  requireNonNegative(value.nextJournalId, "nextJournalId");
  const reservationIds = new Set<string>();
  let maximumReservationOrdinal = -1;
  for (const reservation of value.reservations) {
    if (reservationIds.has(reservation.reservationId)) throw new Error(`Duplicate reservation ${reservation.reservationId}`);
    reservationIds.add(reservation.reservationId);
    const ordinal = parseOrdinal(
      reservation.reservationId,
      "reservation.v1.",
      "reservation"
    );
    maximumReservationOrdinal = Math.max(maximumReservationOrdinal, ordinal);
    requireTick(reservation.createdTick);
    for (const stacks of [reservation.requiredItems, reservation.reservedItems, reservation.legacyConsumedItems]) {
      normalizeStacks(stacks);
      if (stacks.some(({ itemId }) => !knownItems.has(itemId))) {
        throw new Error(`${reservation.reservationId} references an unknown item`);
      }
    }
    for (const stack of reservation.reservedItems) {
      const required = reservation.requiredItems.find(({ itemId }) => itemId === stack.itemId)?.amount ?? 0;
      const legacy = reservation.legacyConsumedItems.find(({ itemId }) => itemId === stack.itemId)?.amount ?? 0;
      if (stack.amount + legacy > required) throw new Error(`${reservation.reservationId} over-reserves ${stack.itemId}`);
    }
    if (reservation.status === "funded" && subtractStacks(reservation.requiredItems, [...reservation.reservedItems, ...reservation.legacyConsumedItems]).length > 0) {
      throw new Error(`${reservation.reservationId} is marked funded with a shortfall`);
    }
  }
  if (value.nextReservationOrdinal <= maximumReservationOrdinal) {
    throw new Error("nextReservationOrdinal is not monotonic");
  }
  const orderIds = new Set<string>();
  let maximumDispatchOrdinal = -1;
  for (const order of value.dispatchOrders) {
    if (orderIds.has(order.orderId)) throw new Error(`Duplicate dispatch order ${order.orderId}`);
    orderIds.add(order.orderId);
    maximumDispatchOrdinal = Math.max(
      maximumDispatchOrdinal,
      parseOrdinal(order.orderId, "dispatch-order.v1.", "dispatch order")
    );
    requireTick(order.createdTick);
    if (typeof order.targetId !== "string" || order.targetId.length === 0) {
      throw new Error(`${order.orderId} has an invalid target`);
    }
    const requested = normalizeStacks(order.requestedItems);
    const dispatched = normalizeStacks(order.dispatchedItems);
    if (requested.length === 0 || [...requested, ...dispatched].some(({ itemId }) => !knownItems.has(itemId))) {
      throw new Error(`${order.orderId} has invalid items`);
    }
    if (subtractStacks(requested, dispatched).some(({ amount }) => amount < 0) ||
        dispatched.some((stack) => stack.amount > (requested.find(({ itemId }) => itemId === stack.itemId)?.amount ?? 0))) {
      throw new Error(`${order.orderId} dispatch exceeds request`);
    }
    const reservation = value.reservations.find(({ reservationId }) => reservationId === order.reservationId);
    if (!reservation || reservation.purpose.kind !== "supply-order" || reservation.purpose.orderId !== order.orderId) {
      throw new Error(`${order.orderId} lacks its supply-order reservation`);
    }
    const remaining = subtractStacks(requested, dispatched).length;
    if (order.status === "completed" && remaining !== 0) throw new Error(`${order.orderId} is incompletely completed`);
    if (order.status === "cancelled" && reservation.status !== "cancelled") throw new Error(`${order.orderId} cancellation differs from reservation`);
  }
  if (value.nextDispatchOrderOrdinal <= maximumDispatchOrdinal) {
    throw new Error("nextDispatchOrderOrdinal is not monotonic");
  }
  const reserved = reservedTotals(value.reservations);
  for (const itemId of expected) {
    if ((reserved[itemId] ?? 0) > (value.onHandByItem[itemId] ?? 0)) throw new Error(`Reserved ${itemId} exceeds on-hand`);
    const conserved =
      (value.openingHistoricalDeliveredByItem[itemId] ?? 0) +
      (value.onHandByItem[itemId] ?? 0) +
      (value.consumedByItem[itemId] ?? 0) +
      (value.dispatchedByItem[itemId] ?? 0);
    if (conserved !== (value.cumulativeDeliveredByItem[itemId] ?? 0)) {
      throw new Error(`Stockpile conservation failed for ${itemId}`);
    }
  }
  const tokenIds = new Set<string>();
  const tokenMaximumByBuilding = new Map(
    LEGACY_BOOTSTRAP_TOKEN_LIMITS.map(({ buildingId, issued }) => [buildingId, issued])
  );
  for (const token of value.bootstrapTokens) {
    if (tokenIds.has(token.buildingId)) throw new Error(`Duplicate bootstrap token ${token.buildingId}`);
    tokenIds.add(token.buildingId);
    requireNonNegative(token.issued, "bootstrap issued");
    requireNonNegative(token.available, "bootstrap available");
    const maximum = tokenMaximumByBuilding.get(token.buildingId);
    if (maximum === undefined || token.issued > maximum || token.available > token.issued) {
      throw new Error(`Bootstrap token overflow for ${token.buildingId}`);
    }
  }
  if (CURRENT_BOOTSTRAP_TOKENS.some(({ buildingId }) => !tokenIds.has(buildingId))) {
    throw new Error("Bootstrap token definitions are incomplete");
  }
  const provenanceKeys = new Set<string>();
  const provenanceCounts = new Map<BuildingDefinitionId, number>();
  for (const entry of value.bootstrapBuildingProvenance) {
    if (!tokenIds.has(entry.buildingId) ||
        !Number.isSafeInteger(entry.position.x) ||
        !Number.isSafeInteger(entry.position.y)) {
      throw new Error("Bootstrap provenance is invalid");
    }
    const key = `${entry.position.x},${entry.position.y}`;
    if (provenanceKeys.has(key)) throw new Error("Bootstrap provenance repeats an anchor");
    provenanceKeys.add(key);
    provenanceCounts.set(entry.buildingId, (provenanceCounts.get(entry.buildingId) ?? 0) + 1);
  }
  for (const token of value.bootstrapTokens) {
    if ((provenanceCounts.get(token.buildingId) ?? 0) !== token.issued - token.available) {
      throw new Error(`Bootstrap provenance differs from balance for ${token.buildingId}`);
    }
  }
  if (value.journal.length > JOURNAL_LIMIT) throw new Error("Stockpile journal exceeds retention limit");
  let previousJournalId = -1;
  for (const entry of value.journal) {
    requireNonNegative(entry.journalId, "journal ID");
    requireTick(entry.tick);
    requireAmount(entry.amount, "journal amount");
    if (!knownItems.has(entry.itemId) || entry.journalId <= previousJournalId) {
      throw new Error("Stockpile journal is invalid or unordered");
    }
    if (entry.reservationId !== null && !reservationIds.has(entry.reservationId)) {
      throw new Error("Stockpile journal references an unknown reservation");
    }
    previousJournalId = entry.journalId;
  }
  if (value.nextJournalId <= previousJournalId) throw new Error("nextJournalId is not monotonic");
  return cloneState(value);
}

type MutableStockpileState = {
  cumulativeDeliveredByItem: Record<string, number>;
  openingHistoricalDeliveredByItem: Record<string, number>;
  onHandByItem: Record<string, number>;
  reservations: HeadquartersReservationState[];
  dispatchOrders: HeadquartersDispatchOrderState[];
  nextReservationOrdinal: number;
  nextDispatchOrderOrdinal: number;
  nextEventId: number;
  nextJournalId: number;
  consumedByItem: Record<string, number>;
  dispatchedByItem: Record<string, number>;
  journal: HeadquartersStockpileJournalEntry[];
  bootstrapTokens: { buildingId: BuildingDefinitionId; issued: number; available: number }[];
  bootstrapBuildingProvenance: BootstrapBuildingProvenanceState[];
};

function mutableClone(state: HeadquartersStockpileState): MutableStockpileState {
  return {
    cumulativeDeliveredByItem: { ...state.cumulativeDeliveredByItem },
    openingHistoricalDeliveredByItem: { ...state.openingHistoricalDeliveredByItem },
    onHandByItem: { ...state.onHandByItem },
    reservations: state.reservations.map(cloneReservation),
    dispatchOrders: state.dispatchOrders.map(cloneDispatchOrder),
    nextReservationOrdinal: state.nextReservationOrdinal,
    nextDispatchOrderOrdinal: state.nextDispatchOrderOrdinal,
    nextEventId: state.nextEventId,
    nextJournalId: state.nextJournalId,
    consumedByItem: { ...state.consumedByItem },
    dispatchedByItem: { ...state.dispatchedByItem },
    journal: state.journal.map((entry) => ({ ...entry })),
    bootstrapTokens: state.bootstrapTokens.map((token) => ({ ...token })),
    bootstrapBuildingProvenance: state.bootstrapBuildingProvenance.map((entry) => ({ buildingId: entry.buildingId, position: { ...entry.position } }))
  };
}

function cloneState(state: HeadquartersStockpileState): HeadquartersStockpileState {
  return Object.freeze({
    ...mutableClone(state),
    reservations: Object.freeze(state.reservations.map((entry) => Object.freeze(cloneReservation(entry)))),
    dispatchOrders: Object.freeze(state.dispatchOrders.map((entry) => Object.freeze(cloneDispatchOrder(entry)))),
    journal: Object.freeze(state.journal.map((entry) => Object.freeze({ ...entry }))),
    bootstrapTokens: Object.freeze(state.bootstrapTokens.map((entry) => Object.freeze({ ...entry }))),
    bootstrapBuildingProvenance: Object.freeze(state.bootstrapBuildingProvenance.map((entry) => Object.freeze({ buildingId: entry.buildingId, position: Object.freeze({ ...entry.position }) })))
  });
}

function cloneReservation(reservation: HeadquartersReservationState): HeadquartersReservationState {
  return {
    ...reservation,
    purpose: clonePurpose(reservation.purpose),
    requiredItems: cloneStacks(reservation.requiredItems),
    reservedItems: cloneStacks(reservation.reservedItems),
    legacyConsumedItems: cloneStacks(reservation.legacyConsumedItems)
  };
}

function cloneDispatchOrder(order: HeadquartersDispatchOrderState): HeadquartersDispatchOrderState {
  return { ...order, requestedItems: cloneStacks(order.requestedItems), dispatchedItems: cloneStacks(order.dispatchedItems) };
}

function clonePurpose(purpose: HeadquartersReservationPurpose): HeadquartersReservationPurpose {
  return purpose.kind === "building-placement" ? { ...purpose, position: { ...purpose.position } } : { ...purpose };
}

function snapshotReservation(reservation: HeadquartersReservationState): HeadquartersReservationSnapshot {
  return Object.freeze({
    ...cloneReservation(reservation),
    missingItems: subtractStacks(reservation.requiredItems, [...reservation.reservedItems, ...reservation.legacyConsumedItems])
  });
}

function allocateReservations(state: MutableStockpileState, tick: number, events: HeadquartersStockpileEvent[]): void {
  const ordered = state.reservations
    .filter((reservation) => reservation.status === "funding")
    .sort((first, second) => first.createdTick - second.createdTick || compareAscii(first.reservationId, second.reservationId));
  for (const reservation of ordered) {
    const missing = subtractStacks(reservation.requiredItems, [...reservation.reservedItems, ...reservation.legacyConsumedItems]);
    const reservedByItem = reservedTotals(state.reservations);
    const additions: SimItemStackDefinition[] = [];
    for (const requirement of missing) {
      const available = (state.onHandByItem[requirement.itemId] ?? 0) - (reservedByItem[requirement.itemId] ?? 0);
      const amount = Math.min(available, requirement.amount);
      if (amount <= 0) continue;
      additions.push({ itemId: requirement.itemId, amount });
      reservedByItem[requirement.itemId] = (reservedByItem[requirement.itemId] ?? 0) + amount;
      events.push({ type: "headquarters.stockpile-reserved", reservationId: reservation.reservationId, itemId: requirement.itemId, amount });
      appendJournal(state, tick, "reserved", requirement.itemId, amount, reservation.reservationId);
    }
    const reservedItems = mergeStacks(reservation.reservedItems, additions);
    const status = subtractStacks(
      reservation.requiredItems,
      [...reservedItems, ...reservation.legacyConsumedItems]
    ).length === 0 ? "funded" as const : reservation.status;
    const stateIndex = state.reservations.findIndex(
      ({ reservationId }) => reservationId === reservation.reservationId
    );
    state.reservations[stateIndex] = {
      ...reservation,
      reservedItems,
      status
    };
    if (status === "funded" && reservation.purpose.kind === "supply-order") {
      const orderId = reservation.purpose.orderId;
      const orderIndex = state.dispatchOrders.findIndex(
        (order) => order.orderId === orderId
      );
      if (orderIndex >= 0) {
        state.dispatchOrders[orderIndex] = {
          ...state.dispatchOrders[orderIndex]!,
          status: "funded"
        };
      }
    }
  }
}

function reservedTotals(reservations: readonly HeadquartersReservationState[]): Record<string, number> {
  const totals: Record<string, number> = {};
  for (const reservation of reservations) {
    if (!activeReservation(reservation)) continue;
    for (const { itemId, amount } of reservation.reservedItems) totals[itemId] = (totals[itemId] ?? 0) + amount;
  }
  return totals;
}

function activeReservation(reservation: HeadquartersReservationState): boolean {
  return reservation.status === "funding" || reservation.status === "funded" || reservation.status === "committed";
}

function missingFromState(state: MutableStockpileState, cost: readonly SimItemStackDefinition[]): readonly SimItemStackDefinition[] {
  const reserved = reservedTotals(state.reservations);
  return cost.flatMap(({ itemId, amount }) => {
    const available = (state.onHandByItem[itemId] ?? 0) - (reserved[itemId] ?? 0);
    return available >= amount ? [] : [{ itemId, amount: amount - available }];
  });
}

function appendJournal(state: MutableStockpileState, tick: number, kind: HeadquartersStockpileJournalEntry["kind"], itemId: ItemId, amount: number, reservationId: HeadquartersReservationId | null): void {
  state.journal.push({ journalId: state.nextJournalId++, tick, kind, itemId, amount, reservationId });
  if (state.journal.length > JOURNAL_LIMIT) state.journal.splice(0, state.journal.length - JOURNAL_LIMIT);
}

function envelopesFromLast(state: HeadquartersStockpileState, events: readonly HeadquartersStockpileEvent[], tick: number): readonly HeadquartersStockpileEventEnvelope[] {
  const first = state.nextEventId - events.length;
  return Object.freeze(events.map((event, index) => Object.freeze({ eventId: first + index, tick, sequenceInTransaction: index, event: Object.freeze(event) })));
}

function normalizeStacks(stacks: readonly SimItemStackDefinition[]): readonly SimItemStackDefinition[] {
  const totals = new Map<ItemId, number>();
  for (const stack of stacks) {
    if (typeof stack.itemId !== "string" || !stack.itemId.startsWith("item.")) throw new Error("Invalid stockpile item ID");
    requireAmount(stack.amount, `amount for ${stack.itemId}`);
    if (totals.has(stack.itemId)) throw new Error(`Duplicate stockpile item ${stack.itemId}`);
    totals.set(stack.itemId, stack.amount);
  }
  return Object.freeze([...totals].sort(([first], [second]) => compareAscii(first, second)).map(([itemId, amount]) => Object.freeze({ itemId, amount })));
}

function cloneStacks(stacks: readonly SimItemStackDefinition[]): readonly SimItemStackDefinition[] {
  return Object.freeze(stacks.map((stack) => Object.freeze({ ...stack })));
}

function mergeStacks(first: readonly SimItemStackDefinition[], second: readonly SimItemStackDefinition[]): readonly SimItemStackDefinition[] {
  const totals = new Map<ItemId, number>();
  for (const { itemId, amount } of [...first, ...second]) totals.set(itemId, (totals.get(itemId) ?? 0) + amount);
  return Object.freeze([...totals].sort(([a], [b]) => compareAscii(a, b)).map(([itemId, amount]) => Object.freeze({ itemId, amount })));
}

function subtractStacks(required: readonly SimItemStackDefinition[], supplied: readonly SimItemStackDefinition[]): readonly SimItemStackDefinition[] {
  const suppliedTotals = new Map<ItemId, number>();
  for (const { itemId, amount } of supplied) suppliedTotals.set(itemId, (suppliedTotals.get(itemId) ?? 0) + amount);
  return Object.freeze(required.flatMap(({ itemId, amount }) => {
    const remaining = amount - (suppliedTotals.get(itemId) ?? 0);
    return remaining > 0 ? [Object.freeze({ itemId, amount: remaining })] : [];
  }));
}

function decrementStack(
  stacks: readonly SimItemStackDefinition[],
  itemId: ItemId,
  amount: number
): readonly SimItemStackDefinition[] {
  return Object.freeze(stacks.flatMap((stack) => {
    if (stack.itemId !== itemId) return [Object.freeze({ ...stack })];
    const remaining = stack.amount - amount;
    if (remaining < 0) throw new Error(`Cannot decrement ${itemId} below zero`);
    return remaining > 0 ? [Object.freeze({ itemId, amount: remaining })] : [];
  }));
}

function reservationIdFromOrdinal(ordinal: number): HeadquartersReservationId {
  return `reservation.v1.${ordinal.toString(36)}`;
}

function samePurpose(first: HeadquartersReservationPurpose, second: HeadquartersReservationPurpose): boolean {
  if (first.kind !== second.kind) return false;
  if (first.kind === "technology" && second.kind === "technology") return first.technologyId === second.technologyId;
  if (first.kind === "civilization-project" && second.kind === "civilization-project") return first.projectId === second.projectId;
  if (first.kind === "headquarters-upgrade" && second.kind === "headquarters-upgrade") return first.upgradeId === second.upgradeId;
  if (first.kind === "supply-order" && second.kind === "supply-order") return first.orderId === second.orderId;
  return first.kind === "building-placement" && second.kind === "building-placement" && first.buildingId === second.buildingId && samePosition(first.position, second.position);
}

function samePosition(first: GridPosition, second: GridPosition): boolean {
  return first.x === second.x && first.y === second.y;
}

function requireAmount(value: number, label: string): void {
  if (!Number.isSafeInteger(value) || value <= 0) throw new Error(`${label} must be a positive integer`);
}

function requireNonNegative(value: number, label: string): void {
  if (!Number.isSafeInteger(value) || value < 0) throw new Error(`${label} must be a non-negative integer`);
}

function requireTick(tick: number): void {
  requireNonNegative(tick, "tick");
}

function compareAscii(first: string, second: string): number {
  return first < second ? -1 : first > second ? 1 : 0;
}

function parseOrdinal(value: string, prefix: string, label: string): number {
  if (!value.startsWith(prefix)) throw new Error(`Invalid ${label} ID ${value}`);
  const suffix = value.slice(prefix.length);
  if (!/^[0-9a-z]+$/.test(suffix)) throw new Error(`Invalid ${label} ID ${value}`);
  const ordinal = Number.parseInt(suffix, 36);
  if (!Number.isSafeInteger(ordinal) || ordinal < 0 || ordinal.toString(36) !== suffix) {
    throw new Error(`Invalid ${label} ordinal ${value}`);
  }
  return ordinal;
}
