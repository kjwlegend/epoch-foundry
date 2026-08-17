import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  UI_SHELL_R6_CATALOG_BLIND_VARIANT,
  UI_SHELL_R6_CATALOG_DEFINITIONS,
  UI_SHELL_R6_CATALOG_PROFILE,
  type UiShellR6CatalogCaptureRecord,
  type UiShellR6CatalogMode
} from "./ui-shell-r6-catalog-capture-config";
import type { UiShellR6CatalogGateReference } from
  "./ui-shell-r6-catalog-gate";
import type { UiShellR6CatalogImmutableBaselineEvidence } from
  "./ui-shell-r6-catalog-immutable-baseline";

export interface UiShellR6CatalogPairCheck {
  readonly id: string;
  readonly filename: string;
  readonly width: number;
  readonly height: number;
  readonly dimensionsMatch: true;
  readonly contentIdentityMatch: true;
  readonly expectedPixelIdentity: boolean;
  readonly sourcePixelsDiffer: boolean;
}

export async function verifyUiShellR6CatalogCapturePairs(
  root: string,
  captures: readonly UiShellR6CatalogCaptureRecord[]
): Promise<UiShellR6CatalogPairCheck[]> {
  const checks: UiShellR6CatalogPairCheck[] = [];
  for (const definition of UI_SHELL_R6_CATALOG_DEFINITIONS) {
    const baseline = captureFor(captures, "baseline", definition.id);
    const candidate = captureFor(captures, "candidate", definition.id);
    const baselineDimensions = await readPngDimensions(
      path.join(root, baseline.file)
    );
    const candidateDimensions = await readPngDimensions(
      path.join(root, candidate.file)
    );
    invariant(
      baselineDimensions.width === candidateDimensions.width &&
        baselineDimensions.height === candidateDimensions.height,
      `${definition.id}: paired PNG dimensions differ`
    );
    invariant(
      baselineDimensions.width ===
        definition.viewport.width * definition.deviceScaleFactor &&
        baselineDimensions.height ===
          definition.viewport.height * definition.deviceScaleFactor,
      `${definition.id}: physical PNG dimensions differ from the profile`
    );
    invariant(
      path.basename(baseline.file) === path.basename(candidate.file),
      `${definition.id}: paired filenames differ`
    );
    invariant(
      JSON.stringify(baseline.contentIds) ===
        JSON.stringify(candidate.contentIds),
      `${definition.id}: R5/R6 content identity differs`
    );
    invariant(
      baseline.level === candidate.level &&
        baseline.level === definition.level,
      `${definition.id}: R5/R6 catalog levels differ`
    );
    const expectedPixelIdentity =
      definition.id === "960x540-dpr2--categories-end";
    invariant(
      expectedPixelIdentity
        ? baseline.sha256 === candidate.sha256
        : baseline.sha256 !== candidate.sha256,
      expectedPixelIdentity
        ? `${definition.id}: no-regression end scene differs from the frozen R5 fixture`
        : `${definition.id}: R6-visible scene is pixel-identical to R5 fixture`
    );
    checks.push({
      id: definition.id,
      filename: definition.filename,
      width: baselineDimensions.width,
      height: baselineDimensions.height,
      dimensionsMatch: true,
      contentIdentityMatch: true,
      expectedPixelIdentity,
      sourcePixelsDiffer: !expectedPixelIdentity
    });
  }
  return checks;
}

export async function writeUiShellR6CatalogHashLedger(
  root: string,
  captures: readonly UiShellR6CatalogCaptureRecord[],
  manifestPath: string,
  reportPath: string
): Promise<void> {
  const extraFiles = [
    ["capture-manifest.json", manifestPath],
    ["evidence-report.md", reportPath]
  ] as const;
  const lines = [
    ...captures.map(({ sha256, file }) => `${sha256}  ${file}`),
    ...(await Promise.all(
      extraFiles.map(async ([relative, absolute]) =>
        `${sha256(await readFile(absolute))}  ${relative}`
      )
    ))
  ].sort();
  await writeFile(
    path.join(root, "hashes.sha256"),
    `${lines.join("\n")}\n`
  );
}

