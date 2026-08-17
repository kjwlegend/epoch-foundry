import { UI_SHELL_R71_AB_DEFINITIONS } from
  "./ui-shell-r71-ab-capture-config";
import {
  type UiShellR71AbValidatedCapture
} from "./ui-shell-r71-ab-contract";
import { validateUiShellR71AbCaptureRecord } from
  "./ui-shell-r71-ab-record-validation";

export function validateUiShellR71AbCaptures(
  manifest: Record<string, unknown>,
  root: string,
  ledger: ReadonlyMap<string, string>
): UiShellR71AbValidatedCapture[] {
  const rawCaptures = manifest.captures;
  invariant(Array.isArray(rawCaptures), `${root}: captures must be an array`);
  invariant(
    rawCaptures.length === 24,
    `${root}: expected 24 canonical captures, found ${rawCaptures.length}`
  );
  const captures = rawCaptures.map((value, index) =>
    validateUiShellR71AbCaptureRecord(value, index, root, ledger)
  );
  const fixture = objectField(manifest, "fixture");
  const fixtureSha256 = fixture.canonicalSha256;
  const browser = manifest.browser;
  for (const capture of captures) {
    const captureFixture = objectField(capture.raw, "fixture");
    invariant(
      captureFixture.canonicalSha256 === fixtureSha256,
      `${root}: ${capture.id} fixture differs from the round fixture`
    );
    invariant(
      capture.raw.browser === browser,
      `${root}: ${capture.id} browser differs from the round browser`
    );
  }
  validateMatrixAndPairs(captures, root);
  return captures;
}

function validateMatrixAndPairs(
  captures: readonly UiShellR71AbValidatedCapture[],
  root: string
): void {
  const ids = new Set<string>();
  for (const definition of UI_SHELL_R71_AB_DEFINITIONS) {
    const baseline = captures.find((entry) =>
      entry.pairId === definition.pairId && entry.mode === "baseline"
    );
    const candidate = captures.find((entry) =>
      entry.pairId === definition.pairId && entry.mode === "candidate"
    );
    invariant(
      baseline && candidate,
      `${root}: ${definition.pairId} source pair is incomplete`
    );
    invariant(
      !ids.has(baseline.id) && !ids.has(candidate.id),
      `${root}: duplicate capture ID`
    );
    ids.add(baseline.id);
    ids.add(candidate.id);
    invariant(
      baseline.actionSignatureCanonical ===
        candidate.actionSignatureCanonical,
      `${definition.pairId}: baseline/candidate user actions differ`
    );
    invariant(
      baseline.sha256 !== candidate.sha256,
      `${definition.pairId}: baseline and candidate are pixel-identical`
    );
    const baselineState = objectField(baseline.raw, "finalState");
    const candidateState = objectField(candidate.raw, "finalState");
    invariant(
      definition.stratum === "behavioral-outcome"
        ? baselineState.inspectorOpen === false &&
          candidateState.inspectorOpen === true
        : baselineState.inspectorOpen === candidateState.inspectorOpen,
      `${definition.pairId}: final behavioral outcome differs from the contract`
    );
  }
  invariant(
    ids.size === 24 && captures.length === ids.size,
    `${root}: canonical scene matrix differs`
  );
}

function objectField(
  value: Record<string, unknown>,
  key: string
): Record<string, unknown> {
  const result = value[key];
  invariant(
    typeof result === "object" && result !== null && !Array.isArray(result),
    `${key} must be an object`
  );
  return result as Record<string, unknown>;
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
