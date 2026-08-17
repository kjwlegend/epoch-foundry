import { deflateSync } from "node:zlib";
import type { R7RgbImage } from "./world-surface-r7-corner-model";

const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

export function encodeR7SrgbPng(image: R7RgbImage): Buffer {
  const { width, height, rgb } = image;
  if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0) {
    throw new Error("R7 PNG dimensions must be positive integers");
  }
  if (rgb.length !== width * height * 3) {
    throw new Error(`Expected ${width * height * 3} RGB bytes; received ${rgb.length}`);
  }
  const stride = width * 3;
  const filtered = Buffer.alloc(height * (stride + 1));
  for (let y = 0; y < height; y += 1) {
    const rowOffset = y * (stride + 1);
    const inputOffset = y * stride;
    filtered[rowOffset] = 1;
    for (let byte = 0; byte < stride; byte += 1) {
      const current = rgb[inputOffset + byte] ?? 0;
      const left = byte >= 3 ? (rgb[inputOffset + byte - 3] ?? 0) : 0;
      filtered[rowOffset + 1 + byte] = (current - left + 256) & 0xff;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  return Buffer.concat([
    PNG_SIGNATURE,
    pngChunk("IHDR", ihdr),
    pngChunk("sRGB", Buffer.from([0])),
    pngChunk("IDAT", deflateSync(filtered, { level: 9 })),
    pngChunk("IEND", Buffer.alloc(0))
  ]);
}

export function inspectR7SrgbPng(bytes: Buffer): {
  readonly width: number;
  readonly height: number;
  readonly bitDepth: 8;
  readonly colorType: 2;
  readonly colorSpace: "sRGB";
  readonly implicitAlpha: 255;
} {
  if (!bytes.subarray(0, 8).equals(PNG_SIGNATURE)) {
    throw new Error("Invalid R7 PNG signature");
  }
  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = -1;
  let colorType = -1;
  let hasSrgb = false;
  let hasIdat = false;
  while (offset < bytes.length) {
    const length = bytes.readUInt32BE(offset);
    const type = bytes.toString("ascii", offset + 4, offset + 8);
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    if (dataEnd + 4 > bytes.length) throw new Error("Truncated R7 PNG chunk");
    const data = bytes.subarray(dataStart, dataEnd);
    if (type === "IHDR") {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8] ?? -1;
      colorType = data[9] ?? -1;
    } else if (type === "sRGB") {
      hasSrgb = data.length === 1 && data[0] === 0;
    } else if (type === "IDAT") {
      hasIdat = true;
    }
    offset = dataEnd + 4;
    if (type === "IEND") break;
  }
  if (
    width <= 0 ||
    height <= 0 ||
    bitDepth !== 8 ||
    colorType !== 2 ||
    !hasSrgb ||
    !hasIdat
  ) {
    throw new Error("R7 PNG must be 8-bit opaque RGB with explicit sRGB");
  }
  return {
    width,
    height,
    bitDepth: 8,
    colorType: 2,
    colorSpace: "sRGB",
    implicitAlpha: 255
  };
}

function pngChunk(type: string, data: Buffer): Buffer {
  const typeBytes = Buffer.from(type, "ascii");
  const chunk = Buffer.alloc(12 + data.length);
  chunk.writeUInt32BE(data.length, 0);
  typeBytes.copy(chunk, 4);
  data.copy(chunk, 8);
  chunk.writeUInt32BE(crc32(Buffer.concat([typeBytes, data])), 8 + data.length);
  return chunk;
}

function crc32(input: Buffer): number {
  let crc = 0xffffffff;
  for (const byte of input) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) {
      const mask = -(crc & 1);
      crc = (crc >>> 1) ^ (0xedb88320 & mask);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}
