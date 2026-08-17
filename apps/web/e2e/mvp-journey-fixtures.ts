import {
  MVP_CIVILIZATION_DEFINITION,
  MVP_SCENARIO,
  MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
  MVP_SIMULATION_CONTENT,
  validateMvpContentAndScenario
} from "@fluxloom/content";
import { Simulation, type Direction, type GridPosition } from "@fluxloom/sim";

export type MvpJourneyFixture =
  | "new"
  | "ready"
  | "grace"
  | "paused"
  | "recovered"
  | "frontier"
  | "frontier-paused";

const HQ_PROJECT_ID =
  MVP_CIVILIZATION_DEFINITION.headquarters.project.projectId;
const OUTPOST_PROJECT_ID =
  MVP_CIVILIZATION_DEFINITION.settlement.project.projectId;
const OUTPOST_TARGET_ID =
  MVP_CIVILIZATION_DEFINITION.settlement.sustainedSupply.targetId;
const OUTPOST_ROUTE = validateMvpContentAndScenario(
  MVP_CIVILIZATION_DEFINITION,
  MVP_SCENARIO,
  MVP_SIMULATION_CONTENT
).woodRoute;

/**
 * Builds browser seed data only through the public MVP Simulation and Content
 * APIs. Every non-new fixture reaches its state through physical items,
 * construction commands, supply ticks, and the formal V8 restore boundary.
 */
export function createMvpJourneySerialized(
  fixture: MvpJourneyFixture
): string {
  const simulation = new Simulation(
    MVP_SCENARIO.seed,
    MVP_SIMULATION_CONTENT,
    MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS
  );

  if (fixture === "new") return encodeAndRestore(simulation);

  buildHubWoodRoute(simulation);
  advanceUntil(
    simulation,
    () =>
      simulation
        .snapshot()
        .progression.completedObjectiveIds.includes("objective.research.wood"),
    "wood objective"
  );
  simulation.removeBuilding({ x: -4, y: 0 });
  place(simulation, "building.processor.material-converter", { x: -4, y: 0 }, 1);
  advanceUntil(
    simulation,
    () => simulation.deliveredByItem["item.wood-plank"] > 0,
    "first plank"
  );

  expectCommand(
    simulation.authorizeCivilizationConstruction(HQ_PROJECT_ID),
    "headquarters authorization"
  );
  advanceUntil(
    simulation,
    () =>
      simulation.civilizationSnapshot()?.headquarters.levelId ===
      MVP_CIVILIZATION_DEFINITION.headquarters.awakenedLevelId,
    "headquarters completion"
  );

  if (fixture === "new") return encodeAndRestore(simulation);

  removeHubWoodRoute(simulation);
  buildOutpostWoodRoute(simulation);
  expectCommand(
    simulation.authorizeCivilizationConstruction(OUTPOST_PROJECT_ID),
    "outpost authorization"
  );
  advanceUntil(
    simulation,
    () =>
      simulation.civilizationSnapshot()?.settlement.project?.status ===
      "completed",
    "outpost completion"
  );
  advanceUntil(
    simulation,
    () => simulation.civilizationRequirements()?.ready === true,
    "frontier qualification"
  );

  if (fixture === "ready") return encodeAndRestore(simulation);

  if (fixture === "frontier" || fixture === "frontier-paused") {
    expectCommand(
      simulation.authorizeFrontierTransition(),
      "Frontier authorization"
    );
    if (fixture === "frontier") return encodeAndRestore(simulation);
  }

  removeOutpostWoodRoute(simulation);
  if (fixture === "grace") {
    advanceUntil(simulation, () => outpostStatus(simulation) === "grace", "grace start");
    return encodeAndRestore(simulation);
  }

  advanceUntil(simulation, () => outpostStatus(simulation) === "paused", "grace expiry");
  if (fixture === "paused" || fixture === "frontier-paused") {
    return encodeAndRestore(simulation);
  }

  if (fixture !== "recovered") {
    throw new Error(`Unhandled MVP journey fixture ${fixture}`);
  }
  buildOutpostWoodRoute(simulation);
  advanceUntil(simulation, () => outpostStatus(simulation) === "restored", "supply recovery");
  return encodeAndRestore(simulation);
}

