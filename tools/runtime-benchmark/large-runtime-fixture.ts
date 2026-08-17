import { SIMULATION_CONTENT } from "@fluxloom/content";
import {
  ITEM_PROGRESS_MAX,
  Simulation,
  encodeSave,
  type BuildingState,
  type SaveGame,
  type SavedBuildingRuntimeState
} from "@fluxloom/sim";

const WIDTH = 500;
const HEIGHT = 100;
const SEED = 0x50_00_00;

export interface LargeRuntimeFixture {
  readonly serialized: string;
  readonly buildings: number;
  readonly items: number;
}

export function createLargeRuntimeFixture(): LargeRuntimeFixture {
  const base = new Simulation(SEED, SIMULATION_CONTENT).toSave();
  const buildings: BuildingState[] = [];
  const buildingRuntime: SavedBuildingRuntimeState[] = [];
  let nextItemId = 1;

  for (let row = 0; row < HEIGHT; row += 1) {
    for (let column = 0; column < WIDTH; column += 1) {
      const position = {
        x: column - Math.floor(WIDTH / 2),
        y: row + 1
      };
      const hasItem = column % 2 === 0;
      buildings.push({
        buildingId: "building.belt",
        kind: "belt",
        position,
        direction: 1,
        item: hasItem
          ? {
              id: nextItemId++,
              itemId: "item.wood",
              progress: ITEM_PROGRESS_MAX
            }
          : null
      });
      buildingRuntime.push({
        position,
        blockedTicks: 0,
        operatingState: hasItem ? "moving" : "ready",
        stateSinceTick: 0,
        lastRejection: null,
        outputTicks: []
      });
    }
  }

  const save: SaveGame = {
    ...base,
    nextItemId,
    buildings,
    buildingRuntime
  };
  return {
    serialized: encodeSave(save),
    buildings: buildings.length,
    items: nextItemId - 1
  };
}
