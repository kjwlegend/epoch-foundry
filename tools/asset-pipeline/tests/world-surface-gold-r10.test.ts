import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { PNG } from "pngjs";
import { describe, expect, it } from "vitest";
import {
  WORLD_SURFACE_R7,
  horizontalCasesAreLegal,
  verticalCasesAreLegal
} from "../world-surface-r7-corner-model";
import {
  renderGoldR10BedMaster,
  renderGoldR10MicrotileMaster,
  renderGoldR10MicrotileMasterSheet
} from "../world-surface-gold-r10-authoring";
import { GOLD_R10_CANDIDATE_ROOT } from "../world-surface-gold-r10-build";
import { GOLD_R10, GOLD_R10_INPUTS } from "../world-surface-gold-r10-config";
import {
  GOLD_R10_FROZEN_CASE_MAP_SHA256,
  GOLD_R10_FROZEN_PNG_SHA256,
  assertGoldR10FrozenCaseMaps,
  assertGoldR10FrozenImageHashes
} from "../world-surface-gold-r10-hash-oracle";
import {
  GOLD_R10_INPUT_ROOT,
  loadGoldR10SourceAnalysis
} from "../world-surface-gold-r10-source-inputs";
import {
  downsampleNeutralR7FourToOne,
  splitNeutralR7LogicalFrames
} from "../world-surface-neutral-r7-images";
import { verifyR7HashManifests } from "../world-surface-r7-output-files";
import { assertR7OutputLeaseFree } from "../world-surface-r7-output-lease";
import { encodeR7SrgbPng, inspectR7SrgbPng } from "../world-surface-r7-png";
import { measureR7CaseFrequency, measureR7EdgeCompatibility } from "../world-surface-r7-qa";
import { GOLD_R10_WINDOWS } from "../world-surface-gold-r10-report";

const neutralMetricsPath = path.resolve(
  "assets/source/sprites/world/world-surface-v1/materials/qa-source/r9-candidates/neutral-loam-r9/metrics-report.json"
);

