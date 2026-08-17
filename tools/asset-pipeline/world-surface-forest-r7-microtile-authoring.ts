import {
  WORLD_SURFACE_R7,
  clampByte,
  cornersFromCaseId,
  deterministicUnit,
  type CornerBit,
  type R7RgbImage
} from "./world-surface-r7-corner-model";
import {
  forestValueNoise,
  forestValueNoise1d
} from "./world-surface-forest-r7-fields";

const FOREST_SEED = 0x46523731;

export function renderForestR7MicrotileMaster(caseId: number): R7RgbImage {
  const size = WORLD_SURFACE_R7.logicalCellSize * WORLD_SURFACE_R7.sourceScale;
  const rgb = new Uint8Array(size * size * 3);
  const corners = cornersFromCaseId(caseId);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      setPixel(rgb, size, x, y, microtileInterior(caseId, corners, x, y, size));
    }
  }
  drawForestFibers(rgb, size, caseId);
  applySharedBoundary(rgb, size, corners);
  return { width: size, height: size, rgb };
}

export function renderForestR7MicrotileMasterSheet(): R7RgbImage {
  const frameSize = WORLD_SURFACE_R7.logicalCellSize * WORLD_SURFACE_R7.sourceScale;
  const size = frameSize * 4;
  const rgb = new Uint8Array(size * size * 3);
  for (let caseId = 0; caseId < WORLD_SURFACE_R7.caseCount; caseId += 1) {
    const frame = renderForestR7MicrotileMaster(caseId);
    blit(frame, rgb, size, (caseId % 4) * frameSize, Math.floor(caseId / 4) * frameSize);
  }
  return { width: size, height: size, rgb };
}

function microtileInterior(
  caseId: number,
  corners: ReturnType<typeof cornersFromCaseId>,
  x: number,
  y: number,
  size: number
): readonly [number, number, number] {
  const caseSeed = FOREST_SEED ^ Math.imul(caseId + 1, 0x51ed270b);
  const coarse = forestValueNoise(x, y, 52, caseSeed + 17);
  const meso = forestValueNoise(x, y, 19, caseSeed + 29);
  const fiberGrain = forestValueNoise(x, y, 7, caseSeed + 43);
  const speck = deterministicUnit(caseSeed + 61, x, y) * 2 - 1;
  const u = x / (size - 1);
  const v = y / (size - 1);
  const cornerField =
    (corners.nw * (1 - u) * (1 - v) +
      corners.ne * u * (1 - v) +
      corners.se * u * v +
      corners.sw * (1 - u) * v) *
      2 -
    1;
  const tone = coarse * 3.6 + meso * 4.2 + fiberGrain * 2.2 + speck * 1.4;
  return [
    clampByte(40 + tone + cornerField * 0.9),
    clampByte(47 + tone * 1.02 + cornerField * 1.1),
    clampByte(31 + tone * 0.68 - cornerField * 0.3)
  ];
}

function applySharedBoundary(
  rgb: Uint8Array,
  size: number,
  corners: ReturnType<typeof cornersFromCaseId>
): void {
  const band = WORLD_SURFACE_R7.sourceScale;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let color: readonly [number, number, number] | null = null;
      if (x < band && y < band) color = cornerBlock(corners.nw, x, y);
      else if (x >= size - band && y < band) {
        color = cornerBlock(corners.ne, size - 1 - x, y);
      } else if (x >= size - band && y >= size - band) {
        color = cornerBlock(corners.se, size - 1 - x, size - 1 - y);
      } else if (x < band && y >= size - band) {
        color = cornerBlock(corners.sw, x, size - 1 - y);
      } else if (y < band) {
        color = edgeBlock("horizontal", corners.nw, corners.ne, x, y);
      } else if (y >= size - band) {
        color = edgeBlock("horizontal", corners.sw, corners.se, x, size - 1 - y);
      } else if (x < band) {
        color = edgeBlock("vertical", corners.nw, corners.sw, y, x);
      } else if (x >= size - band) {
        color = edgeBlock("vertical", corners.ne, corners.se, y, size - 1 - x);
      }
      if (color) setPixel(rgb, size, x, y, color);
    }
  }
}

function edgeBlock(
  axis: "horizontal" | "vertical",
  start: CornerBit,
  end: CornerBit,
  along: number,
  inward: number
): readonly [number, number, number] {
  const axisSeed = axis === "horizontal" ? 0x484f5249 : 0x56455254;
  const pair = start * 2 + end;
  const t = along / 223;
  const endpointTone = ((1 - t) * start + t * end) * 2 - 1;
  const noise = forestValueNoise1d(
    along,
    13,
    FOREST_SEED ^ axisSeed ^ pair * 0x632be59b
  );
  const sub = deterministicUnit(FOREST_SEED ^ axisSeed, pair, along, inward) * 2 - 1;
  const tone = noise * 4.5 + sub * 1.6 + endpointTone * 1.1;
  return [
    clampByte(39 + tone),
    clampByte(46 + tone * 1.04),
    clampByte(31 + tone * 0.7)
  ];
}

