import type { Direction, GridPosition } from "@fluxloom/sim";
import { CELL_SIZE } from "../../apps/web/src/presentation/camera/world-camera";
import {
  createBeltPathGeometry
} from "../../apps/web/src/presentation/renderer/belt-path-geometry";
import {
  createBeltPathMetric
} from "../../apps/web/src/presentation/renderer/belt-path-metrics";
import {
  projectBeltTopology
} from "../../apps/web/src/presentation/renderer/belt-topology";
import type { LiveBeltRouteCell } from "./live-belt-motion-fixture";

export interface ScreenTransform {
  readonly zoom: number;
  readonly worldX: number;
  readonly worldY: number;
}

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface RouteSample extends Point {
  readonly distancePx: number;
  /** Continuous simulation-cell coordinate: cell index plus local path progress. */
  readonly routeProgressCells: number;
  readonly cellProgress: number;
  readonly cellIndex: number;
  readonly kind: "straight" | "corner" | "handoff";
}

export interface RouteProjection {
  readonly distancePx: number;
  readonly routeProgressCells: number;
  readonly crossTrackErrorPx: number;
  readonly cellIndex: number;
  readonly kind: RouteSample["kind"];
}

export const LIVE_BELT_GEOMETRY_CONTRACT = Object.freeze({
  source: "renderer-public-path-geometry-v2",
  cellSizePx: CELL_SIZE,
  itemPath: "createBeltPathGeometry/createBeltPathMetric",
  historicalItemTravelAssumptionPx: null
});

export function worldCellCenter(
  position: GridPosition,
  transform: ScreenTransform
): Point {
  return {
    x: position.x * CELL_SIZE * transform.zoom + transform.worldX,
    y: position.y * CELL_SIZE * transform.zoom + transform.worldY
  };
}

export function buildRouteSamples(
  route: readonly LiveBeltRouteCell[],
  transform: ScreenTransform,
  cropOrigin: Point = { x: 0, y: 0 }
): readonly RouteSample[] {
  const topology = projectBeltTopology(route.map((cell) => ({
    kind: "belt" as const,
    position: { x: cell.x, y: cell.y },
    direction: cell.direction
  })));
  const result: RouteSample[] = [];
  let distancePx = 0;
  let previous: Point | null = null;
  for (let cellIndex = 0; cellIndex < route.length; cellIndex += 1) {
    const cell = required(route[cellIndex], `route cell ${cellIndex}`);
    const center = worldCellCenter(cell, transform);
    const segment = topology.get(`${cell.x},${cell.y}`);
    if (!segment) throw new Error(`Missing runtime belt segment ${cell.x},${cell.y}`);
    const geometry = createBeltPathGeometry(segment);
    const branch = geometry.branches.find(({ role }) => role === "main");
    if (!branch || geometry.branches.length !== 1) {
      throw new Error(
        `Live evidence route requires one runtime main branch at ${cell.x},${cell.y}`
      );
    }
    const metric = createBeltPathMetric(branch);
    for (let sampleIndex = 0; sampleIndex < metric.samples.length; sampleIndex += 1) {
      const sample = required(metric.samples[sampleIndex], `metric sample ${sampleIndex}`);
      const point = {
        x: center.x + sample.point.x * transform.zoom,
        y: center.y + sample.point.y * transform.zoom
      };
      if (previous) distancePx += distance(previous, point);
      result.push({
        x: point.x - cropOrigin.x,
        y: point.y - cropOrigin.y,
        distancePx,
        routeProgressCells: cellIndex + sample.progress,
        cellProgress: sample.progress,
        cellIndex,
        kind:
          sampleIndex === 0 && cellIndex > 0
            ? "handoff"
            : segment.pathKind === "corner"
              ? "corner"
              : "straight"
      });
      previous = point;
    }
  }
  return result;
}

export function projectPointToRoute(
  point: Point,
  samples: readonly RouteSample[]
): RouteProjection {
  if (samples.length < 2) throw new Error("Route projection needs two samples");
  let best: RouteProjection | null = null;
  for (let index = 1; index < samples.length; index += 1) {
    const start = required(samples[index - 1], `sample ${index - 1}`);
    const end = required(samples[index], `sample ${index}`);
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const lengthSquared = dx * dx + dy * dy;
    // Adjacent connected cells intentionally share the exact boundary point.
    // Ignore that zero-length duplicate instead of inventing a handoff span.
    if (lengthSquared === 0) continue;
    const t = clamp(
      ((point.x - start.x) * dx + (point.y - start.y) * dy) /
        lengthSquared,
      0,
      1
    );
    const projected = { x: start.x + dx * t, y: start.y + dy * t };
    const error = distance(point, projected);
    if (best && error >= best.crossTrackErrorPx) continue;
    best = {
      distancePx:
        start.distancePx + (end.distancePx - start.distancePx) * t,
      routeProgressCells:
        start.routeProgressCells +
        (end.routeProgressCells - start.routeProgressCells) * t,
      crossTrackErrorPx: error,
      cellIndex: end.cellIndex,
      kind: end.kind
    };
  }
  if (!best) throw new Error("Route projection produced no segment");
  return best;
}

function distance(first: Point, second: Point): number {
  return Math.hypot(second.x - first.x, second.y - first.y);
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(Math.max(value, minimum), maximum);
}

function required<T>(value: T | undefined, label: string): T {
  if (value === undefined) throw new Error(`Missing ${label}`);
  return value;
}
