import { WORLD_SURFACE_R7 } from "./world-surface-r7-corner-model";
import { GOLD_R12 } from "./world-surface-gold-r12-config";
import type { GoldR12StampDefinition } from "./world-surface-gold-r12-stamps";

export function createGoldR12StampManifest(stamps: readonly GoldR12StampDefinition[]) {
  return {
    schemaVersion: 1,
    candidateId: GOLD_R12.candidateId,
    sourceOnly: true,
    licenseRef: "license.internal-world-surface-v1",
    generator: "tools/asset-pipeline/world-surface-gold-r12-stamps.ts",
    count: stamps.length,
    stamps: stamps.map((stamp) => ({
      id: stamp.id,
      tier: stamp.tier,
      canvasSize: [stamp.canvasSize, stamp.canvasSize],
      anchor: stamp.anchor,
      canonicalRadius: [round3(stamp.radiusX), round3(stamp.radiusY)],
      localNormalLanguage: stamp.localNormalLanguage,
      silhouetteSha256: stamp.silhouetteSha256,
      resourceNodeGuard: stamp.resourceNodeGuard
    }))
  };
}

export function createGoldR12ExportSpec() {
  return {
    schemaVersion: 1,
    candidateId: GOLD_R12.candidateId,
    status: "isolated-source-only-authoring-candidate",
    sourceOnly: true,
    authorMechanicalPassed: false,
    sourceOnlyPass: false,
    promotionApproved: false,
    runtimeApproved: false,
    atlasApproved: false,
    humanApproved: false,
    aaaCertified: false,
    reworks: "world.surface.gold-gravel.r11-corner-family independent FAIL/REWORK",
    licenseRef: "license.internal-world-surface-v1",
    material: {
      id: GOLD_R12.materialId,
      functionalName: "golden rounded gravel",
      nonColorIdentity: [
        "world-scattered large asymmetric gravel",
        "world-scattered medium faceted gravel",
        "quiet fine infill matrix"
      ],
      forbiddenRead: ["coin scatter", "resource-node field", "56 px quilt", "road or vein"],
      colorSpace: "sRGB",
      channels: "RGB",
      alpha: "implicit-opaque-255",
      microtileWeight: GOLD_R12.microtileWeight
    },
    bedAndCases: {
      bedMaster: "masters/world.surface.gold-gravel.bed.r12.master@4x.png",
      microtileMasterSheet: "masters/world.surface.gold-gravel.microtiles.r12.master-sheet@4x.png",
      role: "low-contrast continuity and fine infill only",
      caseCount: 16,
      caseBitOrder: ["NW", "NE", "SE", "SW"]
    },
    scatter: {
      sheet: "masters/world.surface.gold-gravel.scatter-stamps.r12.sheet@1x.png",
      manifest: "scatter-stamp-manifest.json",
      minimumStampCount: 24,
      actualStampCount: GOLD_R12.scatterStampCount,
      ownerSpacingPixels: GOLD_R12.scatterOwnerSpacingPixels,
      authority: "worldSeed + integer owner coordinate + deterministic neighborhood rejection",
      variation: ["variant", "rotation", "scale", "brightness"],
      negativeCoordinates: "mathematical floor for owner cells; world-space owner draws across windows"
    },
    selection: {
      generationVersion: WORLD_SURFACE_R7.generationVersion,
      forbiddenInputs: ["Math.random", "wall clock", "camera", "viewport", "frame rate", "load order"]
    },
    repetitionGates: {
      exactBlockSizePixels: GOLD_R12.exactDuplicateBlockSizePixels,
      exactDuplicateLimit: 0,
      constellationPatchSizesPixels: GOLD_R12.constellationPatchSizesPixels,
      constellationSimilarityLimitExclusive: GOLD_R12.constellationSimilarityLimitExclusive
    },
    frozenBoundaries: {
      goldR11BytesAndHashesChanged: false,
      runtimeOrDefaultAssetsChanged: false,
      caseHashChanged: false
    }
  };
}

