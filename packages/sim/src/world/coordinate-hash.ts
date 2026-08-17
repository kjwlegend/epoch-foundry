/**
 * Stable 32-bit coordinate mixing used by deterministic world projections.
 * Keep this implementation byte-for-byte compatible with distribution V1–V3.
 */
export function coordinateHash(
  x: number,
  y: number,
  seed: number
): number {
  let value = seed | 0;
  value ^= Math.imul(x | 0, 0x45d9f3b);
  value ^= Math.imul(y | 0, 0x119de1f3);
  value = Math.imul(value ^ (value >>> 16), 0x45d9f3b);
  value = Math.imul(value ^ (value >>> 16), 0x45d9f3b);
  return (value ^ (value >>> 16)) >>> 0;
}
