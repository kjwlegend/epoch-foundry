import type {
  UiShellR71AbIntent,
  UiShellR71AbMode,
  UiShellR71AbRoundRole,
  UiShellR71AbStratum
} from "./ui-shell-r71-ab-capture-config";
import {
  UI_SHELL_R71_AB_BASELINE_QUERY as CAPTURE_BASELINE_QUERY,
  UI_SHELL_R71_AB_CANDIDATE_QUERY as CAPTURE_CANDIDATE_QUERY,
  UI_SHELL_R71_AB_PROFILE as CAPTURE_PROFILE
} from "./ui-shell-r71-ab-capture-config";

export const UI_SHELL_R71_AB_PROFILE = CAPTURE_PROFILE;
export const UI_SHELL_R71_AB_BOUNDARY =
  "atlas-v2-baseline-vs-r71-safe-frame";
export const UI_SHELL_R71_AB_MANIFEST = "capture-manifest.json";
export const UI_SHELL_R71_AB_ROUND_LEDGER = "hashes.sha256";
export const UI_SHELL_R71_AB_DETERMINISM_REPORT =
  "determinism-report.json";
export const UI_SHELL_R71_AB_SOURCE_AUTHORIZATION =
  "formal-source-authorization.json";
export const UI_SHELL_R71_AB_EVIDENCE_LEDGER = "hashes.sha256";
export const UI_SHELL_R71_AB_BASELINE_QUERY = CAPTURE_BASELINE_QUERY;
export const UI_SHELL_R71_AB_CANDIDATE_QUERY = CAPTURE_CANDIDATE_QUERY;

export const UI_SHELL_R71_AB_BASELINE_ROLE = "atlas-v2-baseline";
export const UI_SHELL_R71_AB_CANDIDATE_ROLE =
  "atlas-v2-r71-safe-frame-candidate";
export const UI_SHELL_R71_AB_FORMAL_ROLE = "formal-source";
export const UI_SHELL_R71_AB_REPEAT_ROLE =
  "independent-repeat-verification";
export const UI_SHELL_R71_AB_VISUAL_LOCK_SHA256 =
  "fb8fd5e731923cfb072e0a5d7ff019faf9ee2ebc865966d47b7435925973da13";
export const UI_SHELL_R71_AB_MODES = ["baseline", "candidate"] as const;
export const UI_SHELL_R71_AB_INTENTS = [
  "technology-track-no-catalog",
  "long-catalog",
  "short-single-building-catalog",
  "inspector-only",
  "inspector-then-long-catalog",
  "inspector-then-short-catalog"
] as const satisfies readonly UiShellR71AbIntent[];
export const UI_SHELL_R71_AB_VIEWPORTS = [
  "1440x900",
  "1920x1080"
] as const;

export interface UiShellR71AbValidatedCapture {
  readonly id: string;
  readonly pairId: string;
  readonly mode: UiShellR71AbMode;
  readonly file: string;
  readonly sha256: string;
  readonly viewport: (typeof UI_SHELL_R71_AB_VIEWPORTS)[number];
  readonly intent: UiShellR71AbIntent;
  readonly stratum: UiShellR71AbStratum;
  readonly actionJournalCanonical: string;
  readonly actionSignatureCanonical: string;
  readonly finalStateCanonical: string;
  readonly raw: Record<string, unknown>;
}

export interface UiShellR71AbValidatedRound {
  readonly root: string;
  readonly roundId: string;
  readonly roundRole: UiShellR71AbRoundRole;
  readonly manifestSha256: string;
  readonly ledgerSha256: string;
  readonly manifest: Record<string, unknown>;
  readonly captures: readonly UiShellR71AbValidatedCapture[];
}

export interface UiShellR71AbSourceEntry {
  readonly pairId: string;
  readonly viewport: (typeof UI_SHELL_R71_AB_VIEWPORTS)[number];
  readonly intent: UiShellR71AbIntent;
  readonly stratum: UiShellR71AbStratum;
  readonly mode: UiShellR71AbMode;
  readonly role:
    | typeof UI_SHELL_R71_AB_BASELINE_ROLE
    | typeof UI_SHELL_R71_AB_CANDIDATE_ROLE;
  readonly query:
    | typeof UI_SHELL_R71_AB_BASELINE_QUERY
    | typeof UI_SHELL_R71_AB_CANDIDATE_QUERY;
  readonly path: string;
  readonly relativePath: string;
  readonly sha256: string;
  readonly repeatExact: true;
}

