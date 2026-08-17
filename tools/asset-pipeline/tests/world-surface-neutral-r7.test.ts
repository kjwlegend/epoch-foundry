import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import {
  caseIdAtCell,
  cornersFromCaseId,
  euclideanModulo,
  horizontalCasesAreLegal,
  verticalCasesAreLegal
} from "../world-surface-r7-corner-model";
import {
  renderNeutralR7BedMaster,
  renderNeutralR7MicrotileMaster,
  renderNeutralR7MicrotileMasterSheet
} from "../world-surface-neutral-r7-authoring";
import { NEUTRAL_R7 } from "../world-surface-neutral-r7-config";
import {
  downsampleNeutralR7FourToOne,
  splitNeutralR7LogicalFrames
} from "../world-surface-neutral-r7-images";
import { renderR7CompositeWindow } from "../world-surface-r7-mosaic";
import { encodeR7SrgbPng, inspectR7SrgbPng } from "../world-surface-r7-png";

describe("Neutral Loam R7 corner-consistent source model", () => {
  it("uses shared NW, NE, SE, SW vertex bits at negative coordinates", () => {
    expect(cornersFromCaseId(10)).toEqual({ nw: 1, ne: 0, se: 1, sw: 0 });
    for (let y = -9; y < 9; y += 1) {
      for (let x = -9; x < 9; x += 1) {
        const current = cornersFromCaseId(caseIdAtCell(0x13579bdf, x, y));
        const east = cornersFromCaseId(caseIdAtCell(0x13579bdf, x + 1, y));
        const south = cornersFromCaseId(caseIdAtCell(0x13579bdf, x, y + 1));
        expect([current.ne, current.se]).toEqual([east.nw, east.sw]);
        expect([current.sw, current.se]).toEqual([south.nw, south.ne]);
      }
    }
    expect(euclideanModulo(-1, 112)).toBe(111);
    expect(euclideanModulo(-113, 112)).toBe(111);
  });

  it("matches all 64 legal edges per axis at @4x and @1x", () => {
    const masters = Array.from({ length: 16 }, (_, id) => renderNeutralR7MicrotileMaster(id));
    const logical = masters.map(downsampleNeutralR7FourToOne);
    for (const frames of [masters, logical]) {
      let horizontal = 0;
      let vertical = 0;
      for (let first = 0; first < 16; first += 1) {
        for (let second = 0; second < 16; second += 1) {
          if (horizontalCasesAreLegal(first, second)) {
            horizontal += 1;
            expect(edge(frames[first]!, "east")).toEqual(edge(frames[second]!, "west"));
          }
          if (verticalCasesAreLegal(first, second)) {
            vertical += 1;
            expect(edge(frames[first]!, "south")).toEqual(edge(frames[second]!, "north"));
          }
        }
      }
      expect([horizontal, vertical]).toEqual([64, 64]);
    }
  });

  it("keeps each matching corner signature byte-identical", () => {
    const frames = Array.from({ length: 16 }, (_, id) =>
      downsampleNeutralR7FourToOne(renderNeutralR7MicrotileMaster(id))
    );
    const signatures = new Map<string, string>();
    for (let caseId = 0; caseId < 16; caseId += 1) {
      for (const [corner, bit] of Object.entries(cornersFromCaseId(caseId))) {
        const key = `${corner}:${bit}`;
        const hash = digest(cornerPixel(frames[caseId]!, corner));
        if (signatures.has(key)) expect(hash).toBe(signatures.get(key));
        else signatures.set(key, hash);
      }
    }
    expect(signatures.size).toBe(8);
  });

  it("renders overlapping negative windows exactly with fixed linear weight", () => {
    const bed = downsampleNeutralR7FourToOne(renderNeutralR7BedMaster());
    const frames = splitNeutralR7LogicalFrames(
      downsampleNeutralR7FourToOne(renderNeutralR7MicrotileMasterSheet())
    );
    const first = renderR7CompositeWindow(bed, frames, {
      seed: 0x4c4f414d,
      originCellX: -7,
      originCellY: -5,
      widthCells: 9,
      heightCells: 8
    }, NEUTRAL_R7.microtileWeight);
    const second = renderR7CompositeWindow(bed, frames, {
      seed: 0x4c4f414d,
      originCellX: -3,
      originCellY: -2,
      widthCells: 5,
      heightCells: 5
    }, NEUTRAL_R7.microtileWeight);
    expect(overlapMismatch(first, second, 4, 3, 5, 5)).toBe(0);
    expect(NEUTRAL_R7.microtileWeight).toBeGreaterThanOrEqual(0.35);
    expect(NEUTRAL_R7.microtileWeight).toBeLessThanOrEqual(0.55);
  });

  it("covers 16 cases for both seeds and changes their arrangements", () => {
    const maps = NEUTRAL_R7.evidenceSeeds.map((seed) => {
      const values = new Uint8Array(64 * 64);
      for (let y = 0; y < 64; y += 1) {
        for (let x = 0; x < 64; x += 1) values[y * 64 + x] = caseIdAtCell(seed, x, y);
      }
      return values;
    });
    expect(new Set(maps[0]).size).toBe(16);
    expect(new Set(maps[1]).size).toBe(16);
    expect(maps[0]).not.toEqual(maps[1]);
  });

  it("exports byte-identical opaque sRGB source bytes", () => {
    const bedA = renderNeutralR7BedMaster();
    const bedB = renderNeutralR7BedMaster();
    const sheetA = renderNeutralR7MicrotileMasterSheet();
    const sheetB = renderNeutralR7MicrotileMasterSheet();
    expect(bedA.rgb).toEqual(bedB.rgb);
    expect(sheetA.rgb).toEqual(sheetB.rgb);
    expect(encodeR7SrgbPng(bedA)).toEqual(encodeR7SrgbPng(bedB));
    expect(inspectR7SrgbPng(encodeR7SrgbPng(sheetA))).toMatchObject({
      width: 896,
      height: 896,
      bitDepth: 8,
      colorType: 2,
      colorSpace: "sRGB",
      implicitAlpha: 255
    });
  }, 20_000);

  it("keeps the frozen Forest R7 masters unchanged", async () => {
    const root = "assets/source/sprites/world/world-surface-v1/materials/qa-source/r7-candidates/forest-rootmat/masters";
    expect(digest(await readFile(`${root}/world.surface.forest-rootmat.bed.r7.master@4x.png`))).toBe(
      "479aae3c85c2825f426d8538d6ae9ea2bce5d9a668a4a83d03a915de47d46011"
    );
    expect(digest(await readFile(`${root}/world.surface.forest-rootmat.microtiles.r7.master-sheet@4x.png`))).toBe(
      "af12bd43951b983e835aa083260290ce1335f812b68c9a6a8bedc75655e5bd51"
    );
  });
});

function edge(image: { width: number; height: number; rgb: Uint8Array }, side: "north" | "east" | "south" | "west"): Uint8Array {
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

function cornerPixel(image: { width: number; height: number; rgb: Uint8Array }, corner: string): Uint8Array {
  const x = corner === "ne" || corner === "se" ? image.width - 1 : 0;
  const y = corner === "sw" || corner === "se" ? image.height - 1 : 0;
  return image.rgb.slice((y * image.width + x) * 3, (y * image.width + x) * 3 + 3);
}

function overlapMismatch(
  first: { width: number; rgb: Uint8Array },
  second: { width: number; rgb: Uint8Array },
  firstCellX: number,
  firstCellY: number,
  widthCells: number,
  heightCells: number
): number {
  const cell = 56;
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

function digest(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}
