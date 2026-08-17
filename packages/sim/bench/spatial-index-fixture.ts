import { performance } from "node:perf_hooks";
import { SIMULATION_CONTENT } from "@fluxloom/content";
import {
  Simulation,
  type GridBounds,
  type GridPosition,
  type SimBuildingDefinition,
  type SimulationContent
} from "../src";
import {
  SPATIAL_BUDGETS,
  SPATIAL_BUILDING_COUNT,
  SPATIAL_BUILDING_ID,
  SPATIAL_HEIGHT,
  SPATIAL_WIDTH
} from "./spatial-index-config";

const ORIGIN = { x: -125, y: 1_000 };

const BENCHMARK_BUILDING: SimBuildingDefinition = {
  id: SPATIAL_BUILDING_ID,
  runtimeKind: "belt",
  behavior: "transport.single-lane",
  placeable: true,
  footprint: [
    { right: 0, back: 0 },
    { right: 0, back: 1 }
  ],
  ports: [
    {
      id: "input.back",
      kind: "input",
      side: "back",
      offset: { right: 0, back: 1 }
    },
    {
      id: "output.front",
      kind: "output",
      side: "front",
      offset: { right: 0, back: -1 }
    }
  ],
  stats: {}
};

export interface SpatialIndexFixture {
  readonly simulation: Simulation;
  readonly placed: number;
  readonly placementMs: number;
  readonly placementIntegrity: boolean;
  readonly placementPassed: boolean;
}

export function createSpatialIndexFixture(): SpatialIndexFixture {
  const simulation = new Simulation(
    0x50_00_00,
    benchmarkContent()
  );
  const placementStarted = performance.now();
  let placed = 0;
  for (let row = 0; row < SPATIAL_HEIGHT; row += 1) {
    for (let column = 0; column < SPATIAL_WIDTH; column += 1) {
      const result = simulation.placeBuilding(
        SPATIAL_BUILDING_ID,
        anchorAt(row, column),
        0
      );
      if (!result.ok) {
        throw new Error(
          `Placement ${row},${column} failed: ${result.reason}`
        );
      }
      placed += 1;
    }
  }
  const placementMs = performance.now() - placementStarted;
  const count =
    simulation.summarySnapshot().buildingCounts[
      SPATIAL_BUILDING_ID
    ] ?? 0;
  const placementIntegrity =
    placed === SPATIAL_BUILDING_COUNT &&
    count === SPATIAL_BUILDING_COUNT;
  const placementPassed =
    placementIntegrity &&
    placementMs <= SPATIAL_BUDGETS.placementMs;
  simulation.drainEvents();
  return {
    simulation,
    placed,
    placementMs,
    placementIntegrity,
    placementPassed
  };
}

export function anchorAt(
  row: number,
  column: number
): GridPosition {
  return {
    x: ORIGIN.x + column,
    y: ORIGIN.y + row * 3
  };
}

export function secondaryCell(
  anchor: GridPosition
): GridPosition {
  return { x: anchor.x, y: anchor.y + 1 };
}

export function failedRotationAnchor(
  index: number
): GridPosition {
  const poolSize =
    (SPATIAL_WIDTH - 1) * (SPATIAL_HEIGHT - 100);
  const poolIndex = index % poolSize;
  return anchorAt(
    100 + Math.floor(poolIndex / (SPATIAL_WIDTH - 1)),
    poolIndex % (SPATIAL_WIDTH - 1)
  );
}

export function sampleBounds(sample: number): GridBounds {
  const column =
    (sample * 17) % (SPATIAL_WIDTH - 31);
  const row = (sample * 13) % (SPATIAL_HEIGHT - 9);
  const first = anchorAt(row, column);
  const last = anchorAt(row + 9, column + 31);
  return {
    minX: first.x,
    maxX: last.x,
    minY: first.y,
    maxY: last.y + 1
  };
}

export function samePosition(
  left: GridPosition,
  right: GridPosition
): boolean {
  return left.x === right.x && left.y === right.y;
}

function benchmarkContent(): SimulationContent {
  return {
    ...SIMULATION_CONTENT,
    contentVersion: `${SIMULATION_CONTENT.contentVersion}.spatial-bench`,
    rulesetVersion: `${SIMULATION_CONTENT.rulesetVersion}.spatial-bench`,
    buildings: [
      ...SIMULATION_CONTENT.buildings,
      BENCHMARK_BUILDING
    ],
    initiallyUnlockedContentIds: [
      ...SIMULATION_CONTENT.initiallyUnlockedContentIds,
      SPATIAL_BUILDING_ID
    ]
  };
}
