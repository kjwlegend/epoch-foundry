import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { PNG } from "pngjs";
import { describe, expect, it } from "vitest";
import {
  WORLD_SURFACE_R7,
  horizontalCasesAreLegal,
  verticalCasesAreLegal
} from "../world-surface-r7-corner-model";
import {
  renderNeutralR9BedMaster,
  renderNeutralR9MicrotileMaster,
  renderNeutralR9MicrotileMasterSheet
} from "../world-surface-neutral-r9-authoring";
import { NEUTRAL_R9_CANDIDATE_ROOT } from "../world-surface-neutral-r9-build";
import { NEUTRAL_R9, NEUTRAL_R9_INPUTS } from "../world-surface-neutral-r9-config";
import { measureNeutralR9DecodedCorrelations } from "../world-surface-neutral-r9-correlation";
import {
  NEUTRAL_R9_FROZEN_PNG_SHA256,
  assertNeutralR9FrozenCaseMaps,
  assertNeutralR9FrozenImageHashes
} from "../world-surface-neutral-r9-hash-oracle";
import {
  downsampleNeutralR7FourToOne,
  splitNeutralR7LogicalFrames
} from "../world-surface-neutral-r7-images";
import { verifyR7HashManifests } from "../world-surface-r7-output-files";
import { assertR7OutputLeaseFree } from "../world-surface-r7-output-lease";
import { encodeR7SrgbPng, inspectR7SrgbPng } from "../world-surface-r7-png";
import { measureR7CaseFrequency, measureR7EdgeCompatibility } from "../world-surface-r7-qa";
import { NEUTRAL_R9_WINDOWS } from "../world-surface-neutral-r9-report";
import {
  NEUTRAL_R9_INPUT_ROOT,
  loadNeutralR9SourceAnalysis
} from "../world-surface-neutral-r9-source-inputs";

const frozenRoots = path.resolve(
  "assets/source/sprites/world/world-surface-v1/materials/qa-source"
);

