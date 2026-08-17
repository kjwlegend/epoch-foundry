import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { PNG } from "pngjs";
import { encodeR7SrgbPng } from "../../world-surface-r7-png";
import { encodeLinearGrayscalePng } from "../../world-surface-transition-mask-png";
import type { GrayImage, RgbImage } from "./model";

const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

export function readOpaqueRgbPng(
  absolutePath: string,
  expectedWidth: number,
  expectedHeight: number
): RgbImage {
  const bytes = readFileSync(absolutePath);
  assertPng8Bit(bytes, absolutePath);
  if (!hasPngChunk(bytes, "sRGB")) {
    throw new Error(`Material source must declare sRGB: ${absolutePath}`);
  }
  const decoded = PNG.sync.read(bytes, { checkCRC: true, skipRescale: true });
  assertDecodedPng(decoded, expectedWidth, expectedHeight, absolutePath);
  const rgb = new Uint8Array(decoded.width * decoded.height * 3);
  for (let pixel = 0; pixel < decoded.width * decoded.height; pixel += 1) {
    const source = pixel * 4;
    const target = pixel * 3;
    if (decoded.data[source + 3] !== 255) {
      throw new Error(`Material alpha must be opaque at pixel ${pixel}: ${absolutePath}`);
    }
    rgb[target] = decoded.data[source] ?? 0;
    rgb[target + 1] = decoded.data[source + 1] ?? 0;
    rgb[target + 2] = decoded.data[source + 2] ?? 0;
  }
  return { width: decoded.width, height: decoded.height, rgb };
}

export function readOpaqueGrayPng(
  absolutePath: string,
  expectedWidth: number,
  expectedHeight: number
): GrayImage {
  const bytes = readFileSync(absolutePath);
  assertPng8Bit(bytes, absolutePath);
  const decoded = PNG.sync.read(bytes, {
    checkCRC: true,
    skipRescale: true
  });
  assertDecodedPng(decoded, expectedWidth, expectedHeight, absolutePath);
  const gray = new Uint8Array(decoded.width * decoded.height);
  for (let pixel = 0; pixel < decoded.width * decoded.height; pixel += 1) {
    const source = pixel * 4;
    const red = decoded.data[source] ?? 0;
    if (
      decoded.data[source + 1] !== red ||
      decoded.data[source + 2] !== red ||
      decoded.data[source + 3] !== 255
    ) {
      throw new Error(`Coverage source must be opaque grayscale at pixel ${pixel}: ${absolutePath}`);
    }
    gray[pixel] = red;
  }
  return { width: decoded.width, height: decoded.height, gray };
}

export function cropRgb(
  source: RgbImage,
  x: number,
  y: number,
  width: number,
  height: number
): RgbImage {
  if (x < 0 || y < 0 || x + width > source.width || y + height > source.height) {
    throw new Error("RGB crop exceeds source bounds");
  }
  const rgb = new Uint8Array(width * height * 3);
  for (let row = 0; row < height; row += 1) {
    const sourceStart = ((y + row) * source.width + x) * 3;
    rgb.set(source.rgb.subarray(sourceStart, sourceStart + width * 3), row * width * 3);
  }
  return { width, height, rgb };
}

export function downsampleRgb(source: RgbImage, factor: number): RgbImage {
  assertFactor(source.width, source.height, factor);
  const width = source.width / factor;
  const height = source.height / factor;
  const rgb = new Uint8Array(width * height * 3);
  const sampleCount = factor * factor;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      for (let channel = 0; channel < 3; channel += 1) {
        let sum = 0;
        for (let sampleY = 0; sampleY < factor; sampleY += 1) {
          for (let sampleX = 0; sampleX < factor; sampleX += 1) {
            sum += source.rgb[
              (((y * factor + sampleY) * source.width + x * factor + sampleX) * 3) + channel
            ] ?? 0;
          }
        }
        rgb[(y * width + x) * 3 + channel] = Math.round(sum / sampleCount);
      }
    }
  }
  return { width, height, rgb };
}

export function downsampleGray(source: GrayImage, factor: number): GrayImage {
  assertFactor(source.width, source.height, factor);
  const width = source.width / factor;
  const height = source.height / factor;
  const gray = new Uint8Array(width * height);
  const sampleCount = factor * factor;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      let sum = 0;
      for (let sampleY = 0; sampleY < factor; sampleY += 1) {
        for (let sampleX = 0; sampleX < factor; sampleX += 1) {
          sum += source.gray[(y * factor + sampleY) * source.width + x * factor + sampleX] ?? 0;
        }
      }
      gray[y * width + x] = Math.round(sum / sampleCount);
    }
  }
  return { width, height, gray };
}

export function encodeRgbPng(image: RgbImage): Buffer {
  return encodeR7SrgbPng(image);
}

export function encodeGrayPng(image: GrayImage): Buffer {
  return encodeLinearGrayscalePng(image.width, image.height, image.gray);
}

export function sha256Bytes(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

export function sha256File(absolutePath: string): string {
  return sha256Bytes(readFileSync(absolutePath));
}

function assertDecodedPng(
  decoded: PNG,
  expectedWidth: number,
  expectedHeight: number,
  path: string
): void {
  if (
    decoded.width !== expectedWidth ||
    decoded.height !== expectedHeight
  ) {
    throw new Error(
      `PNG contract mismatch for ${path}: ${decoded.width}x${decoded.height}`
    );
  }
}

function assertPng8Bit(bytes: Buffer, path: string): void {
  if (!bytes.subarray(0, 8).equals(PNG_SIGNATURE) || bytes.toString("ascii", 12, 16) !== "IHDR") {
    throw new Error(`Missing PNG IHDR: ${path}`);
  }
  if (bytes[24] !== 8) throw new Error(`PNG must use 8-bit channels: ${path}`);
}

function assertFactor(width: number, height: number, factor: number): void {
  if (!Number.isInteger(factor) || factor <= 0 || width % factor !== 0 || height % factor !== 0) {
    throw new Error(`Invalid integer downsample factor ${factor} for ${width}x${height}`);
  }
}

function hasPngChunk(bytes: Buffer, expected: string): boolean {
  if (!bytes.subarray(0, 8).equals(PNG_SIGNATURE)) throw new Error("Invalid PNG signature");
  let offset = 8;
  while (offset + 12 <= bytes.length) {
    const length = bytes.readUInt32BE(offset);
    const type = bytes.toString("ascii", offset + 4, offset + 8);
    const next = offset + 12 + length;
    if (next > bytes.length) throw new Error("Truncated PNG chunk");
    if (type === expected) return true;
    if (type === "IEND") return false;
    offset = next;
  }
  return false;
}
