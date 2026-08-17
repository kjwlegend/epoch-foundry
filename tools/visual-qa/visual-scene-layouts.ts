import {
  ITEM_PROGRESS_MAX,
  type Direction,
  type ItemId
} from "@fluxloom/sim";
import type { VisualSceneId } from "./visual-scenarios";
import { VisualFixtureBuilder } from "./visual-fixture-builder";
import {
  buildExtractorCardinals,
  buildExtractorStates
} from "./extractor-diagnostic-layouts";
import {
  buildBeltTopologyEvidence
} from "./belt-topology-evidence-layout";

export interface VisualSceneFocus {
  readonly x: number;
  readonly y: number;
}

export function buildVisualSceneLayout(
  id: VisualSceneId,
  builder: VisualFixtureBuilder
): VisualSceneFocus | null {
  if (id === "extraction") buildExtraction(builder);
  if (id === "processing") {
    buildProcessing(builder);
    return { x: -2, y: 0 };
  }
  if (id === "junction") buildJunction(builder);
  if (id === "research") buildResearch(builder);
  if (id === "fault") {
    buildFault(builder);
    return { x: -2, y: 0 };
  }
  if (id === "factory") {
    buildFactory(builder);
  }
  if (id === "extractor-cardinals") {
    buildExtractorCardinals(builder);
  }
  if (id === "extractor-states") {
    buildExtractorStates(builder);
    return { x: -4, y: 2 };
  }
  if (id === "belt-topology-evidence") {
    buildBeltTopologyEvidence(builder);
  }
  return null;
}

function buildExtraction(builder: VisualFixtureBuilder): void {
  addSourceRoute(
    builder,
    { x: -6, y: 0 },
    horizontalCells(-5, -1, 0),
    { x: 0, y: 0 },
    "item.wood",
    2
  );
  addSourceRoute(
    builder,
    { x: 6, y: 0 },
    horizontalCells(5, 1, 0),
    { x: 0, y: 0 },
    "item.iron-ore",
    2
  );
  addSourceRoute(
    builder,
    { x: 0, y: -9 },
    verticalCells(0, -8, -1),
    { x: 0, y: 0 },
    "item.copper-ore",
    2
  );
  addSourceRoute(
    builder,
    { x: 0, y: 9 },
    verticalCells(0, 8, 1),
    { x: 0, y: 0 },
    "item.coal",
    2
  );
  addSourceRoute(
    builder,
    { x: 13, y: 0 },
    [
      ...horizontalCells(12, 8, 0),
      { x: 8, y: -1 },
      { x: 8, y: -2 },
      ...horizontalCells(7, 5, -2),
      { x: 5, y: -1 }
    ],
    { x: 5, y: 0 },
    "item.gold-ore",
    2
  );
}

function buildProcessing(builder: VisualFixtureBuilder): void {
  builder.addExtractor(-6, 0, 1, "item.wood");
  addBeltRoute(
    builder,
    horizontalCells(-5, -3, 0),
    { x: -2, y: 0 },
    "item.wood",
    2
  );
  builder.addConverter(
    -2,
    0,
    1,
    "item.wood",
    22,
    "processing"
  );
  addBeltRoute(
    builder,
    [{ x: -1, y: 0 }],
    { x: 0, y: 0 },
    "item.wood-plank",
    1
  );
}

function buildJunction(builder: VisualFixtureBuilder): void {
  addSourceRoute(
    builder,
    { x: -6, y: 0 },
    horizontalCells(-5, -1, 0),
    { x: 0, y: 0 },
    "item.wood",
    2
  );
  addSourceRoute(
    builder,
    { x: 6, y: 0 },
    horizontalCells(5, 1, 0),
    { x: 0, y: 0 },
    "item.iron-ore",
    2
  );
  addSourceRoute(
    builder,
    { x: 0, y: -9 },
    [
      ...verticalCells(0, -8, -4),
      ...horizontalCells(-1, -4, -4),
      ...verticalCells(-4, -3, -1)
    ],
    { x: -4, y: 0 },
    "item.copper-ore",
    2
  );
  addSourceRoute(
    builder,
    { x: 0, y: 9 },
    [
      ...verticalCells(0, 8, 4),
      { x: -1, y: 4 },
      { x: -2, y: 4 },
      ...verticalCells(-2, 3, 1)
    ],
    { x: -2, y: 0 },
    "item.coal",
    2
  );
}

function buildResearch(builder: VisualFixtureBuilder): void {
  buildExtraction(builder);
}

