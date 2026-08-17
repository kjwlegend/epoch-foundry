import {
  WORLD_SURFACE_R7,
  clampByte,
  cornersFromCaseId,
  deterministicUnit,
  type R7RgbImage
} from "./world-surface-r7-corner-model";
import { blitNeutralR7 } from "./world-surface-neutral-r7-images";
import { applyGoldR12SharedBoundary } from "./world-surface-gold-r12-boundary";
import { GOLD_R12 } from "./world-surface-gold-r12-config";
import {
  neutralR9PeriodicNoise,
  neutralR9ValueNoise
} from "./world-surface-neutral-r9-fields";

const BASE_RGB = [126, 105, 64] as const;

export function renderGoldR12BedMaster(): R7RgbImage {
  const size = WORLD_SURFACE_R7.bedLogicalSize * WORLD_SURFACE_R7.sourceScale;
  const rgb = new Uint8Array(size * size * 3);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const broad = neutralR9PeriodicNoise(x, y, size, 56, GOLD_R12.materialSeed + 11);
      const fine = neutralR9PeriodicNoise(x, y, size, 16, GOLD_R12.materialSeed + 29);
      const grain = deterministicUnit(GOLD_R12.materialSeed + 47, x, y) * 2 - 1;
      setTone(rgb, size, x, y, broad * 2.6 + fine * 1.8 + grain * 0.8);
    }
  }
  drawWrappedFines(rgb, size);
  return { width: size, height: size, rgb };
}

export function renderGoldR12MicrotileMaster(caseId: number): R7RgbImage {
  const size = WORLD_SURFACE_R7.logicalCellSize * WORLD_SURFACE_R7.sourceScale;
  const rgb = new Uint8Array(size * size * 3);
  const seed = GOLD_R12.materialSeed ^ Math.imul(caseId + 1, 0x632be59b);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const broad = neutralR9ValueNoise(x + 7, y - 5, 47, seed + 13);
      const fine = neutralR9ValueNoise(x - 11, y + 3, 15, seed + 31);
      const grain = deterministicUnit(seed + 53, x, y) * 2 - 1;
      setTone(rgb, size, x, y, broad * 2.85 + fine * 1.9 + grain * 0.85);
    }
  }
  applyGoldR12SharedBoundary(rgb, size, cornersFromCaseId(caseId), BASE_RGB);
  return { width: size, height: size, rgb };
}

export function renderGoldR12MicrotileMasterSheet(): R7RgbImage {
  const frame = WORLD_SURFACE_R7.logicalCellSize * WORLD_SURFACE_R7.sourceScale;
  const size = frame * 4;
  const rgb = new Uint8Array(size * size * 3);
  for (let caseId = 0; caseId < WORLD_SURFACE_R7.caseCount; caseId += 1) {
    blitNeutralR7(
      renderGoldR12MicrotileMaster(caseId),
      rgb,
      size,
      (caseId % 4) * frame,
      Math.floor(caseId / 4) * frame
    );
  }
  return { width: size, height: size, rgb };
}

function drawWrappedFines(rgb: Uint8Array, size: number): void {
  for (let index = 0; index < 96; index += 1) {
    const seed = GOLD_R12.materialSeed ^ Math.imul(index + 1, 0x27d4eb2d);
    const cx = deterministicUnit(seed, 1) * size;
    const cy = deterministicUnit(seed, 2) * size;
    const radius = 1.6 + deterministicUnit(seed, 3) * 3.2;
    const extent = Math.ceil(radius + 1);
    for (let oy = -extent; oy <= extent; oy += 1) {
      for (let ox = -extent; ox <= extent; ox += 1) {
        const distance = Math.hypot(ox, oy) / radius;
        if (distance > 1) continue;
        const x = modulo(Math.round(cx + ox), size);
        const y = modulo(Math.round(cy + oy), size);
        addTone(rgb, size, x, y, (1 - distance) * 3.2 - (distance > 0.72 ? 2.1 : 0));
      }
    }
  }
}

function setTone(rgb: Uint8Array, size: number, x: number, y: number, tone: number): void {
  const offset = (y * size + x) * 3;
  rgb[offset] = clampByte(BASE_RGB[0] + tone);
  rgb[offset + 1] = clampByte(BASE_RGB[1] + tone);
  rgb[offset + 2] = clampByte(BASE_RGB[2] + tone);
}

function addTone(rgb: Uint8Array, size: number, x: number, y: number, tone: number): void {
  const offset = (y * size + x) * 3;
  rgb[offset] = clampByte((rgb[offset] ?? 0) + tone);
  rgb[offset + 1] = clampByte((rgb[offset + 1] ?? 0) + tone);
  rgb[offset + 2] = clampByte((rgb[offset + 2] ?? 0) + tone);
}

function modulo(value: number, modulus: number): number {
  return ((value % modulus) + modulus) % modulus;
}
