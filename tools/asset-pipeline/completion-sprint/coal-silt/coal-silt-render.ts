import {
  COAL_SILT,
  caseIdAtCell,
  clamp,
  cornersFromCaseId,
  hashUnit,
  periodicNoise2d,
  toneColor,
  type CoalSiltProfile,
  type RgbImage
} from "./coal-silt-model";

export function renderCoalSiltBed(size: number, profile: CoalSiltProfile): RgbImage {
  const rgb = new Uint8Array(size * size * 3);
  for (let y = 0; y < size; y += 1) {
    const v = y / (size - 1);
    for (let x = 0; x < size; x += 1) {
      const u = x / (size - 1);
      const low = periodicNoise2d(u, v, 3, 3, COAL_SILT.seed ^ 0x19d3a971) - 0.5;
      const mid = periodicNoise2d(u, v, 9, 6, COAL_SILT.seed ^ 0x6b29c4f1) - 0.5;
      const fine = periodicNoise2d(u, v, 31, 23, COAL_SILT.seed ^ 0x357a2f0d) - 0.5;
      const warp = periodicNoise2d(u, v, 5, 4, COAL_SILT.seed ^ 0x75e268f3) - 0.5;
      const fragment = smoothRange(periodicNoise2d(u, v, 11, 7, COAL_SILT.seed ^ 0x43bb1d2f), 0.31, 0.72);
      const compressed = -Math.pow(Math.max(0, Math.sin(Math.PI * 2 * (v * 17 + warp * 0.31))), 7);
      const broken = -Math.pow(Math.max(0, Math.sin(Math.PI * 2 * (v * 7 + low * 0.44 + u * 2))), 9);
      const powder = (periodicNoise2d(u, v, 53, 37, COAL_SILT.seed ^ 0x517cc1b7) - 0.5) * profile.grain;
      const tone = (
        low * 10.2 + mid * 8.4 + fine * 5.6 + powder * 6.8 +
        compressed * fragment * 10.5 + broken * (1 - fragment) * 6.2 + 7.2
      ) * profile.contrast;
      const cool = (mid - fine) * 2.4;
      setPixel(rgb, size, x, y, toneColor(profile, tone, cool));
    }
  }
  lockOppositeEdges(rgb, size);
  return { width: size, height: size, rgb };
}

export function renderCoalSiltMicrotile(caseId: number, size: number, profile: CoalSiltProfile): RgbImage {
  const corners = cornersFromCaseId(caseId);
  const rgb = new Uint8Array(size * size * 3);
  for (let y = 0; y < size; y += 1) {
    const v = y / (size - 1);
    for (let x = 0; x < size; x += 1) {
      const u = x / (size - 1);
      let tone: number;
      if (y === 0) tone = horizontalBoundary(corners.nw, corners.ne, u, profile);
      else if (y === size - 1) tone = horizontalBoundary(corners.sw, corners.se, u, profile);
      else if (x === 0) tone = verticalBoundary(corners.nw, corners.sw, v, profile);
      else if (x === size - 1) tone = verticalBoundary(corners.ne, corners.se, v, profile);
      else {
        const top = horizontalBoundary(corners.nw, corners.ne, u, profile);
        const bottom = horizontalBoundary(corners.sw, corners.se, u, profile);
        const left = verticalBoundary(corners.nw, corners.sw, v, profile);
        const right = verticalBoundary(corners.ne, corners.se, v, profile);
        const bilinear = (
          cornerTone(corners.nw) * (1 - u) * (1 - v) +
          cornerTone(corners.ne) * u * (1 - v) +
          cornerTone(corners.sw) * (1 - u) * v +
          cornerTone(corners.se) * u * v
        );
        const coons = top * (1 - v) + bottom * v + left * (1 - u) + right * u - bilinear;
        const window = Math.pow(Math.sin(Math.PI * u) * Math.sin(Math.PI * v), 2);
        const aggregate = periodicNoise2d(u, v, 7, 5, COAL_SILT.seed ^ caseId * 0x4f1bbcdc) - 0.5;
        const grain = periodicNoise2d(u, v, 29, 19, COAL_SILT.seed ^ caseId * 0x632be5ab) - 0.5;
        const warp = periodicNoise2d(u, v, 4, 3, COAL_SILT.seed ^ caseId * 0x2c1b3c6d) - 0.5;
        const strata = -Math.pow(Math.max(0, Math.sin(Math.PI * 2 * (v * 8 + warp * 0.42 + u))), 8);
        tone = coons + window * (
          aggregate * 13.4 + grain * 8.2 * profile.grain + strata * 9.5 + 5.6
        ) * profile.contrast;
      }
      const cool = (periodicNoise2d(u, v, 5, 4, COAL_SILT.seed ^ 0x1edc6f41) - 0.5) * 2.1;
      setPixel(rgb, size, x, y, toneColor(profile, tone, cool));
    }
  }
  return { width: size, height: size, rgb };
}

