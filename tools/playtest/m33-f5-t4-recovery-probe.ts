import {
  type GridPosition,
  type Simulation
} from "@fluxloom/sim";
import {
  selectT4PrivateFault,
  type M33F5T4PrivateFaultPlan
} from "./m33-f5-t4-fault-selection";
import {
  assertCleanT4Route,
  cloneSimulation,
  requiredT4Extractor,
  t4DisconnectedRoots,
  t4Route
} from "./m33-f5-t4-route";
import {
  applyT4PrivateFault,
  assertT4ExpectedRoot,
  countSingleT4SourceEvent,
  observeT4Recovery
} from "./m33-f5-t4-recovery-support";

export interface T4RecoveryProbe {
  readonly injectionTick: number;
  readonly rootObservedTick: number;
  readonly fifoFullTick: number;
  readonly blockedTick: number;
  readonly blockedQueueLength: 3;
  readonly uniqueRootReason: "no-receiver";
  readonly uniqueRootSource: GridPosition;
  readonly uniqueRootTarget: GridPosition;
  readonly recoveryCommandTick: number;
  readonly unblockedTick: number;
  readonly fullCycleStartTick: number;
  readonly fullCycleOutputTick: number;
  readonly fullCycleDurationTicks: 24;
  readonly firstDeliveryAfterRecoveryTick: number;
  readonly blockedEventCount: 1;
  readonly unblockedEventCount: 1;
}

export interface T4PrivateOracle {
  readonly format: "fluxloom-m33-f5-t4-private-oracle";
  readonly oracleVersion: 1;
  readonly fixtureSaveSha256: string;
  readonly plan: M33F5T4PrivateFaultPlan;
  readonly expectedTimeline: T4RecoveryProbe;
}

export function createT4PrivateOracle(
  source: Simulation,
  fixtureSaveSha256: string,
  roundPrivateSeed: string
): T4PrivateOracle {
  const plan = selectT4PrivateFault(
    source,
    roundPrivateSeed
  );
  return {
    format: "fluxloom-m33-f5-t4-private-oracle",
    oracleVersion: 1,
    fixtureSaveSha256,
    plan,
    expectedTimeline: probeT4Recovery(
      source,
      roundPrivateSeed
    )
  };
}

export function probeT4Recovery(
  source: Simulation,
  roundPrivateSeed: string
): T4RecoveryProbe {
  const simulation = cloneSimulation(source);
  assertCleanT4Route(simulation);
  const route = t4Route(simulation);
  const plan = selectT4PrivateFault(
    simulation,
    roundPrivateSeed
  );
  applyT4PrivateFault(simulation, plan);
  const injectionTick = simulation.tick;
  const faultEvents = [...simulation.drainEvents()];
  let rootObservedTick: number | null = null;
  let fifoFullTick: number | null = null;
  let blockedTick: number | null = null;

  for (let elapsed = 0; elapsed < 2_000; elapsed += 1) {
    simulation.tickSteps(1);
    faultEvents.push(...simulation.drainEvents());
    const roots = t4DisconnectedRoots(simulation, route);
    if (roots.length > 1) {
      throw new Error("T4 private fault produced multiple roots");
    }
    if (roots[0]) {
      assertT4ExpectedRoot(roots[0], plan);
      rootObservedTick ??= simulation.tick;
    }
    if (
      requiredT4Extractor(
        simulation,
        plan.sourcePosition
      ).outputQueue.length === 3
    ) {
      fifoFullTick ??= simulation.tick;
    }
    const blocked = faultEvents.find(
      ({ event }) =>
        event.type === "building.output-blocked" &&
        event.position.x === plan.sourcePosition.x &&
        event.position.y === plan.sourcePosition.y
    );
    if (blocked) {
      blockedTick ??= blocked.tick;
    }
    if (
      rootObservedTick !== null &&
      fifoFullTick !== null &&
      blockedTick !== null
    ) {
      break;
    }
  }

  const blocked = requiredT4Extractor(
    simulation,
    plan.sourcePosition
  );
  const roots = t4DisconnectedRoots(simulation, route);
  if (
    rootObservedTick === null ||
    fifoFullTick === null ||
    blockedTick === null ||
    blocked.outputQueue.length !== 3 ||
    roots.length !== 1
  ) {
    throw new Error("T4 private fault did not reach one blocked root");
  }
  assertT4ExpectedRoot(roots[0], plan);

  const recoveryCommandTick = simulation.tick;
  if (
    !simulation.setDirection(
      plan.recoveryCommand.position,
      plan.recoveryCommand.to
    )
  ) {
    throw new Error("T4 private recovery command was rejected");
  }
  const recoveryEvents = [...simulation.drainEvents()];
  const recovery = observeT4Recovery(
    simulation,
    recoveryEvents,
    plan
  );

  return {
    injectionTick,
    rootObservedTick,
    fifoFullTick,
    blockedTick,
    blockedQueueLength: 3,
    uniqueRootReason: "no-receiver",
    uniqueRootSource: { ...plan.expectedRoot.sourcePosition },
    uniqueRootTarget: { ...plan.expectedRoot.targetPosition },
    recoveryCommandTick,
    ...recovery,
    blockedEventCount: countSingleT4SourceEvent(
      faultEvents,
      "building.output-blocked",
      plan.sourcePosition
    ),
    unblockedEventCount: countSingleT4SourceEvent(
      recoveryEvents,
      "building.output-unblocked",
      plan.sourcePosition
    )
  };
}
