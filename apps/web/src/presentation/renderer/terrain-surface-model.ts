import {
  CELL_SIZE,
  type VisibleCells
} from "../camera/world-camera";

export type TerrainTone = "high" | "low";
export type TerrainMaterial = "moss-loam" | "slate" | "clay";

/**
 * Bump this only when the deterministic terrain appearance intentionally
 * changes. It is presentation state, not a simulation or save schema.
 */
export const TERRAIN_PRESENTATION_VERSION = 3;

export interface TerrainFieldSample {
  readonly elevation: number;
  readonly moisture: number;
  readonly grain: number;
}

export interface TerrainPoint {
  readonly x: number;
  readonly y: number;
}

export interface TerrainRegionTextureModel {
  readonly points: readonly TerrainPoint[];
  readonly emphasis: "primary" | "secondary";
}

export interface TerrainRegionModel {
  readonly id: string;
  readonly material: TerrainMaterial;
  readonly centerline: readonly TerrainPoint[];
  readonly polygon: readonly number[];
  readonly width: number;
  readonly length: number;
  readonly textures: readonly TerrainRegionTextureModel[];
}

export interface TerrainBandModel {
  readonly id: string;
  readonly points: readonly TerrainPoint[];
  readonly width: number;
  readonly tone: TerrainTone;
  readonly edgeOffset: number;
}

export interface TerrainFiberModel {
  readonly kind: "fiber";
  readonly x: number;
  readonly y: number;
  readonly length: number;
  readonly rise: number;
  readonly tone: TerrainTone;
}

export interface TerrainPebbleModel {
  readonly kind: "pebble";
  readonly x: number;
  readonly y: number;
  readonly radiusX: number;
  readonly radiusY: number;
}

export interface TerrainSurfaceModel {
  readonly regions: readonly TerrainRegionModel[];
  readonly bands: readonly TerrainBandModel[];
  readonly details: readonly (
    | TerrainFiberModel
    | TerrainPebbleModel
  )[];
}

const REGION_WIDTH_CELLS = 20;
const REGION_HEIGHT_CELLS = 16;
const REGION_QUERY_MARGIN_CELLS = 24;
const BAND_INTERVAL_CELLS = 11;
const BAND_SAMPLE_CELLS = 5;
const DETAIL_SAMPLE_CELLS = 3;
const DETAIL_QUERY_MARGIN_CELLS = 1;

const TERRAIN_VERSION_SALT =
  0x628f2a4d ^ TERRAIN_PRESENTATION_VERSION;

/**
 * Projects a deterministic far/medium/near terrain field in world space.
 * Large material swaths are irregular ribbons rather than cell tiles, while
 * sparse fibers remain quiet enough for routes and machine state to dominate.
 */
export function projectTerrainSurface(
  visible: VisibleCells,
  seed: number
): TerrainSurfaceModel {
  return {
    regions: projectTerrainRegions(visible, seed),
    bands: projectTerrainBands(visible, seed),
    details: projectTerrainDetails(visible, seed)
  };
}

/**
 * Samples the same low-frequency world field at any integer world-cell
 * coordinate. The lattice uses mathematical floor, so negative and positive
 * coordinates follow one continuous rule with no origin seam.
 */
export function sampleTerrainField(
  worldCellX: number,
  worldCellY: number,
  seed: number
): TerrainFieldSample {
  const fieldSeed = seed ^ TERRAIN_VERSION_SALT;
  const elevation =
    valueNoise(worldCellX, worldCellY, fieldSeed ^ 0x2374a91b, 53) * 0.56 +
    valueNoise(worldCellX, worldCellY, fieldSeed ^ 0x6d31f2c7, 23) * 0.29 +
    valueNoise(worldCellX, worldCellY, fieldSeed ^ 0x15b8e403, 9) * 0.15;
  const moisture =
    valueNoise(
      worldCellX + 1_307,
      worldCellY - 887,
      fieldSeed ^ 0x4a89d215,
      67
    ) * 0.68 +
    valueNoise(
      worldCellX - 431,
      worldCellY + 1_129,
      fieldSeed ^ 0x71c35a09,
      29
    ) * 0.32;
  const grain =
    valueNoise(
      worldCellX + worldCellY * 0.31,
      worldCellY - worldCellX * 0.17,
      fieldSeed ^ 0x3f6c18d1,
      17
    ) * 0.72 +
    valueNoise(
      worldCellX - worldCellY * 0.13,
      worldCellY + worldCellX * 0.23,
      fieldSeed ^ 0x5873be29,
      7
    ) * 0.28;

  return { elevation, moisture, grain };
}

