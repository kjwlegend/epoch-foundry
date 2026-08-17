import { describe, expect, it } from "vitest";
import type { R7RgbImage } from "../world-surface-r7-corner-model";
import { encodeR7SrgbPng } from "../world-surface-r7-png";
import {
  expectedR7Rgb,
  validateR7SrgbPngBytes
} from "../world-surface-r7-png-validation";
import {
  measureR7EdgeCompatibility,
  measureR7EdgeDistanceEnergy
} from "../world-surface-r7-qa";

describe("R7 fail-closed mechanical QA", () => {
  it("rejects a content-free frame family even when every legal edge matches", () => {
    const master = solidFrame(224, 0);
    const logical = solidFrame(56, 0);
    const compatibility = measureR7EdgeCompatibility(
      Array(16).fill(master),
      Array(16).fill(logical)
    );
    const energy = measureR7EdgeDistanceEnergy(Array(16).fill(logical));
    expect(compatibility.master4x.horizontalMismatchPixels).toBe(0);
    expect(compatibility.logical1x.verticalMismatchPixels).toBe(0);
    expect(compatibility.master4x.frameValidation.variancePassed).toBe(false);
    expect(compatibility.logical1x.cornerBitSignatureCollisions).toEqual([
      "nw",
      "ne",
      "se",
      "sw"
    ]);
    expect(compatibility.master4x.passed).toBe(false);
    expect(compatibility.logical1x.passed).toBe(false);
    expect(energy.centerEnergy.passed).toBe(false);
    expect(energy.passed).toBe(false);
  });

  it("rejects copied borders and malformed RGB byte lengths", () => {
    const copiedMaster = copiedBorderFrame(224);
    const copiedLogical = copiedBorderFrame(56);
    const copied = measureR7EdgeCompatibility(
      Array(16).fill(copiedMaster),
      Array(16).fill(copiedLogical)
    );
    expect(copied.master4x.frameValidation.variancePassed).toBe(true);
    expect(copied.logical1x.cornerBitSignatureCollisions).toHaveLength(4);
    expect(copied.master4x.passed).toBe(false);

    const malformed: R7RgbImage = { width: 56, height: 56, rgb: new Uint8Array(4) };
    const malformedResult = measureR7EdgeCompatibility(
      Array(16).fill(copiedMaster),
      Array(16).fill(malformed)
    );
    expect(malformedResult.logical1x.frameValidation.invalidFrameIds).toHaveLength(16);
    expect(malformedResult.logical1x.passed).toBe(false);
  });
});

describe("R7 independent PNG validation", () => {
  it("decodes CRC-checked opaque RGB and proves pixels plus explicit sRGB", () => {
    const image: R7RgbImage = {
      width: 2,
      height: 2,
      rgb: Uint8Array.from([
        10, 20, 30,
        40, 50, 60,
        70, 80, 90,
        100, 110, 120
      ])
    };
    const validated = validateR7SrgbPngBytes(
      encodeR7SrgbPng(image),
      expectedR7Rgb(image)
    );
    expect(validated.chunks).toEqual(["IHDR", "sRGB", "IDAT", "IEND"]);
    expect(validated).toMatchObject({
      width: 2,
      height: 2,
      bitDepth: 8,
      colorType: 2,
      colorSpace: "sRGB",
      implicitAlpha: 255,
      explicitSrgbRgbOpaque: true
    });
  });

  it("rejects a corrupt CRC, missing IEND, and decoded-pixel mismatch", () => {
    const image = solidFrame(2, 37);
    const bytes = encodeR7SrgbPng(image);
    const corrupt = Buffer.from(bytes);
    let offset = 8;
    while (offset < corrupt.length) {
      const length = corrupt.readUInt32BE(offset);
      const type = corrupt.toString("ascii", offset + 4, offset + 8);
      if (type === "IDAT") {
        corrupt[offset + 8 + length] = (corrupt[offset + 8 + length] ?? 0) ^ 0xff;
        break;
      }
      offset += length + 12;
    }
    expect(() => validateR7SrgbPngBytes(corrupt, expectedR7Rgb(image))).toThrow();
    expect(() =>
      validateR7SrgbPngBytes(bytes.subarray(0, bytes.length - 12), expectedR7Rgb(image))
    ).toThrow();
    const different = solidFrame(2, 38);
    expect(() => validateR7SrgbPngBytes(bytes, expectedR7Rgb(different))).toThrow(
      /decoded pixels differ/
    );
  });
});

function solidFrame(size: number, value: number): R7RgbImage {
  return { width: size, height: size, rgb: new Uint8Array(size * size * 3).fill(value) };
}

function copiedBorderFrame(size: number): R7RgbImage {
  const rgb = new Uint8Array(size * size * 3);
  for (let y = 1; y < size - 1; y += 1) {
    for (let x = 1; x < size - 1; x += 1) {
      const value = (x * 17 + y * 29) % 113;
      const offset = (y * size + x) * 3;
      rgb[offset] = value;
      rgb[offset + 1] = value;
      rgb[offset + 2] = value;
    }
  }
  return { width: size, height: size, rgb };
}
