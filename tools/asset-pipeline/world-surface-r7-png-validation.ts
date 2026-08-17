import { createHash } from "node:crypto";
import { PNG } from "pngjs";
import type { R7RgbImage } from "./world-surface-r7-corner-model";

const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const EXPECTED_CHUNKS = ["IHDR", "sRGB", "IDAT", "IEND"] as const;

export interface R7ExpectedRgb {
  readonly width: number;
  readonly height: number;
  readonly rgbSha256: string;
}

export interface ValidatedR7Png {
  readonly width: number;
  readonly height: number;
  readonly bitDepth: 8;
  readonly colorType: 2;
  readonly colorSpace: "sRGB";
  readonly implicitAlpha: 255;
  readonly chunks: readonly string[];
  readonly decodedRgbSha256: string;
  readonly explicitSrgbRgbOpaque: true;
}

export function expectedR7Rgb(image: R7RgbImage): R7ExpectedRgb {
  assertExpectedRgb(image);
  return {
    width: image.width,
    height: image.height,
    rgbSha256: sha256(image.rgb)
  };
}

export function validateR7SrgbPngBytes(
  bytes: Buffer,
  expected: R7ExpectedRgb
): ValidatedR7Png {
  assertExpectedDescriptor(expected);
  const structure = inspectStructure(bytes);
  const decoded = PNG.sync.read(bytes, { checkCRC: true, skipRescale: true });
  if (
    decoded.width !== expected.width ||
    decoded.height !== expected.height ||
    decoded.depth !== 8 ||
    decoded.colorType !== 2 ||
    decoded.alpha
  ) {
    throw new Error(
      `R7 PNG decoded format mismatch: ${decoded.width}x${decoded.height}, depth ${decoded.depth}, color type ${decoded.colorType}, alpha ${decoded.alpha}`
    );
  }
  if (
    structure.width !== decoded.width ||
    structure.height !== decoded.height ||
    structure.bitDepth !== decoded.depth ||
    structure.colorType !== decoded.colorType
  ) {
    throw new Error("R7 PNG structure differs from independent decoder metadata");
  }
  const rgb = new Uint8Array(expected.width * expected.height * 3);
  for (let pixel = 0; pixel < expected.width * expected.height; pixel += 1) {
    const decodedOffset = pixel * 4;
    const rgbOffset = pixel * 3;
    if (decoded.data[decodedOffset + 3] !== 255) {
      throw new Error(`R7 PNG decoded alpha must be 255 at pixel ${pixel}`);
    }
    rgb[rgbOffset] = decoded.data[decodedOffset] ?? 0;
    rgb[rgbOffset + 1] = decoded.data[decodedOffset + 1] ?? 0;
    rgb[rgbOffset + 2] = decoded.data[decodedOffset + 2] ?? 0;
  }
  const decodedRgbSha256 = sha256(rgb);
  if (decodedRgbSha256 !== expected.rgbSha256) {
    throw new Error(
      `R7 PNG decoded pixels differ: expected ${expected.rgbSha256}, received ${decodedRgbSha256}`
    );
  }
  return {
    width: decoded.width,
    height: decoded.height,
    bitDepth: 8,
    colorType: 2,
    colorSpace: "sRGB",
    implicitAlpha: 255,
    chunks: structure.chunks,
    decodedRgbSha256,
    explicitSrgbRgbOpaque: true
  };
}

function inspectStructure(bytes: Buffer): {
  readonly width: number;
  readonly height: number;
  readonly bitDepth: number;
  readonly colorType: number;
  readonly chunks: readonly string[];
} {
  if (!bytes.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE)) {
    throw new Error("Invalid R7 PNG signature");
  }
  let offset = PNG_SIGNATURE.length;
  let width = 0;
  let height = 0;
  let bitDepth = -1;
  let colorType = -1;
  const chunks: string[] = [];
  while (offset < bytes.length) {
    if (offset + 12 > bytes.length) throw new Error("Truncated R7 PNG chunk header");
    const length = bytes.readUInt32BE(offset);
    const type = bytes.toString("ascii", offset + 4, offset + 8);
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    const nextOffset = dataEnd + 4;
    if (nextOffset > bytes.length) throw new Error(`Truncated R7 PNG ${type} chunk`);
    const data = bytes.subarray(dataStart, dataEnd);
    chunks.push(type);
    if (type === "IHDR") {
      if (data.length !== 13) throw new Error("R7 PNG IHDR must contain 13 bytes");
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8] ?? -1;
      colorType = data[9] ?? -1;
      if (data[10] !== 0 || data[11] !== 0 || data[12] !== 0) {
        throw new Error("R7 PNG uses an unsupported compression, filter, or interlace mode");
      }
    } else if (type === "sRGB") {
      if (data.length !== 1 || data[0] !== 0) {
        throw new Error("R7 PNG sRGB rendering intent must be perceptual");
      }
    } else if (type === "IEND" && data.length !== 0) {
      throw new Error("R7 PNG IEND must be empty");
    }
    offset = nextOffset;
  }
  if (offset !== bytes.length) throw new Error("R7 PNG has trailing bytes");
  if (
    chunks.length !== EXPECTED_CHUNKS.length ||
    chunks.some((chunk, index) => chunk !== EXPECTED_CHUNKS[index])
  ) {
    throw new Error(`R7 PNG chunks must be ${EXPECTED_CHUNKS.join(",")}; received ${chunks.join(",")}`);
  }
  if (width <= 0 || height <= 0 || bitDepth !== 8 || colorType !== 2) {
    throw new Error("R7 PNG must be 8-bit opaque RGB with explicit sRGB");
  }
  return { width, height, bitDepth, colorType, chunks };
}

function assertExpectedRgb(image: R7RgbImage): void {
  if (!Number.isInteger(image.width) || !Number.isInteger(image.height) || image.width <= 0 || image.height <= 0) {
    throw new Error("R7 expected RGB dimensions must be positive integers");
  }
  if (image.rgb.length !== image.width * image.height * 3) {
    throw new Error("R7 expected RGB byte length is invalid");
  }
}

function assertExpectedDescriptor(expected: R7ExpectedRgb): void {
  if (
    !Number.isInteger(expected.width) ||
    !Number.isInteger(expected.height) ||
    expected.width <= 0 ||
    expected.height <= 0 ||
    !/^[0-9a-f]{64}$/.test(expected.rgbSha256)
  ) {
    throw new Error("R7 expected RGB descriptor is invalid");
  }
}

function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}