describe("Gold Gravel R10 source-only reconstruction", () => {
  it("verifies three immutable RGB authoring inputs and scalar-only extraction", async () => {
    const analysis = await loadGoldR10SourceAnalysis();
    expect(analysis.descriptors).toHaveLength(3);
    expect(analysis.extractionContract).toMatchObject({
      rasterReuse: "none",
      coordinateMapping: "none",
      samplingStridePixels: 3
    });
    const manifest = JSON.parse(
      await readFile(path.join(GOLD_R10_INPUT_ROOT, "source-manifest.json"), "utf8")
    ) as { runtimeImportAllowed: boolean; directAtlasUseAllowed: boolean; files: unknown[] };
    expect(manifest).toMatchObject({
      runtimeImportAllowed: false,
      directAtlasUseAllowed: false
    });
    expect(manifest.files).toHaveLength(3);
    for (const input of GOLD_R10_INPUTS) {
      const bytes = await readFile(path.join(GOLD_R10_INPUT_ROOT, input.relative));
      expect(digest(bytes)).toBe(input.sha256);
      expect(bytes[24]).toBe(8);
      expect(bytes[25]).toBe(2);
      const decoded = PNG.sync.read(bytes, { checkCRC: true });
      expect([decoded.width, decoded.height]).toEqual([1254, 1254]);
    }
  }, 20_000);

  it("preserves case authority and exact legal edges at master and logical scale", async () => {
    const analysis = await loadGoldR10SourceAnalysis();
    expect(WORLD_SURFACE_R7.generationVersion).toBe(7);
    expect(GOLD_R10.microtileWeight).toBeGreaterThanOrEqual(0.35);
    expect(GOLD_R10.microtileWeight).toBeLessThanOrEqual(0.55);
    const frequency = measureR7CaseFrequency(GOLD_R10_WINDOWS);
    expect(() => assertGoldR10FrozenCaseMaps(frequency)).not.toThrow();
    expect(GOLD_R10_FROZEN_CASE_MAP_SHA256).toHaveLength(6);
    const masters = Array.from({ length: 16 }, (_, id) =>
      renderGoldR10MicrotileMaster(id, analysis)
    );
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
  }, 30_000);

  it("authors deterministic masters and explicit opaque sRGB PNG", async () => {
    const analysis = await loadGoldR10SourceAnalysis();
    const firstBed = renderGoldR10BedMaster(analysis);
    const secondBed = renderGoldR10BedMaster(analysis);
    const firstSheet = renderGoldR10MicrotileMasterSheet(analysis);
    const secondSheet = renderGoldR10MicrotileMasterSheet(analysis);
    expect(firstBed.rgb).toEqual(secondBed.rgb);
    expect(firstSheet.rgb).toEqual(secondSheet.rgb);
    expect(encodeR7SrgbPng(firstSheet)).toEqual(encodeR7SrgbPng(secondSheet));
    expect(inspectR7SrgbPng(encodeR7SrgbPng(firstSheet))).toMatchObject({
      width: 896,
      height: 896,
      bitDepth: 8,
      colorType: 2,
      colorSpace: "sRGB",
      implicitAlpha: 255
    });
    expect(splitNeutralR7LogicalFrames(downsampleNeutralR7FourToOne(firstSheet))).toHaveLength(16);
  }, 40_000);

  it("locks all twenty PNGs, fails closed on drift, and verifies the complete ledger", async () => {
    await assertR7OutputLeaseFree(GOLD_R10_CANDIDATE_ROOT);
    expect(Object.keys(GOLD_R10_FROZEN_PNG_SHA256)).toHaveLength(20);
    const actual = Object.fromEntries(
      await Promise.all(
        Object.keys(GOLD_R10_FROZEN_PNG_SHA256).map(async (relative) => [
          relative,
          digest(await readFile(path.join(GOLD_R10_CANDIDATE_ROOT, relative)))
        ] as const)
      )
    );
    expect(() => assertGoldR10FrozenImageHashes(actual)).not.toThrow();
    const first = Object.keys(GOLD_R10_FROZEN_PNG_SHA256)[0]!;
    expect(() => assertGoldR10FrozenImageHashes({ ...actual, [first]: "0".repeat(64) }))
      .toThrow(/oracle drift/);
    const ledger = await verifyR7HashManifests(GOLD_R10_CANDIDATE_ROOT);
    expect(ledger.contentFileCount).toBe(27);
    expect(ledger.ledgerFileCount).toBe(28);
  });

  it("records six full-pixel raw gates and keeps every promotion authority false", async () => {
    const metrics = JSON.parse(
      await readFile(path.join(GOLD_R10_CANDIDATE_ROOT, "metrics-report.json"), "utf8")
    ) as any;
    expect(metrics.automatedPassed).toBe(true);
    expect(Object.values(metrics.automatedGates)).not.toContain(false);
    expect(metrics.rawPearsonGate.windows).toHaveLength(6);
    expect(metrics.rawPearsonGate.maximumAbsoluteRawCorrelation).toBeLessThan(0.24);
    expect(metrics.rawPearsonGate.maximumAbsoluteTransformedCorrelation).toBeLessThan(0.24);
    expect(metrics.rawPearsonGate.bedSubtractionPerformed).toBe(false);
    expect(metrics.edgeDistanceEnergy.passed).toBe(true);
    expect(metrics.mosaicSeams.every((entry: any) => entry.passed)).toBe(true);
    expect(metrics.overlapReports.every((entry: any) => entry.mismatchPixels === 0)).toBe(true);
    for (const window of metrics.rawPearsonGate.windows) {
      expect(window.rawDecoded8BitGrayscale.sampleStepPixels).toBe(1);
      expect(window.rawDecoded8BitGrayscale.origin).toEqual([0, 0]);
      expect(Object.values(window.rawDecoded8BitGrayscale.values).every(
        (entry: any) => entry.sampleCount > 12_000_000 && Math.abs(entry.correlation) < 0.24
      )).toBe(true);
    }
    expect(metrics).toMatchObject({
      sourceOnly: true,
      promotionApproved: false,
      runtimeApproved: false,
      atlasApproved: false,
      aaaCertified: false,
      visualGate: { independentDecision: "not-performed" }
    });
  });

  it("provides native six-window evidence and stronger grayscale structure than Neutral R9", async () => {
    const contactBytes = await readFile(path.join(
      GOLD_R10_CANDIDATE_ROOT,
      "qa/world.surface.gold-gravel.six-window.color-grayscale-contact@1x.png"
    ));
    expect(contactBytes[24]).toBe(8);
    expect(contactBytes[25]).toBe(2);
    const contact = PNG.sync.read(contactBytes, { checkCRC: true });
    expect([contact.width, contact.height]).toEqual([1792, 1344]);
    const gold = JSON.parse(
      await readFile(path.join(GOLD_R10_CANDIDATE_ROOT, "metrics-report.json"), "utf8")
    ) as any;
    const neutral = JSON.parse(await readFile(neutralMetricsPath, "utf8")) as any;
    const goldSpan = gold.identity.luminance.p95 - gold.identity.luminance.p05;
    const neutralSpan = neutral.identity.luminance.p95 - neutral.identity.luminance.p05;
    expect(goldSpan).toBeGreaterThan(neutralSpan * 1.5);
    expect(gold.identity.sampledGradientMean)
      .toBeGreaterThan(neutral.identity.sampledGradientMean * 1.5);
  });
});

function countLegal(predicate: (first: number, second: number) => boolean): number {
  let count = 0;
  for (let first = 0; first < 16; first += 1) {
    for (let second = 0; second < 16; second += 1) {
      if (predicate(first, second)) count += 1;
    }
  }
  return count;
}

function digest(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}
