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
  renderGoldR11BedMaster,
  renderGoldR11MicrotileMaster,
  renderGoldR11MicrotileMasterSheet
} from "../world-surface-gold-r11-authoring";
import { GOLD_R11_CANDIDATE_ROOT } from "../world-surface-gold-r11-build";
import { GOLD_R11 } from "../world-surface-gold-r11-config";
import {
  GOLD_R11_FROZEN_CASE_MAP_SHA256,
  GOLD_R11_FROZEN_PNG_SHA256,
  assertGoldR11FrozenCaseMaps,
  assertGoldR11FrozenImageHashes
} from "../world-surface-gold-r11-hash-oracle";
import { GOLD_R11_WINDOWS } from "../world-surface-gold-r11-report";
import {
  GOLD_R10_INPUTS
} from "../world-surface-gold-r10-config";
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

const r10MetricsPath = path.resolve(
  "assets/source/sprites/world/world-surface-v1/materials/qa-source/r10-candidates/gold-gravel-r10/metrics-report.json"
);

describe("Gold Gravel R11 source-only identity rework", () => {
  it("reuses only the three frozen R10 inputs and scalar descriptors", async () => {
    const analysis = await loadGoldR10SourceAnalysis();
    expect(analysis.descriptors).toHaveLength(3);
    expect(analysis.extractionContract).toMatchObject({
      rasterReuse: "none",
      coordinateMapping: "none",
      samplingStridePixels: 3
    });
    for (const input of GOLD_R10_INPUTS) {
      const bytes = await readFile(path.join(GOLD_R10_INPUT_ROOT, input.relative));
      expect(digest(bytes)).toBe(input.sha256);
      const decoded = PNG.sync.read(bytes, { checkCRC: true });
      expect([decoded.width, decoded.height, bytes[24], bytes[25]])
        .toEqual([1254, 1254, 8, 2]);
    }
  }, 20_000);

  it("preserves R7 case authority and exact legal edges", async () => {
    const analysis = await loadGoldR10SourceAnalysis();
    expect(WORLD_SURFACE_R7.generationVersion).toBe(7);
    expect(GOLD_R11.microtileWeight).toBeGreaterThanOrEqual(0.35);
    expect(GOLD_R11.microtileWeight).toBeLessThanOrEqual(0.55);
    const frequency = measureR7CaseFrequency(GOLD_R11_WINDOWS);
    expect(() => assertGoldR11FrozenCaseMaps(frequency)).not.toThrow();
    expect(GOLD_R11_FROZEN_CASE_MAP_SHA256).toHaveLength(6);
    const masters = Array.from({ length: 16 }, (_, id) =>
      renderGoldR11MicrotileMaster(id, analysis)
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
    const firstBed = renderGoldR11BedMaster(analysis);
    const secondBed = renderGoldR11BedMaster(analysis);
    const firstSheet = renderGoldR11MicrotileMasterSheet(analysis);
    const secondSheet = renderGoldR11MicrotileMasterSheet(analysis);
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

  it("locks all twenty PNGs and verifies the complete fail-closed ledger", async () => {
    await assertR7OutputLeaseFree(GOLD_R11_CANDIDATE_ROOT);
    expect(Object.keys(GOLD_R11_FROZEN_PNG_SHA256)).toHaveLength(20);
    const actual = Object.fromEntries(
      await Promise.all(
        Object.keys(GOLD_R11_FROZEN_PNG_SHA256).map(async (relative) => [
          relative,
          digest(await readFile(path.join(GOLD_R11_CANDIDATE_ROOT, relative)))
        ] as const)
      )
    );
    expect(() => assertGoldR11FrozenImageHashes(actual)).not.toThrow();
    const first = Object.keys(GOLD_R11_FROZEN_PNG_SHA256)[0]!;
    expect(() => assertGoldR11FrozenImageHashes({ ...actual, [first]: "0".repeat(64) }))
      .toThrow(/oracle drift/);
    const ledger = await verifyR7HashManifests(GOLD_R11_CANDIDATE_ROOT);
    expect(ledger.contentFileCount).toBe(27);
    expect(ledger.ledgerFileCount).toBe(28);
  });

  it("passes all mechanical gates while retaining every approval boundary", async () => {
    const metrics = JSON.parse(
      await readFile(path.join(GOLD_R11_CANDIDATE_ROOT, "metrics-report.json"), "utf8")
    ) as any;
    expect(metrics.automatedPassed).toBe(true);
    expect(Object.values(metrics.automatedGates)).not.toContain(false);
    expect(metrics.rawPearsonGate.windows).toHaveLength(6);
    expect(metrics.rawPearsonGate.maximumAbsoluteRawCorrelation).toBeLessThan(0.24);
    expect(metrics.edgeDistanceEnergy.passed).toBe(true);
    expect(metrics.overlapReports.every((entry: any) => entry.mismatchPixels === 0)).toBe(true);
    expect(metrics.authoringIdentityContract.sharedWorldLightDirection).toBe(false);
    expect(metrics).toMatchObject({
      sourceOnly: true,
      promotionApproved: false,
      runtimeApproved: false,
      atlasApproved: false,
      humanApproved: false,
      aaaCertified: false,
      visualGate: { independentDecision: "not-performed" }
    });
  });

  it("ships native color/grayscale evidence with stronger structure than failed R10", async () => {
    const contactBytes = await readFile(path.join(
      GOLD_R11_CANDIDATE_ROOT,
      "qa/world.surface.gold-gravel.six-window.color-grayscale-contact@1x.png"
    ));
    const contact = PNG.sync.read(contactBytes, { checkCRC: true });
    expect([contact.width, contact.height, contactBytes[24], contactBytes[25]])
      .toEqual([1792, 1344, 8, 2]);
    const r11 = JSON.parse(
      await readFile(path.join(GOLD_R11_CANDIDATE_ROOT, "metrics-report.json"), "utf8")
    ) as any;
    const r10 = JSON.parse(await readFile(r10MetricsPath, "utf8")) as any;
    const r11Span = r11.identity.luminance.p95 - r11.identity.luminance.p05;
    const r10Span = r10.identity.luminance.p95 - r10.identity.luminance.p05;
    expect(r11Span).toBeGreaterThan(r10Span * 1.5);
    expect(r11.identity.sampledGradientMean)
      .toBeGreaterThan(r10.identity.sampledGradientMean * 1.5);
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
