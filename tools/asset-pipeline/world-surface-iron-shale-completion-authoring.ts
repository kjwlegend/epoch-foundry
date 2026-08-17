import {
  clampByte,
  cornersFromCaseId,
  deterministicUnit,
  type CornerBit,
  type R7RgbImage
} from "./world-surface-r7-corner-model";

export interface IronShaleProfile {
  readonly base: readonly [number, number, number];
  readonly dark: readonly [number, number, number];
  readonly light: readonly [number, number, number];
  readonly rust: readonly [number, number, number];
}

const MASTER_SCALE = 4;
const BED_SIZE = 112 * MASTER_SCALE;
const CELL_SIZE = 56 * MASTER_SCALE;

export function renderIronShaleBed(profile: IronShaleProfile): R7RgbImage {
  const image = createBase(BED_SIZE, BED_SIZE, profile, 0x1a2b3c4d, 1.0);
  for (let index = 0; index < 58; index += 1) {
    const angleFamily = Math.floor(deterministicUnit(0x51a1e, index, 1) * 6);
    const angle = angleFamily * Math.PI / 6 + (deterministicUnit(0x51a1e, index, 2) - 0.5) * 0.24;
    drawWrappedPlate(
      image,
      deterministicUnit(0x51a1e, index, 3) * BED_SIZE,
      deterministicUnit(0x51a1e, index, 4) * BED_SIZE,
      18 + deterministicUnit(0x51a1e, index, 5) * 42,
      4 + deterministicUnit(0x51a1e, index, 6) * 10,
      angle,
      deterministicUnit(0x51a1e, index, 7) < 0.54 ? -5 : 6,
      0.38,
      profile
    );
  }
  return image;
}

export function renderIronShaleMicrotile(caseId: number, profile: IronShaleProfile): R7RgbImage {
  const corners = cornersFromCaseId(caseId);
  const seed = 0x6f4a2c11 ^ Math.imul(caseId + 1, 0x45d9f3b);
  const image = createBase(CELL_SIZE, CELL_SIZE, profile, seed, 1.42);
  for (let index = 0; index < 24; index += 1) {
    const angleFamily = Math.floor(deterministicUnit(seed, index, 11) * 8);
    const angle = angleFamily * Math.PI / 8 + (deterministicUnit(seed, index, 12) - 0.5) * 0.2;
    drawWrappedPlate(
      image,
      18 + deterministicUnit(seed, index, 13) * (CELL_SIZE - 36),
      18 + deterministicUnit(seed, index, 14) * (CELL_SIZE - 36),
      22 + deterministicUnit(seed, index, 15) * 54,
      5 + deterministicUnit(seed, index, 16) * 14,
      angle,
      deterministicUnit(seed, index, 17) < 0.52 ? -10 : 12,
      0.58,
      profile
    );
  }
  applyCornerConsistentBoundary(image, corners, profile);
  return image;
}

export function renderIronShaleMicrotileSheet(profile: IronShaleProfile): R7RgbImage {
  const width = CELL_SIZE * 4;
  const height = CELL_SIZE * 4;
  const rgb = new Uint8Array(width * height * 3);
  for (let caseId = 0; caseId < 16; caseId += 1) {
    const frame = renderIronShaleMicrotile(caseId, profile);
    const targetX = (caseId % 4) * CELL_SIZE;
    const targetY = Math.floor(caseId / 4) * CELL_SIZE;
    blit(frame, rgb, width, targetX, targetY);
  }
  return { width, height, rgb };
}

function createBase(
  width: number,
  height: number,
  profile: IronShaleProfile,
  seed: number,
  contrast: number
): R7RgbImage {
  const rgb = new Uint8Array(width * height * 3);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const low = periodicValueNoise(x, y, width, height, 7, seed ^ 0x13579bdf) - 0.5;
      const medium = periodicValueNoise(x, y, width, height, 23, seed ^ 0x2468ace0) - 0.5;
      const fine = periodicValueNoise(x, y, width, height, 61, seed ^ 0x72f3a91d) - 0.5;
      const tone = (low * 13.8 + medium * 19.2 + fine * 9.6) * contrast;
      const rust = deterministicUnit(seed, x >> 3, y >> 3, 91) > 0.965 ? 0.09 : 0;
      const offset = (y * width + x) * 3;
      for (let channel = 0; channel < 3; channel += 1) {
        const base = profile.base[channel] ?? 0;
        const rustShift = ((profile.rust[channel] ?? base) - base) * rust;
        rgb[offset + channel] = clampByte(base + tone * (channel === 2 ? 1.06 : 0.96) + rustShift);
      }
    }
  }
  return { width, height, rgb };
}