export function renderCoalSiltSheet(size: number, profile: CoalSiltProfile): {
  readonly sheet: RgbImage;
  readonly frames: readonly RgbImage[];
} {
  const frames = Array.from({ length: COAL_SILT.caseCount }, (_, caseId) =>
    renderCoalSiltMicrotile(caseId, size, profile)
  );
  const width = size * 4;
  const rgb = new Uint8Array(width * width * 3);
  frames.forEach((frame, caseId) => blit(frame, rgb, width, (caseId % 4) * size, Math.floor(caseId / 4) * size));
  return { sheet: { width, height: width, rgb }, frames };
}

export function repeatImage(source: RgbImage, columns: number, rows: number): RgbImage {
  const width = source.width * columns;
  const height = source.height * rows;
  const rgb = new Uint8Array(width * height * 3);
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      blit(source, rgb, width, column * source.width, row * source.height);
    }
  }
  return { width, height, rgb };
}

export function renderCoalSiltMosaic(
  bed: RgbImage,
  frames: readonly RgbImage[],
  columns = 6,
  rows = 6,
  microtileOnly = false
): RgbImage {
  const cell = COAL_SILT.microtileLogicalSize;
  const width = columns * cell;
  const height = rows * cell;
  const rgb = new Uint8Array(width * height * 3);
  for (let cellY = 0; cellY < rows; cellY += 1) {
    for (let cellX = 0; cellX < columns; cellX += 1) {
      const caseId = caseIdAtCell(COAL_SILT.seed ^ 0x61bc4a7d, cellX - 3, cellY - 2);
      const frame = frames[caseId];
      if (!frame) throw new Error(`Missing Coal Silt frame ${caseId}`);
      for (let y = 0; y < cell; y += 1) {
        for (let x = 0; x < cell; x += 1) {
          const targetX = cellX * cell + x;
          const targetY = cellY * cell + y;
          const target = (targetY * width + targetX) * 3;
          const micro = (y * cell + x) * 3;
          const bedOffset = ((targetY % bed.height) * bed.width + targetX % bed.width) * 3;
          for (let channel = 0; channel < 3; channel += 1) {
            const microValue = frame.rgb[micro + channel] ?? 0;
            rgb[target + channel] = microtileOnly
              ? microValue
              : linearBlendByte(bed.rgb[bedOffset + channel] ?? 0, microValue, COAL_SILT.microtileWeight);
          }
        }
      }
    }
  }
  return { width, height, rgb };
}

export function joinHorizontal(images: readonly RgbImage[]): RgbImage {
  const height = images[0]?.height ?? 0;
  if (height === 0 || images.some((image) => image.height !== height)) {
    throw new Error("Coal Silt contact-sheet panels must share a positive height");
  }
  const width = images.reduce((sum, image) => sum + image.width, 0);
  const rgb = new Uint8Array(width * height * 3);
  let x = 0;
  for (const image of images) {
    blit(image, rgb, width, x, 0);
    x += image.width;
  }
  return { width, height, rgb };
}

