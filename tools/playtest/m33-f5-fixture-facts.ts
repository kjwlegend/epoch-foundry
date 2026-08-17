import { SIMULATION_CONTENT } from "@fluxloom/content";
import type {
  BuildingDefinitionId,
  Simulation
} from "@fluxloom/sim";
import {
  assertBuilding,
  assertCompleted,
  assertDeliveries,
  assertEmpty,
  assertExactCleanRoute,
  assertPlacement,
  assertResource,
  assertTotalDelivered,
  assertTutorialExplore,
  assertUnlocked
} from "./m33-f5-fact-assertions";
import type { M33F5TaskId } from "./m33-f5-fixture-model";
import {
  T2_ROUTE,
  T3_ROUTE
} from "./m33-f5-route-expectations";
import {
  assertT4RunningFacts,
  assertT6RunningFacts
} from "./m33-f5-running-fixture-facts";

const SPECIALISTS: readonly BuildingDefinitionId[] = [
  "building.extractor.forestry",
  "building.extractor.surface-mine"
];

export function assertM33F5InitialFacts(
  id: M33F5TaskId,
  simulation: Simulation
): void {
  assertCommonFacts(simulation);
  if (id === "m33-f5-t1-new-workshop") assertT1(simulation);
  if (id === "m33-f5-t2-forestry") assertT2(simulation);
  if (id === "m33-f5-t3-surface-comparison") {
    assertT3(simulation);
  }
  if (id === "m33-f5-t4-block-and-recover") {
    assertT4RunningFacts(simulation);
  }
  if (id === "m33-f5-t6-throughput") {
    assertT6RunningFacts(simulation);
  }
}

function assertCommonFacts(simulation: Simulation): void {
  const save = simulation.toSave();
  if (
    save.schemaVersion !== 7 ||
    save.contentVersion !== "materials.1.3.0" ||
    save.rulesetVersion !== "materials.1.3.0" ||
    save.seed !== 0x4f1a2b3c ||
    SIMULATION_CONTENT.resourceDistribution.version !== 4
  ) {
    throw new Error("M3.3 F5 fixture version authority mismatch");
  }
}

function assertT1(simulation: Simulation): void {
  const snapshot = simulation.snapshot();
  if (
    snapshot.buildings.length !== 0 ||
    snapshot.delivered !== 0 ||
    snapshot.progression.completedObjectiveIds.length !== 0
  ) {
    throw new Error("T1 is not a genuinely empty new workshop");
  }
  assertUnlocked(simulation, "building.belt", true);
  assertUnlocked(simulation, "building.extractor", true);
  for (const specialist of SPECIALISTS) {
    assertUnlocked(simulation, specialist, false);
  }
  const tutorial = simulation.toSave().progression;
  if (
    tutorial.tutorialStepId !==
      "tutorial.material.choose-extractor" ||
    tutorial.tutorialFacts.length !== 0
  ) {
    throw new Error("T1 tutorial state is not a fresh workshop");
  }
  assertResource(simulation, { x: -6, y: 0 }, "resource-node.forest");
  assertResource(
    simulation,
    { x: 13, y: 0 },
    "resource-node.gold-surface"
  );
  assertResource(
    simulation,
    { x: -13, y: 0 },
    "resource-node.gold-surface"
  );
}

function assertT2(simulation: Simulation): void {
  assertCompleted(simulation, ["objective.research.wood"]);
  assertDeliveries(simulation, { "item.wood": 6 });
  assertTotalDelivered(simulation, 6);
  assertTutorialExplore(simulation);
  assertUnlocked(
    simulation,
    "building.extractor.forestry",
    true
  );
  assertUnlocked(
    simulation,
    "building.extractor.surface-mine",
    false
  );
  assertPlacement(
    simulation,
    "building.extractor.forestry",
    { x: -6, y: 0 },
    1,
    true
  );
  assertEmpty(simulation, { x: -5, y: 0 });
  assertBuilding(
    simulation,
    { x: -4, y: 0 },
    "building.belt",
    1
  );
  assertExactCleanRoute(simulation, T2_ROUTE);
}

function assertT3(simulation: Simulation): void {
  assertCompleted(simulation, [
    "objective.research.iron",
    "objective.research.wood"
  ]);
  assertDeliveries(simulation, {
    "item.wood": 6,
    "item.iron-ore": 8
  });
  assertTotalDelivered(simulation, 14);
  assertTutorialExplore(simulation);
  assertUnlocked(
    simulation,
    "building.extractor.surface-mine",
    true
  );
  assertPlacement(
    simulation,
    "building.extractor",
    { x: 5, y: 0 },
    3,
    true
  );
  assertPlacement(
    simulation,
    "building.extractor.surface-mine",
    { x: 5, y: 0 },
    3,
    true
  );
  assertEmpty(simulation, { x: 4, y: 0 });
  assertBuilding(
    simulation,
    { x: 3, y: 0 },
    "building.belt",
    3
  );
  assertExactCleanRoute(simulation, T3_ROUTE);
}