export interface UiShellR71AbAuthorizedPair {
  readonly pairId: string;
  readonly viewport: (typeof UI_SHELL_R71_AB_VIEWPORTS)[number];
  readonly intent: UiShellR71AbIntent;
  readonly stratum: UiShellR71AbStratum;
  readonly baseline: UiShellR71AbSourceEntry;
  readonly candidate: UiShellR71AbSourceEntry;
  readonly sourcePixelsDiffer: true;
}

export interface UiShellR71AbAuthorizedRoundReference {
  readonly roundId: string;
  readonly role: UiShellR71AbRoundRole;
  readonly root: string;
  readonly manifestSha256: string;
  readonly ledgerSha256: string;
}

export interface UiShellR71AbFormalSourceAuthorization {
  readonly schemaVersion: 1;
  readonly kind: "ui-shell-r71-ab-formal-source-authorization";
  readonly status: "authorized";
  readonly authorized: true;
  readonly formalSourceUnique: true;
  readonly comparisonProfile: typeof UI_SHELL_R71_AB_PROFILE;
  readonly comparisonBoundary: typeof UI_SHELL_R71_AB_BOUNDARY;
  readonly canonicalPolicy: {
    readonly context: "context-01";
    readonly selection: "precommitted-context-01";
    readonly comparison: "all-context-warm-final-and-cross-round-raw-exact";
    readonly tolerance: "none";
    readonly postProcessing: "forbidden";
  };
  readonly formalRound: UiShellR71AbAuthorizedRoundReference;
  readonly repeatRound: UiShellR71AbAuthorizedRoundReference;
  readonly captures: 24;
  readonly pairs: readonly UiShellR71AbAuthorizedPair[];
  readonly sources: readonly UiShellR71AbSourceEntry[];
  readonly determinismReport: {
    readonly path: typeof UI_SHELL_R71_AB_DETERMINISM_REPORT;
    readonly sha256: string;
  };
  readonly eligibleForAnonymousPackaging: true;
  readonly preferenceDecision: "not-collected";
  readonly runtimeApproved: false;
  readonly humanApproved: false;
  readonly aaaCertified: false;
}

export interface UiShellR71AbDeterminismResult {
  readonly schemaVersion: 1;
  readonly kind: "ui-shell-r71-ab-determinism-report";
  readonly status: "PASS";
  readonly comparisonProfile: typeof UI_SHELL_R71_AB_PROFILE;
  readonly comparisonBoundary: typeof UI_SHELL_R71_AB_BOUNDARY;
  readonly formalRound: UiShellR71AbAuthorizedRoundReference;
  readonly repeatRound: UiShellR71AbAuthorizedRoundReference;
  readonly captures: 24;
  readonly pairs: 12;
  readonly rawExactCaptures: 24;
  readonly exactPngHashesMatch: true;
  readonly roundLedgersVerified: true;
  readonly sourceAuthorizationReady: true;
  readonly gateReferencesMatch: true;
  readonly productionBuildMatch: true;
  readonly fixtureMatch: true;
  readonly browserMatch: true;
  readonly actionJournalsMatch: true;
  readonly finalStatesMatch: true;
  readonly canonicalPolicySatisfied: true;
  readonly runtimeApproved: false;
  readonly humanApproved: false;
  readonly aaaCertified: false;
  readonly checks: readonly {
    readonly pairId: string;
    readonly mode: UiShellR71AbMode;
    readonly filename: string;
    readonly sha256: string;
    readonly result: "raw-sha256-exact";
  }[];
  readonly authorizedPairs: readonly UiShellR71AbAuthorizedPair[];
}

export interface UiShellR71AbWrittenEvidence {
  readonly determinismReportPath: string;
  readonly determinismReportSha256: string;
  readonly sourceAuthorizationPath: string;
  readonly sourceAuthorizationSha256: string;
  readonly hashLedgerPath: string;
  readonly authorization: UiShellR71AbFormalSourceAuthorization;
}
