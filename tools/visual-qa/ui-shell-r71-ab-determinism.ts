import path from "node:path";
import { UI_SHELL_R71_AB_DEFINITIONS } from
  "./ui-shell-r71-ab-capture-config";
import { materializeUiShellR71AbDeterminismEvidence } from
  "./ui-shell-r71-ab-authorization";
import {
  UI_SHELL_R71_AB_BASELINE_QUERY,
  UI_SHELL_R71_AB_BASELINE_ROLE,
  UI_SHELL_R71_AB_BOUNDARY,
  UI_SHELL_R71_AB_CANDIDATE_QUERY,
  UI_SHELL_R71_AB_CANDIDATE_ROLE,
  UI_SHELL_R71_AB_FORMAL_ROLE,
  UI_SHELL_R71_AB_PROFILE,
  UI_SHELL_R71_AB_REPEAT_ROLE,
  type UiShellR71AbAuthorizedPair,
  type UiShellR71AbAuthorizedRoundReference,
  type UiShellR71AbDeterminismResult,
  type UiShellR71AbSourceEntry,
  type UiShellR71AbValidatedCapture,
  type UiShellR71AbValidatedRound,
  type UiShellR71AbWrittenEvidence
} from "./ui-shell-r71-ab-contract";
import {
  comparableUiShellR71AbManifest,
  loadUiShellR71AbRound
} from "./ui-shell-r71-ab-round-validation";

export {
  UI_SHELL_R71_AB_BASELINE_QUERY,
  UI_SHELL_R71_AB_BOUNDARY,
  UI_SHELL_R71_AB_CANDIDATE_QUERY,
  UI_SHELL_R71_AB_DETERMINISM_REPORT,
  UI_SHELL_R71_AB_EVIDENCE_LEDGER,
  UI_SHELL_R71_AB_MANIFEST,
  UI_SHELL_R71_AB_PROFILE,
  UI_SHELL_R71_AB_ROUND_LEDGER,
  UI_SHELL_R71_AB_SOURCE_AUTHORIZATION
} from "./ui-shell-r71-ab-contract";
export type {
  UiShellR71AbAuthorizedPair,
  UiShellR71AbDeterminismResult,
  UiShellR71AbFormalSourceAuthorization,
  UiShellR71AbSourceEntry,
  UiShellR71AbWrittenEvidence
} from "./ui-shell-r71-ab-contract";

export async function verifyUiShellR71AbDeterminism(
  formalDirectory: string,
  repeatDirectory: string
): Promise<UiShellR71AbDeterminismResult> {
  const [formal, repeat] = await Promise.all([
    loadUiShellR71AbRound(formalDirectory, UI_SHELL_R71_AB_FORMAL_ROLE),
    loadUiShellR71AbRound(repeatDirectory, UI_SHELL_R71_AB_REPEAT_ROLE)
  ]);
  invariant(
    formal.roundId !== repeat.roundId,
    "formal and repeat rounds must have different round IDs"
  );
  invariant(
    canonical(comparableUiShellR71AbManifest(formal.manifest)) ===
      canonical(comparableUiShellR71AbManifest(repeat.manifest)),
    "capture rounds differ in gate, build, fixture, browser/capture policy, locale, or source contract"
  );

  const repeatById = captureMap(repeat.captures, "repeat");
  const checks: UiShellR71AbDeterminismResult["checks"][number][] = [];
  const sources: UiShellR71AbSourceEntry[] = [];
  for (const capture of formal.captures) {
    const repeated = repeatById.get(capture.id);
    invariant(repeated, `${capture.id}: missing from repeat round`);
    validateCrossRoundCapture(capture, repeated);
    checks.push({
      pairId: capture.pairId,
      mode: capture.mode,
      filename: path.basename(capture.file),
      sha256: capture.sha256,
      result: "raw-sha256-exact"
    });
    sources.push(sourceEntry(formal, capture));
    repeatById.delete(capture.id);
  }
  invariant(
    repeatById.size === 0,
    `repeat round has ${repeatById.size} unexpected captures`
  );
  invariant(
    checks.length === 24,
    `expected 24 exact captures, found ${checks.length}`
  );
  const authorizedPairs = buildAuthorizedPairs(sources);
  return {
    schemaVersion: 1,
    kind: "ui-shell-r71-ab-determinism-report",
    status: "PASS",
    comparisonProfile: UI_SHELL_R71_AB_PROFILE,
    comparisonBoundary: UI_SHELL_R71_AB_BOUNDARY,
    formalRound: roundReference(formal),
    repeatRound: roundReference(repeat),
    captures: 24,
    pairs: 12,
    rawExactCaptures: 24,
    exactPngHashesMatch: true,
    roundLedgersVerified: true,
    sourceAuthorizationReady: true,
    gateReferencesMatch: true,
    productionBuildMatch: true,
    fixtureMatch: true,
    browserMatch: true,
    actionJournalsMatch: true,
    finalStatesMatch: true,
    canonicalPolicySatisfied: true,
    runtimeApproved: false,
    humanApproved: false,
    aaaCertified: false,
    checks,
    authorizedPairs
  };
}

