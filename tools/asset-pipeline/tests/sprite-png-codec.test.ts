import { describe, expect, it } from "vitest";
import {
  cleanTransparentRgb,
  decodeSrgbStraightAlphaPng,
  encodeSrgbStraightAlphaPng
} from "../sprite-authoring-v1/sprite-png-codec";
import {
  pngCrc32,
  SPRITE_PNG_MAX_EDGE
} from "../sprite-authoring-v1/sprite-png-structure";

describe("sprite-authoring-v1 PNG codec", () => {
  it("round-trips deterministic straight-alpha sRGB pixels", () => {
    const rgba = Uint8Array.from([
      12, 34, 56, 255,
      0, 0, 0, 0,
      90, 80, 70, 128,
      255, 240, 220, 255
    ]);
    const first = encodeSrgbStraightAlphaPng(2, 2, rgba);
    const second = encodeSrgbStraightAlphaPng(2, 2, rgba);
    expect(first.equals(second)).toBe(true);
    const decoded = decodeSrgbStraightAlphaPng(first);
    expect([decoded.width, decoded.height]).toEqual([2, 2]);
    expect(decoded.chunks).toEqual(["IHDR", "sRGB", "IDAT", "IEND"]);
    expect([...decoded.rgba]).toEqual([...rgba]);
  });

  it("cleans RGB below fully transparent alpha before encoding", () => {
    const cleaned = cleanTransparentRgb(Uint8Array.from([7, 8, 9, 0, 1, 2, 3, 4]));
    expect(cleaned.cleanedPixels).toBe(1);
    expect([...cleaned.rgba]).toEqual([0, 0, 0, 0, 1, 2, 3, 4]);
    expect(() =>
      encodeSrgbStraightAlphaPng(1, 1, Uint8Array.from([7, 8, 9, 0]))
    ).toThrow(/Transparent RGB is not clean/);
  });

  it("rejects missing sRGB metadata and corrupted CRC", () => {
    const bytes = encodeSrgbStraightAlphaPng(1, 1, Uint8Array.from([1, 2, 3, 255]));
    const corrupted = Buffer.from(bytes);
    corrupted[corrupted.length - 1] = (corrupted[corrupted.length - 1] ?? 0) ^ 1;
    expect(() => decodeSrgbStraightAlphaPng(corrupted)).toThrow(/CRC mismatch/);
  });

  it("rejects missing IEND, trailing bytes and oversized headers before inflate", () => {
    const bytes = encodeSrgbStraightAlphaPng(1, 1, Uint8Array.from([1, 2, 3, 255]));
    expect(() => decodeSrgbStraightAlphaPng(bytes.subarray(0, -12))).toThrow(/IEND/);
    expect(() =>
      decodeSrgbStraightAlphaPng(Buffer.concat([bytes, Buffer.from([0])]))
    ).toThrow(/trailing bytes/);

    const oversized = Buffer.from(bytes);
    oversized.writeUInt32BE(SPRITE_PNG_MAX_EDGE + 1, 16);
    const ihdrTypeAndData = oversized.subarray(12, 29);
    oversized.writeUInt32BE(pngCrc32(ihdrTypeAndData), 29);
    expect(() => decodeSrgbStraightAlphaPng(oversized)).toThrow(/V1 limit/);
  });
});