export function createGoldR12ProcessingReport(
  imageHashes: Readonly<Record<string, string>>,
  reproducibility: Record<string, unknown>
) {
  return {
    schemaVersion: 1,
    candidateId: GOLD_R12.candidateId,
    createdAt: "2026-08-02",
    sourceOnly: true,
    sourceOnlyPass: false,
    promotionApproved: false,
    runtimeApproved: false,
    atlasApproved: false,
    humanApproved: false,
    aaaCertified: false,
    generator: "tools/asset-pipeline/build-world-surface-gold-r12.ts",
    licenseRef: "license.internal-world-surface-v1",
    authoring: [
      "new analytic low-contrast periodic bed and corner-consistent continuity cases",
      "28 new analytic asymmetric rounded/faceted scatter stamps",
      "stable world owner hash with order-independent local rejection distance",
      "world owner derives stamp variant, rotation, scale, and brightness",
      "scatter owner outside the viewport may draw through the window boundary"
    ],
    prohibitedOperationsConfirmedAbsent: [
      "Math.random", "external pixels", "R11 raster reuse", "viewport reseeding",
      "runtime import", "atlas write", "Sim/content/save mutation"
    ],
    imageHashes,
    reproducibility
  };
}

export function createGoldR12Readme(): string {
  return `# Gold Gravel R12 seeded scatter candidate

Status: **isolated source-only authoring candidate; independent visual-first review required**.

R12 keeps the bed and sixteen cases quiet. Twenty-eight original analytic gravel stamps provide
the medium/large identity through deterministic world-seed ownership and neighborhood rejection.
Window origin, traversal order, camera, frame rate, and wall time do not choose stones.

Review the six native color/grayscale windows first, then scatter-only and microtile-only. The
automatic duplicate and constellation gates are alarms, not visual approval.

## Reproduce

~~~bash
npm run asset:world-surface:gold-r12
npx vitest run tools/asset-pipeline/tests/world-surface-gold-r12.test.ts
~~~

This directory is not atlas input, Runtime content, human approval, or AAA evidence.
`;
}

export function createGoldR12Provenance(): string {
  return `# Gold Gravel R12 provenance

- Candidate: ${GOLD_R12.candidateId}
- Creation date: 2026-08-02
- Operator: OpenAI Codex inside the Fluxloom repository
- License: assets/licenses/internal/world-surface-v1.md
- External pixels, source plates, screenshots, or texture inputs: none
- R11 raster or byte reuse: none; R11 remains frozen independent-failure evidence

All visible output is reconstructed from deterministic analytic fields and stamp geometry in the
R12 tooling. Stable stamp IDs and silhouette hashes are recorded in \`scatter-stamp-manifest.json\`.
`;
}

export function createGoldR12AuthorQa(input: {
  readonly passed: boolean;
  readonly rawMaximum: number;
  readonly exactDuplicates: number;
  readonly constellationMaximum: number;
}): string {
  return `# Gold Gravel R12 author QA

Decision: **${input.passed ? "AUTHOR MECHANICAL GATES PASSED; INDEPENDENT SOURCE-ONLY DECISION PENDING" : "AUTHOR SOURCE QA FAIL"}**  
Independent visual-first: **required and not performed by this author**  
Source-only PASS / promotion / atlas / runtime / human / AAA: **false / false / false / false / false / false**

## Mechanical result

- Maximum absolute raw decoded grayscale Pearson: \`${input.rawMaximum.toFixed(6)}\` (strictly less than ${GOLD_R12.correlationLimitExclusive}).
- Exact separated 56x56 RGB block duplicates: \`${input.exactDuplicates}\` (required zero).
- Non-adjacent 40-72px constellation maximum: \`${input.constellationMaximum.toFixed(6)}\` (strictly less than ${GOLD_R12.constellationSimilarityLimitExclusive}).
- Exact legal edges, negative overlap, six-window cases, PNG validation, reproducibility, license,
  and complete hash ledger remain mandatory.

## Author boundary

The author records mechanical evidence only. A reviewer who did not make the stamps or compositor
must decide whether native color and grayscale read as golden gravel without a 56px quilt,
repeated constellation, road, coin field, or resource-node false positive.
`;
}

function round3(value: number): number {
  return Number(value.toFixed(3));
}
