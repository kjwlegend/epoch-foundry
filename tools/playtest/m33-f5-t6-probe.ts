import { SIMULATION_CONTENT } from "@fluxloom/content";
import { Simulation } from "@fluxloom/sim";
import { T6_SURFACE_ANCHOR } from "./m33-f5-task-builders";

export interface T6ThroughputProbe {
  readonly windowTicks: 1_200;
  readonly ironDelivered: number;
  readonly actualPerMinute: number;
  readonly theoreticalPerMinute: number;
  readonly beltCapacityPerMinute: number;
  readonly theoreticalHeadroomPercent: number;
  readonly blockedEventCount: number;
}

export function probeT6Throughput(
  source: Simulation
): T6ThroughputProbe {
  const simulation = Simulation.fromSave(
    source.toSave(),
    SIMULATION_CONTENT
  );
  const before =
    simulation.deliveredByItem["item.iron-ore"] ?? 0;
  simulation.drainEvents();
  simulation.tickSteps(1_200);
  const events = simulation.drainEvents();
  const after =
    simulation.deliveredByItem["item.iron-ore"] ?? 0;
  const ironDelivered = after - before;
  const extractor = simulation.getBuilding(
    T6_SURFACE_ANCHOR
  );
  if (!extractor || extractor.kind !== "extractor") {
    throw new Error("T6 surface extractor is missing");
  }
  const theoreticalPerMinute =
    simulation
      .buildingSnapshot(T6_SURFACE_ANCHOR)
      ?.diagnostic.theoreticalRatePerMinute ?? 0;
  const beltCapacityPerMinute =
    1_200 /
    Math.ceil(
      1_000 / SIMULATION_CONTENT.beltProgressPerTick
    );
  const theoreticalHeadroomPercent =
    ((theoreticalPerMinute - ironDelivered) /
      ironDelivered) *
    100;
  const blockedEventCount = events.filter(
    ({ event }) =>
      event.type === "building.output-blocked" &&
      event.position.x === extractor.position.x &&
      event.position.y === extractor.position.y
  ).length;

  if (
    ironDelivered <= 0 ||
    theoreticalPerMinute >= beltCapacityPerMinute ||
    ironDelivered / theoreticalPerMinute < 0.99 ||
    theoreticalHeadroomPercent >= 20 ||
    blockedEventCount !== 0
  ) {
    throw new Error(
      "T6 no longer proves the declared throughput capability gap"
    );
  }

  return {
    windowTicks: 1_200,
    ironDelivered,
    actualPerMinute: ironDelivered,
    theoreticalPerMinute,
    beltCapacityPerMinute,
    theoreticalHeadroomPercent,
    blockedEventCount
  };
}