export async function writeUiShellR71AbDeterminismEvidence(
  outputDirectory: string,
  result: UiShellR71AbDeterminismResult
): Promise<UiShellR71AbWrittenEvidence> {
  const reverified = await verifyUiShellR71AbDeterminism(
    result.formalRound.root,
    result.repeatRound.root
  );
  invariant(
    canonical(reverified) === canonical(result),
    "determinism result changed before source authorization"
  );
  return materializeUiShellR71AbDeterminismEvidence(
    outputDirectory,
    reverified
  );
}

function validateCrossRoundCapture(
  formal: UiShellR71AbValidatedCapture,
  repeat: UiShellR71AbValidatedCapture
): void {
  invariant(
    formal.pairId === repeat.pairId &&
      formal.mode === repeat.mode &&
      formal.file === repeat.file &&
      formal.viewport === repeat.viewport &&
      formal.intent === repeat.intent &&
      formal.stratum === repeat.stratum,
    `${formal.id}: repeat capture identity or scene state differs`
  );
  invariant(
    formal.actionJournalCanonical === repeat.actionJournalCanonical,
    `${formal.id}: action journal differs between rounds`
  );
  invariant(
    formal.finalStateCanonical === repeat.finalStateCanonical,
    `${formal.id}: final state differs between rounds`
  );
  invariant(
    formal.sha256 === repeat.sha256,
    `${formal.mode}/${path.basename(formal.file)}: ${formal.sha256} != ${repeat.sha256}`
  );
}

function buildAuthorizedPairs(
  sources: readonly UiShellR71AbSourceEntry[]
): UiShellR71AbAuthorizedPair[] {
  const pairs = UI_SHELL_R71_AB_DEFINITIONS.map((definition) => {
    const baseline = sources.find((entry) =>
      entry.pairId === definition.pairId && entry.mode === "baseline"
    );
    const candidate = sources.find((entry) =>
      entry.pairId === definition.pairId && entry.mode === "candidate"
    );
    invariant(
      baseline && candidate,
      `${definition.pairId}: source pair is incomplete`
    );
    invariant(
      baseline.sha256 !== candidate.sha256,
      `${definition.pairId}: baseline and candidate are pixel-identical`
    );
    return {
      pairId: definition.pairId,
      viewport: baseline.viewport,
      intent: definition.intent,
      stratum: definition.stratum,
      baseline,
      candidate,
      sourcePixelsDiffer: true
    } as const;
  });
  invariant(
    pairs.length === 12,
    `expected 12 authorized pairs, found ${pairs.length}`
  );
  return pairs;
}

function sourceEntry(
  formal: UiShellR71AbValidatedRound,
  capture: UiShellR71AbValidatedCapture
): UiShellR71AbSourceEntry {
  return {
    pairId: capture.pairId,
    viewport: capture.viewport,
    intent: capture.intent,
    stratum: capture.stratum,
    mode: capture.mode,
    role: capture.mode === "baseline"
      ? UI_SHELL_R71_AB_BASELINE_ROLE
      : UI_SHELL_R71_AB_CANDIDATE_ROLE,
    query: capture.mode === "baseline"
      ? UI_SHELL_R71_AB_BASELINE_QUERY
      : UI_SHELL_R71_AB_CANDIDATE_QUERY,
    path: path.join(formal.root, capture.file),
    relativePath: capture.file,
    sha256: capture.sha256,
    repeatExact: true
  };
}

function roundReference(
  round: UiShellR71AbValidatedRound
): UiShellR71AbAuthorizedRoundReference {
  return {
    roundId: round.roundId,
    role: round.roundRole,
    root: round.root,
    manifestSha256: round.manifestSha256,
    ledgerSha256: round.ledgerSha256
  };
}

function captureMap(
  captures: readonly UiShellR71AbValidatedCapture[],
  label: string
): Map<string, UiShellR71AbValidatedCapture> {
  const result = new Map<string, UiShellR71AbValidatedCapture>();
  for (const capture of captures) {
    invariant(!result.has(capture.id), `${label}: duplicate capture ${capture.id}`);
    result.set(capture.id, capture);
  }
  return result;
}

function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (isRecord(value)) {
    return `{${Object.keys(value).sort().map((key) =>
      `${JSON.stringify(key)}:${canonical(value[key])}`
    ).join(",")}}`;
  }
  return JSON.stringify(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
