import {
  HUB_POSITION,
  type Direction,
  type ResourceNodeSnapshot
} from "@fluxloom/sim";
import type { VisibleCells } from "../camera/world-camera";
import type { BeltTopologySegment } from "./belt-topology";

/**
 * The V5 world surface is a renderer-only projection. It deliberately has no
 * placement, collision, resource or save semantics; those remain owned by Sim.
 */
export interface V5WorldCompositionModel {
  readonly coverage: VisibleCells;
  readonly macroBlocks: readonly V5WorldMacroBlock[];
  readonly water: readonly V5WorldPoint[];
  readonly shoreline: readonly V5WorldPoint[];
  readonly ecology: readonly V5WorldEcologyDetail[];
  /** Presentation-only cluster texture around authoritative deposits. */
  readonly resourcePatches: readonly V5WorldResourcePatch[];
  /** Backings are emitted only for real belt topology or the existing wood road. */
  readonly networkBackings: readonly V5WorldNetworkBacking[];
  readonly details: readonly V5WorldDetail[];
}

export type V5WorldMacroTone = "sand" | "sun-washed" | "clay" | "hardpan";

export interface V5WorldMacroBlock {
  readonly centerX: number;
  readonly centerY: number;
  readonly halfWidth: number;
  readonly halfHeight: number;
  readonly rotation: number;
  readonly tone: V5WorldMacroTone;
  readonly alpha: number;
}

export interface V5WorldPoint {
  readonly x: number;
  readonly y: number;
}

export interface V5WorldEcologyDetail {
  readonly x: number;
  readonly y: number;
  readonly scale: number;
  readonly rotation: number;
  readonly kind: "reed" | "shrub" | "rock";
}

export interface V5WorldResourcePatch {
  readonly resourceNodeId: ResourceNodeSnapshot["resourceNodeId"];
  readonly x: number;
  readonly y: number;
  readonly scale: number;
  readonly rotation: number;
  readonly variant: 0 | 1 | 2;
}

export interface V5WorldNetworkBacking {
  readonly kind: "belt" | "road";
  readonly x: number;
  readonly y: number;
  readonly rotation: number;
  readonly width: number;
  readonly height: number;
}

export interface V5WorldDetail {
  readonly x: number;
  readonly y: number;
  readonly scale: number;
  readonly rotation: number;
  readonly kind: "gravel" | "scrub" | "dry-grass";
}

const CELL_SIZE = 56;
const MACRO_SIZE = 8;
const DETAIL_SKIP_RADIUS = 1;

export function projectV5WorldComposition(
  visible: VisibleCells,
  seed: number,
  resourceNodes: readonly ResourceNodeSnapshot[],
  topology: ReadonlyMap<string, BeltTopologySegment>
): V5WorldCompositionModel {
  const coverage = expand(visible, 2);
  const macroBlocks: V5WorldMacroBlock[] = [];
  for (
    let blockY = Math.floor(coverage.minY / MACRO_SIZE) - 1;
    blockY <= Math.floor(coverage.maxY / MACRO_SIZE) + 1;
    blockY += 1
  ) {
    for (
      let blockX = Math.floor(coverage.minX / MACRO_SIZE) - 1;
      blockX <= Math.floor(coverage.maxX / MACRO_SIZE) + 1;
      blockX += 1
    ) {
      const hash = cellHash(blockX, blockY, seed ^ 0x3a5f_19d7);
      const tone = macroTone(hash % 4);
      macroBlocks.push({
        centerX: (blockX * MACRO_SIZE + MACRO_SIZE / 2) * CELL_SIZE,
        centerY: (blockY * MACRO_SIZE + MACRO_SIZE / 2) * CELL_SIZE,
        halfWidth: (MACRO_SIZE / 2 + 0.45) * CELL_SIZE,
        halfHeight: (MACRO_SIZE / 2 + 0.45) * CELL_SIZE,
        rotation: signedUnit(hash >>> 5) * 0.035,
        tone,
        alpha: 0.055 + ((hash >>> 9) % 4) * 0.012
      });
    }
  }

  const shoreline = shorelinePoints(coverage, seed);
  const water = waterPolygon(coverage, shoreline);
  const ecology = ecologyDetails(coverage, seed, shoreline);
  const resourcePatches = resourceClusterPatches(
    coverage,
    seed,
    resourceNodes
  );
  const networkBackings = networkBackingProjection(
    coverage,
    resourceNodes,
    topology
  );
  const details = ambientDetails(
    coverage,
    seed,
    resourceNodes,
    topology
  );

  return {
    coverage,
    macroBlocks,
    water,
    shoreline,
    ecology,
    resourcePatches,
    networkBackings,
    details
  };
}

