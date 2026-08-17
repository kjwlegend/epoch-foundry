import { createHash } from "node:crypto";
import { SIMULATION_CONTENT } from "@fluxloom/content";
import {
  Simulation,
  encodeSave,
  type Direction,
  type GridPosition,
  type ItemId
} from "@fluxloom/sim";
import { VisualFixtureBuilder } from "./visual-fixture-builder";

export interface LiveBeltRouteCell extends GridPosition {
  readonly direction: Direction;
}

export interface LiveBeltMotionFixture {
  readonly id: "live-belt-motion-v1";
  readonly seed: number;
  readonly tick: number;
  readonly serialized: string;
  readonly saveSha256: string;
  readonly buildingCount: number;
  readonly itemCount: number;
  readonly route: readonly LiveBeltRouteCell[];
  readonly emptyTrackProbe: GridPosition;
  readonly turnCellIndices: readonly number[];
  readonly tracer: {
    readonly itemId: "item.wood-plank";
    readonly instanceId: number;
  };
}

const FIXTURE_SEED = 0x4c_49_56_45;
const TRACER_ROUTE_INDEX = 10;
const STREAM_ITEM_INDICES = [22, 34, 46, 58, 70, 82, 94, 106, 118] as const;
const STREAM_ITEMS: readonly ItemId[] = [
  "item.wood",
  "item.iron-ore",
  "item.copper-ore",
  "item.coal",
  "item.gold-ore"
];

export function createLiveBeltMotionFixture(): LiveBeltMotionFixture {
  const route = buildOpenHubRoute();
  const builder = new VisualFixtureBuilder(FIXTURE_SEED);
  for (let index = 0; index < route.length; index += 1) {
    const cell = required(route[index], `route cell ${index}`);
    const streamIndex = STREAM_ITEM_INDICES.indexOf(
      index as (typeof STREAM_ITEM_INDICES)[number]
    );
    const itemId =
      index === TRACER_ROUTE_INDEX
        ? "item.wood-plank"
        : streamIndex >= 0
          ? required(
              STREAM_ITEMS[streamIndex % STREAM_ITEMS.length],
              `stream item ${streamIndex}`
            )
          : null;
    builder.addBelt(
      cell.x,
      cell.y,
      cell.direction,
      itemId,
      itemId ? 120 : 0
    );
  }

  // A second, cargo-free line is deliberately separated from the stream.
  // Its middle cell is a surface-motion ROI with no item, machine, or HUD.
  for (let x = -8; x <= -4; x += 1) {
    builder.addBelt(x, 7, 1, null, 0, "ready");
  }

  const save = builder.save({ wood: 6 });
  const restored = Simulation.fromSave(save, SIMULATION_CONTENT);
  const serialized = encodeSave(save);
  const itemCount = save.buildings.reduce(
    (count, building) =>
      count +
      (building.kind === "extractor"
        ? building.outputQueue.length
        : building.kind === "splitter-four-phase"
          ? Number(building.inputLeftItem !== null) +
            Number(building.inputRightItem !== null)
          : building.item
            ? 1
            : 0),
    0
  );
  if (restored.snapshot().buildings.length !== save.buildings.length) {
    throw new Error("Live belt fixture did not round-trip through Simulation");
  }

  return {
    id: "live-belt-motion-v1",
    seed: save.seed,
    tick: save.tick,
    serialized,
    saveSha256: createHash("sha256").update(serialized).digest("hex"),
    buildingCount: save.buildings.length,
    itemCount,
    route,
    emptyTrackProbe: { x: -6, y: 7 },
    turnCellIndices: route
      .map((cell, index) =>
        index > 0 &&
        required(route[index - 1], `route predecessor ${index}`).direction !==
          cell.direction
          ? index
          : -1
      )
      .filter((index) => index >= 0),
    tracer: {
      itemId: "item.wood-plank",
      instanceId: 1
    }
  };
}

function buildOpenHubRoute(): readonly LiveBeltRouteCell[] {
  const positions: GridPosition[] = [];
  for (let x = -10; x <= 10; x += 1) positions.push({ x, y: -6 });
  for (let y = -5; y <= 6; y += 1) positions.push({ x: 10, y });
  for (let x = 9; x >= -9; x -= 1) positions.push({ x, y: 6 });
  for (let y = 5; y >= -4; y -= 1) positions.push({ x: -9, y });
  for (let x = -8; x <= 8; x += 1) positions.push({ x, y: -4 });
  for (let y = -3; y <= 4; y += 1) positions.push({ x: 8, y });
  for (let x = 7; x >= -7; x -= 1) positions.push({ x, y: 4 });
  for (let y = 3; y >= -2; y -= 1) positions.push({ x: -7, y });
  for (let x = -6; x <= 6; x += 1) positions.push({ x, y: -2 });
  for (let y = -1; y <= 2; y += 1) positions.push({ x: 6, y });
  for (let x = 5; x >= 1; x -= 1) positions.push({ x, y: 2 });
  positions.push({ x: 1, y: 1 });
  positions.push({ x: 0, y: 1 });

  return positions.map((position, index) => {
    const next = positions[index + 1] ?? { x: 0, y: 0 };
    return {
      ...position,
      direction: directionBetween(position, next)
    };
  });
}

function directionBetween(from: GridPosition, to: GridPosition): Direction {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (dx === 0 && dy === -1) return 0;
  if (dx === 1 && dy === 0) return 1;
  if (dx === 0 && dy === 1) return 2;
  if (dx === -1 && dy === 0) return 3;
  throw new Error(`Live belt route is not cardinal at ${from.x},${from.y}`);
}

function required<T>(value: T | undefined, label: string): T {
  if (value === undefined) throw new Error(`Missing ${label}`);
  return value;
}
