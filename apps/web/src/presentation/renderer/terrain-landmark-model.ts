import {
  CELL_SIZE,
  type VisibleCells
} from "../camera/world-camera";
import {
  sampleTerrainField,
  type TerrainFieldSample,
  type TerrainPoint,
  type TerrainTone
} from "./terrain-surface-model";

export type TerrainLandmarkKind = "ridge" | "terrace" | "basin";

export interface TerrainLandmarkModel {
  readonly id: string;
  readonly kind: TerrainLandmarkKind;
  readonly start: TerrainPoint;
  readonly control: TerrainPoint;
  readonly end: TerrainPoint;
  readonly normalX: number;
  readonly normalY: number;
  readonly parallelOffset: number;
  readonly tone: TerrainTone;
}

const LANDMARK_INTERVAL_CELLS = 10;
const LANDMARK_REACH_CELLS = 6;

/**
 * Projects sparse multi-cell landforms. Their ten-cell cadence is far larger
 * than the build grid, which prevents them reading as tile decoration while
 * still leaving a stable orientation cue at close zoom.
 */
export function projectTerrainLandmarks(
  visible: VisibleCells,
  seed: number
): readonly TerrainLandmarkModel[] {
  const landmarks: TerrainLandmarkModel[] = [];
  const minBlockX = Math.floor(
    (visible.minX - LANDMARK_REACH_CELLS) /
      LANDMARK_INTERVAL_CELLS
  );
  const maxBlockX = Math.floor(
    (visible.maxX + LANDMARK_REACH_CELLS) /
      LANDMARK_INTERVAL_CELLS
  );
  const minBlockY = Math.floor(
    (visible.minY - LANDMARK_REACH_CELLS) /
      LANDMARK_INTERVAL_CELLS
  );
  const maxBlockY = Math.floor(
    (visible.maxY + LANDMARK_REACH_CELLS) /
      LANDMARK_INTERVAL_CELLS
  );

  for (
    let blockY = minBlockY;
    blockY <= maxBlockY;
    blockY += 1
  ) {
    for (
      let blockX = minBlockX;
      blockX <= maxBlockX;
      blockX += 1
    ) {
      const value = landmarkHash(
        blockX,
        blockY,
        seed ^ 0x2f6e2b1d
      );
      const centerCellX =
        blockX * LANDMARK_INTERVAL_CELLS +
        LANDMARK_INTERVAL_CELLS / 2;
      const centerCellY =
        blockY * LANDMARK_INTERVAL_CELLS +
        LANDMARK_INTERVAL_CELLS / 2;
      const field = sampleTerrainField(
        centerCellX,
        centerCellY,
        seed
      );
      const centerX =
        (centerCellX +
          signedUnit(value >>> 6) * 1.1) *
        CELL_SIZE;
      const centerY =
        (centerCellY +
          signedUnit(value >>> 17) * 1.1) *
        CELL_SIZE;
      const angle =
        landmarkFlowAngle(centerCellX, centerCellY, seed) +
        signedUnit(value >>> 2) * 0.2;
      const tangentX = Math.cos(angle);
      const tangentY = Math.sin(angle);
      const normalX = -tangentY;
      const normalY = tangentX;
      const halfLength =
        CELL_SIZE * (
          2.15 + field.grain * 1.15 +
          ((value >>> 12) % 61) / 100
        );
      const bend =
        CELL_SIZE * (0.46 + ((value >>> 22) % 62) / 100) *
        (value % 2 === 0 ? 1 : -1);

      landmarks.push({
        id: `terrain-landmark-${blockX}-${blockY}`,
        kind: landmarkKind(field, value),
        start: {
          x: centerX - tangentX * halfLength,
          y: centerY - tangentY * halfLength
        },
        control: {
          x: centerX + normalX * bend,
          y: centerY + normalY * bend
        },
        end: {
          x: centerX + tangentX * halfLength,
          y: centerY + tangentY * halfLength
        },
        normalX,
        normalY,
        parallelOffset: 11 + ((value >>> 27) % 8),
        tone: field.elevation > 0.5 ? "high" : "low"
      });
    }
  }
  return landmarks;
}

function landmarkKind(
  field: TerrainFieldSample,
  value: number
): TerrainLandmarkKind {
  if (field.moisture > 0.62 && field.elevation < 0.58) {
    return "basin";
  }
  if (field.elevation > 0.58 || value % 5 === 0) {
    return "ridge";
  }
  return "terrace";
}

function landmarkFlowAngle(
  x: number,
  y: number,
  seed: number
): number {
  const xSlope =
    sampleTerrainField(x + 2, y, seed).elevation -
    sampleTerrainField(x - 2, y, seed).elevation;
  const ySlope =
    sampleTerrainField(x, y + 2, seed).elevation -
    sampleTerrainField(x, y - 2, seed).elevation;
  if (Math.hypot(xSlope, ySlope) < 0.002) {
    return -Math.PI * 0.08;
  }
  return Math.atan2(ySlope, xSlope) + Math.PI / 2;
}

function signedUnit(value: number): number {
  return ((value & 0xffff) / 0x7fff) - 1;
}

function landmarkHash(
  x: number,
  y: number,
  seed: number
): number {
  let value =
    Math.imul(x, 374_761_393) ^
    Math.imul(y, 668_265_263) ^
    Math.imul(seed, 1_274_126_177);
  value = Math.imul(
    value ^ (value >>> 13),
    1_274_126_177
  );
  return (value ^ (value >>> 16)) >>> 0;
}
