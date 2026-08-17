import {
  type BuildingDefinitionId,
  type BuildingOperatingState,
  type Direction,
  type GridPosition,
  type Simulation
} from "@fluxloom/sim";

export interface RouteBuildingExpectation {
  readonly buildingId: BuildingDefinitionId;
  readonly position: GridPosition;
  readonly direction: Direction;
  readonly allowedStates?: readonly BuildingOperatingState[];
}

export function assertCompleted(
  simulation: Simulation,
  expected: readonly string[]
): void {
  const actual =
    simulation.snapshot().progression.completedObjectiveIds;
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(
      `Completed objectives ${actual.join(",")} do not match ${expected.join(",")}`
    );
  }
}

export function assertDeliveries(
  simulation: Simulation,
  expected: Readonly<Record<string, number>>
): void {
  const actual = simulation.deliveredByItem;
  for (const [itemId, count] of Object.entries(expected)) {
    if (actual[itemId] !== count) {
      throw new Error(
        `${itemId} deliveries ${actual[itemId] ?? "missing"} do not match ${count}`
      );
    }
  }
}

export function assertTotalDelivered(
  simulation: Simulation,
  expected: number
): void {
  if (simulation.delivered !== expected) {
    throw new Error(
      `Total deliveries ${simulation.delivered} do not match ${expected}`
    );
  }
}

export function assertTutorialExplore(
  simulation: Simulation
): void {
  const progression = simulation.toSave().progression;
  if (
    progression.tutorialStepId !== "tutorial.material.explore" ||
    JSON.stringify(progression.tutorialFacts) !==
      JSON.stringify([
        {
          type: "building.selected",
          buildingId: "building.extractor"
        }
      ])
  ) {
    throw new Error(
      "Progressed fixture did not reach tutorial.material.explore through a real action"
    );
  }
}

export function assertExactCleanRoute(
  simulation: Simulation,
  expected: readonly RouteBuildingExpectation[]
): void {
  const buildings = simulation.snapshot().buildings;
  if (buildings.length !== expected.length) {
    throw new Error(
      `Route building count ${buildings.length} does not match ${expected.length}`
    );
  }
  for (const route of expected) {
    const building = simulation.buildingSnapshot(route.position);
    const edge = simulation.inspectOutputEdge(route.position);
    if (
      !building ||
      building.buildingId !== route.buildingId ||
      building.direction !== route.direction ||
      building.diagnostic.reason !== null ||
      building.diagnostic.lastRejection !== null ||
      ["blocked-output", "disconnected-output", "invalid-input"].includes(
        building.diagnostic.state
      ) ||
      (route.allowedStates &&
        !route.allowedStates.includes(
          building.diagnostic.state
        )) ||
      edge?.status === "rejected" ||
      edge?.status === "disconnected"
    ) {
      throw new Error(
        `Route authority mismatch at ${route.position.x},${route.position.y}`
      );
    }
  }
}

export function assertUnlocked(
  simulation: Simulation,
  contentId: string,
  expected: boolean
): void {
  if (simulation.isContentUnlocked(contentId) !== expected) {
    throw new Error(
      `${contentId} unlock expected ${expected}`
    );
  }
}

export function assertResource(
  simulation: Simulation,
  position: GridPosition,
  resourceNodeId: string
): void {
  if (
    simulation.getResourceNode(position)?.resourceNodeId !==
    resourceNodeId
  ) {
    throw new Error(
      `Missing ${resourceNodeId} at ${position.x},${position.y}`
    );
  }
}

export function assertPlacement(
  simulation: Simulation,
  buildingId: BuildingDefinitionId,
  position: GridPosition,
  direction: Direction,
  expected: boolean
): void {
  if (
    simulation.checkBuildingPlacement(
      buildingId,
      position,
      direction
    ).ok !== expected
  ) {
    throw new Error(
      `${buildingId} placement at ${position.x},${position.y} expected ${expected}`
    );
  }
}

export function assertBuilding(
  simulation: Simulation,
  position: GridPosition,
  buildingId: BuildingDefinitionId,
  direction: Direction
): void {
  const building = simulation.getBuilding(position);
  if (
    building?.buildingId !== buildingId ||
    building.direction !== direction
  ) {
    throw new Error(
      `Missing ${buildingId} at ${position.x},${position.y}`
    );
  }
}

export function assertEmpty(
  simulation: Simulation,
  position: GridPosition
): void {
  if (simulation.getBuilding(position)) {
    throw new Error(
      `Expected empty cell ${position.x},${position.y}`
    );
  }
}