export function renderUiShellR6CatalogEvidenceReport(
  captures: readonly UiShellR6CatalogCaptureRecord[],
  pairChecks: readonly UiShellR6CatalogPairCheck[],
  gate: UiShellR6CatalogGateReference,
  immutableBaselineSource?: UiShellR6CatalogImmutableBaselineEvidence
): string {
  const rows = pairChecks.map((pair) => {
    const baseline = captureFor(captures, "baseline", pair.id);
    const candidate = captureFor(captures, "candidate", pair.id);
    return `| ${pair.id} | ${pair.width}×${pair.height} | ${baseline.sha256.slice(0, 12)} | ${candidate.sha256.slice(0, 12)} | ${pair.expectedPixelIdentity ? "exact no-regression identity" : "expected difference"} |`;
  });
  const captureContract = immutableBaselineSource
    ? `- The R5 baseline was not recaptured in this round. Its seven PNG files were copied byte-for-byte from the immutable source round \`${immutableBaselineSource.sourceRoundId}\` after verifying its source role, manifest SHA-256 \`${immutableBaselineSource.captureManifest.sha256}\`, hash-ledger entry, seven record paths, physical dimensions and per-file SHA-256 values.
- The R6.1 candidate alone was captured in four independent browser contexts per scene, and every scene had to produce one exact raw PNG hash. No lowest-hash selection, raster tolerance or PNG post-processing is permitted.
- Immutable source manifest: \`${immutableBaselineSource.captureManifest.path}\`.
- Immutable source ledger: \`${immutableBaselineSource.hashLedger.path}\` (SHA-256 \`${immutableBaselineSource.hashLedger.sha256}\`).`
    : `- Four independent browser contexts per source/scene must produce one exact raw PNG hash; no lowest-hash selection or raster tolerance is permitted.`;
  return `# R6 catalog semantic A/B source captures

> Status: formal anonymous A/B source capture authorized by an independent R6 PASS gate. Evaluator preference, runtime approval, human approval, and AAA certification remain false.

## Source boundary

- Comparison profile: \`${UI_SHELL_R6_CATALOG_PROFILE}\`.
- Baseline is the explicit QA-only R5 atlas-v2 fixture; it is not CSS-v0 and is not represented as the unavailable R4.2 same-scene source.
- Candidate is the explicit R6 atlas-v2 surface.
- The R5 fixture must have no R6 panel attribute, semantic-glyph CSS token, scroll shell, visible semantic glyph, or scroll cue. The R6 side must have the corresponding R6 projection.
- Both sides use the same production build, fixture, content IDs, viewport, DPR, atlas-v2 runtime and catalog navigation state. Only the documented R6 glyph/scroll projection differs. The 960×540 DPR2 end scene is an explicit exact-identity no-regression pair after the obsolete footer is removed; the other six pairs must differ.

## Gate reference

- Review: \`${gate.reviewId}\`
- Type: \`${gate.reviewType}\`
- Decision file: \`${gate.path}\`
- Decision SHA-256: \`${gate.sha256}\`

## Deterministic capture contract

${captureContract}
- Two complete capture rounds must reproduce all fourteen raw PNG hashes exactly before a blind package is created.
- Seven matched scenes: four 1440×900 category-to-group compositions, one real 1440×900 third-level entry composition, and 960×540 CSS / DPR2 category top and end states.
- The density scenes must be 1920×1080 physical pixels. The candidate top state must show a real overflow cue; the end state must derive from the same scrollport and hide it.
- Public blind variant: \`${UI_SHELL_R6_CATALOG_BLIND_VARIANT}\`. Source meanings and queries remain private to the source package.

| Composition | Pixels | R5 fixture hash | R6 candidate hash | Pixel relation |
| --- | ---: | --- | --- | --- |
${rows.join("\n")}

## Decision boundary

The \`baseline\` and \`candidate\` directories are capture-author material and must not be shown to evaluators. Only a verified anonymous package may be distributed. These captures authorize blind scoring preparation only; they do not establish preference, default runtime retention, release approval, human approval, or AAA quality.
`;
}

function captureFor(
  captures: readonly UiShellR6CatalogCaptureRecord[],
  mode: UiShellR6CatalogMode,
  id: string
): UiShellR6CatalogCaptureRecord {
  const capture = captures.find(
    (entry) => entry.mode === mode && entry.id === id
  );
  if (!capture) throw new Error(`Missing ${mode}/${id}`);
  return capture;
}

async function readPngDimensions(
  filename: string
): Promise<{ readonly width: number; readonly height: number }> {
  const bytes = await readFile(filename);
  invariant(
    bytes.subarray(1, 4).toString("ascii") === "PNG",
    `${filename} is not a PNG`
  );
  return {
    width: bytes.readUInt32BE(16),
    height: bytes.readUInt32BE(20)
  };
}

function sha256(bytes: Buffer): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
