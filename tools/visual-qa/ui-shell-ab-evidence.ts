import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  UI_SHELL_AB_DEFINITIONS,
  UI_SHELL_AB_FIXTURE_ID,
  type UiShellAbCaptureRecord,
  type UiShellAbMode
} from "./ui-shell-ab-capture-config";
import type { UiShellAbEvidenceContext } from "./ui-shell-ab-gate";
import { UI_SHELL_AB_DETERMINISM_POLICY } from
  "./ui-shell-ab-determinism-policy";
import {
  UI_SHELL_CAPTURE_POLICY,
  type UiShellCapturePolicy
} from "./ui-shell-runtime-capture-config";

export interface UiShellAbPairCheck {
  readonly id: string;
  readonly filename: string;
  readonly width: number;
  readonly height: number;
  readonly dimensionsMatch: true;
}

export async function verifyUiShellAbCapturePairs(
  root: string,
  captures: readonly UiShellAbCaptureRecord[]
): Promise<UiShellAbPairCheck[]> {
  const checks: UiShellAbPairCheck[] = [];
  for (const definition of UI_SHELL_AB_DEFINITIONS) {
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
      `${definition.id}: paired dimensions differ`
    );
    invariant(
      path.basename(baseline.file) === path.basename(candidate.file),
      `${definition.id}: paired filenames differ`
    );
    checks.push({
      id: definition.id,
      filename: definition.filename,
      width: baselineDimensions.width,
      height: baselineDimensions.height,
      dimensionsMatch: true
    });
  }
  return checks;
}

export async function writeUiShellAbHashLedger(
  root: string,
  captures: readonly UiShellAbCaptureRecord[],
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
        `${createHash("sha256")
          .update(await readFile(absolute))
          .digest("hex")}  ${relative}`
      )
    ))
  ].sort();
  await writeFile(
    path.join(root, "hashes.sha256"),
    `${lines.join("\n")}\n`
  );
}

export function renderUiShellAbEvidenceReport(
  captures: readonly UiShellAbCaptureRecord[],
  pairChecks: readonly UiShellAbPairCheck[],
  evidence: UiShellAbEvidenceContext,
  policy: UiShellCapturePolicy = UI_SHELL_CAPTURE_POLICY
): string {
  const rows = pairChecks.map((pair) => {
    const baseline = captureFor(captures, "baseline", pair.id);
    const candidate = captureFor(captures, "candidate", pair.id);
    return `| ${pair.id} | ${pair.width}×${pair.height} | ${baseline.sha256.slice(0, 12)} | ${candidate.sha256.slice(0, 12)} |`;
  });
  const status =
    evidence.kind === "formal-pass"
      ? `> Status: formal anonymous A/B source capture authorized by an independent PASS gate. No evaluator preference has been collected; runtime approval and AAA certification remain false.

## Gate reference

- Review: \`${evidence.gateReference?.reviewId ?? "missing"}\`
- Decision: \`${evidence.gateReference?.decision ?? "missing"}\`
- Decision file: \`${evidence.gateReference?.path ?? "missing"}\`
- Decision SHA-256: \`${evidence.gateReference?.sha256 ?? "missing"}\``
      : `> Status: diagnostic pre-fix evidence only. The independent runtime gate failed, so this package is not eligible for blind testing. No anonymous evaluator package or preference result has been created; runtime approval and AAA certification remain false.

## Blocking runtime findings

${evidence.blockingFindings.map((finding) => `- ${finding}`).join("\n")}`;
  const boundary =
    evidence.kind === "formal-pass"
      ? "The baseline/candidate labels in this internal source directory must not be shown to evaluators. Only the anonymous package may be distributed. This capture authorizes blind scoring preparation but does not contain a preference conclusion and does not establish runtime retention, release approval, or AAA quality."
      : "The baseline/candidate labels in this internal source directory must not be shown to evaluators. Do not run `create-blind-round.ts` against this pre-fix package. After both runtime blockers are fixed and the runtime gate passes, capture a new round ID before creating evaluator templates. These captures do not contain a preference conclusion and do not establish runtime retention, release approval, or AAA quality.";
  return `# Fullscreen UI shell A/B source captures

${status}

## Capture contract

- One production build and one deterministic \`${UI_SHELL_AB_FIXTURE_ID}\` fixture.
- Candidate route is explicitly locked to \`${policy.variant}\` with a ${policy.loomBeamHeight}px loom beam contract.
- Matching 1440×900 and 1920×1080 pause, catalog, and settings compositions.
- Baseline requires no atlas state, request, or surface; candidate requires the ready atlas state and real composed surfaces.
- Fixed Chinese locale, sRGB color profile, software page compositing with SwiftShader WebGL, deterministic font/Skia raster flags, dark scheme, reduced motion, DPR 1, neutral focus/pointer state, capture-only transition suppression and shared pause-glyph crisp edges, font readiness, and double-animation-frame settling.
- Every source pair has the same filename and exact PNG dimensions.
- Every context requires identical PNG hashes across two settled frames. Four independent contexts are sampled per composition; when Skia exposes more than one byte-level raster for visually identical shared controls, the lexicographically lowest observed SHA-256 is selected without modifying pixels.
- Two complete rounds require raw SHA-256 equality for every image except \`${UI_SHELL_AB_DETERMINISM_POLICY.exceptions[0].mode}/${UI_SHELL_AB_DETERMINISM_POLICY.exceptions[0].filename}\`. A preflight repeat exposed exactly ${UI_SHELL_AB_DETERMINISM_POLICY.exceptions[0].observedDiagnosticDiffPixels} shared-boundary pixels at a maximum ${UI_SHELL_AB_DETERMINISM_POLICY.exceptions[0].observedDiagnosticMaxChannelDelta}-LSB channel delta. The formal guard permits no more than ${UI_SHELL_AB_DETERMINISM_POLICY.exceptions[0].maxDiffPixels} pixels and ${UI_SHELL_AB_DETERMINISM_POLICY.exceptions[0].maxChannelDelta} channel levels, entirely inside x=${UI_SHELL_AB_DETERMINISM_POLICY.exceptions[0].allowedBounds.minX}..${UI_SHELL_AB_DETERMINISM_POLICY.exceptions[0].allowedBounds.maxX}, y=${UI_SHELL_AB_DETERMINISM_POLICY.exceptions[0].allowedBounds.minY}..${UI_SHELL_AB_DETERMINISM_POLICY.exceptions[0].allowedBounds.maxY}. This is an exact one-file exception for Chromium/Skia edge rasterization, not a generic visual tolerance. Candidate atlas and map pixels remain raw-SHA exact.

| Composition | Pixels | Baseline hash | Candidate hash |
| --- | ---: | --- | --- |
${rows.join("\n")}

## Decision boundary

${boundary}
`;
}

function captureFor(
  captures: readonly UiShellAbCaptureRecord[],
  mode: UiShellAbMode,
  id: string
): UiShellAbCaptureRecord {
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

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
