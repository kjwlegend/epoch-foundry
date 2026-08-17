import { describe, expect, it } from "vitest";
import {
  WORLD_SURFACE_MASK_CASE_COUNT,
  WORLD_SURFACE_MASK_MASTER_SIZE,
  WORLD_SURFACE_MASK_PREVIEW_SIZES,
  WORLD_SURFACE_MASK_VARIANTS,
  type WorldSurfaceMaskFrame,
  renderWorldSurfaceMaskFrame,
  worldSurfaceMaskPixelHash
} from "../world-surface-transition-mask-model";
import { encodeLinearGrayscalePng } from "../world-surface-transition-mask-png";
import {
  buildWorldSurfaceMaskEdgeReport,
  worldSurfaceMaskEdgePixels,
  worldSurfaceMaskTopologySignature
} from "../world-surface-transition-mask-qa";

const EXPECTED_MASTER_PIXEL_SHA256 =
  "cfa462998e4179eaa51be0a8f37a621c5c97bbb59fee761f43b349bf151d6108";

describe("world-surface transition masks", () => {
  it("covers all 16 cases and four variants with the fixed clockwise corner order", () => {
    const frames = renderAllMasterFrames();
    expect(frames).toHaveLength(64);
    expect(new Set(frames.map(({ id }) => id)).size).toBe(64);
    expect(new Set(frames.map(({ caseId }) => caseId))).toEqual(
      new Set(Array.from({ length: WORLD_SURFACE_MASK_CASE_COUNT }, (_, index) => index))
    );
    expect(new Set(frames.map(({ variant }) => variant))).toEqual(
      new Set(WORLD_SURFACE_MASK_VARIANTS)
    );

    for (const frame of frames) {
      const last = frame.size - 1;
      expect(pixelAt(frame, 0, 0)).toBe(frame.corners.northWest * 255);
      expect(pixelAt(frame, last, 0)).toBe(frame.corners.northEast * 255);
      expect(pixelAt(frame, last, last)).toBe(frame.corners.southEast * 255);
      expect(pixelAt(frame, 0, last)).toBe(frame.corners.southWest * 255);
    }
  });

  it("keeps case 00 constant zero and case 15 constant 255", () => {
    for (const size of [
      ...WORLD_SURFACE_MASK_PREVIEW_SIZES,
      WORLD_SURFACE_MASK_MASTER_SIZE
    ]) {
      for (const variant of WORLD_SURFACE_MASK_VARIANTS) {
        expect(
          new Set(renderWorldSurfaceMaskFrame(0, variant, size).pixels)
        ).toEqual(new Set([0]));
        expect(
          new Set(renderWorldSurfaceMaskFrame(15, variant, size).pixels)
        ).toEqual(new Set([255]));
      }
    }
  });

  it("keeps every compatible horizontal and vertical shared edge byte-exact", () => {
    const report = buildWorldSurfaceMaskEdgeReport([
      ...WORLD_SURFACE_MASK_PREVIEW_SIZES,
      WORLD_SURFACE_MASK_MASTER_SIZE
    ]);
    expect(report.horizontalComparisons).toBe(3072);
    expect(report.verticalComparisons).toBe(3072);
    expect(report.mismatchPixels).toBe(0);
    expect(report.maximumAbsoluteDelta).toBe(0);
    expect(report.exact).toBe(true);
  });

  it("allows variants to change interior erosion but never an outer edge", () => {
    for (let caseId = 0; caseId < WORLD_SURFACE_MASK_CASE_COUNT; caseId += 1) {
      const frames = WORLD_SURFACE_MASK_VARIANTS.map((variant) =>
        renderWorldSurfaceMaskFrame(caseId, variant, 56)
      );
      for (const edge of ["north", "east", "south", "west"] as const) {
        const reference = worldSurfaceMaskEdgePixels(requiredFrame(frames, 0), edge);
        for (const frame of frames.slice(1)) {
          expect(worldSurfaceMaskEdgePixels(frame, edge)).toEqual(reference);
        }
      }
      if (caseId !== 0 && caseId !== 15) {
        expect(new Set(frames.map(({ pixels }) => Buffer.from(pixels).toString("base64"))).size)
          .toBeGreaterThan(1);
      }
    }
  });

  it("keeps the first inner pixel ring variant-invariant as a raster tangent guard", () => {
    for (const size of [
      ...WORLD_SURFACE_MASK_PREVIEW_SIZES,
      WORLD_SURFACE_MASK_MASTER_SIZE
    ]) {
      for (let caseId = 0; caseId < WORLD_SURFACE_MASK_CASE_COUNT; caseId += 1) {
        const frames = WORLD_SURFACE_MASK_VARIANTS.map((variant) =>
          renderWorldSurfaceMaskFrame(caseId, variant, size)
        );
        for (let index = 0; index < size; index += 1) {
          for (const [x, y] of [
            [1, index],
            [size - 2, index],
            [index, 1],
            [index, size - 2]
          ] as const) {
            const values = frames.map((frame) => pixelAt(frame, x, y));
            expect(new Set(values).size).toBe(1);
          }
        }
      }
    }
  });

  it("fixes case 05 and 10 saddles to foreground-connected topology", () => {
    for (const caseId of [5, 10]) {
      for (const variant of WORLD_SURFACE_MASK_VARIANTS) {
        expect(
          worldSurfaceMaskTopologySignature(
            renderWorldSurfaceMaskFrame(caseId, variant, 224)
          )
        ).toEqual({
          foregroundComponents: 1,
          backgroundComponents: 2
        });
      }
    }
  });

  it("preserves the binary component signature across all four variants", () => {
    for (let caseId = 0; caseId < WORLD_SURFACE_MASK_CASE_COUNT; caseId += 1) {
      const signatures = WORLD_SURFACE_MASK_VARIANTS.map((variant) =>
        worldSurfaceMaskTopologySignature(
          renderWorldSurfaceMaskFrame(caseId, variant, 224)
        )
      );
      expect(
        new Set(signatures.map((signature) => JSON.stringify(signature))).size
      ).toBe(1);
    }
  });

  it("has a locked deterministic master-pixel hash", () => {
    expect(worldSurfaceMaskPixelHash(renderAllMasterFrames())).toBe(
      EXPECTED_MASTER_PIXEL_SHA256
    );
    expect(worldSurfaceMaskPixelHash(renderAllMasterFrames())).toBe(
      EXPECTED_MASTER_PIXEL_SHA256
    );
  });

  it("writes linear grayscale PNGs without gamma or sRGB metadata chunks", () => {
    const frame = renderWorldSurfaceMaskFrame(5, "a", 56);
    const png = encodeLinearGrayscalePng(56, 56, frame.pixels);
    const ascii = png.toString("latin1");
    expect(ascii).toContain("IHDR");
    expect(ascii).toContain("IDAT");
    expect(ascii).toContain("IEND");
    expect(ascii).not.toContain("gAMA");
    expect(ascii).not.toContain("sRGB");
    expect(png[24]).toBe(8);
    expect(png[25]).toBe(0);
  });
});

function renderAllMasterFrames(): WorldSurfaceMaskFrame[] {
  const frames: WorldSurfaceMaskFrame[] = [];
  for (let caseId = 0; caseId < WORLD_SURFACE_MASK_CASE_COUNT; caseId += 1) {
    for (const variant of WORLD_SURFACE_MASK_VARIANTS) {
      frames.push(
        renderWorldSurfaceMaskFrame(
          caseId,
          variant,
          WORLD_SURFACE_MASK_MASTER_SIZE
        )
      );
    }
  }
  return frames;
}

function pixelAt(
  frame: WorldSurfaceMaskFrame,
  x: number,
  y: number
): number {
  return frame.pixels[y * frame.size + x] ?? -1;
}

function requiredFrame(
  frames: readonly WorldSurfaceMaskFrame[],
  index: number
): WorldSurfaceMaskFrame {
  const frame = frames[index];
  if (!frame) throw new Error(`Missing test frame at index ${index}`);
  return frame;
}