function drawWrappedPlate(
  image: R7RgbImage,
  centerX: number,
  centerY: number,
  length: number,
  thickness: number,
  angle: number,
  tone: number,
  opacity: number,
  profile: IronShaleProfile
): void {
  const radius = length * 0.58 + 3;
  for (const shiftY of [-image.height, 0, image.height]) {
    for (const shiftX of [-image.width, 0, image.width]) {
      drawPlate(image, centerX + shiftX, centerY + shiftY, radius, length, thickness, angle, tone, opacity, profile);
    }
  }
}

function drawPlate(
  image: R7RgbImage,
  centerX: number,
  centerY: number,
  radius: number,
  length: number,
  thickness: number,
  angle: number,
  tone: number,
  opacity: number,
  profile: IronShaleProfile
): void {
  const minX = Math.max(0, Math.floor(centerX - radius));
  const maxX = Math.min(image.width - 1, Math.ceil(centerX + radius));
  const minY = Math.max(0, Math.floor(centerY - radius));
  const maxY = Math.min(image.height - 1, Math.ceil(centerY + radius));
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  for (let y = minY; y <= maxY; y += 1) {
    for (let x = minX; x <= maxX; x += 1) {
      const dx = x - centerX;
      const dy = y - centerY;
      const localX = dx * cos + dy * sin;
      const localY = -dx * sin + dy * cos;
      const taper = Math.max(0.45, 1 - Math.abs(localX) / Math.max(1, length * 0.72));
      const distance = Math.max(Math.abs(localX) / (length * 0.5), Math.abs(localY) / (thickness * taper * 0.5));
      if (distance > 1) continue;
      const edge = smoothstep(1, 0.7, distance);
      const cleavage = Math.sin(localX * 0.42 + localY * 0.09) > 0.62 ? 2.4 : 0;
      blendTone(image, x, y, tone + cleavage, opacity * edge, profile);
    }
  }
}

function applyCornerConsistentBoundary(
  image: R7RgbImage,
  corners: ReturnType<typeof cornersFromCaseId>,
  profile: IronShaleProfile
): void {
  const hard = 4;
  const fade = 24;
  for (let y = 0; y < image.height; y += 1) {
    for (let x = 0; x < image.width; x += 1) {
      const distances = [y, image.width - 1 - x, image.height - 1 - y, x] as const;
      const sides = [
        edgeColor("horizontal", corners.nw, corners.ne, x, image.width, profile),
        edgeColor("vertical", corners.ne, corners.se, y, image.height, profile),
        edgeColor("horizontal", corners.sw, corners.se, x, image.width, profile),
        edgeColor("vertical", corners.nw, corners.sw, y, image.height, profile)
      ] as const;
      const hardSides = distances.map((distance) => distance < hard);
      const hardCount = hardSides.filter(Boolean).length;
      if (hardCount > 1) {
        const bit = x < hard
          ? (y < hard ? corners.nw : corners.sw)
          : (y < hard ? corners.ne : corners.se);
        setRgb(image, x, y, cornerColor(bit, profile));
        continue;
      }
      if (hardCount === 1) {
        setRgb(image, x, y, sides[hardSides.findIndex(Boolean)] ?? profile.base);
        continue;
      }
      const weighted: [number, number, number] = [0, 0, 0];
      let weightSum = 0;
      for (let side = 0; side < 4; side += 1) {
        const distance = distances[side] ?? fade;
        if (distance >= fade) continue;
        const weight = smoothstep(fade, hard, distance) * 0.92;
        weightSum += weight;
        const color = sides[side] ?? profile.base;
        for (let channel = 0; channel < 3; channel += 1) {
          weighted[channel] = (weighted[channel] ?? 0) + (color[channel] ?? 0) * weight;
        }
      }
      if (weightSum <= 0) continue;
      const current = getRgb(image, x, y);
      const strength = Math.min(0.92, weightSum);
      setRgb(image, x, y, [
        current[0] * (1 - strength) + weighted[0]! / weightSum * strength,
        current[1] * (1 - strength) + weighted[1]! / weightSum * strength,
        current[2] * (1 - strength) + weighted[2]! / weightSum * strength
      ]);
    }
  }
}

