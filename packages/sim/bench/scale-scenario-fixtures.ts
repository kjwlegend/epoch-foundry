import { SIMULATION_CONTENT } from "@fluxloom/content";
import {
  compileSimulationContent,
  ITEM_PROGRESS_MAX,
  Simulation,
  type BuildingOperatingState,
  type BuildingState,
  type SaveGame,
  type SavedBuildingRuntimeState
} from "../src";
import { deriveHubSpatialAuthority } from "../src/domain/hub-spatial-authority";

const SCALE_SEED = 0x50_00_00;

export interface ScaleScenarioFixture {
  readonly id: "sim-50k-cells" | "sim-50k-items";
  readonly save: SaveGame;
  readonly expectedBuildings: number;
  readonly expectedItems: number;
}

export function createScaleScenarioFixtures(): readonly ScaleScenarioFixture[] {
  return [
    createGridFixture({
      id: "sim-50k-cells",
      width: 250,
      height: 200,
      itemEveryOtherCell: false,
      centeredOnHub: true
    }),
    createGridFixture({
      id: "sim-50k-items",
      width: 500,
      height: 200,
      itemEveryOtherCell: true,
      centeredOnHub: false
    })
  ];
}

export function createMovingItemFixture(
  width: number,
  height: number
): SaveGame {
  return createGridFixture({
    id: "sim-50k-items",
    width,
    height,
    itemEveryOtherCell: true,
    centeredOnHub: false
  }).save;
}

interface GridFixtureOptions {
  readonly id: ScaleScenarioFixture["id"];
  readonly width: number;
  readonly height: number;
  readonly itemEveryOtherCell: boolean;
  readonly centeredOnHub: boolean;
}

function createGridFixture(
  options: GridFixtureOptions
): ScaleScenarioFixture {
  const base = new Simulation(
    SCALE_SEED,
    SIMULATION_CONTENT
  ).toSave();
  const hubFootprintKeys = new Set(
    deriveHubSpatialAuthority(
      compileSimulationContent(SIMULATION_CONTENT)
    ).footprint.map((position) => positionKey(position))
  );
  const buildings: BuildingState[] = [];
  const buildingRuntime: SavedBuildingRuntimeState[] = [];
  let nextItemId = 1;

  for (let row = 0; row < options.height; row += 1) {
    const y = options.centeredOnHub
      ? row - Math.floor(options.height / 2)
      : row + 1;
    for (let column = 0; column < options.width; column += 1) {
      const position = {
        x: column - Math.floor(options.width / 2),
        y
      };
      if (hubFootprintKeys.has(positionKey(position))) continue;
      const hasItem =
        options.itemEveryOtherCell && column % 2 === 0;
      const operatingState: BuildingOperatingState = hasItem
        ? "moving"
        : "ready";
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
        operatingState,
        stateSinceTick: 0,
        lastRejection: null,
        outputTicks: []
      });
    }
  }

  const expectedItems = nextItemId - 1;
  return {
    id: options.id,
    save: {
      ...base,
      nextItemId,
      buildings,
      buildingRuntime
    },
    expectedBuildings: buildings.length,
    expectedItems
  };
}

function positionKey(position: { readonly x: number; readonly y: number }): string {
  return `${position.x},${position.y}`;
}