function projectTerrainRegions(
  visible: VisibleCells,
  seed: number
): readonly TerrainRegionModel[] {
  const regions: TerrainRegionModel[] = [];
  const minBlockX = Math.floor(
    (visible.minX - REGION_QUERY_MARGIN_CELLS) /
      REGION_WIDTH_CELLS
  );
  const maxBlockX = Math.floor(
    (visible.maxX + REGION_QUERY_MARGIN_CELLS) /
      REGION_WIDTH_CELLS
  );
  const minBlockY = Math.floor(
    (visible.minY - REGION_QUERY_MARGIN_CELLS) /
      REGION_HEIGHT_CELLS
  );
  const maxBlockY = Math.floor(
    (visible.maxY + REGION_QUERY_MARGIN_CELLS) /
      REGION_HEIGHT_CELLS
  );
  const bounds = visibleWorldBounds(visible, CELL_SIZE * 1.5);

  for (let blockY = minBlockY; blockY <= maxBlockY; blockY += 1) {
    for (let blockX = minBlockX; blockX <= maxBlockX; blockX += 1) {
      const value = terrainHash(blockX, blockY, seed ^ 0x4ca92d71);
      const sampleX =
        blockX * REGION_WIDTH_CELLS + REGION_WIDTH_CELLS / 2;
      const sampleY =
        blockY * REGION_HEIGHT_CELLS + REGION_HEIGHT_CELLS / 2;
      const field = sampleTerrainField(sampleX, sampleY, seed);
      const material = terrainMaterial(field);
      const angle =
        terrainFlowAngle(sampleX, sampleY, seed, material) +
        signedUnit(value >>> 5) * 0.18;
      const tangentX = Math.cos(angle);
      const tangentY = Math.sin(angle);
      const normalX = -tangentY;
      const normalY = tangentX;
      const length = CELL_SIZE * (
        17 + field.grain * 4 + ((value >>> 11) % 5)
      );
      const width = CELL_SIZE * (
        7.2 + field.moisture * 2.4 + ((value >>> 19) % 23) / 10
      );
      const centerX =
        (blockX * REGION_WIDTH_CELLS + REGION_WIDTH_CELLS / 2 +
          signedUnit(value >>> 8) * 2.8) * CELL_SIZE;
      const centerY =
        (blockY * REGION_HEIGHT_CELLS + REGION_HEIGHT_CELLS / 2 +
          signedUnit(value >>> 21) * 2.2) * CELL_SIZE;
      const centerline = createRegionCenterline(
        centerX,
        centerY,
        tangentX,
        tangentY,
        normalX,
        normalY,
        length,
        width,
        value
      );
      const polygonPoints = createRibbonPolygon(centerline, width, value);
      if (!boundsIntersect(polygonPoints, bounds)) continue;

      regions.push({
        id: `terrain-region-${blockX}-${blockY}`,
        material,
        centerline,
        polygon: polygonPoints.flatMap(({ x, y }) => [x, y]),
        width,
        length,
        textures: createRegionTextures(centerline, width, material)
      });
    }
  }
  return regions;
}

function createRegionCenterline(
  centerX: number,
  centerY: number,
  tangentX: number,
  tangentY: number,
  normalX: number,
  normalY: number,
  length: number,
  width: number,
  value: number
): TerrainPoint[] {
  return [-0.5, -0.25, 0, 0.25, 0.5].map((progress, index) => {
    const curve = (1 - 4 * progress * progress) * signedUnit(value >>> (index * 4)) * width * 0.22;
    return {
      x: centerX + tangentX * length * progress + normalX * curve,
      y: centerY + tangentY * length * progress + normalY * curve
    };
  });
}

function createRibbonPolygon(
  centerline: readonly TerrainPoint[],
  width: number,
  value: number
): TerrainPoint[] {
  const left: TerrainPoint[] = [];
  const right: TerrainPoint[] = [];
  for (let index = 0; index < centerline.length; index += 1) {
    const point = centerline[index];
    if (!point) continue;
    const previous = centerline[Math.max(0, index - 1)] ?? point;
    const next = centerline[Math.min(centerline.length - 1, index + 1)] ?? point;
    const length = Math.hypot(next.x - previous.x, next.y - previous.y) || 1;
    const normalX = -(next.y - previous.y) / length;
    const normalY = (next.x - previous.x) / length;
    const taper = index === 0 || index === centerline.length - 1 ? 0.62 : 1;
    const jitter = 0.92 + ((value >>> (index * 3)) % 15) / 100;
    const reach = width * 0.5 * taper * jitter;
    left.push({ x: point.x + normalX * reach, y: point.y + normalY * reach });
    right.push({ x: point.x - normalX * reach, y: point.y - normalY * reach });
  }
  return [...left, ...right.reverse()];
}