function shorelinePoints(
  coverage: VisibleCells,
  seed: number
): readonly V5WorldPoint[] {
  const points: V5WorldPoint[] = [];
  const firstY = coverage.minY * CELL_SIZE - CELL_SIZE;
  const lastY = (coverage.maxY + 1) * CELL_SIZE + CELL_SIZE;
  for (let y = firstY; y <= lastY; y += CELL_SIZE) {
    const cellY = Math.round(y / CELL_SIZE);
    const hash = cellHash(cellY, 19, seed ^ 0x7b41_29c3);
    const wave = signedUnit(hash >>> 6) * 1.45;
    const secondary = signedUnit(hash >>> 12) * 0.5;
    const xCell = -12.4 + cellY * -0.18 + wave + secondary;
    points.push({ x: xCell * CELL_SIZE, y });
  }
  const tailY = points.at(-1)?.y ?? lastY;
  if (tailY < lastY) {
    const cellY = Math.round(lastY / CELL_SIZE);
    const hash = cellHash(cellY, 19, seed ^ 0x7b41_29c3);
    const wave = signedUnit(hash >>> 6) * 1.45;
    const secondary = signedUnit(hash >>> 12) * 0.5;
    points.push({
      x: (-12.4 + cellY * -0.18 + wave + secondary) * CELL_SIZE,
      y: lastY
    });
  }
  return points;
}

function waterPolygon(
  coverage: VisibleCells,
  shoreline: readonly V5WorldPoint[]
): readonly V5WorldPoint[] {
  const left = (coverage.minX - 2) * CELL_SIZE - CELL_SIZE;
  const top = (coverage.minY - 2) * CELL_SIZE - CELL_SIZE;
  const bottom = (coverage.maxY + 2) * CELL_SIZE + CELL_SIZE;
  if (shoreline.length === 0) {
    return [
      { x: left, y: top },
      { x: left, y: bottom }
    ];
  }
  return [
    { x: left, y: top },
    ...shoreline,
    { x: left, y: bottom }
  ];
}

function ecologyDetails(
  coverage: VisibleCells,
  seed: number,
  shoreline: readonly V5WorldPoint[]
): readonly V5WorldEcologyDetail[] {
  const details: V5WorldEcologyDetail[] = [];
  for (const point of shoreline) {
    const cellY = Math.round(point.y / CELL_SIZE);
    const hash = cellHash(cellY, 23, seed ^ 0x9c12_5e2b);
    const count = 1 + (hash % 2);
    for (let index = 0; index < count; index += 1) {
      const detailHash = cellHash(cellY + index * 13, 29, seed);
      const x = point.x + 20 + (detailHash % 46);
      const y = point.y + signedRange(detailHash >>> 7, 22);
      if (!inside(coverage, x, y)) continue;
      details.push({
        x,
        y,
        scale: 0.72 + ((detailHash >>> 12) % 6) * 0.08,
        rotation: ((detailHash >>> 18) % 16) * (Math.PI / 8),
        kind:
          detailHash % 5 === 0
            ? "rock"
            : detailHash % 2 === 0
              ? "reed"
              : "shrub"
      });
    }
  }
  return details;
}

