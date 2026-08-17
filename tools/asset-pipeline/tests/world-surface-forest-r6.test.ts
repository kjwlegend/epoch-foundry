import { describe, expect, it } from "vitest";
import {
  FOREST_R6_SETTINGS,
  buildForestR6GmicArguments,
  removeBroadDensityEnvelope
} from "../world-surface-forest-r6-authoring";
import {
  measureForestR6LandmarkRisk,
  renderForestR6DensityDiagnostic
} from "../world-surface-forest-r6-qa";
import { tileBImageFromRgb } from "../world-surface-tile-a-revision-qa";

describe("Forest Rootmat R6 source-only authoring", () => {
  it("locks the one-master-pixel same-material resynthesis and seamless operations", () => {
    const argumentsValue = buildForestR6GmicArguments({
      sourceR5Path: "/input/r5.png",
      synthesizedPath: "/output/r6.png"
    });
    expect(FOREST_R6_SETTINGS.gmicMatchPatch).toEqual([
      896, 896, 2, 1, 1, 1
    ]);
    expect(FOREST_R6_SETTINGS.maximumRetainedPatchLogicalPixels).toBe(0.25);
    expect(argumentsValue).toEqual([
      "/input/r5.png",
      "-srand",
      "620131",
      "-syntexturize_matchpatch",
      "896,896,2,1,1,1",
      "-periodize",
      "-crop",
      "0,0,895,895",
      "-frame_seamless",
      "16,7,8,0",
      "-periodize_poisson",
      "-output",
      "/output/r6.png"
    ]);
  });

  it("removes broad density drift deterministically while retaining fine variation", () => {
    const size = 224;
    const input = syntheticBroadAndFineRgb(size);
    const first = removeBroadDensityEnvelope(input, size, size);
    const second = removeBroadDensityEnvelope(input, size, size);
    expect(first).toEqual(second);
    expect(sineAmplitude(first, size, 0)).toBeLessThan(
      sineAmplitude(input, size, 0)
    );
    expect(new Set(first).size).toBeGreaterThan(8);
  });

  it("fails a named full-width density envelope but accepts uniform material", () => {
    const uniform = solidImage(64, 24);
    const macroBand = solidImage(64, 24);
    for (let y = 16; y < 48; y += 1) {
      for (let x = 0; x < 64; x += 1) {
        const offset = (y * 64 + x) * 4;
        macroBand.rgba[offset] = 68;
        macroBand.rgba[offset + 1] = 68;
        macroBand.rgba[offset + 2] = 68;
      }
    }
    expect(measureForestR6LandmarkRisk(uniform).passed).toBe(true);
    expect(measureForestR6LandmarkRisk(macroBand).passed).toBe(false);
  });

  it("renders density evidence on a fixed neutral scale", () => {
    const diagnostic = renderForestR6DensityDiagnostic(solidImage(32, 24));
    expect(new Set(diagnostic)).toEqual(new Set([128]));
  });
});

function syntheticBroadAndFineRgb(size: number): Uint8Array {
  const rgb = new Uint8Array(size * size * 3);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const broad = Math.sin((x / size) * Math.PI * 2) * 16;
      const fine = (x + y) % 2 === 0 ? 5 : -5;
      const offset = (y * size + x) * 3;
      rgb[offset] = Math.round(40 + broad + fine);
      rgb[offset + 1] = Math.round(32 + broad * 0.8 + fine);
      rgb[offset + 2] = Math.round(24 + broad * 0.6 + fine);
    }
  }
  return rgb;
}

function solidImage(size: number, value: number) {
  const rgb = new Uint8Array(size * size * 3).fill(value);
  return tileBImageFromRgb(size, size, rgb);
}

function sineAmplitude(
  rgb: Uint8Array,
  size: number,
  channel: number
): number {
  let projected = 0;
  let basisEnergy = 0;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const basis = Math.sin((x / size) * Math.PI * 2);
      projected += (rgb[(y * size + x) * 3 + channel] ?? 0) * basis;
      basisEnergy += basis * basis;
    }
  }
  return Math.abs(projected / basisEnergy);
}