export function grayscaleImage(source: RgbImage): RgbImage {
  const rgb = new Uint8Array(source.rgb.length);
  for (let offset = 0; offset < source.rgb.length; offset += 3) {
    const luma = Math.round(
      (source.rgb[offset] ?? 0) * 0.2126 +
      (source.rgb[offset + 1] ?? 0) * 0.7152 +
      (source.rgb[offset + 2] ?? 0) * 0.0722
    );
    rgb[offset] = luma;
    rgb[offset + 1] = luma;
    rgb[offset + 2] = luma;
  }
  return { width: source.width, height: source.height, rgb };
}

function horizontalBoundary(start: 0 | 1, end: 0 | 1, t: number, profile: CoalSiltProfile): number {
  return boundaryTone("h", start, end, t, profile);
}

function verticalBoundary(start: 0 | 1, end: 0 | 1, t: number, profile: CoalSiltProfile): number {
  return boundaryTone("v", start, end, t, profile);
}

function boundaryTone(
  axis: "h" | "v",
  start: 0 | 1,
  end: 0 | 1,
  t: number,
  profile: CoalSiltProfile
): number {
  const pair = start * 2 + end;
  const endpoint = cornerTone(start) * (1 - t) + cornerTone(end) * t;
  const window = Math.pow(Math.sin(Math.PI * t), 2);
  const axisSeed = axis === "h" ? 0x2f34581d : 0x7bc2a691;
  const ripple = Math.sin(Math.PI * 2 * (t * (4 + pair) + hashUnit(axisSeed, pair))) * 2.4;
  const compressed = -Math.pow(Math.max(0, Math.sin(Math.PI * 2 * (t * (7 + pair)))), 7) * 3.3;
  return endpoint + window * (ripple + compressed + 2.4) * profile.contrast;
}

function cornerTone(bit: 0 | 1): number {
  return bit === 1 ? 3.2 : -3.2;
}

function linearBlendByte(a: number, b: number, amount: number): number {
  const linear = srgbToLinear(a / 255) * (1 - amount) + srgbToLinear(b / 255) * amount;
  return Math.round(clamp(linearToSrgb(linear) * 255, 0, 255));
}

function srgbToLinear(value: number): number {
  return value <= 0.04045 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
}

function linearToSrgb(value: number): number {
  return value <= 0.0031308 ? value * 12.92 : 1.055 * Math.pow(value, 1 / 2.4) - 0.055;
}

function smoothRange(value: number, low: number, high: number): number {
  const t = clamp((value - low) / (high - low), 0, 1);
  return t * t * (3 - 2 * t);
}

function lockOppositeEdges(rgb: Uint8Array, size: number): void {
  for (let y = 0; y < size; y += 1) copyPixel(rgb, size, 0, y, size - 1, y);
  for (let x = 0; x < size; x += 1) copyPixel(rgb, size, x, 0, x, size - 1);
}

function setPixel(rgb: Uint8Array, width: number, x: number, y: number, color: readonly number[]): void {
  const offset = (y * width + x) * 3;
  rgb[offset] = color[0] ?? 0;
  rgb[offset + 1] = color[1] ?? 0;
  rgb[offset + 2] = color[2] ?? 0;
}

function copyPixel(rgb: Uint8Array, width: number, sourceX: number, sourceY: number, x: number, y: number): void {
  const source = (sourceY * width + sourceX) * 3;
  const target = (y * width + x) * 3;
  rgb[target] = rgb[source] ?? 0;
  rgb[target + 1] = rgb[source + 1] ?? 0;
  rgb[target + 2] = rgb[source + 2] ?? 0;
}

function blit(source: RgbImage, target: Uint8Array, targetWidth: number, x: number, y: number): void {
  for (let row = 0; row < source.height; row += 1) {
    const sourceStart = row * source.width * 3;
    const targetStart = ((y + row) * targetWidth + x) * 3;
    target.set(source.rgb.subarray(sourceStart, sourceStart + source.width * 3), targetStart);
  }
}
