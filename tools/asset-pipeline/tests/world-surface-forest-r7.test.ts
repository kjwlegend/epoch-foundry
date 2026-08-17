import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  WORLD_SURFACE_R7,
  caseIdAtCell,
  cornersFromCaseId,
  euclideanModulo,
  horizontalCasesAreLegal,
  verticalCasesAreLegal
} from "../world-surface-r7-corner-model";
import {
  downsampleR7FourToOne,
  renderForestR7BedMaster,
  renderForestR7MicrotileMaster,
  renderForestR7MicrotileMasterSheet,
  splitForestR7LogicalFrames
} from "../world-surface-forest-r7-authoring";
import { renderR7CompositeWindow } from "../world-surface-r7-mosaic";
import {
  encodeR7SrgbPng,
  inspectR7SrgbPng
} from "../world-surface-r7-png";

describe("Forest Rootmat R7 corner-consistent source model", () => {
  it("uses NW, NE, SE, SW bit order and shared seeded world vertices", () => {
    expect(cornersFromCaseId(10)).toEqual({ nw: 1, ne: 0, se: 1, sw: 0 });
    const seed = 0x13579bdf;
    for (let y = -8; y < 8; y += 1) {
      for (let x = -8; x < 8; x += 1) {
        const current = cornersFromCaseId(caseIdAtCell(seed, x, y));
        const east = cornersFromCaseId(caseIdAtCell(seed, x + 1, y));
        const south = cornersFromCaseId(caseIdAtCell(seed, x, y + 1));
        expect(current.ne).toBe(east.nw);
        expect(current.se).toBe(east.sw);
        expect(current.sw).toBe(south.nw);
        expect(current.se).toBe(south.ne);
      }
    }
  });

  it("matches every legal horizontal and vertical case edge at @4x and @1x", () => {
    const masters = Array.from({ length: 16 }, (_, caseId) =>
      renderForestR7MicrotileMaster(caseId)
    );
    const logical = masters.map(downsampleR7FourToOne);
    for (const frames of [masters, logical]) {
      let horizontalPairs = 0;
      let verticalPairs = 0;
      for (let first = 0; first < 16; first += 1) {
        for (let second = 0; second < 16; second += 1) {
          if (horizontalCasesAreLegal(first, second)) {
            horizontalPairs += 1;
            expect(edge(frames[first]!, "east")).toEqual(edge(frames[second]!, "west"));
          }
          if (verticalCasesAreLegal(first, second)) {
            verticalPairs += 1;
            expect(edge(frames[first]!, "south")).toEqual(edge(frames[second]!, "north"));
          }
        }
      }
      expect(horizontalPairs).toBe(64);
      expect(verticalPairs).toBe(64);
    }
  });

  it("keeps every case corner byte-identical for the matching vertex bit", () => {
    const frames = Array.from({ length: 16 }, (_, caseId) =>
      downsampleR7FourToOne(renderForestR7MicrotileMaster(caseId))
    );
    const signatures = new Map<string, string>();
    for (let caseId = 0; caseId < 16; caseId += 1) {
      const corners = cornersFromCaseId(caseId);
      for (const [name, bit] of Object.entries(corners)) {
        const key = `${name}:${bit}`;
        const pixelHash = createHash("sha256")
          .update(cornerPixel(frames[caseId]!, name))
          .digest("hex");
        const existing = signatures.get(key);
        if (existing) expect(pixelHash).toBe(existing);
        else signatures.set(key, pixelHash);
      }
    }
    expect(signatures.size).toBe(8);
  });

  it("uses Euclidean sampling and renders overlapping negative windows exactly", () => {
    expect(euclideanModulo(-1, 112)).toBe(111);
    expect(euclideanModulo(-113, 112)).toBe(111);
    const bed = downsampleR7FourToOne(renderForestR7BedMaster());
    const tiles = splitForestR7LogicalFrames(
      downsampleR7FourToOne(renderForestR7MicrotileMasterSheet())
    );
    const seed = 0x2468ace0;
    const first = renderR7CompositeWindow(bed, tiles, {
      seed,
      originCellX: -5,
      originCellY: -4,
      widthCells: 8,
      heightCells: 7
    });
    const second = renderR7CompositeWindow(bed, tiles, {
      seed,
      originCellX: -2,
      originCellY: -1,
      widthCells: 6,
      heightCells: 5
    });
    expect(overlapMismatch(first, second, 3, 3, 5, 4)).toBe(0);
  });

  it("covers all cases and changes the arrangement for another seed", () => {
    const first = new Uint8Array(64 * 64);
    const second = new Uint8Array(64 * 64);
    for (let y = 0; y < 64; y += 1) {
      for (let x = 0; x < 64; x += 1) {
        first[y * 64 + x] = caseIdAtCell(0x4f524553, x, y);
        second[y * 64 + x] = caseIdAtCell(0x524f4f54, x, y);
      }
    }
    expect(new Set(first).size).toBe(16);
    expect(new Set(second).size).toBe(16);
    expect(first).not.toEqual(second);
  });

  it("is byte-identical for identical source and mosaic inputs", () => {
    const firstBed = renderForestR7BedMaster();
    const secondBed = renderForestR7BedMaster();
    const firstSheet = renderForestR7MicrotileMasterSheet();
    const secondSheet = renderForestR7MicrotileMasterSheet();
    expect(firstBed.rgb).toEqual(secondBed.rgb);
    expect(firstSheet.rgb).toEqual(secondSheet.rgb);
    const logicalBed = downsampleR7FourToOne(firstBed);
    const tiles = splitForestR7LogicalFrames(downsampleR7FourToOne(firstSheet));
    const window = {
      seed: 0x0f0e0d0c,
      originCellX: 100_000,
      originCellY: -100_000,
      widthCells: 4,
      heightCells: 4
    };
    expect(renderR7CompositeWindow(logicalBed, tiles, window).rgb).toEqual(
      renderR7CompositeWindow(logicalBed, tiles, window).rgb
    );
    expect(WORLD_SURFACE_R7.microtileWeight).toBeGreaterThanOrEqual(0.35);
    expect(WORLD_SURFACE_R7.microtileWeight).toBeLessThanOrEqual(0.55);
  });

  it("encodes deterministic 8-bit opaque RGB masters with explicit sRGB", () => {
    const master = renderForestR7BedMaster();
    const first = encodeR7SrgbPng(master);
    const second = encodeR7SrgbPng(master);
    expect(first).toEqual(second);
    expect(inspectR7SrgbPng(first)).toEqual({
      width: 448,
      height: 448,
      bitDepth: 8,
      colorType: 2,
      colorSpace: "sRGB",
      implicitAlpha: 255
    });
  });
});

