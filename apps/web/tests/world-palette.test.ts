import { describe, expect, it } from "vitest";
import {
  DEFAULT_WORLD_COLORS,
  HIGH_CONTRAST_WORLD_COLORS,
  worldColorsForContrast
} from "../src/presentation/renderer/world-palette";

describe("world contrast palette", () => {
  it("keeps the normal palette as the default", () => {
    expect(worldColorsForContrast(false)).toBe(
      DEFAULT_WORLD_COLORS
    );
  });

  it("provides a complete, visibly distinct high-contrast palette", () => {
    expect(worldColorsForContrast(true)).toBe(
      HIGH_CONTRAST_WORLD_COLORS
    );
    expect(Object.keys(HIGH_CONTRAST_WORLD_COLORS)).toEqual(
      Object.keys(DEFAULT_WORLD_COLORS)
    );
    expect(HIGH_CONTRAST_WORLD_COLORS.field).not.toBe(
      DEFAULT_WORLD_COLORS.field
    );
    expect(HIGH_CONTRAST_WORLD_COLORS.grid).not.toBe(
      DEFAULT_WORLD_COLORS.grid
    );
    expect(HIGH_CONTRAST_WORLD_COLORS.danger).not.toBe(
      DEFAULT_WORLD_COLORS.danger
    );
    for (const accent of [
      "forestryDeckAccent",
      "surfaceMineDeckAccent",
      "deepMineDeckAccent"
    ] as const) {
      expect(
        contrastRatio(
          DEFAULT_WORLD_COLORS[accent],
          DEFAULT_WORLD_COLORS.steelDark
        )
      ).toBeGreaterThanOrEqual(3);
      expect(
        contrastRatio(
          HIGH_CONTRAST_WORLD_COLORS[accent],
          HIGH_CONTRAST_WORLD_COLORS.steelDark
        )
      ).toBeGreaterThanOrEqual(3);
    }
  });
});

function contrastRatio(first: number, second: number): number {
  const firstLuminance = relativeLuminance(first);
  const secondLuminance = relativeLuminance(second);
  return (
    (Math.max(firstLuminance, secondLuminance) + 0.05) /
    (Math.min(firstLuminance, secondLuminance) + 0.05)
  );
}

function relativeLuminance(color: number): number {
  const channels = [
    (color >> 16) & 0xff,
    (color >> 8) & 0xff,
    color & 0xff
  ].map((channel) => {
    const normalized = channel / 255;
    return normalized <= 0.03928
      ? normalized / 12.92
      : ((normalized + 0.055) / 1.055) ** 2.4;
  });
  return (
    0.2126 * (channels[0] ?? 0) +
    0.7152 * (channels[1] ?? 0) +
    0.0722 * (channels[2] ?? 0)
  );
}
