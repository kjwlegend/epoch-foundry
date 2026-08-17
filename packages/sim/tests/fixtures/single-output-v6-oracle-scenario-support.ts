import {
  ITEM_PROGRESS_MAX,
  Simulation,
  type BuildingState,
  type Direction,
  type DomainEventEnvelope,
  type GridPosition,
  type ItemId,
  type SaveGame,
  type SimulationContent
} from "../../src";
import { outputItemOf } from "./building-output-fixtures";
import {
  TEST_RAW_ITEM_ID
} from "./test-simulation-content";
import type {
  OutputEdgeProbe
} from "./single-output-v6-oracle-projection";

export const PROCESSOR_ID = "building.processor.test";
export const BELT_ID = "building.belt";
export const EXTRACTOR_ID = "building.extractor";
export const EAST: Direction = 1;

export function loadedSimulation(
  content: SimulationContent,
  buildings: readonly BuildingState[],
  seed: number
): Simulation {
  const base = new Simulation(seed, content).toSave();
  const save: SaveGame = {
    ...base,
    nextItemId:
      Math.max(
        0,
        ...buildings.flatMap((building) =>
          building.kind === "extractor"
            ? building.outputQueue.map(({ id }) => id)
            : [outputItemOf(building)?.id ?? 0]
        )
      ) + 1,
    buildings,
    buildingRuntime: buildings.map((building) => ({
      position: { ...building.position },
      blockedTicks: 0,
      operatingState: "ready",
      stateSinceTick: 0,
      lastRejection: null,
      outputTicks: []
    }))
  };
  return Simulation.fromSave(save, content);
}

export function collectTicks(
  simulation: Simulation,
  count: number,
  events: DomainEventEnvelope[]
): void {
  for (let index = 0; index < count; index += 1) {
    simulation.tickSteps(1);
    events.push(...simulation.drainEvents());
  }
}

export function place(
  simulation: Simulation,
  buildingId: BuildingState["buildingId"],
  position: GridPosition,
  direction: Direction
) {
  return {
    buildingId,
    position,
    direction,
    result: simulation.placeBuilding(
      buildingId,
      position,
      direction
    )
  };
}

export function positionsAsProbes(
  positions: readonly GridPosition[]
): readonly OutputEdgeProbe[] {
  return positions.map((position) => ({
    id: `${position.x},${position.y}`,
    position
  }));
}

export function belt(
  position: GridPosition,
  direction: Direction,
  item: ReturnType<typeof readyItem> | null
): BuildingState {
  return {
    buildingId: BELT_ID,
    kind: "belt",
    position,
    direction,
    item
  };
}

export function processor(
  position: GridPosition,
  direction: Direction
): BuildingState {
  return {
    buildingId: PROCESSOR_ID,
    kind: "tuner",
    position,
    direction,
    item: null,
    processingTicks: 0
  };
}

export function readyItem(
  id: number,
  itemId: ItemId = TEST_RAW_ITEM_ID
) {
  return { id, itemId, progress: ITEM_PROGRESS_MAX };
}

export function withProcessorUnlocked(
  content: SimulationContent
): SimulationContent {
  return {
    ...content,
    unlocks: content.unlocks.filter(
      ({ grantedContentIds }) =>
        !grantedContentIds.includes(PROCESSOR_ID)
    ),
    initiallyUnlockedContentIds: [
      ...new Set([
        ...content.initiallyUnlockedContentIds,
        PROCESSOR_ID
      ])
    ]
  };
}
