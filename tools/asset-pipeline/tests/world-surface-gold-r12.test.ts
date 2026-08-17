import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { PNG } from "pngjs";
import { describe, expect, it } from "vitest";
import {
  WORLD_SURFACE_R7,
  horizontalCasesAreLegal,
  type R7RgbImage,
  verticalCasesAreLegal
} from "../world-surface-r7-corner-model";
import {
  renderGoldR12BedMaster,
  renderGoldR12MicrotileMaster,
  renderGoldR12MicrotileMasterSheet
} from "../world-surface-gold-r12-authoring";
import { GOLD_R12_CANDIDATE_ROOT } from "../world-surface-gold-r12-build";
import { GOLD_R12 } from "../world-surface-gold-r12-config";
import {
  GOLD_R12_FROZEN_CASE_MAP_SHA256,
  GOLD_R12_FROZEN_PNG_SHA256,
  assertGoldR12FrozenCaseMaps,
  assertGoldR12FrozenImageHashes
} from "../world-surface-gold-r12-hash-oracle";
import {
  measureGoldR12ConstellationSimilarity,
  measureGoldR12ExactBlockDuplicates
} from "../world-surface-gold-r12-repetition";
import { GOLD_R12_WINDOWS } from "../world-surface-gold-r12-report";
import {
  collectGoldR12ScatterCandidates,
  renderGoldR12CompositeWindow
} from "../world-surface-gold-r12-scatter";
import { createGoldR12StampDefinitions } from "../world-surface-gold-r12-stamps";
import {
  downsampleNeutralR7FourToOne,
  splitNeutralR7LogicalFrames
} from "../world-surface-neutral-r7-images";
import { compareAndRenderR7Overlap } from "../world-surface-r7-evidence";
import { verifyR7HashManifests } from "../world-surface-r7-output-files";
import { assertR7OutputLeaseFree } from "../world-surface-r7-output-lease";
import { encodeR7SrgbPng, inspectR7SrgbPng } from "../world-surface-r7-png";
import { measureR7CaseFrequency, measureR7EdgeCompatibility } from "../world-surface-r7-qa";