function cornerBlock(
  bit: CornerBit,
  x: number,
  y: number
): readonly [number, number, number] {
  const grain = deterministicUnit(FOREST_SEED + 109, bit, x, y) * 2 - 1;
  const tone = grain * 2.1 + (bit === 1 ? 1 : -1);
  return [
    clampByte(39 + tone),
    clampByte(46 + tone * 1.05),
    clampByte(31 + tone * 0.72)
  ];
}

function drawForestFibers(rgb: Uint8Array, size: number, caseId: number): void {
  const seed = FOREST_SEED ^ Math.imul(caseId + 3, 0x27d4eb2d);
  for (let index = 0; index < 36; index += 1) {
    const x0 = 10 + deterministicUnit(seed, index, 1) * (size - 20);
    const y0 = 10 + deterministicUnit(seed, index, 2) * (size - 20);
    const angle = deterministicUnit(seed, index, 3) * Math.PI * 2;
    const length = 16 + deterministicUnit(seed, index, 4) * 48;
    const bend = (deterministicUnit(seed, index, 5) - 0.5) * 0.7;
    const x1 = clamp(x0 + Math.cos(angle + bend) * length, 8, size - 9);
    const y1 = clamp(y0 + Math.sin(angle + bend) * length, 8, size - 9);
    const bright = deterministicUnit(seed, index, 6) > 0.42;
    const color = bright ? [57, 58, 36] as const : [27, 34, 24] as const;
    drawSoftSegment(
      rgb,
      size,
      x0,
      y0,
      x1,
      y1,
      1.8 + deterministicUnit(seed, index, 7) * 2.2,
      color,
      bright ? 0.5 : 0.42
    );
    if (index % 4 === 0) {
      const branchAngle =
        angle + (deterministicUnit(seed, index, 8) > 0.5 ? 0.85 : -0.85);
      drawSoftSegment(
        rgb,
        size,
        x0 + (x1 - x0) * 0.55,
        y0 + (y1 - y0) * 0.55,
        clamp(
          x0 + (x1 - x0) * 0.55 + Math.cos(branchAngle) * length * 0.32,
          8,
          size - 9
        ),
        clamp(
          y0 + (y1 - y0) * 0.55 + Math.sin(branchAngle) * length * 0.32,
          8,
          size - 9
        ),
        1.5,
        color,
        0.36
      );
    }
  }
}

function drawSoftSegment(
  rgb: Uint8Array,
  size: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  radius: number,
  color: readonly [number, number, number],
  opacity: number
): void {
  const minX = Math.max(4, Math.floor(Math.min(x0, x1) - radius - 1));
  const maxX = Math.min(size - 5, Math.ceil(Math.max(x0, x1) + radius + 1));
  const minY = Math.max(4, Math.floor(Math.min(y0, y1) - radius - 1));
  const maxY = Math.min(size - 5, Math.ceil(Math.max(y0, y1) + radius + 1));
  const dx = x1 - x0;
  const dy = y1 - y0;
  const lengthSquared = dx * dx + dy * dy || 1;
  for (let y = minY; y <= maxY; y += 1) {
    for (let x = minX; x <= maxX; x += 1) {
      const projection = clamp(
        ((x - x0) * dx + (y - y0) * dy) / lengthSquared,
        0,
        1
      );
      const distance = Math.hypot(
        x - (x0 + projection * dx),
        y - (y0 + projection * dy)
      );
      if (distance > radius + 0.75) continue;
      const coverage = clamp(radius + 0.75 - distance, 0, 1) * opacity;
      const offset = (y * size + x) * 3;
      for (let channel = 0; channel < 3; channel += 1) {
        const current = rgb[offset + channel] ?? 0;
        rgb[offset + channel] = clampByte(
          current * (1 - coverage) + (color[channel] ?? 0) * coverage
        );
      }
    }
  }
}

function setPixel(
  rgb: Uint8Array,
  width: number,
  x: number,
  y: number,
  color: readonly [number, number, number]
): void {
  const offset = (y * width + x) * 3;
  rgb[offset] = color[0];
  rgb[offset + 1] = color[1];
  rgb[offset + 2] = color[2];
}

function blit(
  source: R7RgbImage,
  target: Uint8Array,
  targetWidth: number,
  x: number,
  y: number
): void {
  for (let row = 0; row < source.height; row += 1) {
    const sourceStart = row * source.width * 3;
    const targetStart = ((y + row) * targetWidth + x) * 3;
    target.set(source.rgb.subarray(sourceStart, sourceStart + source.width * 3), targetStart);
  }
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.max(minimum, Math.min(maximum, value));
}
