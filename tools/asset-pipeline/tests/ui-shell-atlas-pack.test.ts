import { describe, expect, it } from "vitest";
import { packUiShellAtlas } from "../ui-shell-atlas-pack";
import type { UiShellRaster } from "../ui-shell-atlas-types";

const IDS = [
  "ui.z-last",
  "ui.a.2",
  "ui.a.10",
  "ui.fill.cast-iron",
  "ui.fill.instrument-grid",
  "ui.fill.moss-steel",
  "ui.frame.control",
  "ui.frame.loom-beam",
  "ui.frame.modal",
  "ui.frame.panel-docked",
  "ui.frame.panel-floating",
  "ui.frame.toast",
  "ui.frame.tooltip",
  "ui.ornament.loom-shuttle",
  "ui.ornament.loom-tensioner"
];

describe("UI shell fixed-ID atlas packer", () => {
  it("uses code-point order, no rotation, and deterministic rectangles", () => {
    const first = packUiShellAtlas(makeRasters(IDS), 1);
    const second = packUiShellAtlas(makeRasters([...IDS].reverse()), 1);
    expect(first.frames).toEqual(second.frames);
    expect([...first.rgba]).toEqual([...second.rgba]);
    expect(first.frames.map(({ assetId }) => assetId).slice(0, 3)).toEqual([
      "ui.a.10",
      "ui.a.2",
      "ui.fill.cast-iron"
    ]);
    expect(first.frames.every((frame) => frame.width === 2 && frame.height === 2)).toBe(true);
    expect(first.width).toBeLessThanOrEqual(2048);
    expect(first.padding).toBe(4);
    expect(first.extrusion).toBe(4);
  });

  it("copies all four edges and corners through extrusion while padding stays clear", () => {
    const packed = packUiShellAtlas(makeRasters(IDS), 1);
    const frame = packed.frames.find(({ assetId }) => assetId === "ui.a.10");
    expect(frame).toBeDefined();
    if (!frame) return;
    const topLeft = pixel(packed.rgba, packed.width, frame.x, frame.y);
    expect(pixel(packed.rgba, packed.width, frame.x - 4, frame.y - 4)).toEqual(topLeft);
    const bottomRight = pixel(
      packed.rgba,
      packed.width,
      frame.x + frame.width - 1,
      frame.y + frame.height - 1
    );
    expect(
      pixel(
        packed.rgba,
        packed.width,
        frame.x + frame.width + 3,
        frame.y + frame.height + 3
      )
    ).toEqual(bottomRight);
    expect(pixel(packed.rgba, packed.width, 0, 0)).toEqual([0, 0, 0, 0]);
  });
});

function makeRasters(ids: readonly string[]): UiShellRaster[] {
  return ids.map((assetId) => {
    const value = [...assetId].reduce((sum, character) => sum + character.charCodeAt(0), 0) % 200;
    return {
      assetId,
      density: 1,
      width: 2,
      height: 2,
      rgba: Uint8Array.from([
        value + 1, 10, 20, 255,
        value + 2, 30, 40, 255,
        value + 3, 50, 60, 255,
        value + 4, 70, 80, 255
      ]),
      alphaZeroPixelsCleaned: 0
    };
  });
}

function pixel(
  rgba: Uint8Array,
  width: number,
  x: number,
  y: number
): number[] {
  const offset = (y * width + x) * 4;
  return [
    rgba[offset] ?? 0,
    rgba[offset + 1] ?? 0,
    rgba[offset + 2] ?? 0,
    rgba[offset + 3] ?? 0
  ];
}
