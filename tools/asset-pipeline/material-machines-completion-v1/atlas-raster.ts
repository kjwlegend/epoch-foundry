import { PNG } from "pngjs";
import {
  COLUMNS,
  EXTRUSION,
  ROWS,
  SLOT_SIZE
} from "./atlas-model";

export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface RgbaImage {
  readonly width: number;
  readonly height: number;
  readonly rgba: Uint8Array;
}

export interface SourceRaster {
  readonly frameKey: string;
  readonly image: RgbaImage;
  readonly alphaBounds: Rect;
}

export interface PackedFrame {
  readonly frameKey: string;
  readonly sourceBounds: Rect;
  readonly frame: Rect;
  readonly extrusionRect: Rect;
  readonly cell: Rect;
  readonly pivotWithinTrim: readonly [number, number];
}

export interface PackedAtlas {
  readonly density: 1 | 2;
  readonly image: RgbaImage;
  readonly frames: readonly PackedFrame[];
  readonly minimumCellEdgePaddingPixels: number;
  readonly extrusionPixelsWritten: number;
  readonly visibleExtrusionPixels: number;
}

export function decodeRgba(bytes: Buffer): RgbaImage {
  const decoded = PNG.sync.read(bytes);
  if (decoded.colorType !== 6 || decoded.depth !== 8) {
    throw new Error(`Expected RGBA8 PNG; received colorType=${decoded.colorType}, depth=${decoded.depth}`);
  }
  return {
    width: decoded.width,
    height: decoded.height,
    rgba: new Uint8Array(decoded.data)
  };
}

export function pngChunkTypes(bytes: Buffer): readonly string[] {
  const signature = "89504e470d0a1a0a";
  if (bytes.subarray(0, 8).toString("hex") !== signature) {
    throw new Error("Invalid PNG signature");
  }
  const result: string[] = [];
  let offset = 8;
  while (offset + 12 <= bytes.length) {
    const length = bytes.readUInt32BE(offset);
    const type = bytes.toString("ascii", offset + 4, offset + 8);
    result.push(type);
    offset += 12 + length;
    if (type === "IEND") break;
  }
  return result;
}

export function inspectSource(image: RgbaImage): {
  readonly alphaBounds: Rect;
  readonly transparentRgbViolations: number;
  readonly visibleMagentaPixels: number;
  readonly transparentGuard: {
    readonly top: number;
    readonly right: number;
    readonly bottom: number;
    readonly left: number;
  };
  readonly touchesCanvasEdge: boolean;
} {
  let minX = image.width;
  let minY = image.height;
  let maxX = -1;
  let maxY = -1;
  let transparentRgbViolations = 0;
  let visibleMagentaPixels = 0;
  for (let y = 0; y < image.height; y += 1) {
    for (let x = 0; x < image.width; x += 1) {
      const offset = (y * image.width + x) * 4;
      const red = image.rgba[offset] ?? 0;
      const green = image.rgba[offset + 1] ?? 0;
      const blue = image.rgba[offset + 2] ?? 0;
      const alpha = image.rgba[offset + 3] ?? 0;
      if (alpha === 0) {
        if (red || green || blue) transparentRgbViolations += 1;
        continue;
      }
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
      if (red > 180 && blue > 180 && green < 100) visibleMagentaPixels += 1;
    }
  }
  if (maxX < minX || maxY < minY) throw new Error("Source frame is fully transparent");
  const transparentGuard = {
    top: minY,
    right: image.width - 1 - maxX,
    bottom: image.height - 1 - maxY,
    left: minX
  };
  return {
    alphaBounds: {
      x: minX,
      y: minY,
      width: maxX - minX + 1,
      height: maxY - minY + 1
    },
    transparentRgbViolations,
    visibleMagentaPixels,
    transparentGuard,
    touchesCanvasEdge: Math.min(...Object.values(transparentGuard)) === 0
  };
}