describe("Gold Gravel R12 seeded scatter source-only candidate", () => {
  it("owns 28 original analytic stamps under the concrete internal license", async () => {
    const license = await readFile("assets/licenses/internal/world-surface-v1.md", "utf8");
    expect(license).toContain("license.internal-world-surface-v1");
    expect(license).toContain("External pixels, vectors, meshes, screenshots, or texture samples: none");
    const stamps = createGoldR12StampDefinitions();
    expect(stamps).toHaveLength(28);
    expect(new Set(stamps.map((stamp) => stamp.id)).size).toBe(28);
    expect(new Set(stamps.map((stamp) => stamp.silhouetteSha256)).size).toBe(28);
    expect(stamps.filter((stamp) => stamp.tier === "large")).toHaveLength(10);
    expect(stamps.every((stamp) => stamp.resourceNodeGuard.includes("no coin"))).toBe(true);
  });

  it("keeps deterministic world ownership independent of negative window origin", () => {
    const first = collectGoldR12ScatterCandidates(0x474f4c44, -2400, -1700, 800, 1300);
    const repeated = collectGoldR12ScatterCandidates(0x474f4c44, -2400, -1700, 800, 1300);
    const otherSeed = collectGoldR12ScatterCandidates(0x52494654, -2400, -1700, 800, 1300);
    expect(first).toEqual(repeated);
    expect(first).not.toEqual(otherSeed);
    expect(first.some((entry) => entry.ownerX < 0 && entry.ownerY < 0)).toBe(true);
    expect(first.every((entry) => Number.isFinite(entry.rotation) && entry.scale > 0)).toBe(true);
  });

  it("preserves the frozen 16-case authority and exact legal H/V/corner edges", () => {
    expect(WORLD_SURFACE_R7.generationVersion).toBe(7);
    expect(GOLD_R12.microtileWeight).toBeGreaterThanOrEqual(0.35);
    expect(GOLD_R12.microtileWeight).toBeLessThanOrEqual(0.55);
    const masters = Array.from({ length: 16 }, (_, id) => renderGoldR12MicrotileMaster(id));
    const logical = masters.map(downsampleNeutralR7FourToOne);
    const result = measureR7EdgeCompatibility(masters, logical);
    for (const scale of [result.master4x, result.logical1x]) {
      expect(scale).toMatchObject({
        horizontalLegalPairs: 64,
        verticalLegalPairs: 64,
        horizontalMismatchPixels: 0,
        verticalMismatchPixels: 0,
        cornerMismatchPixels: 0,
        cornerBitSignatureCollisions: [],
        passed: true
      });
    }
    expect(countLegal(horizontalCasesAreLegal)).toBe(64);
    expect(countLegal(verticalCasesAreLegal)).toBe(64);
    const frequency = measureR7CaseFrequency(GOLD_R12_WINDOWS);
    expect(() => assertGoldR12FrozenCaseMaps(frequency)).not.toThrow();
    expect(GOLD_R12_FROZEN_CASE_MAP_SHA256).toHaveLength(6);
  });

  it("renders exact negative-coordinate overlap and explicit opaque sRGB", () => {
    const bed = downsampleNeutralR7FourToOne(renderGoldR12BedMaster());
    const frames = splitNeutralR7LogicalFrames(
      downsampleNeutralR7FourToOne(renderGoldR12MicrotileMasterSheet())
    );
    const stamps = createGoldR12StampDefinitions();
    const firstWindow = {
      seed: 0x474f4c44, originCellX: -13, originCellY: -17, widthCells: 8, heightCells: 8
    };
    const secondWindow = {
      seed: 0x474f4c44, originCellX: -9, originCellY: -13, widthCells: 8, heightCells: 8
    };
    const first = renderGoldR12CompositeWindow(bed, frames, firstWindow, stamps);
    const second = renderGoldR12CompositeWindow(bed, frames, secondWindow, stamps);
    expect(compareAndRenderR7Overlap(first, second, firstWindow, secondWindow).mismatchPixels).toBe(0);
    expect(inspectR7SrgbPng(encodeR7SrgbPng(first))).toMatchObject({
      bitDepth: 8, colorType: 2, colorSpace: "sRGB", implicitAlpha: 255
    });
  }, 20_000);

  it("locks exact 56px duplicate zero and the predeclared constellation threshold", () => {
    expect(GOLD_R12.exactDuplicateBlockSizePixels).toBe(56);
    expect(GOLD_R12.constellationPatchSizesPixels).toEqual([40, 56, 72]);
    expect(GOLD_R12.constellationSimilarityLimitExclusive).toBe(0.94);
    const duplicate = solid(56, 56, 117);
    const negative = measureGoldR12ExactBlockDuplicates([
      { id: "a", image: duplicate }, { id: "b", image: duplicate }
    ]);
    expect(negative.exactDuplicateCount).toBe(1);
    expect(negative.passed).toBe(false);
    const distinct = measureGoldR12ExactBlockDuplicates([
      { id: "a", image: solid(56, 56, 117) },
      { id: "b", image: solid(56, 56, 118) }
    ]);
    expect(distinct).toMatchObject({ exactDuplicateCount: 0, passed: true });
    const diagnostic = measureGoldR12ConstellationSimilarity([
      { id: "small", image: gradientFixture(448, 448, 1) },
      { id: "different", image: gradientFixture(448, 448, 7) }
    ]);
    expect(diagnostic.similarityLimitExclusive).toBe(0.94);
  });

  it("freezes all 21 PNGs and the complete fail-closed ledger", async () => {
    await assertR7OutputLeaseFree(GOLD_R12_CANDIDATE_ROOT);
    expect(Object.keys(GOLD_R12_FROZEN_PNG_SHA256)).toHaveLength(21);
    const actual = Object.fromEntries(await Promise.all(
      Object.keys(GOLD_R12_FROZEN_PNG_SHA256).map(async (relative) => [
        relative, digest(await readFile(path.join(GOLD_R12_CANDIDATE_ROOT, relative)))
      ] as const)
    ));
    expect(() => assertGoldR12FrozenImageHashes(actual)).not.toThrow();
    const ledger = await verifyR7HashManifests(GOLD_R12_CANDIDATE_ROOT);
    expect(ledger).toMatchObject({ contentFileCount: 30, ledgerFileCount: 31 });
  });

  it("passes mechanical gates while every later approval remains false", async () => {
    const metrics = JSON.parse(
      await readFile(path.join(GOLD_R12_CANDIDATE_ROOT, "metrics-report.json"), "utf8")
    ) as any;
    expect(metrics.automatedPassed).toBe(true);
    expect(Object.values(metrics.automatedGates)).not.toContain(false);
    expect(metrics.rawPearsonGate.maximumAbsoluteRawCorrelation).toBeLessThan(0.24);
    expect(metrics.repetitionGates.duplicateBlocks).toMatchObject({
      blockCount: 24_576, exactDuplicateCount: 0, passed: true
    });
    expect(metrics.repetitionGates.constellation.maximumSimilarity).toBeLessThan(0.94);
    expect(metrics.overlapReports.every((entry: any) => entry.mismatchPixels === 0)).toBe(true);
    expect(metrics).toMatchObject({
      sourceOnly: true,
      authorMechanicalPassed: true,
      sourceOnlyPass: false,
      promotionApproved: false,
      runtimeApproved: false,
      atlasApproved: false,
      humanApproved: false,
      aaaCertified: false,
      independentVisualFirst: { performed: false, decision: "not-performed" }
    });
    const contactBytes = await readFile(path.join(
      GOLD_R12_CANDIDATE_ROOT,
      "qa/world.surface.gold-gravel.six-window.color-grayscale-contact@1x.png"
    ));
    const contact = PNG.sync.read(contactBytes, { checkCRC: true });
    expect([contact.width, contact.height, contactBytes[24], contactBytes[25]])
      .toEqual([1792, 1344, 8, 2]);
  });

  it("contains no random or Runtime integration path", async () => {
    const toolFiles = (await readdir("tools/asset-pipeline"))
      .filter((name) => name.includes("gold-r12") && name.endsWith(".ts"));
    const source = (await Promise.all(toolFiles.map((name) =>
      readFile(path.join("tools/asset-pipeline", name), "utf8")
    ))).join("\n");
    expect(source).not.toContain("Math.random(");
    const runtimeFiles = await listFiles("apps/web/src");
    const runtime = (await Promise.all(runtimeFiles.map((name) => readFile(name, "utf8")))).join("\n");
    expect(runtime).not.toContain("gold-gravel-r12");
  });
});

function countLegal(predicate: (first: number, second: number) => boolean): number {
  let count = 0;
  for (let first = 0; first < 16; first += 1) {
    for (let second = 0; second < 16; second += 1) if (predicate(first, second)) count += 1;
  }
  return count;
}

function digest(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function solid(width: number, height: number, value: number): R7RgbImage {
  return { width, height, rgb: new Uint8Array(width * height * 3).fill(value) };
}

function gradientFixture(width: number, height: number, salt: number): R7RgbImage {
  const image = solid(width, height, 0);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const value = (x * (3 + salt) + y * (5 + salt) + ((x ^ y) & 31)) & 255;
      const offset = (y * width + x) * 3;
      image.rgb[offset] = value;
      image.rgb[offset + 1] = (value + salt * 7) & 255;
      image.rgb[offset + 2] = (value + salt * 13) & 255;
    }
  }
  return image;
}

async function listFiles(root: string): Promise<string[]> {
  const entries = await readdir(root, { withFileTypes: true });
  const nested = await Promise.all(entries.map((entry) => {
    const absolute = path.join(root, entry.name);
    return entry.isDirectory() ? listFiles(absolute) : [absolute];
  }));
  return nested.flat().filter((name) => /\.(ts|tsx|css)$/.test(name));
}
