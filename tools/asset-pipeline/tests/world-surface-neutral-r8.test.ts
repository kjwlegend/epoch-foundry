import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  WORLD_SURFACE_R7,
  horizontalCasesAreLegal,
  verticalCasesAreLegal
} from "../world-surface-r7-corner-model";
import {
  renderNeutralR8BedMaster,
  renderNeutralR8MicrotileMaster,
  renderNeutralR8MicrotileMasterSheet
} from "../world-surface-neutral-r8-authoring";
import { NEUTRAL_R8_CANDIDATE_ROOT } from "../world-surface-neutral-r8-build";
import { NEUTRAL_R8 } from "../world-surface-neutral-r8-config";
import {
  NEUTRAL_R8_FROZEN_PNG_SHA256,
  assertNeutralR8FrozenCaseMaps,
  assertNeutralR8FrozenImageHashes
} from "../world-surface-neutral-r8-hash-oracle";
import {
  downsampleNeutralR7FourToOne,
  splitNeutralR7LogicalFrames
} from "../world-surface-neutral-r7-images";
import { verifyR7HashManifests } from "../world-surface-r7-output-files";
import { assertR7OutputLeaseFree } from "../world-surface-r7-output-lease";
import { encodeR7SrgbPng, inspectR7SrgbPng } from "../world-surface-r7-png";
import { measureR7CaseFrequency, measureR7EdgeCompatibility } from "../world-surface-r7-qa";
import { NEUTRAL_R8_WINDOWS } from "../world-surface-neutral-r8-report";

const r7Base = path.resolve(
  "assets/source/sprites/world/world-surface-v1/materials/qa-source/r7-candidates"
);

describe("Neutral Loam R8 isolated source authoring", () => {
  it("keeps the R7 case authority and uses a lower fixed linear weight", () => {
    expect(WORLD_SURFACE_R7.generationVersion).toBe(7);
    expect(NEUTRAL_R8.microtileWeight).toBe(0.38);
    expect(NEUTRAL_R8.microtileWeight).toBeLessThan(0.43);
    expect(NEUTRAL_R8.microtileWeight).toBeGreaterThanOrEqual(0.35);
    expect(NEUTRAL_R8.microtileWeight).toBeLessThanOrEqual(0.55);
    expect(() =>
      assertNeutralR8FrozenCaseMaps(measureR7CaseFrequency(NEUTRAL_R8_WINDOWS))
    ).not.toThrow();
  });

  it("matches all 64 legal H/V pairs and corners at @4x and @1x", () => {
    const masters = Array.from({ length: 16 }, (_, id) => renderNeutralR8MicrotileMaster(id));
    const logical = masters.map(downsampleNeutralR7FourToOne);
    const result = measureR7EdgeCompatibility(masters, logical);
    for (const scale of [result.master4x, result.logical1x]) {
      expect(scale.horizontalLegalPairs).toBe(64);
      expect(scale.verticalLegalPairs).toBe(64);
      expect(scale.horizontalMismatchPixels).toBe(0);
      expect(scale.verticalMismatchPixels).toBe(0);
      expect(scale.cornerMismatchPixels).toBe(0);
      expect(scale.cornerBitSignatureCollisions).toEqual([]);
      expect(scale.passed).toBe(true);
    }
    expect(countLegal(horizontalCasesAreLegal)).toBe(64);
    expect(countLegal(verticalCasesAreLegal)).toBe(64);
  });

  it("authors byte-identical masters and opaque RGB sRGB PNG", () => {
    const firstBed = renderNeutralR8BedMaster();
    const secondBed = renderNeutralR8BedMaster();
    const firstSheet = renderNeutralR8MicrotileMasterSheet();
    const secondSheet = renderNeutralR8MicrotileMasterSheet();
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
  }, 20_000);

  it("locks the independent R8 PNG oracle and complete candidate ledger", async () => {
    await assertR7OutputLeaseFree(NEUTRAL_R8_CANDIDATE_ROOT);
    const actual = Object.fromEntries(
      await Promise.all(
        Object.keys(NEUTRAL_R8_FROZEN_PNG_SHA256).map(async (relative) => [
          relative,
          digest(await readFile(path.join(NEUTRAL_R8_CANDIDATE_ROOT, relative)))
        ] as const)
      )
    );
    expect(() => assertNeutralR8FrozenImageHashes(actual)).not.toThrow();
    const ledger = await verifyR7HashManifests(NEUTRAL_R8_CANDIDATE_ROOT);
    expect(ledger.contentFileCount).toBe(24);
    expect(ledger.ledgerFileCount).toBe(25);
  });

  it("records all mandatory metrics with no promotion claim", async () => {
    const metrics = JSON.parse(
      await readFile(path.join(NEUTRAL_R8_CANDIDATE_ROOT, "metrics-report.json"), "utf8")
    ) as Record<string, any>;
    expect(metrics.automatedPassed).toBe(true);
    expect(Object.values(metrics.automatedGates)).not.toContain(false);
    expect(metrics.periodicityAlarm.maximumAbsoluteCorrelation).toBeLessThan(0.24);
    expect(metrics.caseFrequency).toHaveLength(6);
    expect(metrics.caseFrequency.every((entry: any) => entry.distinctCases === 16)).toBe(true);
    expect(metrics.overlapReports.every((entry: any) => entry.mismatchPixels === 0)).toBe(true);
    expect(metrics.identityStructure.interiorShareOfMeasuredGradientEnergy).toBeGreaterThan(0.5);
    expect(metrics.visualGate.independentDecision).toBe("not-performed");
    expect(metrics).toMatchObject({
      sourceOnly: true,
      promotionApproved: false,
      runtimeApproved: false,
      aaaCertified: false
    });
  });

  it("keeps both frozen R7 complete file maps unchanged", async () => {
    const expected = {
      "forest-rootmat": "a92c3aefb219b9f75c658fcf0f1f903f4a62c5f3cea797be4e9ff56d6363e22d",
      "neutral-loam": "7c268c49f2c59e6cb48be1137afca93452f6da86930307b5452a3ebf27ff6927"
    } as const;
    for (const [candidate, hash] of Object.entries(expected)) {
      const root = path.join(r7Base, candidate);
      await assertR7OutputLeaseFree(root);
      await expect(verifyR7HashManifests(root)).resolves.toBeDefined();
      expect(digest(await readFile(path.join(root, "hashes.json")))).toBe(hash);
    }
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
