import type { ResourceNodeId } from "@fluxloom/sim";

export function resourceGroundProjectionSeed(
  worldSeed: number,
  presentationVersion: number
): number {
  return mix32(
    (worldSeed | 0) ^
      Math.imul(presentationVersion | 0, 0x6d2b79f5)
  );
}

export function resourceIdSalt(resourceNodeId: ResourceNodeId): number {
  let value = 0x811c9dc5;
  for (const character of resourceNodeId) {
    value ^= character.charCodeAt(0);
    value = Math.imul(value, 0x01000193);
  }
  return value >>> 0;
}

export function resourceCoordinateHash(
  x: number,
  y: number,
  seed: number
): number {
  let value = Math.imul(x, 374_761_393) ^ Math.imul(y, 668_265_263) ^ seed;
  value = Math.imul(value ^ (value >>> 13), 1_274_126_177);
  return (value ^ (value >>> 16)) >>> 0;
}

export function signedHashUnit(value: number): number {
  return ((value & 0xffff) / 0x7fff) - 1;
}

function mix32(input: number): number {
  let value = input | 0;
  value = Math.imul(value ^ (value >>> 16), 0x45d9f3b);
  value = Math.imul(value ^ (value >>> 16), 0x45d9f3b);
  return (value ^ (value >>> 16)) >>> 0;
}
