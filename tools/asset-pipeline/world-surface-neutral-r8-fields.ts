import { deterministicUnit } from "./world-surface-r7-corner-model";

export function neutralR8PeriodicNoise(
  x: number,
  y: number,
  period: number,
  cellSize: number,
  seed: number
): number {
  const cells = period / cellSize;
  if (!Number.isInteger(cells)) {
    throw new Error("Neutral R8 periodic noise cell size must divide its period");
  }
  const gridX = Math.floor(x / cellSize);
  const gridY = Math.floor(y / cellSize);
  const fx = smooth((x - gridX * cellSize) / cellSize);
  const fy = smooth((y - gridY * cellSize) / cellSize);
  const sample = (dx: number, dy: number) =>
    deterministicUnit(seed, modulo(gridX + dx, cells), modulo(gridY + dy, cells)) * 2 - 1;
  return bilerp(sample(0, 0), sample(1, 0), sample(0, 1), sample(1, 1), fx, fy);
}

export function neutralR8ValueNoise(
  x: number,
  y: number,
  cellSize: number,
  seed: number
): number {
  const gridX = Math.floor(x / cellSize);
  const gridY = Math.floor(y / cellSize);
  const fx = smooth((x - gridX * cellSize) / cellSize);
  const fy = smooth((y - gridY * cellSize) / cellSize);
  const sample = (dx: number, dy: number) =>
    deterministicUnit(seed, gridX + dx, gridY + dy) * 2 - 1;
  return bilerp(sample(0, 0), sample(1, 0), sample(0, 1), sample(1, 1), fx, fy);
}

export function neutralR8ValueNoise1d(
  value: number,
  cellSize: number,
  seed: number
): number {
  const grid = Math.floor(value / cellSize);
  const fraction = smooth((value - grid * cellSize) / cellSize);
  const left = deterministicUnit(seed, grid) * 2 - 1;
  const right = deterministicUnit(seed, grid + 1) * 2 - 1;
  return left + (right - left) * fraction;
}

function bilerp(
  nw: number,
  ne: number,
  sw: number,
  se: number,
  u: number,
  v: number
): number {
  return nw * (1 - u) * (1 - v) + ne * u * (1 - v) + sw * (1 - u) * v + se * u * v;
}

function smooth(value: number): number {
  return value * value * (3 - 2 * value);
}

function modulo(value: number, modulus: number): number {
  return ((value % modulus) + modulus) % modulus;
}
