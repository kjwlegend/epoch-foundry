import type { WorldExplorationSnapshot } from "@fluxloom/sim";
import { Container, Graphics } from "pixi.js";
import {
  CELL_SIZE,
  type VisibleCells
} from "../camera/world-camera";

/**
 * Presentation-only cover for the authoritative exploration projection.
 * The Sim owns which cells are known; this layer only conceals unknown cells.
 */
export class FogOfWarLayer {
  readonly container = new Container();
  private readonly cover = new Graphics();
  private lastKey: string | null = null;
  private distanceField: FogDistanceField | null = null;

  constructor() {
    this.container.label = "world-fog-of-war";
    this.container.addChild(this.cover);
  }

  draw(
    visible: VisibleCells,
    exploration: WorldExplorationSnapshot
  ): boolean {
    const key = fogDrawKey(visible, exploration);
    if (key === this.lastKey) return false;
    this.lastKey = key;
    this.cover.clear();

    const world = exploration.worldBounds;
    if (!world) return true;
    if (!exploration.grid) {
      this.distanceField = null;
    } else if (
        this.distanceField?.revision !== exploration.revision) {
      this.distanceField = buildFogDistanceField(exploration);
    }
    const minX = Math.max(visible.minX, world.minX);
    const maxX = Math.min(visible.maxX, world.maxX);
    const minY = Math.max(visible.minY, world.minY);
    const maxY = Math.min(visible.maxY, world.maxY);
    if (minX > maxX || minY > maxY) return true;

    const step = 1 / FOG_SAMPLES_PER_CELL;
    const originX = minX - 0.5;
    const originY = minY - 0.5;
    const columns = (maxX - minX + 1) * FOG_SAMPLES_PER_CELL;
    const rows = (maxY - minY + 1) * FOG_SAMPLES_PER_CELL;
    for (let row = 0; row < rows; row += 1) {
      const sampleY = originY + (row + 0.5) * step;
      let runStart = 0;
      let runOpacity = quantizedFogOpacity(
        originX + 0.5 * step,
        sampleY,
        exploration,
        this.distanceField
      );
      for (let column = 1; column <= columns; column += 1) {
        const nextOpacity = column < columns
          ? quantizedFogOpacity(
              originX + (column + 0.5) * step,
              sampleY,
              exploration,
              this.distanceField
            )
          : 0;
        if (nextOpacity === runOpacity) continue;
        if (runOpacity > 0) {
          this.cover
            .rect(
              (originX + runStart * step) * CELL_SIZE,
              (originY + row * step) * CELL_SIZE,
              (column - runStart) * step * CELL_SIZE,
              step * CELL_SIZE
            )
            .fill({
              color: 0x151916,
              alpha: runOpacity
            });
        }
        runStart = column;
        runOpacity = nextOpacity;
      }
    }
    return true;
  }
}

/**
 * Unknown cells remain non-interactive and factually hidden in the Sim. These
 * presentation bands only soften the terrain cover near an authoritative
 * reveal boundary so the explored area reads as a window into a larger world.
 */
const FOG_SAMPLES_PER_CELL = 4;
const FOG_FEATHER_DISTANCE_CELLS = 3;
const DEEP_FOG_OPACITY = 0.9;
const FOG_OPACITY_STEPS = 20;

export function fogOpacityAt(
  x: number,
  y: number,
  exploration: WorldExplorationSnapshot
): number {
  return fogOpacityAtWorld(x, y, exploration);
}

function quantizedFogOpacity(
  x: number,
  y: number,
  exploration: WorldExplorationSnapshot,
  distanceField: FogDistanceField | null
): number {
  const opacity = fogOpacityAtWorld(x, y, exploration, distanceField);
  if (opacity === 0) return 0;
  return Math.min(
    DEEP_FOG_OPACITY,
    Math.ceil(opacity * FOG_OPACITY_STEPS) / FOG_OPACITY_STEPS
  );
}

function fogOpacityAtWorld(
  x: number,
  y: number,
  exploration: WorldExplorationSnapshot,
  distanceField: FogDistanceField | null = null
): number {
  const field = distanceField ?? (
    exploration.grid ? cachedFogDistanceField(exploration) : null
  );
  if (field) {
    const distance = distanceAtWorld(x, y, field);
    return opacityForDistance(distance);
  }
  let nearest = Number.POSITIVE_INFINITY;
  for (const { bounds } of exploration.revealAreas) {
    const left = bounds.minX - 0.5;
    const right = bounds.maxX + 0.5;
    const top = bounds.minY - 0.5;
    const bottom = bounds.maxY + 0.5;
    const dx = x < left ? left - x : x > right ? x - right : 0;
    const dy = y < top ? top - y : y > bottom ? y - bottom : 0;
    nearest = Math.min(nearest, Math.hypot(dx, dy));
  }
  return opacityForDistance(nearest);
}