function buildHubWoodRoute(simulation: Simulation): void {
  place(simulation, "building.extractor", { x: -6, y: 0 }, 1);
  for (let x = -5; x <= -1; x += 1) {
    place(simulation, "building.belt", { x, y: 0 }, 1);
  }
}

function removeHubWoodRoute(simulation: Simulation): void {
  for (let x = -6; x <= -1; x += 1) {
    simulation.removeBuilding({ x, y: 0 });
  }
}

function buildOutpostWoodRoute(simulation: Simulation): void {
  const converterPosition = OUTPOST_ROUTE.find(
    (position) => position.x === -4 && position.y === 2
  );
  if (!converterPosition) throw new Error("Canonical MVP wood route has no converter cell");

  const source = OUTPOST_ROUTE[0];
  const sourceNext = OUTPOST_ROUTE[1];
  if (!source || !sourceNext) throw new Error("Canonical MVP wood route is empty");
  place(simulation, "building.extractor", source, directionBetween(source, sourceNext));

  for (let index = 1; index < OUTPOST_ROUTE.length - 1; index += 1) {
    const position = OUTPOST_ROUTE[index];
    const next = OUTPOST_ROUTE[index + 1];
    if (!position || !next) throw new Error("Canonical MVP wood route has a gap");
    place(
      simulation,
      position.x === converterPosition.x && position.y === converterPosition.y
        ? "building.processor.material-converter"
        : "building.belt",
      position,
      directionBetween(position, next)
    );
  }
}

function removeOutpostWoodRoute(simulation: Simulation): void {
  for (const position of OUTPOST_ROUTE.slice(0, -1)) {
    simulation.removeBuilding(position);
  }
}

function directionBetween(from: GridPosition, to: GridPosition): Direction {
  if (to.x > from.x) return 1;
  if (to.x < from.x) return 3;
  if (to.y > from.y) return 2;
  if (to.y < from.y) return 0;
  throw new Error(`MVP route contains a zero-length edge at ${from.x},${from.y}`);
}

function outpostStatus(simulation: Simulation): string | undefined {
  return simulation
    .civilizationSnapshot()
    ?.supplyTargets.find((target) => target.targetId === OUTPOST_TARGET_ID)
    ?.status;
}

function advanceUntil(
  simulation: Simulation,
  predicate: () => boolean,
  label: string,
  maxTicks = 20_000
): void {
  for (let index = 0; index <= maxTicks; index += 1) {
    if (predicate()) return;
    simulation.tickSteps(1);
  }
  throw new Error(`MVP browser fixture did not reach ${label}`);
}

function place(
  simulation: Simulation,
  buildingId:
    | "building.extractor"
    | "building.belt"
    | "building.processor.material-converter",
  position: GridPosition,
  direction: Direction
): void {
  const result = simulation.placeBuilding(buildingId, position, direction);
  if (!result.ok) {
    throw new Error(`MVP route placement failed: ${JSON.stringify(result)}`);
  }
}

function expectCommand(
  result: { readonly ok: boolean } | null,
  label: string
): void {
  if (!result?.ok) throw new Error(`MVP ${label} failed: ${JSON.stringify(result)}`);
}

function encodeAndRestore(simulation: Simulation): string {
  const serialized = simulation.serializeSaveGameV8();
  if (!serialized) throw new Error("MVP fixture did not produce a V8 save");
  const restored = Simulation.fromSaveGameV8(
    serialized,
    MVP_SIMULATION_CONTENT,
    MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS
  );
  if (JSON.stringify(restored.snapshot()) !== JSON.stringify(simulation.snapshot())) {
    throw new Error("MVP fixture V8 restore changed authoritative simulation state");
  }
  if (
    JSON.stringify(restored.civilizationSnapshot()) !==
    JSON.stringify(simulation.civilizationSnapshot())
  ) {
    throw new Error("MVP fixture V8 restore changed civilization state");
  }
  return restored.serializeSaveGameV8() ?? serialized;
}
