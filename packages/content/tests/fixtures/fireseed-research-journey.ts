import type { Direction, Simulation } from "@fluxloom/sim";

const GATHER_01 = "technology.fireseed.gather.01-habitat-reading" as const;

export function completeFireseedCurrentTechnologies(
  simulation: Simulation
): void {
  establishWoodAndFiberSupply(simulation);
  completeTechnologyFromHeadquarters(
    simulation,
    "technology.fireseed.gather.02-hand-sampling"
  );
  completeTechnologyFromHeadquarters(
    simulation,
    "technology.fireseed.basic-construction"
  );

  placeWhenAffordable(simulation, "building.extractor", { x: -7, y: 1 }, 1);
  placeWhenAffordable(simulation, "building.belt", { x: -6, y: 1 }, 1);
  placeWhenAffordable(
    simulation,
    "building.processor.material-converter",
    { x: -5, y: 1 },
    1
  );
  for (let x = -4; x <= -2; x += 1) {
    placeWhenAffordable(simulation, "building.belt", { x, y: 1 }, 1);
  }

  completeTechnologyFromHeadquarters(
    simulation,
    "technology.fireseed.gather.03-forestry"
  );

  completeTechnologyFromHeadquarters(
    simulation,
    "technology.fireseed.build.02-single-line-transport"
  );

  placeWhenAffordable(
    simulation,
    "building.fireseed.extractor-river-clay",
    { x: 6, y: 0 },
    3
  );
  for (let x = 5; x >= 2; x -= 1) {
    placeWhenAffordable(simulation, "building.belt", { x, y: 0 }, 3);
  }
  advanceUntil(
    simulation,
    () => available(simulation, "item.fireseed.river-clay") >= 4,
    "four available river-clay for the flint extractor"
  );

  placeWhenAffordable(
    simulation,
    "building.fireseed.extractor-flint",
    { x: -1, y: 8 },
    0
  );
  for (let y = 7; y >= 2; y -= 1) {
    placeWhenAffordable(simulation, "building.belt", { x: -1, y }, 0);
  }
  completeTechnologyFromHeadquarters(
    simulation,
    "technology.fireseed.gather.04-shallow-extraction"
  );
  completeTechnologyFromHeadquarters(
    simulation,
    "technology.fireseed.build.03-timber-structure"
  );

  placeWhenAffordable(
    simulation,
    "building.fireseed.extractor-moss-gel",
    { x: -10, y: -2 },
    0
  );
  placeWhenAffordable(
    simulation,
    "building.logistics.three-phase-splitter",
    { x: -10, y: -3 },
    0
  );
  for (let x = -9; x <= -3; x += 1) {
    placeWhenAffordable(simulation, "building.belt", { x, y: -3 }, 1);
  }
  placeWhenAffordable(
    simulation,
    "building.logistics.three-phase-splitter",
    { x: -2, y: -3 },
    1
  );
  placeWhenAffordable(simulation, "building.belt", { x: -2, y: -2 }, 2);
  placeWhenAffordable(
    simulation,
    "building.logistics.three-phase-splitter",
    { x: -2, y: -1 },
    2
  );
  completeTechnologyFromHeadquarters(
    simulation,
    "technology.fireseed.gather.05-resource-marking"
  );

  placeWhenAffordable(
    simulation,
    "building.fireseed.extractor-salt-crystal",
    { x: 8, y: -9 },
    0
  );
  placeWhenAffordable(
    simulation,
    "building.logistics.three-phase-splitter",
    { x: 8, y: -10 },
    0
  );
  for (let x = 7; x >= 2; x -= 1) {
    placeWhenAffordable(simulation, "building.belt", { x, y: -10 }, 3);
  }
  placeWhenAffordable(
    simulation,
    "building.logistics.three-phase-splitter",
    { x: 1, y: -10 },
    3
  );
  for (let y = -9; y <= -2; y += 1) {
    placeWhenAffordable(simulation, "building.belt", { x: 1, y }, 2);
  }
}

export function establishWoodAndFiberSupply(simulation: Simulation): void {
  const activeTechnologyId = simulation.technologyResearchSnapshot()
    ?.activeTechnologyId;
  if (activeTechnologyId && activeTechnologyId !== GATHER_01) {
    const cancellation = simulation.executeTechnologyCommand({
      type: "technology.cancel",
      technologyId: activeTechnologyId
    });
    if (!cancellation?.ok) {
      throw new Error(
        `Could not cancel ${activeTechnologyId}: ${JSON.stringify(cancellation)}`
      );
    }
  }
  selectTechnology(simulation, GATHER_01);
  placeWhenAffordable(simulation, "building.extractor", { x: -6, y: 0 }, 1);
  for (let x = -5; x <= -2; x += 1) {
    placeWhenAffordable(simulation, "building.belt", { x, y: 0 }, 1);
  }
  advanceUntil(
    simulation,
    () => available(simulation, "item.wood") >= 5,
    "five available wood for the paid fiber route"
  );
  placeWhenAffordable(simulation, "building.extractor", { x: 0, y: -7 }, 2);
  for (let y = -6; y <= -2; y += 1) {
    placeWhenAffordable(simulation, "building.belt", { x: 0, y }, 2);
  }
  advanceUntil(
    simulation,
    () => simulation.isTechnologyCompleted(GATHER_01),
    GATHER_01
  );
}

export function completeTechnologyFromHeadquarters(
  simulation: Simulation,
  technologyId: `technology.${string}`
): void {
  selectTechnology(simulation, technologyId);
  for (let step = 0; step < 160_000; step += 20) {
    if (simulation.isTechnologyCompleted(technologyId)) return;
    simulation.tickSteps(20);
  }
  const node = simulation.technologyResearchSnapshot()?.nodes.find(
    (candidate) => candidate.technologyId === technologyId
  );
  throw new Error(
    `Timed out waiting for ${technologyId}: ${JSON.stringify({
      node,
      stockpile: simulation.headquartersStockpileSnapshot().items.filter(
        ({ itemId }) => node?.requiredCosts.some((cost) => cost.itemId === itemId)
      )
    })}`
  );
}

export function placeWhenAffordable(
  simulation: Simulation,
  buildingId: `building.${string}`,
  position: { readonly x: number; readonly y: number },
  direction: Direction
): void {
  advanceUntil(
    simulation,
    () => {
      const affordability = simulation.buildingAffordabilitySnapshot(buildingId);
      return affordability !== null &&
        (affordability.affordable || affordability.bootstrapTokenAvailable);
    },
    `affordability for ${buildingId}`,
    20_000
  );
  const result = simulation.placeBuilding(buildingId, position, direction);
  if (!result.ok) {
    throw new Error(
      `Could not place ${buildingId} at ${position.x},${position.y}: ${JSON.stringify(result)}`
    );
  }
}

export function advanceUntil(
  simulation: Simulation,
  predicate: () => boolean,
  label: string,
  limit = 8_000
): void {
  for (let step = 0; step < limit; step += 20) {
    if (predicate()) return;
    simulation.tickSteps(20);
  }
  throw new Error(`Timed out waiting for ${label}`);
}

function selectTechnology(
  simulation: Simulation,
  technologyId: `technology.${string}`
): void {
  const result = simulation.executeTechnologyCommand({
    type: "technology.select",
    technologyId
  });
  if (!result?.ok) {
    throw new Error(
      `Could not select ${technologyId}: ${JSON.stringify(result)}`
    );
  }
}

function available(simulation: Simulation, itemId: `item.${string}`): number {
  return simulation.headquartersStockpileSnapshot().items.find(
    (item) => item.itemId === itemId
  )?.available ?? 0;
}