function createRegionTextures(
  centerline: readonly TerrainPoint[],
  width: number,
  material: TerrainMaterial
): readonly TerrainRegionTextureModel[] {
  const offsets = material === "slate"
    ? [-0.32, -0.16, 0, 0.16, 0.32]
    : material === "clay"
      ? [-0.27, -0.09, 0.09, 0.27]
      : [-0.24, 0, 0.24];
  return offsets.flatMap((offset, index) => {
    const points = centerline.map((point, pointIndex) => {
      const previous = centerline[Math.max(0, pointIndex - 1)] ?? point;
      const next = centerline[Math.min(centerline.length - 1, pointIndex + 1)] ?? point;
      const length = Math.hypot(next.x - previous.x, next.y - previous.y) || 1;
      return {
        x: point.x - ((next.y - previous.y) / length) * width * offset,
        y: point.y + ((next.x - previous.x) / length) * width * offset
      };
    });
    const selected = material === "moss-loam" ? points.slice(1, 4) : points;
    return [{
      points: selected,
      emphasis: index === Math.floor(offsets.length / 2) ? "primary" as const : "secondary" as const
    }];
  });
}

function projectTerrainBands(
  visible: VisibleCells,
  seed: number
): readonly TerrainBandModel[] {
  const bands: TerrainBandModel[] = [];
  const minBand = Math.floor((visible.minY - BAND_INTERVAL_CELLS) / BAND_INTERVAL_CELLS);
  const maxBand = Math.ceil((visible.maxY + BAND_INTERVAL_CELLS) / BAND_INTERVAL_CELLS);
  const minSample = Math.floor((visible.minX - BAND_SAMPLE_CELLS) / BAND_SAMPLE_CELLS);
  const maxSample = Math.ceil((visible.maxX + BAND_SAMPLE_CELLS) / BAND_SAMPLE_CELLS);

  for (let band = minBand; band <= maxBand; band += 1) {
    const bandHash = terrainHash(band, seed, seed ^ 0x159a55e5);
    const baseY = (band * BAND_INTERVAL_CELLS + signedUnit(bandHash >>> 7) * 2.1) * CELL_SIZE;
    const points: TerrainPoint[] = [];
    for (let sample = minSample; sample <= maxSample; sample += 1) {
      const sampleCellX = sample * BAND_SAMPLE_CELLS;
      const field = sampleTerrainField(
        sampleCellX,
        band * BAND_INTERVAL_CELLS,
        seed ^ 0x4f1bbcdc
      );
      points.push({
        x: sampleCellX * CELL_SIZE,
        y:
          baseY +
          (field.elevation - 0.5) * CELL_SIZE * 3.4 +
          (field.grain - 0.5) * CELL_SIZE * 0.8
      });
    }
    bands.push({
      id: `terrain-band-${band}`,
      points,
      width: CELL_SIZE * (1.55 + (bandHash % 51) / 100),
      tone: bandHash % 2 === 0 ? "high" : "low",
      edgeOffset: CELL_SIZE * (0.35 + ((bandHash >>> 9) % 22) / 100)
    });
  }
  return bands;
}

function projectTerrainDetails(
  visible: VisibleCells,
  seed: number
): readonly (TerrainFiberModel | TerrainPebbleModel)[] {
  const details: (TerrainFiberModel | TerrainPebbleModel)[] = [];
  const minBlockX = Math.floor(
    (visible.minX - DETAIL_QUERY_MARGIN_CELLS) /
      DETAIL_SAMPLE_CELLS
  );
  const maxBlockX = Math.floor(
    (visible.maxX + DETAIL_QUERY_MARGIN_CELLS) /
      DETAIL_SAMPLE_CELLS
  );
  const minBlockY = Math.floor(
    (visible.minY - DETAIL_QUERY_MARGIN_CELLS) /
      DETAIL_SAMPLE_CELLS
  );
  const maxBlockY = Math.floor(
    (visible.maxY + DETAIL_QUERY_MARGIN_CELLS) /
      DETAIL_SAMPLE_CELLS
  );
  const bounds = visibleWorldBounds(visible, CELL_SIZE);

  for (let blockY = minBlockY; blockY <= maxBlockY; blockY += 1) {
    for (let blockX = minBlockX; blockX <= maxBlockX; blockX += 1) {
      const value = terrainHash(blockX, blockY, seed ^ 0x73a91d4b);
      if (value % 4 !== 0) continue;
      const blockSize = CELL_SIZE * DETAIL_SAMPLE_CELLS;
      const x = blockX * blockSize + ((value >>> 5) % blockSize) - CELL_SIZE / 2;
      const y = blockY * blockSize + ((value >>> 13) % blockSize) - CELL_SIZE / 2;
      if (!pointInsideBounds({ x, y }, bounds)) continue;
      if (value % 37 === 0) {
        details.push({
          kind: "pebble",
          x,
          y,
          radiusX: 2.8 + ((value >>> 19) % 4),
          radiusY: 1.5 + ((value >>> 22) % 3)
        });
      } else {
        details.push({
          kind: "fiber",
          x,
          y,
          length: 15 + ((value >>> 18) % 20),
          rise: ((value >>> 24) % 11) - 5,
          tone: value % 2 === 0 ? "high" : "low"
        });
      }
    }
  }
  return details;
}