export function packAtlas(
  sources: readonly SourceRaster[],
  density: 1 | 2
): PackedAtlas {
  if (sources.length !== COLUMNS * ROWS) {
    throw new Error(`Expected ${COLUMNS * ROWS} sources; received ${sources.length}`);
  }
  const image = blank(COLUMNS * SLOT_SIZE * density, ROWS * SLOT_SIZE * density);
  const frames: PackedFrame[] = [];
  let minimumCellEdgePaddingPixels = Number.POSITIVE_INFINITY;
  let extrusionPixelsWritten = 0;
  let visibleExtrusionPixels = 0;

  sources.forEach((source, index) => {
    const column = index % COLUMNS;
    const row = Math.floor(index / COLUMNS);
    const frameX1 = column * SLOT_SIZE + Math.floor((SLOT_SIZE - source.alphaBounds.width) / 2);
    const frameY1 = row * SLOT_SIZE + Math.floor((SLOT_SIZE - source.alphaBounds.height) / 2);
    const frame: Rect = {
      x: frameX1 * density,
      y: frameY1 * density,
      width: source.alphaBounds.width * density,
      height: source.alphaBounds.height * density
    };
    const extrusion = EXTRUSION * density;
    const extrusionRect: Rect = {
      x: frame.x - extrusion,
      y: frame.y - extrusion,
      width: frame.width + extrusion * 2,
      height: frame.height + extrusion * 2
    };
    const cell: Rect = {
      x: column * SLOT_SIZE * density,
      y: row * SLOT_SIZE * density,
      width: SLOT_SIZE * density,
      height: SLOT_SIZE * density
    };
    minimumCellEdgePaddingPixels = Math.min(
      minimumCellEdgePaddingPixels,
      extrusionRect.x - cell.x,
      extrusionRect.y - cell.y,
      cell.x + cell.width - (extrusionRect.x + extrusionRect.width),
      cell.y + cell.height - (extrusionRect.y + extrusionRect.height)
    );

    for (let localY = -extrusion; localY < frame.height + extrusion; localY += 1) {
      for (let localX = -extrusion; localX < frame.width + extrusion; localX += 1) {
        const inside = localX >= 0 && localY >= 0 && localX < frame.width && localY < frame.height;
        const scaledX = clamp(localX, 0, frame.width - 1);
        const scaledY = clamp(localY, 0, frame.height - 1);
        const sourceX = source.alphaBounds.x + Math.floor(scaledX / density);
        const sourceY = source.alphaBounds.y + Math.floor(scaledY / density);
        copyPixel(
          source.image,
          sourceX,
          sourceY,
          image,
          frame.x + localX,
          frame.y + localY
        );
        if (!inside) {
          extrusionPixelsWritten += 1;
          if (alphaAt(source.image, sourceX, sourceY) > 0) visibleExtrusionPixels += 1;
        }
      }
    }

    frames.push({
      frameKey: source.frameKey,
      sourceBounds: source.alphaBounds,
      frame,
      extrusionRect,
      cell,
      pivotWithinTrim: [
        round((28 - source.alphaBounds.x) / source.alphaBounds.width),
        round((28 - source.alphaBounds.y) / source.alphaBounds.height)
      ]
    });
  });
  cleanTransparentRgb(image.rgba);
  return {
    density,
    image,
    frames,
    minimumCellEdgePaddingPixels,
    extrusionPixelsWritten,
    visibleExtrusionPixels
  };
}

export function validatePackedAtlas(
  atlas: PackedAtlas,
  sources: readonly SourceRaster[]
): readonly string[] {
  const failures: string[] = [];
  const density = atlas.density;
  const extrusion = EXTRUSION * density;
  atlas.frames.forEach((packed, index) => {
    const source = sources[index]!;
    if (source.frameKey !== packed.frameKey) failures.push(`${packed.frameKey}: source order changed`);
    for (let y = 0; y < packed.frame.height; y += 1) {
      for (let x = 0; x < packed.frame.width; x += 1) {
        const sourceX = source.alphaBounds.x + Math.floor(x / density);
        const sourceY = source.alphaBounds.y + Math.floor(y / density);
        if (!pixelsEqual(source.image, sourceX, sourceY, atlas.image, packed.frame.x + x, packed.frame.y + y)) {
          failures.push(`${packed.frameKey}: frame mismatch at ${x},${y}@${density}x`);
          return;
        }
      }
    }
    for (let y = -extrusion; y < packed.frame.height + extrusion; y += 1) {
      for (let x = -extrusion; x < packed.frame.width + extrusion; x += 1) {
        if (x >= 0 && y >= 0 && x < packed.frame.width && y < packed.frame.height) continue;
        const sourceX = source.alphaBounds.x + Math.floor(clamp(x, 0, packed.frame.width - 1) / density);
        const sourceY = source.alphaBounds.y + Math.floor(clamp(y, 0, packed.frame.height - 1) / density);
        if (!pixelsEqual(source.image, sourceX, sourceY, atlas.image, packed.frame.x + x, packed.frame.y + y)) {
          failures.push(`${packed.frameKey}: extrusion mismatch at ${x},${y}@${density}x`);
          return;
        }
      }
    }
    for (let y = packed.cell.y; y < packed.cell.y + packed.cell.height; y += 1) {
      for (let x = packed.cell.x; x < packed.cell.x + packed.cell.width; x += 1) {
        if (inside(x, y, packed.extrusionRect)) continue;
        const offset = (y * atlas.image.width + x) * 4;
        if (
          (atlas.image.rgba[offset] ?? 0) !== 0 ||
          (atlas.image.rgba[offset + 1] ?? 0) !== 0 ||
          (atlas.image.rgba[offset + 2] ?? 0) !== 0 ||
          (atlas.image.rgba[offset + 3] ?? 0) !== 0
        ) {
          failures.push(`${packed.frameKey}: dirty padding at ${x},${y}@${density}x`);
          return;
        }
      }
    }
  });
  if (atlas.minimumCellEdgePaddingPixels < 2 * density) {
    failures.push(`atlas @${density}x padding is below ${2 * density}px`);
  }
  return failures;
}

