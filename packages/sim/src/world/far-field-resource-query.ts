import type {
  FarFieldResourceDistributionDefinition,
  GridPosition,
  ResourceNodeId
} from "../domain/simulation-model";
import { coordinateHash } from "./coordinate-hash";

interface DepositCandidate {
  readonly macroX: number;
  readonly macroY: number;
  readonly anchorX: number;
  readonly anchorY: number;
  readonly directionX: number;
  readonly directionY: number;
  readonly halfLength: number;
  readonly halfWidth: number;
  readonly bend: number;
  readonly maskSeed: number;
  readonly resourceNodeId: ResourceNodeId;
}

interface MatchingDeposit extends DepositCandidate {
  readonly distanceSquared: number;
}

export interface FarFieldDepositMatch {
  readonly resourceNodeId: ResourceNodeId;
  readonly originMacroX: number;
  readonly originMacroY: number;
}

const DIRECTIONS = Object.freeze([
  [1, 0],
  [1, 1],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [-1, -1],
  [0, -1],
  [1, -1]
] as const);

/**
 * Resolves one cell from a bounded 3×3 macro neighborhood. No explored-world
 * state or chunk storage participates in the result.
 */
export function farFieldResourceAt(
  position: GridPosition,
  seed: number,
  definition: FarFieldResourceDistributionDefinition
): ResourceNodeId | null {
  return (
    farFieldDepositAt(position, seed, definition)?.resourceNodeId ??
    null
  );
}

/** Internal diagnostic projection used to prove cross-macro continuity. */
export function farFieldDepositAt(
  position: GridPosition,
  seed: number,
  definition: FarFieldResourceDistributionDefinition
): FarFieldDepositMatch | null {
  const macroX = Math.floor(position.x / definition.macroSize);
  const macroY = Math.floor(position.y / definition.macroSize);
  const resourceNodeIds = canonicalResourceNodeIds(
    definition.resourceNodeIds
  );
  if (resourceNodeIds.length === 0) return null;
  let best: MatchingDeposit | undefined;

  for (let neighborY = macroY - 1; neighborY <= macroY + 1; neighborY += 1) {
    for (
      let neighborX = macroX - 1;
      neighborX <= macroX + 1;
      neighborX += 1
    ) {
      const candidate = createDepositCandidate(
        neighborX,
        neighborY,
        seed,
        definition,
        resourceNodeIds
      );
      if (!depositContains(candidate, position)) continue;
      const matching: MatchingDeposit = {
        ...candidate,
        distanceSquared:
          (position.x - candidate.anchorX) ** 2 +
          (position.y - candidate.anchorY) ** 2
      };
      if (!best || compareMatchingDeposits(matching, best) < 0) {
        best = matching;
      }
    }
  }

  if (!best) return null;
  return {
    resourceNodeId: best.resourceNodeId,
    originMacroX: best.macroX,
    originMacroY: best.macroY
  };
}

function createDepositCandidate(
  macroX: number,
  macroY: number,
  seed: number,
  definition: FarFieldResourceDistributionDefinition,
  resourceNodeIds: readonly ResourceNodeId[]
): DepositCandidate {
  const versionSeed =
    seed ^ Math.imul(definition.generationVersion, 0x6d2b79f5);
  const anchorHash = coordinateHash(
    macroX + 0x51ed,
    macroY - 0x2d17,
    versionSeed ^ 0x2c1b3c6d
  );
  const anchorYHash = coordinateHash(
    macroX - 0x31f5,
    macroY + 0x17ab,
    versionSeed ^ 0x297a2d39
  );
  const shapeHash = coordinateHash(
    macroX,
    macroY,
    versionSeed ^ 0x4f1bbcdc
  );
  const direction = DIRECTIONS[shapeHash % DIRECTIONS.length] ?? DIRECTIONS[0];
  const minimumLength = Math.max(
    3,
    Math.floor(definition.macroSize * 0.3)
  );
  const lengthVariation = Math.max(
    1,
    Math.floor(definition.macroSize * 0.12)
  );
  const minimumWidth = Math.max(
    1,
    Math.floor(definition.macroSize * 0.1)
  );
  const materialHash = coordinateHash(
    macroX + 0x0b7d,
    macroY - 0x63d1,
    versionSeed ^ 0x165667b1
  );

  return {
    macroX,
    macroY,
    anchorX:
      macroX * definition.macroSize +
      (anchorHash % definition.macroSize),
    anchorY:
      macroY * definition.macroSize +
      (anchorYHash % definition.macroSize),
    directionX: direction[0],
    directionY: direction[1],
    halfLength:
      minimumLength +
      ((shapeHash >>> 8) % lengthVariation),
    halfWidth: minimumWidth + ((shapeHash >>> 13) & 1),
    bend: ((shapeHash >>> 17) % 3) - 1,
    maskSeed: shapeHash ^ versionSeed ^ 0x27d4eb2f,
    resourceNodeId:
      resourceNodeIds[materialHash % resourceNodeIds.length] ??
      resourceNodeIds[0]!
  };
}

function depositContains(
  candidate: DepositCandidate,
  position: GridPosition
): boolean {
  const deltaX = position.x - candidate.anchorX;
  const deltaY = position.y - candidate.anchorY;
  const directionNorm =
    candidate.directionX ** 2 + candidate.directionY ** 2;
  const along =
    deltaX * candidate.directionX +
    deltaY * candidate.directionY;
  const cross =
    deltaX * -candidate.directionY +
    deltaY * candidate.directionX;
  const bentCross =
    cross +
    Math.trunc(
      (along * candidate.bend) /
        Math.max(1, candidate.halfLength * 2)
    );
  const lengthSquared = candidate.halfLength ** 2;
  const widthSquared = candidate.halfWidth ** 2;
  if (
    along ** 2 * widthSquared +
      bentCross ** 2 * lengthSquared >
    lengthSquared * widthSquared * directionNorm
  ) {
    return false;
  }

  if (deltaX === 0 && deltaY === 0) return true;
  const mask = coordinateHash(
    position.x - candidate.macroX,
    position.y - candidate.macroY,
    candidate.maskSeed
  );
  const isCore =
    along ** 2 * 4 <= lengthSquared * directionNorm &&
    bentCross ** 2 * 4 <= widthSquared * directionNorm;
  return isCore || mask % 5 !== 0;
}

function compareMatchingDeposits(
  left: MatchingDeposit,
  right: MatchingDeposit
): number {
  return (
    left.distanceSquared - right.distanceSquared ||
    left.anchorY - right.anchorY ||
    left.anchorX - right.anchorX ||
    left.macroY - right.macroY ||
    left.macroX - right.macroX ||
    left.resourceNodeId.localeCompare(right.resourceNodeId)
  );
}

function canonicalResourceNodeIds(
  resourceNodeIds: readonly ResourceNodeId[]
): readonly ResourceNodeId[] {
  return [...new Set(resourceNodeIds)].sort((left, right) =>
    left.localeCompare(right)
  );
}