function resourceClusterPatches(
  coverage: VisibleCells,
  seed: number,
  resourceNodes: readonly ResourceNodeSnapshot[]
): readonly V5WorldResourcePatch[] {
  const patches: V5WorldResourcePatch[] = [];
  const nodes = [...resourceNodes].sort((first, second) =>
    first.position.y === second.position.y
      ? first.position.x - second.position.x
      : first.position.y - second.position.y
  );
  for (const node of nodes) {
    const baseHash = cellHash(
      node.position.x,
      node.position.y,
      seed ^ resourceSalt(node.resourceNodeId)
    );
    const count = 4 + (baseHash % 3);
    for (let index = 0; index < count; index += 1) {
      const hash = cellHash(
        node.position.x + index * 29,
        node.position.y - index * 17,
        baseHash
      );
      const angle = ((hash >>> 4) % 32) * (Math.PI / 16);
      const radius = 20 + ((hash >>> 11) % 30);
      const x = node.position.x * CELL_SIZE + Math.cos(angle) * radius;
      const y = node.position.y * CELL_SIZE + Math.sin(angle) * radius;
      if (!inside(coverage, x, y)) continue;
      patches.push({
        resourceNodeId: node.resourceNodeId,
        x,
        y,
        scale: 0.64 + ((hash >>> 17) % 6) * 0.075,
        rotation: angle + ((hash >>> 23) % 5 - 2) * 0.16,
        variant: ((hash >>> 27) % 3) as 0 | 1 | 2
      });
    }
  }
  return patches;
}

function networkBackingProjection(
  coverage: VisibleCells,
  resourceNodes: readonly ResourceNodeSnapshot[],
  topology: ReadonlyMap<string, BeltTopologySegment>
): readonly V5WorldNetworkBacking[] {
  const backings: V5WorldNetworkBacking[] = [];
  for (const segment of topology.values()) {
    if (!insideCellCoverage(coverage, segment.position.x, segment.position.y)) {
      continue;
    }
    backings.push({
      kind: "belt",
      x: segment.position.x * CELL_SIZE,
      y: segment.position.y * CELL_SIZE,
      rotation: directionAngle(segment.outputDirection),
      width: segment.pathKind === "merge" ? 46 : 40,
      height: segment.pathKind === "merge" ? 34 : 28
    });
  }
  const forest = resourceNodes.find(
    ({ resourceNodeId }) => resourceNodeId === "resource-node.forest"
  );
  if (!forest) return backings;
  for (const position of routeCells(HUB_POSITION, forest.position)) {
    if (!insideCellCoverage(coverage, position.x, position.y)) continue;
    const neighbours = routeCells(HUB_POSITION, forest.position);
    const index = neighbours.findIndex(
      ({ x, y }) => x === position.x && y === position.y
    );
    const previous = neighbours[index - 1];
    const next = neighbours[index + 1];
    const direction = previous && next
      ? directionFromDelta(next.x - previous.x, next.y - previous.y)
      : next
        ? directionFromDelta(next.x - position.x, next.y - position.y)
        : previous
          ? directionFromDelta(position.x - previous.x, position.y - previous.y)
          : 0;
    backings.push({
      kind: "road",
      x: position.x * CELL_SIZE,
      y: position.y * CELL_SIZE,
      rotation: directionAngle(direction ?? 0),
      width: 46,
      height: 30
    });
  }
  return backings;
}

function routeCells(
  start: { readonly x: number; readonly y: number },
  end: { readonly x: number; readonly y: number }
): readonly { readonly x: number; readonly y: number }[] {
  const cells: { x: number; y: number }[] = [];
  const horizontalStep = Math.sign(end.x - start.x);
  let x = start.x;
  cells.push({ x, y: start.y });
  while (x !== end.x) {
    x += horizontalStep;
    cells.push({ x, y: start.y });
  }
  const verticalStep = Math.sign(end.y - start.y);
  let y = start.y;
  while (y !== end.y) {
    y += verticalStep;
    cells.push({ x: end.x, y });
  }
  return cells;
}

function directionFromDelta(dx: number, dy: number): Direction | null {
  if (dx > 0 && dy === 0) return 1;
  if (dx < 0 && dy === 0) return 3;
  if (dy > 0 && dx === 0) return 2;
  if (dy < 0 && dx === 0) return 0;
  return null;
}

function directionAngle(direction: Direction): number {
  return direction * 90;
}

