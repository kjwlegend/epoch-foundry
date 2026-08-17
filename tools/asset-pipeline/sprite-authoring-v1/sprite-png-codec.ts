import { deflateSync, inflateSync } from "node:zlib";
import {
  assertBoundedSpriteImage,
  inspectSpritePng,
  pngCrc32
} from "./sprite-png-structure";

const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

export interface DecodedSrgbStraightAlphaPng {
  readonly width: number;
  readonly height: number;
  readonly colorType: 6;
  readonly colorSpace: "sRGB";
  readonly alphaMode: "straight";
  readonly rgba: Uint8Array;
  readonly chunks: readonly string[];
}

export function cleanTransparentRgb(input: Uint8Array): {
  readonly rgba: Uint8Array;
  readonly cleanedPixels: number;
} {
  if (input.length % 4 !== 0) throw new Error("RGBA byte length is invalid");
  const rgba = new Uint8Array(input);
  let cleanedPixels = 0;
  for (let offset = 0; offset < rgba.length; offset += 4) {
    if ((rgba[offset + 3] ?? 0) !== 0) continue;
    if (
      (rgba[offset] ?? 0) !== 0 ||
      (rgba[offset + 1] ?? 0) !== 0 ||
      (rgba[offset + 2] ?? 0) !== 0
    ) {
      cleanedPixels += 1;
    }
    rgba[offset] = 0;
    rgba[offset + 1] = 0;
    rgba[offset + 2] = 0;
  }
  return { rgba, cleanedPixels };
}

export function encodeSrgbStraightAlphaPng(
  width: number,
  height: number,
  rgba: Uint8Array
): Buffer {
  assertBoundedSpriteImage(width, height);
  if (rgba.length !== width * height * 4) {
    throw new Error(`Expected ${width * height * 4} RGBA bytes; received ${rgba.length}`);
  }
  assertTransparentRgbClean(rgba);
  const rowBytes = width * 4;
  const raw = Buffer.alloc(height * (rowBytes + 1));
  for (let y = 0; y < height; y += 1) {
    const outputOffset = y * (rowBytes + 1);
    raw[outputOffset] = 0;
    raw.set(rgba.subarray(y * rowBytes, (y + 1) * rowBytes), outputOffset + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  return Buffer.concat([
    PNG_SIGNATURE,
    pngChunk("IHDR", ihdr),
    pngChunk("sRGB", Buffer.from([0])),
    pngChunk("IDAT", deflateSync(raw, { level: 9 })),
    pngChunk("IEND", Buffer.alloc(0))
  ]);
}

export function decodeSrgbStraightAlphaPng(
  bytes: Buffer
): DecodedSrgbStraightAlphaPng {
  const structure = inspectSpritePng(bytes, { canonicalGenerated: true });
  const { width, height, chunks } = structure;
  const rowBytes = width * 4;
  const expectedRawLength = height * (rowBytes + 1);
  const raw = inflateSync(Buffer.concat(structure.idat), {
    maxOutputLength: expectedRawLength
  });
  if (raw.length !== expectedRawLength) throw new Error("PNG data length mismatch");
  const rgba = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    const inputOffset = y * (rowBytes + 1);
    if (raw[inputOffset] !== 0) throw new Error("Only deterministic filter 0 is supported");
    rgba.set(raw.subarray(inputOffset + 1, inputOffset + 1 + rowBytes), y * rowBytes);
  }
  assertTransparentRgbClean(rgba);
  return {
    width,
    height,
    colorType: 6,
    colorSpace: "sRGB",
    alphaMode: "straight",
    rgba,
    chunks
  };
}

export function assertTransparentRgbClean(rgba: Uint8Array): void {
  for (let offset = 0; offset < rgba.length; offset += 4) {
    if (
      (rgba[offset + 3] ?? 0) === 0 &&
      ((rgba[offset] ?? 0) !== 0 ||
        (rgba[offset + 1] ?? 0) !== 0 ||
        (rgba[offset + 2] ?? 0) !== 0)
    ) {
      throw new Error(`Transparent RGB is not clean at pixel ${offset / 4}`);
    }
  }
}

function pngChunk(type: string, data: Buffer): Buffer {
  const typeBytes = Buffer.from(type, "ascii");
  const chunk = Buffer.alloc(12 + data.length);
  chunk.writeUInt32BE(data.length, 0);
  typeBytes.copy(chunk, 4);
  data.copy(chunk, 8);
  chunk.writeUInt32BE(pngCrc32(Buffer.concat([typeBytes, data])), 8 + data.length);
  return chunk;
}
