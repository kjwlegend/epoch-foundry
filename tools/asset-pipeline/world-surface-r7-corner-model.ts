export const WORLD_SURFACE_R7 = {
  generationVersion: 7,
  logicalCellSize: 56,
  bedLogicalSize: 112,
  sourceScale: 4,
  caseCount: 16,
  microtileWeight: 0.46,
  materialId: "world.surface.forest-rootmat"
} as const;

export type CornerBit = 0 | 1;

export interface CornerBits {
  readonly nw: CornerBit;
  readonly ne: CornerBit;
  readonly se: CornerBit;
  readonly sw: CornerBit;
}

export interface R7RgbImage {
  readonly width: number;
  readonly height: number;
  readonly rgb: Uint8Array;
}

export function caseIdFromCorners(corners: CornerBits): number {
  return (
    corners.nw * 8 +
    corners.ne * 4 +
    corners.se * 2 +
    corners.sw
  );
}

export function cornersFromCaseId(caseId: number): CornerBits {
  assertCaseId(caseId);
  return {
    nw: asCornerBit((caseId >>> 3) & 1),
    ne: asCornerBit((caseId >>> 2) & 1),
    se: asCornerBit((caseId >>> 1) & 1),
    sw: asCornerBit(caseId & 1)
  };
}

export function caseIdAtCell(
  seed: number,
  cellX: number,
  cellY: number
): number {
  assertGridCoordinate(cellX);
  assertGridCoordinate(cellY);
  return caseIdFromCorners({
    nw: vertexBit(seed, cellX, cellY),
    ne: vertexBit(seed, cellX + 1, cellY),
    se: vertexBit(seed, cellX + 1, cellY + 1),
    sw: vertexBit(seed, cellX, cellY + 1)
  });
}

export function vertexBit(
  seed: number,
  vertexX: number,
  vertexY: number
): CornerBit {
  assertGridCoordinate(vertexX);
  assertGridCoordinate(vertexY);
  let value = mix32((seed >>> 0) ^ 0x72f3a91d);
  value = mix32(value ^ Math.imul(vertexX | 0, 0x9e3779b1));
  value = mix32(value ^ Math.imul(vertexY | 0, 0x85ebca77));
  value = mix32(
    value ^ Math.imul(WORLD_SURFACE_R7.generationVersion, 0xc2b2ae3d)
  );
  return asCornerBit(value & 1);
}

export function horizontalCasesAreLegal(
  leftCaseId: number,
  rightCaseId: number
): boolean {
  const left = cornersFromCaseId(leftCaseId);
  const right = cornersFromCaseId(rightCaseId);
  return left.ne === right.nw && left.se === right.sw;
}

export function verticalCasesAreLegal(
  topCaseId: number,
  bottomCaseId: number
): boolean {
  const top = cornersFromCaseId(topCaseId);
  const bottom = cornersFromCaseId(bottomCaseId);
  return top.sw === bottom.nw && top.se === bottom.ne;
}

export function euclideanModulo(value: number, modulus: number): number {
  if (!Number.isInteger(value)) throw new Error("value must be an integer");
  if (!Number.isInteger(modulus) || modulus <= 0) {
    throw new Error("modulus must be a positive integer");
  }
  return ((value % modulus) + modulus) % modulus;
}

export function deterministicUnit(
  seed: number,
  ...coordinates: readonly number[]
): number {
  let value = mix32(seed >>> 0);
  for (let index = 0; index < coordinates.length; index += 1) {
    const coordinate = coordinates[index] ?? 0;
    value = mix32(
      value ^ Math.imul(coordinate | 0, (0x9e3779b1 + index * 0x51ed270b) | 0)
    );
  }
  return value / 0x1_0000_0000;
}

export function clampByte(value: number): number {
  return Math.max(0, Math.min(255, Math.round(value)));
}

function mix32(input: number): number {
  let value = input >>> 0;
  value ^= value >>> 16;
  value = Math.imul(value, 0x7feb352d);
  value ^= value >>> 15;
  value = Math.imul(value, 0x846ca68b);
  value ^= value >>> 16;
  return value >>> 0;
}

function assertCaseId(caseId: number): void {
  if (!Number.isInteger(caseId) || caseId < 0 || caseId >= 16) {
    throw new Error(`Invalid R7 case ID: ${caseId}`);
  }
}

function assertGridCoordinate(value: number): void {
  if (!Number.isSafeInteger(value) || value < -0x7fffffff || value > 0x7fffffff) {
    throw new Error(`Invalid R7 grid coordinate: ${value}`);
  }
}

function asCornerBit(value: number): CornerBit {
  return value === 0 ? 0 : 1;
}
