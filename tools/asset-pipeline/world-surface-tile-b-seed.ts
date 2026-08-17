import { createHash } from "node:crypto";

const GMIC_SEED_MODULUS = 2_147_483_647;

export function stableGmicSeed(seed: string | number): number {
  const normalized = normalizeSeed(seed);
  const digest = createHash("sha256").update(normalized).digest();
  const value = digest.readUInt32BE(0) % (GMIC_SEED_MODULUS - 1);
  return value + 1;
}

export function normalizedTileBSeed(seed: string | number): string {
  return normalizeSeed(seed);
}

function normalizeSeed(seed: string | number): string {
  if (typeof seed === "number") {
    if (!Number.isSafeInteger(seed)) {
      throw new Error(`Tile-B numeric seed must be a safe integer; received ${seed}`);
    }
    return `number:${seed}`;
  }
  if (seed.length === 0) {
    throw new Error("Tile-B string seed must not be empty");
  }
  return `string:${seed}`;
}

