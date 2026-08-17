import {
  type DomainEventEnvelope,
  type Simulation
} from "@fluxloom/sim";
import {
  assertCleanT4Route,
  cloneSimulation,
  t4DisconnectedRoots,
  t4Route
} from "./m33-f5-t4-route";

export interface T4CleanWindowProbe {
  readonly startTick: number;
  readonly endTick: number;
  readonly ironDelivered: number;
  readonly routeLength: 5;
  readonly rejectionCount: 0;
  readonly disconnectedRootCount: 0;
  readonly blockedEventCount: 0;
}

export function probeT4CleanWindow(
  source: Simulation
): T4CleanWindowProbe {
  const simulation = cloneSimulation(source);
  const startTick = simulation.tick;
  const deliveredBefore =
    simulation.deliveredByItem["item.iron-ore"] ?? 0;
  simulation.drainEvents();
  const events: DomainEventEnvelope[] = [];

  for (let elapsed = 0; elapsed < 400; elapsed += 1) {
    assertCleanT4Route(simulation);
    simulation.tickSteps(1);
    events.push(...simulation.drainEvents());
  }
  assertCleanT4Route(simulation);

  const rejectionCount = t4Route(simulation).filter(
    (position) =>
      simulation.buildingSnapshot(position)?.diagnostic
        .lastRejection !== null
  ).length;
  const disconnectedRootCount =
    t4DisconnectedRoots(simulation).length;
  const blockedEventCount = events.filter(
    ({ event }) => event.type === "building.output-blocked"
  ).length;
  if (
    rejectionCount !== 0 ||
    disconnectedRootCount !== 0 ||
    blockedEventCount !== 0
  ) {
    throw new Error("T4 clean window produced a false failure");
  }

  return {
    startTick,
    endTick: simulation.tick,
    ironDelivered:
      (simulation.deliveredByItem["item.iron-ore"] ?? 0) -
      deliveredBefore,
    routeLength: 5,
    rejectionCount: 0,
    disconnectedRootCount: 0,
    blockedEventCount: 0
  };
}