function opacityForDistance(nearest: number): number {
  if (nearest === 0) return 0;
  if (!Number.isFinite(nearest)) return DEEP_FOG_OPACITY;
  const progress = Math.min(
    1,
    nearest / FOG_FEATHER_DISTANCE_CELLS
  );
  const smoothProgress = progress * progress * (3 - 2 * progress);
  return DEEP_FOG_OPACITY * smoothProgress;
}

function fogDrawKey(
  visible: VisibleCells,
  exploration: WorldExplorationSnapshot
): string {
  return [
    visible.minX,
    visible.maxX,
    visible.minY,
    visible.maxY,
    exploration.worldBounds?.minX ?? "none",
    exploration.worldBounds?.maxX ?? "none",
    exploration.worldBounds?.minY ?? "none",
    exploration.worldBounds?.maxY ?? "none",
    exploration.revision
  ].join(":");
}

interface FogDistanceField {
  readonly revision: string;
  readonly minX: number;
  readonly minY: number;
  readonly width: number;
  readonly height: number;
  readonly samplesPerCell: number;
  readonly distances: Float32Array;
}

let sharedDistanceField: FogDistanceField | null = null;

function cachedFogDistanceField(
  exploration: WorldExplorationSnapshot
): FogDistanceField | null {
  if (!exploration.grid) return null;
  if (sharedDistanceField?.revision !== exploration.revision) {
    sharedDistanceField = buildFogDistanceField(exploration);
  }
  return sharedDistanceField;
}

function buildFogDistanceField(
  exploration: WorldExplorationSnapshot
): FogDistanceField | null {
  const grid = exploration.grid;
  if (!grid) return null;
  const samplesPerCell = FOG_SAMPLES_PER_CELL;
  const width = grid.width * samplesPerCell;
  const height = grid.height * samplesPerCell;
  const distances = new Float32Array(width * height);
  distances.fill(Number.POSITIVE_INFINITY);

  for (let cellY = 0; cellY < grid.height; cellY += 1) {
    for (let cellX = 0; cellX < grid.width; cellX += 1) {
      if (grid.revealedCells[cellY * grid.width + cellX] !== 1) continue;
      for (let subY = 0; subY < samplesPerCell; subY += 1) {
        const row = (cellY * samplesPerCell + subY) * width;
        distances.fill(
          0,
          row + cellX * samplesPerCell,
          row + (cellX + 1) * samplesPerCell
        );
      }
    }
  }

  chamferDistancePass(distances, width, height, false);
  chamferDistancePass(distances, width, height, true);
  for (let index = 0; index < distances.length; index += 1) {
    distances[index] = distances[index]! / samplesPerCell;
  }
  return {
    revision: exploration.revision,
    minX: grid.bounds.minX,
    minY: grid.bounds.minY,
    width,
    height,
    samplesPerCell,
    distances
  };
}

function chamferDistancePass(
  distances: Float32Array,
  width: number,
  height: number,
  reverse: boolean
): void {
  const diagonal = Math.SQRT2;
  const startY = reverse ? height - 1 : 0;
  const endY = reverse ? -1 : height;
  const step = reverse ? -1 : 1;
  for (let y = startY; y !== endY; y += step) {
    const startX = reverse ? width - 1 : 0;
    const endX = reverse ? -1 : width;
    for (let x = startX; x !== endX; x += step) {
      const index = y * width + x;
      let distance = distances[index]!;
      const horizontal = x - step;
      const vertical = y - step;
      if (horizontal >= 0 && horizontal < width) {
        distance = Math.min(distance, distances[y * width + horizontal]! + 1);
      }
      if (vertical >= 0 && vertical < height) {
        distance = Math.min(distance, distances[vertical * width + x]! + 1);
        if (horizontal >= 0 && horizontal < width) {
          distance = Math.min(
            distance,
            distances[vertical * width + horizontal]! + diagonal
          );
        }
        const oppositeHorizontal = x + step;
        if (oppositeHorizontal >= 0 && oppositeHorizontal < width) {
          distance = Math.min(
            distance,
            distances[vertical * width + oppositeHorizontal]! + diagonal
          );
        }
      }
      distances[index] = distance;
    }
  }
}

function distanceAtWorld(
  x: number,
  y: number,
  field: FogDistanceField
): number {
  const sampleX = Math.floor(
    (x - (field.minX - 0.5)) * field.samplesPerCell
  );
  const sampleY = Math.floor(
    (y - (field.minY - 0.5)) * field.samplesPerCell
  );
  if (sampleX < 0 || sampleX >= field.width ||
      sampleY < 0 || sampleY >= field.height) {
    return Number.POSITIVE_INFINITY;
  }
  return field.distances[sampleY * field.width + sampleX] ??
    Number.POSITIVE_INFINITY;
}
