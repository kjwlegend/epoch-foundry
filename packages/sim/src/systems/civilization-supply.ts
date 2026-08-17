import type { CivilizationDefinitionPort } from "../domain/civilization-definition";
import type {
  CivilizationCommandFailureReason,
  CivilizationEvent,
  CivilizationState,
  SupplyDeliveryRecord,
  SupplyTargetState
} from "../domain/civilization-model";
import type { MutableCivilizationState } from "./civilization-state";

export const SIM_TICKS_PER_SECOND = 20 as const;

export interface SupplyMutation {
  readonly ok: true;
  readonly target: SupplyTargetState;
}

export interface SupplyFailure {
  readonly ok: false;
  readonly reason: CivilizationCommandFailureReason;
}

export type SupplyDeliveryMutation = SupplyMutation | SupplyFailure;

export function acceptSustainedDelivery(
  state: MutableCivilizationState,
  definition: CivilizationDefinitionPort,
  targetId: string,
  itemId: string,
  amount: number
): SupplyDeliveryMutation {
  const target = state.supplyTargets.find((candidate) => candidate.targetId === targetId);
  if (!target || targetId !== definition.settlement.sustainedSupply.targetId || target.phase !== "sustained") {
    return { ok: false, reason: "target-not-available" };
  }
  if (itemId !== target.itemId) return { ok: false, reason: "unsupported-delivery-item" };
  const delivery: SupplyDeliveryRecord = {
    tick: state.tick,
    itemId: target.itemId,
    amount
  };
  const next = {
    ...target,
    status: target.status === "idle" ? "qualifying" : target.status,
    interruptionReason: "none" as const,
    deliveries: [...target.deliveries, delivery]
  } satisfies SupplyTargetState;
  const nextRate = calculateRate(next, state.tick);
  const interruptionReason = target.status === "grace" || target.status === "paused"
    ? target.interruptionReason
    : nextRate < target.targetRatePerMinute ? "below-target-rate" : "none";
  replaceSupplyTarget(state, { ...next, interruptionReason });
  return { ok: true, target: { ...next, interruptionReason } };
}

export function advanceSupply(
  state: MutableCivilizationState,
  definition: CivilizationDefinitionPort,
  events: CivilizationEvent[]
): void {
  const targetId = definition.settlement.sustainedSupply.targetId;
  const target = state.supplyTargets.find((candidate) => candidate.targetId === targetId);
  if (!target || target.phase !== "sustained") return;
  const normalized = normalizeSupplyTarget(target, state.tick);
  const rate = calculateRate(normalized, state.tick);
  replaceSupplyTarget(state, advanceTarget(normalized, rate, events));
}

export function calculateRate(
  target: SupplyTargetState,
  tick: number
): number {
  if (target.measurementWindowTicks <= 0) return 0;
  const amount = target.deliveries
    .filter((delivery) => isInWindow(delivery.tick, tick, target.measurementWindowTicks))
    .reduce((total, delivery) => total + delivery.amount, 0);
  return Math.floor(amount * SIM_TICKS_PER_SECOND * 60 / target.measurementWindowTicks);
}

export function isInWindow(deliveryTick: number, tick: number, windowTicks: number): boolean {
  return deliveryTick > tick - windowTicks && deliveryTick <= tick;
}

export function normalizeSupplyTarget(
  target: SupplyTargetState,
  currentTick: number
): SupplyTargetState {
  if (target.phase !== "sustained" || target.measurementWindowTicks <= 0) {
    return { ...target, deliveries: [] };
  }
  return {
    ...target,
    deliveries: target.deliveries
      .filter((delivery) => isInWindow(delivery.tick, currentTick, target.measurementWindowTicks))
      .map((delivery) => ({ ...delivery }))
      .sort((first, second) => first.tick - second.tick || first.itemId.localeCompare(second.itemId) || first.amount - second.amount)
  };
}

export function isSupplyQualified(
  state: CivilizationState,
  definition: CivilizationDefinitionPort
): boolean {
  const target = state.supplyTargets.find(
    (candidate) => candidate.targetId === definition.transition.sustainedSupplyTargetId
  );
  if (!target || target.phase !== "sustained") return false;
  return target.qualifiedTicks >= target.qualificationTicksRequired &&
    (target.status === "grace" ||
      (target.status === "qualified" && calculateRate(target, state.tick) >= target.targetRatePerMinute) ||
      (target.status === "restored" && calculateRate(target, state.tick) >= target.targetRatePerMinute));
}

function advanceTarget(
  target: SupplyTargetState,
  currentRate: number,
  events: CivilizationEvent[]
): SupplyTargetState {
  const meetsTarget = currentRate >= target.targetRatePerMinute;
  if (target.status === "idle") return target;
  if (target.status === "qualifying") {
    if (!meetsTarget) {
      return target.qualifiedTicks > 0
        ? { ...target, status: "grace", graceTicks: 1, interruptionReason: "below-target-rate" }
        : { ...target, interruptionReason: "below-target-rate" };
    }
    const qualifiedTicks = target.qualifiedTicks + 1;
    if (qualifiedTicks < target.qualificationTicksRequired) {
      return { ...target, qualifiedTicks, interruptionReason: "none" };
    }
    events.push({
      type: "settlement.supply-qualified",
      targetId: target.targetId,
      itemId: target.itemId,
      currentRatePerMinute: currentRate,
      targetRatePerMinute: target.targetRatePerMinute
    });
    return { ...target, status: "qualified", qualifiedTicks, graceTicks: 0, interruptionReason: "none" };
  }
  if (target.status === "qualified") {
    return meetsTarget
      ? { ...target, interruptionReason: "none" }
      : { ...target, status: "grace", graceTicks: 1, interruptionReason: "below-target-rate" };
  }
  if (target.status === "grace") {
    if (meetsTarget) return { ...target, status: "restored", graceTicks: 0, interruptionReason: "none" };
    const graceTicks = target.graceTicks + 1;
    if (graceTicks > target.graceTicksAllowed) {
      events.push({
        type: "settlement.supply-lost",
        targetId: target.targetId,
        itemId: target.itemId,
        reason: "grace-expired"
      });
      return { ...target, status: "paused", graceTicks, interruptionReason: "grace-expired" };
    }
    return { ...target, graceTicks };
  }
  if (target.status === "paused") {
    return meetsTarget
      ? { ...target, status: "restored", graceTicks: 0, interruptionReason: "none" }
      : { ...target, interruptionReason: "grace-expired" };
  }
  if (target.status === "restored") {
    return target.qualifiedTicks >= target.qualificationTicksRequired
      ? { ...target, status: "qualified", interruptionReason: "none" }
      : { ...target, status: "qualifying", interruptionReason: meetsTarget ? "none" : "below-target-rate" };
  }
  return target;
}

function replaceSupplyTarget(
  state: MutableCivilizationState,
  target: SupplyTargetState
): void {
  state.supplyTargets = state.supplyTargets.map((candidate) =>
    candidate.targetId === target.targetId ? target : candidate
  );
}