describe("Neutral Loam R9 generated-input reconstruction", () => {
  it("verifies all three immutable RGB authoring inputs and scalar-only extraction", async () => {
    const analysis = await loadNeutralR9SourceAnalysis();
    expect(analysis.descriptors).toHaveLength(3);
    expect(analysis.extractionContract).toMatchObject({
      rasterReuse: "none",
      coordinateMapping: "none",
      samplingStridePixels: 3
    });
    for (const input of NEUTRAL_R9_INPUTS) {
      const bytes = await readFile(path.join(NEUTRAL_R9_INPUT_ROOT, input.relative));
      expect(digest(bytes)).toBe(input.sha256);
      expect(bytes[24]).toBe(8);
      expect(bytes[25]).toBe(2);
      const decoded = PNG.sync.read(bytes, { checkCRC: true });
      expect([decoded.width, decoded.height]).toEqual([1254, 1254]);
    }
  }, 20_000);

  it("preserves R7 case authority and exact legal edges at both scales", async () => {
    const analysis = await loadNeutralR9SourceAnalysis();
    expect(WORLD_SURFACE_R7.generationVersion).toBe(7);
    expect(NEUTRAL_R9.microtileWeight).toBeGreaterThanOrEqual(0.35);
    expect(NEUTRAL_R9.microtileWeight).toBeLessThanOrEqual(0.55);
    expect(() => assertNeutralR9FrozenCaseMaps(measureR7CaseFrequency(NEUTRAL_R9_WINDOWS))).not.toThrow();
    const masters = Array.from({ length: 16 }, (_, id) => renderNeutralR9MicrotileMaster(id, analysis));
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
  }, 20_000);

  it("authors deterministic masters and explicit opaque sRGB PNG", async () => {
    const analysis = await loadNeutralR9SourceAnalysis();
    const firstBed = renderNeutralR9BedMaster(analysis);
    const secondBed = renderNeutralR9BedMaster(analysis);
    const firstSheet = renderNeutralR9MicrotileMasterSheet(analysis);
    const secondSheet = renderNeutralR9MicrotileMasterSheet(analysis);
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
  }, 30_000);

  it("locks all nineteen PNGs with an independent R9 oracle and complete ledger", async () => {
    await assertR7OutputLeaseFree(NEUTRAL_R9_CANDIDATE_ROOT);
    expect(Object.keys(NEUTRAL_R9_FROZEN_PNG_SHA256)).toHaveLength(19);
    const actual = Object.fromEntries(
      await Promise.all(
        Object.keys(NEUTRAL_R9_FROZEN_PNG_SHA256).map(async (relative) => [
          relative,
          digest(await readFile(path.join(NEUTRAL_R9_CANDIDATE_ROOT, relative)))
        ] as const)
      )
    );
    expect(() => assertNeutralR9FrozenImageHashes(actual)).not.toThrow();
    const ledger = await verifyR7HashManifests(NEUTRAL_R9_CANDIDATE_ROOT);
    expect(ledger.contentFileCount).toBe(26);
    expect(ledger.ledgerFileCount).toBe(27);
  });

  it("records full-pixel raw decoded Pearson values for all six composites", async () => {
    const metrics = JSON.parse(
      await readFile(path.join(NEUTRAL_R9_CANDIDATE_ROOT, "metrics-report.json"), "utf8")
    ) as any;
    expect(metrics.automatedPassed).toBe(true);
    expect(Object.values(metrics.automatedGates)).not.toContain(false);
    expect(metrics.rawPearsonGate.windows).toHaveLength(6);
    expect(metrics.rawPearsonGate.maximumAbsoluteRawCorrelation).toBeLessThan(0.24);
    expect(metrics.rawPearsonGate.maximumAbsoluteTransformedCorrelation).toBeLessThan(0.24);
    expect(metrics.rawPearsonGate.bedSubtractionPerformed).toBe(false);
    for (const window of metrics.rawPearsonGate.windows) {
      expect(window.rawDecoded8BitGrayscale.sampleStepPixels).toBe(1);
      expect(window.rawDecoded8BitGrayscale.origin).toEqual([0, 0]);
      expect(Object.keys(window.rawDecoded8BitGrayscale.values)).toEqual([
        "x56", "y56", "x112", "y112", "x224", "y224"
      ]);
      expect(Object.values(window.rawDecoded8BitGrayscale.values).every(
        (entry: any) => entry.sampleCount > 12_000_000 && Math.abs(entry.correlation) < 0.24
      )).toBe(true);
    }
    const primaryPath = path.join(
      NEUTRAL_R9_CANDIDATE_ROOT,
      "qa/mosaics/seed-4c4f414d--origin-x0-y0--64x64-composite@1x.png"
    );
    const decoded = PNG.sync.read(await readFile(primaryPath), { checkCRC: true });
    const rgb = new Uint8Array(decoded.width * decoded.height * 3);
    for (let index = 0; index < decoded.width * decoded.height; index += 1) {
      rgb[index * 3] = decoded.data[index * 4] ?? 0;
      rgb[index * 3 + 1] = decoded.data[index * 4 + 1] ?? 0;
      rgb[index * 3 + 2] = decoded.data[index * 4 + 2] ?? 0;
    }
    const independentlyDecoded = measureNeutralR9DecodedCorrelations(
      "seed-4c4f414d--origin-x0-y0",
      { width: decoded.width, height: decoded.height, rgb }
    );
    expect(independentlyDecoded.rawDecoded8BitGrayscale.values).toEqual(
      metrics.rawPearsonGate.windows[0].rawDecoded8BitGrayscale.values
    );
    expect(metrics).toMatchObject({
      sourceOnly: true,
      promotionApproved: false,
      runtimeApproved: false,
      aaaCertified: false,
      visualGate: { independentDecision: "not-performed" }
    });
  }, 60_000);

  it("keeps frozen R7 and R8 trees verified and leaves no transaction residue", async () => {
    const expected = {
      "r7-candidates/forest-rootmat": "a92c3aefb219b9f75c658fcf0f1f903f4a62c5f3cea797be4e9ff56d6363e22d",
      "r7-candidates/neutral-loam": "7c268c49f2c59e6cb48be1137afca93452f6da86930307b5452a3ebf27ff6927",
      "r8-candidates/neutral-loam-r8": "c298ae4b863861072b59c47151809f89edad76033314144de74b0f553f798ddb"
    } as const;
    for (const [candidate, expectedLedgerHash] of Object.entries(expected)) {
      const root = path.join(frozenRoots, candidate);
      await assertR7OutputLeaseFree(root);
      await expect(verifyR7HashManifests(root)).resolves.toBeDefined();
      expect(digest(await readFile(path.join(root, "hashes.json")))).toBe(expectedLedgerHash);
    }
    await assertR7OutputLeaseFree(NEUTRAL_R9_CANDIDATE_ROOT);
    const siblings = await readdir(path.dirname(NEUTRAL_R9_CANDIDATE_ROOT));
    const basename = path.basename(NEUTRAL_R9_CANDIDATE_ROOT);
    expect(siblings.filter((entry) =>
      entry.startsWith(`${basename}.staging-`) ||
      entry.startsWith(`${basename}.backup-`) ||
      entry === `${basename}.install-lock`
    )).toEqual([]);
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