function edgeColor(
  orientation: "horizontal" | "vertical",
  start: CornerBit,
  end: CornerBit,
  along: number,
  size: number,
  profile: IronShaleProfile
): readonly [number, number, number] {
  const t = along / (size - 1);
  const endpointTone = (start * (1 - t) + end * t - 0.5) * 4.2;
  const modulation = Math.sin(Math.PI * t) * (
    Math.sin(t * Math.PI * 6 + (start * 2 + end) * 1.7 + (orientation === "vertical" ? 0.83 : 0)) * 3.4 +
    Math.sin(t * Math.PI * 14 + (start + end * 3) * 0.61) * 1.6
  );
  return profile.base.map((channel, index) => clampByte(channel + endpointTone + modulation * (index === 2 ? 1.08 : 0.95))) as unknown as readonly [number, number, number];
}

function cornerColor(bit: CornerBit, profile: IronShaleProfile): readonly [number, number, number] {
  const tone = bit === 0 ? -2.1 : 2.1;
  return profile.base.map((channel) => clampByte(channel + tone)) as unknown as readonly [number, number, number];
}

function periodicValueNoise(
  x: number,
  y: number,
  width: number,
  height: number,
  grid: number,
  seed: number
): number {
  const gx = x / width * grid;
  const gy = y / height * grid;
  const x0 = Math.floor(gx);
  const y0 = Math.floor(gy);
  const tx = smooth01(gx - x0);
  const ty = smooth01(gy - y0);
  const sample = (ix: number, iy: number) => deterministicUnit(seed, modulo(ix, grid), modulo(iy, grid));
  const top = lerp(sample(x0, y0), sample(x0 + 1, y0), tx);
  const bottom = lerp(sample(x0, y0 + 1), sample(x0 + 1, y0 + 1), tx);
  return lerp(top, bottom, ty);
}

function blendTone(image: R7RgbImage, x: number, y: number, tone: number, opacity: number, profile: IronShaleProfile): void {
  const current = getRgb(image, x, y);
  const target = tone < 0 ? profile.dark : profile.light;
  const strength = Math.min(0.78, opacity * Math.min(1, Math.abs(tone) / 10));
  setRgb(image, x, y, current.map((channel, index) => channel * (1 - strength) + (target[index] ?? channel) * strength) as [number, number, number]);
}

function getRgb(image: R7RgbImage, x: number, y: number): [number, number, number] {
  const offset = (y * image.width + x) * 3;
  return [image.rgb[offset] ?? 0, image.rgb[offset + 1] ?? 0, image.rgb[offset + 2] ?? 0];
}

function setRgb(image: R7RgbImage, x: number, y: number, color: readonly number[]): void {
  const offset = (y * image.width + x) * 3;
  image.rgb[offset] = clampByte(color[0] ?? 0);
  image.rgb[offset + 1] = clampByte(color[1] ?? 0);
  image.rgb[offset + 2] = clampByte(color[2] ?? 0);
}

function blit(source: R7RgbImage, target: Uint8Array, targetWidth: number, x: number, y: number): void {
  for (let row = 0; row < source.height; row += 1) {
    const sourceStart = row * source.width * 3;
    target.set(source.rgb.subarray(sourceStart, sourceStart + source.width * 3), ((y + row) * targetWidth + x) * 3);
  }
}

function lerp(a: number, b: number, t: number): number { return a + (b - a) * t; }
function smooth01(value: number): number { return value * value * (3 - 2 * value); }
function smoothstep(edge0: number, edge1: number, value: number): number {
  const t = Math.max(0, Math.min(1, (value - edge0) / (edge1 - edge0)));
  return smooth01(t);
}
function modulo(value: number, modulus: number): number { return ((value % modulus) + modulus) % modulus; }