function buildFault(builder: VisualFixtureBuilder): void {
  builder.addExtractor(-6, 0, 1, "item.wood");
  addBeltRoute(
    builder,
    horizontalCells(-5, -3, 0),
    { x: -2, y: 0 },
    "item.wood",
    1
  );
  builder.addConverter(
    -2,
    0,
    1,
    "item.wood-plank",
    40,
    "blocked-output"
  );
  builder.addBelt(
    -1,
    0,
    1,
    "item.wood-plank",
    ITEM_PROGRESS_MAX,
    "blocked-output"
  );
  builder.addConverter(
    2,
    0,
    1,
    null,
    0,
    "invalid-input"
  );
  addSourceRoute(
    builder,
    { x: 0, y: 9 },
    [
      ...verticalCells(0, 8, 3),
      ...horizontalCells(1, 3, 3),
      ...verticalCells(3, 2, 0)
    ],
    { x: 2, y: 0 },
    "item.coal",
    2
  );
}

function buildFactory(builder: VisualFixtureBuilder): void {
  builder.addExtractor(-6, 0, 1, "item.wood");
  addBeltRoute(
    builder,
    [
      ...horizontalCells(-5, -3, 0),
      { x: -3, y: -1 }
    ],
    { x: -2, y: -1 },
    "item.wood",
    2
  );
  builder.addConverter(
    -2,
    -1,
    1,
    "item.wood",
    18,
    "processing"
  );
  addBeltRoute(
    builder,
    [
      { x: -1, y: -1 },
      { x: -1, y: 0 }
    ],
    { x: 0, y: 0 },
    "item.wood-plank",
    1
  );
  addSourceRoute(
    builder,
    { x: 6, y: 0 },
    horizontalCells(5, 1, 0),
    { x: 0, y: 0 },
    "item.iron-ore",
    2
  );
  addSourceRoute(
    builder,
    { x: 0, y: -9 },
    verticalCells(0, -8, -1),
    { x: 0, y: 0 },
    "item.copper-ore",
    2
  );
  addSourceRoute(
    builder,
    { x: 13, y: 0 },
    [
      ...horizontalCells(12, 10, 0),
      ...verticalCells(10, -1, -5),
      ...horizontalCells(9, 2, -5),
      { x: 2, y: -4 },
      { x: 2, y: -3 },
      ...horizontalCells(3, 9, -3),
      { x: 9, y: -2 },
      { x: 9, y: -1 },
      ...horizontalCells(8, 5, -1)
    ],
    { x: 5, y: 0 },
    "item.gold-ore",
    2
  );
  addSourceRoute(
    builder,
    { x: 0, y: 9 },
    [
      { x: 0, y: 8 },
      { x: 0, y: 7 },
      ...horizontalCells(1, 10, 7),
      { x: 10, y: 6 },
      { x: 10, y: 5 },
      ...horizontalCells(9, 1, 5),
      { x: 1, y: 4 },
      { x: 1, y: 3 },
      ...horizontalCells(2, 9, 3),
      { x: 9, y: 2 },
      { x: 9, y: 1 },
      ...horizontalCells(8, 0, 1)
    ],
    { x: 0, y: 0 },
    "item.coal",
    2
  );
}

interface RoutePosition {
  readonly x: number;
  readonly y: number;
}

function addSourceRoute(
  builder: VisualFixtureBuilder,
  source: RoutePosition,
  cells: readonly RoutePosition[],
  target: RoutePosition,
  itemId: ItemId,
  every: number
): void {
  const first = cells[0];
  if (!first) {
    throw new Error("A source route requires at least one belt cell");
  }
  builder.addExtractor(
    source.x,
    source.y,
    directionBetween(source, first),
    itemId
  );
  addBeltRoute(builder, cells, target, itemId, every);
}

function addBeltRoute(
  builder: VisualFixtureBuilder,
  cells: readonly RoutePosition[],
  target: RoutePosition,
  itemId: ItemId,
  every: number
): void {
  cells.forEach((cell, index) => {
    const next = cells[index + 1] ?? target;
    builder.addBelt(
      cell.x,
      cell.y,
      directionBetween(cell, next),
      index % every === 0 ? itemId : null,
      260 + (index % 4) * 190
    );
  });
}

function horizontalCells(
  startX: number,
  endX: number,
  y: number
): readonly RoutePosition[] {
  const step = startX <= endX ? 1 : -1;
  const cells: RoutePosition[] = [];
  for (let x = startX; step > 0 ? x <= endX : x >= endX; x += step) {
    cells.push({ x, y });
  }
  return cells;
}

function verticalCells(
  x: number,
  startY: number,
  endY: number
): readonly RoutePosition[] {
  const step = startY <= endY ? 1 : -1;
  const cells: RoutePosition[] = [];
  for (let y = startY; step > 0 ? y <= endY : y >= endY; y += step) {
    cells.push({ x, y });
  }
  return cells;
}

function directionBetween(
  from: RoutePosition,
  to: RoutePosition
): Direction {
  const deltaX = to.x - from.x;
  const deltaY = to.y - from.y;
  if (Math.abs(deltaX) + Math.abs(deltaY) !== 1) {
    throw new Error(
      `Visual route cells must be orthogonally adjacent: ${from.x},${from.y} -> ${to.x},${to.y}`
    );
  }
  if (deltaX === 1) return 1;
  if (deltaX === -1) return 3;
  if (deltaY === 1) return 2;
  return 0;
}
