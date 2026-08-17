const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

export const SPRITE_PNG_MAX_EDGE = 4_096;
export const SPRITE_PNG_MAX_PIXELS = 16_777_216;
export const SPRITE_PNG_MAX_FILE_BYTES = 64 * 1024 * 1024;
const SPRITE_PNG_MAX_CHUNKS = 256;

export interface SpritePngStructure {
  readonly width: number;
  readonly height: number;
  readonly colorType: 6;
  readonly bitDepth: 8;
  readonly interlace: 0;
  readonly chunks: readonly string[];
  readonly idat: readonly Buffer[];
  readonly compressedBytes: number;
}

export interface InspectSpritePngOptions {
  readonly expectedSize?: readonly [number, number];
  readonly canonicalGenerated?: boolean;
}

/**
 * Validates the PNG container before any inflater or image library sees it.
 * V1 accepts one bounded, non-interlaced RGBA8 sRGB image and rejects unknown
 * critical chunks, APNG, malformed ordering, missing IEND and trailing bytes.
 */
export function inspectSpritePng(
  bytes: Buffer,
  options: InspectSpritePngOptions = {}
): SpritePngStructure {
  if (bytes.length > SPRITE_PNG_MAX_FILE_BYTES) {
    throw new Error(`PNG exceeds ${SPRITE_PNG_MAX_FILE_BYTES} bytes`);
  }
  if (bytes.length < PNG_SIGNATURE.length || !bytes.subarray(0, 8).equals(PNG_SIGNATURE)) {
    throw new Error("Invalid PNG signature");
  }

  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = -1;
  let colorType = -1;
  let interlace = -1;
  let sawIhdr = false;
  let sawSrgb = false;
  let sawIdat = false;
  let idatClosed = false;
  let sawIend = false;
  let compressedBytes = 0;
  const chunks: string[] = [];
  const idat: Buffer[] = [];

  while (offset < bytes.length) {
    if (chunks.length >= SPRITE_PNG_MAX_CHUNKS) {
      throw new Error(`PNG exceeds ${SPRITE_PNG_MAX_CHUNKS} chunks`);
    }
    if (offset + 12 > bytes.length) throw new Error("Truncated PNG chunk header");
    const length = bytes.readUInt32BE(offset);
    const type = bytes.toString("ascii", offset + 4, offset + 8);
    if (!/^[A-Za-z]{4}$/.test(type)) throw new Error("PNG chunk type is invalid");
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    if (!Number.isSafeInteger(dataEnd) || dataEnd + 4 > bytes.length) {
      throw new Error("Truncated PNG chunk");
    }
    const data = bytes.subarray(dataStart, dataEnd);
    const expectedCrc = bytes.readUInt32BE(dataEnd);
    if (pngCrc32(Buffer.concat([Buffer.from(type, "ascii"), data])) !== expectedCrc) {
      throw new Error(`PNG ${type} CRC mismatch`);
    }
    chunks.push(type);

    if (!sawIhdr && type !== "IHDR") {
      throw new Error("PNG IHDR must be the first chunk");
    }
    if (type === "IHDR") {
      if (sawIhdr) throw new Error("PNG must contain exactly one IHDR chunk");
      if (data.length !== 13) throw new Error("PNG IHDR length is invalid");
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8] ?? -1;
      colorType = data[9] ?? -1;
      interlace = data[12] ?? -1;
      if (bitDepth !== 8 || colorType !== 6) {
        throw new Error("PNG must use 8-bit RGBA channels");
      }
      if (data[10] !== 0 || data[11] !== 0 || interlace !== 0) {
        throw new Error("PNG must use non-interlaced standard compression and filtering");
      }
      assertBoundedSpriteImage(width, height);
      if (
        options.expectedSize &&
        (width !== options.expectedSize[0] || height !== options.expectedSize[1])
      ) {
        throw new Error(
          `PNG must be ${options.expectedSize[0]}x${options.expectedSize[1]}; got ${width}x${height}`
        );
      }
      sawIhdr = true;
    } else if (type === "sRGB") {
      if (sawSrgb || sawIdat) {
        throw new Error("PNG sRGB must appear exactly once before IDAT");
      }
      if (data.length !== 1 || data[0] !== 0) {
        throw new Error("PNG sRGB rendering intent must be perceptual");
      }
      sawSrgb = true;
    } else if (type === "IDAT") {
      if (!sawSrgb) throw new Error("PNG requires explicit sRGB before IDAT");
      if (idatClosed) throw new Error("PNG IDAT chunks must be contiguous");
      compressedBytes += data.length;
      if (compressedBytes > SPRITE_PNG_MAX_FILE_BYTES) {
        throw new Error("PNG compressed image data exceeds the V1 limit");
      }
      idat.push(data);
      sawIdat = true;
    } else if (type === "IEND") {
      if (sawIend || data.length !== 0 || !sawIdat) {
        throw new Error("PNG IEND is invalid");
      }
      sawIend = true;
    } else {
      if (sawIdat) idatClosed = true;
      if (type === "acTL" || type === "fcTL" || type === "fdAT") {
        throw new Error("Animated PNG images are not supported");
      }
      if (type[0] === type[0]?.toUpperCase()) {
        throw new Error(`Unsupported critical PNG chunk ${type}`);
      }
    }

    offset = dataEnd + 4;
    if (type === "IEND") {
      if (offset !== bytes.length) throw new Error("PNG contains trailing bytes after IEND");
      break;
    }
  }

  if (!sawIhdr || !sawSrgb || !sawIdat || !sawIend) {
    throw new Error("PNG must contain IHDR, sRGB, IDAT and IEND");
  }
  if (
    options.canonicalGenerated &&
    (chunks.length !== 4 ||
      chunks[0] !== "IHDR" ||
      chunks[1] !== "sRGB" ||
      chunks[2] !== "IDAT" ||
      chunks[3] !== "IEND")
  ) {
    throw new Error("Generated sprite PNG uses a non-canonical chunk sequence");
  }
  return {
    width,
    height,
    bitDepth: 8,
    colorType: 6,
    interlace: 0,
    chunks,
    idat,
    compressedBytes
  };
}

export function assertBoundedSpriteImage(width: number, height: number): void {
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width <= 0 || height <= 0) {
    throw new Error("PNG dimensions must be positive safe integers");
  }
  const pixels = width * height;
  if (
    width > SPRITE_PNG_MAX_EDGE ||
    height > SPRITE_PNG_MAX_EDGE ||
    !Number.isSafeInteger(pixels) ||
    pixels > SPRITE_PNG_MAX_PIXELS
  ) {
    throw new Error(
      `PNG dimensions exceed the V1 limit (${SPRITE_PNG_MAX_EDGE}px edge, ${SPRITE_PNG_MAX_PIXELS} pixels)`
    );
  }
}

export function pngCrc32(input: Buffer): number {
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
