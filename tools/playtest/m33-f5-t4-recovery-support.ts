import {
  type DomainEventEnvelope,
  type GridPosition,
  type OutputEdgeInspection,
  type Simulation
} from "@fluxloom/sim";
import type { M33F5T4PrivateFaultPlan } from "./m33-f5-t4-fault-selection";
import {
  samePosition,
  t4DisconnectedRoots,
  t4Route
} from "./m33-f5-t4-route";

export interface T4RecoveryObservation {
  readonly unblockedTick: number;
  readonly fullCycleStartTick: number;
  readonly fullCycleOutputTick: number;
  readonly fullCycleDurationTicks: 24;
  readonly firstDeliveryAfterRecoveryTick: number;
}

export function observeT4Recovery(
  simulation: Simulation,
  events: DomainEventEnvelope[],
  plan: M33F5T4PrivateFaultPlan
): T4RecoveryObservation {
  let unblockedTick: number | null = null;
  let firstDeliveryAfterRecoveryTick: number | null = null;
  const extractionTicks: number[] = [];

  for (let elapsed = 0; elapsed < 2_000; elapsed += 1) {
    simulation.tickSteps(1);
    const stepEvents = simulation.drainEvents();
    events.push(...stepEvents);
    for (const envelope of stepEvents) {
      const event = envelope.event;
      if (
        event.type === "building.output-unblocked" &&
        samePosition(event.position, plan.sourcePosition)
      ) {
        unblockedTick ??= envelope.tick;
      }
      if (
        event.type === "item.extracted" &&
        event.buildingId === "building.extractor" &&
        samePosition(event.position, plan.sourcePosition)
      ) {
        extractionTicks.push(envelope.tick);
      }
      if (
        event.type === "item.delivered" &&
        event.itemId === "item.iron-ore"
      ) {
        firstDeliveryAfterRecoveryTick ??= envelope.tick;
      }
    }
    if (
      unblockedTick !== null &&
      firstDeliveryAfterRecoveryTick !== null &&
      extractionTicks.length >= 2
    ) {
      break;
    }
  }

  const fullCycleStartTick = extractionTicks[0];
  const fullCycleOutputTick = extractionTicks[1];
  if (
    unblockedTick === null ||
    firstDeliveryAfterRecoveryTick === null ||
    fullCycleStartTick === undefined ||
    fullCycleOutputTick === undefined ||
    fullCycleOutputTick - fullCycleStartTick !==
      plan.fullCycleTicks ||
    t4DisconnectedRoots(simulation, t4Route(simulation)).length !== 0
  ) {
    throw new Error(
      "T4 recovery did not prove one complete post-recovery cycle"
    );
  }

  return {
    unblockedTick,
    fullCycleStartTick,
    fullCycleOutputTick,
    fullCycleDurationTicks: 24,
    firstDeliveryAfterRecoveryTick
  };
}

export function applyT4PrivateFault(
  simulation: Simulation,
  plan: M33F5T4PrivateFaultPlan
): void {
  const building = simulation.getBuilding(
    plan.faultCommand.position
  );
  if (
    building?.direction !== plan.faultCommand.from ||
    !simulation.setDirection(
      plan.faultCommand.position,
      plan.faultCommand.to
    )
  ) {
    throw new Error("T4 private fault command was not applicable");
  }
}

export function assertT4ExpectedRoot(
  root:
    | Extract<
        OutputEdgeInspection,
        { readonly status: "disconnected" }
      >
    | undefined,
  plan: M33F5T4PrivateFaultPlan
): void {
  const expected = plan.expectedRoot;
  if (
    !root ||
    root.reason !== expected.reason ||
    !samePosition(root.sourcePosition, expected.sourcePosition) ||
    !samePosition(root.target.position, expected.targetPosition)
  ) {
    throw new Error("T4 disconnected root does not match oracle");
  }
}

export function countSingleT4SourceEvent(
  events: readonly DomainEventEnvelope[],
  type: "building.output-blocked" | "building.output-unblocked",
  position: GridPosition
): 1 {
  const count = events.filter(
    ({ event }) =>
      event.type === type &&
      samePosition(event.position, position)
  ).length;
  if (count !== 1) {
    throw new Error(`T4 expected one ${type}, received ${count}`);
  }
  return 1;
}