export function makeContactSheet(
  sources: readonly SourceRaster[]
): { readonly width: number; readonly height: number; readonly rgb: Uint8Array } {
  const cell = 56;
  const gap = 8;
  const width = gap + COLUMNS * (cell + gap);
  const height = gap + ROWS * (cell + gap);
  const rgb = new Uint8Array(width * height * 3);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      setRgb(rgb, width, x, y, [18, 24, 22]);
    }
  }
  sources.forEach((source, index) => {
    const originX = gap + (index % COLUMNS) * (cell + gap);
    const originY = gap + Math.floor(index / COLUMNS) * (cell + gap);
    for (let y = 0; y < cell; y += 1) {
      for (let x = 0; x < cell; x += 1) {
        const checker = ((Math.floor(x / 8) + Math.floor(y / 8)) & 1) === 1;
        const background = checker ? [75, 91, 82] : [36, 48, 42];
        const sourceOffset = (y * source.image.width + x) * 4;
        const alpha = (source.image.rgba[sourceOffset + 3] ?? 0) / 255;
        setRgb(rgb, width, originX + x, originY + y, [
          byte((source.image.rgba[sourceOffset] ?? 0) * alpha + background[0]! * (1 - alpha)),
          byte((source.image.rgba[sourceOffset + 1] ?? 0) * alpha + background[1]! * (1 - alpha)),
          byte((source.image.rgba[sourceOffset + 2] ?? 0) * alpha + background[2]! * (1 - alpha))
        ]);
      }
    }
  });
  return { width, height, rgb };
}

function blank(width: number, height: number): RgbaImage {
  return { width, height, rgba: new Uint8Array(width * height * 4) };
}

function cleanTransparentRgb(rgba: Uint8Array): void {
  for (let offset = 0; offset < rgba.length; offset += 4) {
    if ((rgba[offset + 3] ?? 0) !== 0) continue;
    rgba[offset] = 0;
    rgba[offset + 1] = 0;
    rgba[offset + 2] = 0;
  }
}

function pixelsEqual(
  left: RgbaImage,
  leftX: number,
  leftY: number,
  right: RgbaImage,
  rightX: number,
  rightY: number
): boolean {
  const leftOffset = (leftY * left.width + leftX) * 4;
  const rightOffset = (rightY * right.width + rightX) * 4;
  for (let channel = 0; channel < 4; channel += 1) {
    if (left.rgba[leftOffset + channel] !== right.rgba[rightOffset + channel]) return false;
  }
  return true;
}

function copyPixel(
  source: RgbaImage,
  sourceX: number,
  sourceY: number,
  target: RgbaImage,
  targetX: number,
  targetY: number
): void {
  const sourceOffset = (sourceY * source.width + sourceX) * 4;
  const targetOffset = (targetY * target.width + targetX) * 4;
  target.rgba.set(source.rgba.subarray(sourceOffset, sourceOffset + 4), targetOffset);
}

function alphaAt(image: RgbaImage, x: number, y: number): number {
  return image.rgba[(y * image.width + x) * 4 + 3] ?? 0;
}

function inside(x: number, y: number, rect: Rect): boolean {
  return x >= rect.x && y >= rect.y && x < rect.x + rect.width && y < rect.y + rect.height;
}

function setRgb(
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

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.max(minimum, Math.min(maximum, value));
}

function byte(value: number): number {
  return Math.max(0, Math.min(255, Math.round(value)));
}

function round(value: number): number {
  return Math.round(value * 1000000) / 1000000;
}