interface TerrainBounds {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

function terrainMaterial(field: TerrainFieldSample): TerrainMaterial {
  if (field.moisture > 0.56 && field.elevation < 0.68) {
    return "moss-loam";
  }
  if (field.elevation > 0.58 || field.grain > 0.66) {
    return "slate";
  }
  return "clay";
}

function terrainMaterialAngle(material: TerrainMaterial): number {
  if (material === "slate") return Math.PI * 0.23;
  if (material === "clay") return -Math.PI * 0.29;
  return -Math.PI * 0.04;
}

function terrainFlowAngle(
  x: number,
  y: number,
  seed: number,
  material: TerrainMaterial
): number {
  const xSlope =
    sampleTerrainField(x + 3, y, seed).elevation -
    sampleTerrainField(x - 3, y, seed).elevation;
  const ySlope =
    sampleTerrainField(x, y + 3, seed).elevation -
    sampleTerrainField(x, y - 3, seed).elevation;
  if (Math.hypot(xSlope, ySlope) < 0.002) {
    return terrainMaterialAngle(material);
  }
  return Math.atan2(ySlope, xSlope) + Math.PI / 2;
}

function boundsIntersect(points: readonly TerrainPoint[], bounds: TerrainBounds): boolean {
  return points.length > 0 &&
    Math.max(...points.map(({ x }) => x)) >= bounds.left &&
    Math.min(...points.map(({ x }) => x)) <= bounds.right &&
    Math.max(...points.map(({ y }) => y)) >= bounds.top &&
    Math.min(...points.map(({ y }) => y)) <= bounds.bottom;
}

function visibleWorldBounds(
  visible: VisibleCells,
  margin: number
): TerrainBounds {
  return {
    left: (visible.minX - 0.5) * CELL_SIZE - margin,
    right: (visible.maxX + 0.5) * CELL_SIZE + margin,
    top: (visible.minY - 0.5) * CELL_SIZE - margin,
    bottom: (visible.maxY + 0.5) * CELL_SIZE + margin
  };
}

function pointInsideBounds(
  point: TerrainPoint,
  bounds: TerrainBounds
): boolean {
  return point.x >= bounds.left && point.x <= bounds.right &&
    point.y >= bounds.top && point.y <= bounds.bottom;
}

function signedUnit(value: number): number {
  return ((value & 0xffff) / 0x7fff) - 1;
}

function terrainHash(x: number, y: number, seed: number): number {
  let value = Math.imul(x, 374_761_393) ^ Math.imul(y, 668_265_263) ^ Math.imul(seed, 1_274_126_177);
  value = Math.imul(value ^ (value >>> 13), 1_274_126_177);
  return (value ^ (value >>> 16)) >>> 0;
}

function valueNoise(
  x: number,
  y: number,
  seed: number,
  scale: number
): number {
  const scaledX = x / scale;
  const scaledY = y / scale;
  const latticeX = Math.floor(scaledX);
  const latticeY = Math.floor(scaledY);
  const blendX = smoothstep(scaledX - latticeX);
  const blendY = smoothstep(scaledY - latticeY);
  const top = lerp(
    hashUnit(latticeX, latticeY, seed),
    hashUnit(latticeX + 1, latticeY, seed),
    blendX
  );
  const bottom = lerp(
    hashUnit(latticeX, latticeY + 1, seed),
    hashUnit(latticeX + 1, latticeY + 1, seed),
    blendX
  );
  return lerp(top, bottom, blendY);
}

function hashUnit(x: number, y: number, seed: number): number {
  return terrainHash(x, y, seed) / 0xffff_ffff;
}

function smoothstep(value: number): number {
  return value * value * (3 - 2 * value);
}

function lerp(start: number, end: number, progress: number): number {
  return start + (end - start) * progress;
}
