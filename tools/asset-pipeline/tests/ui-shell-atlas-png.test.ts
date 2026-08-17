import { describe, expect, it } from "vitest";
import {
  cleanTransparentRgb,
  decodeUiShellPng,
  encodeSrgbStraightAlphaPng
} from "../ui-shell-atlas-png";

describe("UI shell atlas PNG", () => {
  it("cleans hidden RGB and emits deterministic straight-alpha sRGB bytes", () => {
    const dirty = Uint8Array.from([
      91, 44, 11, 0,
      10, 20, 30, 128,
      40, 50, 60, 255,
      1, 2, 3, 0
    ]);
    const cleaned = cleanTransparentRgb(dirty);
    expect(cleaned.cleanedPixels).toBe(2);
    expect([...cleaned.rgba]).toEqual([
      0, 0, 0, 0,
      10, 20, 30, 128,
      40, 50, 60, 255,
      0, 0, 0, 0
    ]);
    const first = encodeSrgbStraightAlphaPng(2, 2, cleaned.rgba);
    const second = encodeSrgbStraightAlphaPng(2, 2, cleaned.rgba);
    expect(first.equals(second)).toBe(true);
    const decoded = decodeUiShellPng(first);
    expect(decoded.chunks).toEqual(["IHDR", "sRGB", "IDAT", "IEND"]);
    expect(decoded.colorSpace).toBe("sRGB");
    expect(decoded.alphaMode).toBe("straight");
    expect([...decoded.rgba]).toEqual([...cleaned.rgba]);
  });

  it("rejects dirty transparent RGB at the encoder boundary", () => {
    expect(() =>
      encodeSrgbStraightAlphaPng(1, 1, Uint8Array.from([1, 0, 0, 0]))
    ).toThrow(/Transparent RGB/);
  });
});