function edge(
  image: { width: number; height: number; rgb: Uint8Array },
  side: "north" | "east" | "south" | "west"
): Uint8Array {
  const length = side === "north" || side === "south" ? image.width : image.height;
  const result = new Uint8Array(length * 3);
  for (let index = 0; index < length; index += 1) {
    const x = side === "west" ? 0 : side === "east" ? image.width - 1 : index;
    const y = side === "north" ? 0 : side === "south" ? image.height - 1 : index;
    const offset = (y * image.width + x) * 3;
    result.set(image.rgb.subarray(offset, offset + 3), index * 3);
  }
  return result;
}

function cornerPixel(
  image: { width: number; height: number; rgb: Uint8Array },
  corner: string
): Uint8Array {
  const x = corner === "ne" || corner === "se" ? image.width - 1 : 0;
  const y = corner === "sw" || corner === "se" ? image.height - 1 : 0;
  const offset = (y * image.width + x) * 3;
  return image.rgb.slice(offset, offset + 3);
}

function overlapMismatch(
  first: { width: number; rgb: Uint8Array },
  second: { width: number; rgb: Uint8Array },
  firstCellX: number,
  firstCellY: number,
  widthCells: number,
  heightCells: number
): number {
  const cell = WORLD_SURFACE_R7.logicalCellSize;
  let mismatch = 0;
  for (let y = 0; y < heightCells * cell; y += 1) {
    for (let x = 0; x < widthCells * cell; x += 1) {
      const firstOffset = ((firstCellY * cell + y) * first.width + firstCellX * cell + x) * 3;
      const secondOffset = (y * second.width + x) * 3;
      for (let channel = 0; channel < 3; channel += 1) {
        if (first.rgb[firstOffset + channel] !== second.rgb[secondOffset + channel]) mismatch += 1;
      }
    }
  }
  return mismatch;
}
