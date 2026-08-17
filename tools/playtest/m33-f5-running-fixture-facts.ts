import type { Simulation } from "@fluxloom/sim";
import {
  assertBuilding,
  assertCompleted,
  assertDeliveries,
  assertExactCleanRoute,
  assertTotalDelivered,
  assertTutorialExplore
} from "./m33-f5-fact-assertions";
import {
  T4_ROUTE,
  T6_ROUTE
} from "./m33-f5-route-expectations";

export function assertT4RunningFacts(
  simulation: Simulation
): void {
  assertCompleted(simulation, [
    "objective.research.iron",
    "objective.research.wood"
  ]);
  assertDeliveries(simulation, {
    "item.wood": 6,
    "item.iron-ore": 23
  });
  assertTotalDelivered(simulation, 29);
  assertTutorialExplore(simulation);
  assertExactCleanRoute(simulation, T4_ROUTE);
  const extractor = simulation.buildingSnapshot({ x: 5, y: 0 });
  if (
    !extractor ||
    extractor.kind !== "extractor" ||
    extractor.buildingId !== "building.extractor" ||
    extractor.sourceStates.length !== 1 ||
    extractor.sourceStates[0]?.cycleTicks !== 16 ||
    extractor.outputQueue.length !== 0 ||
    extractor.diagnostic.theoreticalRatePerMinute !== 50
  ) {
    throw new Error("T4 basic extractor facts are not frozen");
  }
}

export function assertT6RunningFacts(
  simulation: Simulation
): void {
  assertCompleted(simulation, [
    "objective.research.iron",
    "objective.research.wood"
  ]);
  assertDeliveries(simulation, {
    "item.wood": 6,
    "item.iron-ore": 138
  });
  assertTotalDelivered(simulation, 144);
  assertTutorialExplore(simulation);
  assertExactCleanRoute(simulation, T6_ROUTE);
  const extractor = simulation.buildingSnapshot({ x: 5, y: 0 });
  if (
    !extractor ||
    extractor.kind !== "extractor" ||
    extractor.buildingId !==
      "building.extractor.surface-mine" ||
    extractor.sourceStates.length !== 2 ||
    extractor.sourceStates.some(
      ({ cycleTicks }) => cycleTicks !== 12
    ) ||
    extractor.outputQueue.length !== 0 ||
    Math.abs(
      (extractor.diagnostic.theoreticalRatePerMinute ?? 0) -
        (1200 / 18) * 2
    ) > 1e-9
  ) {
    throw new Error("T6 surface fixture facts are not frozen");
  }
  for (const position of [
    { x: 4, y: 0 },
    { x: 3, y: 0 },
    { x: 2, y: 0 }
  ]) {
    assertBuilding(simulation, position, "building.belt", 3);
  }
}