function insideCellCoverage(
  coverage: VisibleCells,
  x: number,
  y: number
): boolean {
  return (
    x >= coverage.minX &&
    x <= coverage.maxX &&
    y >= coverage.minY &&
    y <= coverage.maxY
  );
}

function resourceSalt(resourceNodeId: string): number {
  let value = 0x811c9dc5;
  for (const character of resourceNodeId) {
    value ^= character.charCodeAt(0);
    value = Math.imul(value, 0x01000193);
  }
  return value >>> 0;
}

function ambientDetails(
  coverage: VisibleCells,
  seed: number,
  resourceNodes: readonly ResourceNodeSnapshot[],
  topology: ReadonlyMap<string, BeltTopologySegment>
): readonly V5WorldDetail[] {
  const details: V5WorldDetail[] = [];
  for (let y = coverage.minY; y <= coverage.maxY; y += 1) {
    for (let x = coverage.minX; x <= coverage.maxX; x += 1) {
      if (
        nearResource(x, y, resourceNodes) ||
        nearTopology(x, y, topology)
      ) {
        continue;
      }
      const hash = cellHash(x, y, seed ^ 0x22a7_641b);
      if (hash % 17 > 1) continue;
      details.push({
        x: x * CELL_SIZE + signedRange(hash >>> 5, 20),
        y: y * CELL_SIZE + signedRange(hash >>> 11, 20),
        scale: 0.58 + ((hash >>> 17) % 7) * 0.07,
        rotation: ((hash >>> 24) % 16) * (Math.PI / 8),
        kind:
          hash % 3 === 0
            ? "gravel"
            : hash % 3 === 1
              ? "scrub"
              : "dry-grass"
      });
    }
  }
  return details;
}

function nearResource(
  x: number,
  y: number,
  resourceNodes: readonly ResourceNodeSnapshot[]
): boolean {
  return resourceNodes.some(
    ({ position }) =>
      Math.abs(position.x - x) <= DETAIL_SKIP_RADIUS &&
      Math.abs(position.y - y) <= DETAIL_SKIP_RADIUS
  );
}

function nearTopology(
  x: number,
  y: number,
  topology: ReadonlyMap<string, BeltTopologySegment>
): boolean {
  for (let offsetY = -DETAIL_SKIP_RADIUS; offsetY <= DETAIL_SKIP_RADIUS; offsetY += 1) {
    for (let offsetX = -DETAIL_SKIP_RADIUS; offsetX <= DETAIL_SKIP_RADIUS; offsetX += 1) {
      if (topology.has(`${x + offsetX},${y + offsetY}`)) return true;
    }
  }
  return false;
}

function inside(coverage: VisibleCells, x: number, y: number): boolean {
  return (
    x >= (coverage.minX - 1) * CELL_SIZE &&
    x <= (coverage.maxX + 1) * CELL_SIZE &&
    y >= (coverage.minY - 1) * CELL_SIZE &&
    y <= (coverage.maxY + 1) * CELL_SIZE
  );
}

function macroTone(value: number): V5WorldMacroTone {
  if (value === 1) return "sun-washed";
  if (value === 2) return "clay";
  if (value === 3) return "hardpan";
  return "sand";
}

function expand(cells: VisibleCells, amount: number): VisibleCells {
  return {
    minX: cells.minX - amount,
    maxX: cells.maxX + amount,
    minY: cells.minY - amount,
    maxY: cells.maxY + amount
  };
}

function signedRange(value: number, radius: number): number {
  return (value % (radius * 2 + 1)) - radius;
}

function signedUnit(value: number): number {
  return ((value % 2001) - 1000) / 1000;
}

function cellHash(cellX: number, cellY: number, worldSeed: number): number {
  let value =
    Math.imul(cellX | 0, 0x1f12_3bb5) ^
    Math.imul(cellY | 0, 0x5f35_6495) ^
    Math.imul(worldSeed | 0, 0x2c92_7a4d) ^
    0x6bb4_90d7;
  value = Math.imul(value ^ (value >>> 16), 0x7feb_352d);
  value = Math.imul(value ^ (value >>> 15), 0x846c_a68b);
  return (value ^ (value >>> 16)) >>> 0;
}
