import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import {
  UI_SHELL_R71_AB_BOUNDARY,
  UI_SHELL_R71_AB_BASELINE_QUERY,
  UI_SHELL_R71_AB_CANDIDATE_QUERY,
  UI_SHELL_R71_AB_DETERMINISM_REPORT,
  UI_SHELL_R71_AB_EVIDENCE_LEDGER,
  UI_SHELL_R71_AB_PROFILE,
  UI_SHELL_R71_AB_SOURCE_AUTHORIZATION,
  type UiShellR71AbAuthorizedPair,
  type UiShellR71AbFormalSourceAuthorization
} from "./ui-shell-r71-ab-determinism";

export interface UiShellR71VerifiedFormalSources {
  readonly authorizationPath: string;
  readonly authorizationSha256: string;
  readonly authorization: UiShellR71AbFormalSourceAuthorization;
  readonly pairs: readonly UiShellR71AbAuthorizedPair[];
}

export async function loadUiShellR71FormalSourceAuthorization(
  authorizationFilename: string
): Promise<UiShellR71VerifiedFormalSources> {
  const authorizationPath = path.resolve(authorizationFilename);
  invariant(
    path.basename(authorizationPath) === UI_SHELL_R71_AB_SOURCE_AUTHORIZATION,
    `R7.1 blind packaging requires ${UI_SHELL_R71_AB_SOURCE_AUTHORIZATION}`
  );
  const evidenceRoot = path.dirname(authorizationPath);
  const [authorizationBytes, ledgerBytes] = await Promise.all([
    readFile(authorizationPath),
    readFile(path.join(evidenceRoot, UI_SHELL_R71_AB_EVIDENCE_LEDGER))
  ]);
  const authorizationSha256 = sha256(authorizationBytes);
  const ledger = parseLedger(ledgerBytes.toString("utf8"));
  invariant(
    ledger.size === 2 &&
      ledger.get(UI_SHELL_R71_AB_SOURCE_AUTHORIZATION) === authorizationSha256,
    "R7.1 evidence ledger does not authenticate the formal source authorization"
  );

  const parsed: unknown = JSON.parse(authorizationBytes.toString("utf8"));
  invariant(isRecord(parsed), "R7.1 formal source authorization must be an object");
  assertAuthorizationHeader(parsed);
  const authorization = parsed as unknown as UiShellR71AbFormalSourceAuthorization;

  const reportPath = path.join(evidenceRoot, UI_SHELL_R71_AB_DETERMINISM_REPORT);
  const reportBytes = await readFile(reportPath);
  invariant(
    authorization.determinismReport.path === UI_SHELL_R71_AB_DETERMINISM_REPORT &&
      authorization.determinismReport.sha256 === sha256(reportBytes) &&
      ledger.get(UI_SHELL_R71_AB_DETERMINISM_REPORT) === sha256(reportBytes),
    "R7.1 determinism report is not authenticated"
  );
  const report: unknown = JSON.parse(reportBytes.toString("utf8"));
  invariant(isRecord(report), "R7.1 determinism report must be an object");
  invariant(
    report.kind === "ui-shell-r71-ab-determinism-report" &&
      report.status === "PASS" &&
      report.comparisonProfile === UI_SHELL_R71_AB_PROFILE &&
      report.comparisonBoundary === UI_SHELL_R71_AB_BOUNDARY &&
      report.sourceAuthorizationReady === true &&
      report.exactPngHashesMatch === true &&
      report.canonicalPolicySatisfied === true &&
      report.captures === 24 &&
      report.pairs === 12,
    "R7.1 determinism report does not authorize blind packaging"
  );
  invariant(
    report.runtimeApproved === false &&
      report.humanApproved === false &&
      report.aaaCertified === false,
    "R7.1 determinism report changed the decision boundary"
  );
  invariant(
    canonical(report.authorizedPairs) === canonical(authorization.pairs),
    "R7.1 authorization pairs differ from the authenticated determinism report"
  );

  invariant(Array.isArray(authorization.pairs), "R7.1 authorization pairs are missing");
  invariant(authorization.pairs.length === 12, "R7.1 authorization requires 12 pairs");
  invariant(
    new Set(authorization.pairs.map(({ pairId }) => pairId)).size === 12,
    "R7.1 authorization pair IDs must be unique"
  );
  const viewportCounts = new Map<string, number>();
  const stratumCounts = new Map<string, number>();
  const sourceKeys = new Set<string>();
  for (const pair of authorization.pairs) {
    assertAuthorizedPair(pair, authorization.formalRound.root);
    viewportCounts.set(pair.viewport, (viewportCounts.get(pair.viewport) ?? 0) + 1);
    stratumCounts.set(pair.stratum, (stratumCounts.get(pair.stratum) ?? 0) + 1);
    for (const source of [pair.baseline, pair.candidate]) {
      const bytes = await readFile(source.path);
      invariant(
        sha256(bytes) === source.sha256,
        `${pair.pairId}/${source.mode}: authorized formal source bytes differ`
      );
      sourceKeys.add(`${source.mode}:${source.path}:${source.sha256}`);
    }
  }
  invariant(
    viewportCounts.size === 2 && [...viewportCounts.values()].every((count) => count === 6),
    "R7.1 authorization requires six pairs per viewport"
  );
  invariant(
    stratumCounts.get("matched-state") === 8 &&
      stratumCounts.get("behavioral-outcome") === 4 &&
      stratumCounts.size === 2,
    "R7.1 authorization requires 8 matched-state and 4 behavioral-outcome pairs"
  );
  invariant(sourceKeys.size === 24, "R7.1 authorization requires 24 unique formal sources");
  invariant(
    Array.isArray(authorization.sources) && authorization.sources.length === 24,
    "R7.1 authorization flattened source list must contain 24 entries"
  );
  invariant(
    canonical(authorization.sources) ===
      canonical(
        authorization.pairs.flatMap(({ baseline, candidate }) => [
          baseline,
          candidate
        ])
      ),
    "R7.1 flattened source list differs from authorized pairs"
  );

  return {
    authorizationPath,
    authorizationSha256,
    authorization,
    pairs: authorization.pairs
  };
}

function assertAuthorizationHeader(value: Record<string, unknown>): void {
  invariant(value.schemaVersion === 1, "unsupported R7.1 source authorization schema");
  invariant(
    value.kind === "ui-shell-r71-ab-formal-source-authorization" &&
      value.status === "authorized" &&
      value.authorized === true &&
      value.formalSourceUnique === true &&
      value.eligibleForAnonymousPackaging === true &&
      value.preferenceDecision === "not-collected",
    "R7.1 formal sources are not authorized for anonymous packaging"
  );
  invariant(
    value.comparisonProfile === UI_SHELL_R71_AB_PROFILE &&
      value.comparisonBoundary === UI_SHELL_R71_AB_BOUNDARY &&
      value.captures === 24,
    "R7.1 source authorization scope differs"
  );
  invariant(
    value.runtimeApproved === false &&
      value.humanApproved === false &&
      value.aaaCertified === false,
    "R7.1 source authorization changed the decision boundary"
  );
  const policy = value.canonicalPolicy;
  invariant(isRecord(policy), "R7.1 canonical policy is missing");
  invariant(
    policy.context === "context-01" &&
      policy.selection === "precommitted-context-01" &&
      policy.comparison === "all-context-warm-final-and-cross-round-raw-exact" &&
      policy.tolerance === "none" &&
      policy.postProcessing === "forbidden",
    "R7.1 canonical source policy differs"
  );
}

function assertAuthorizedPair(pair: UiShellR71AbAuthorizedPair, formalRoot: string): void {
  invariant(pair.sourcePixelsDiffer === true, `${pair.pairId}: source pixels must differ`);
  invariant(
    pair.stratum === "matched-state" || pair.stratum === "behavioral-outcome",
    `${pair.pairId}: invalid stratum`
  );
  for (const [mode, source] of [
    ["baseline", pair.baseline],
    ["candidate", pair.candidate]
  ] as const) {
    invariant(
      source.pairId === pair.pairId &&
        source.viewport === pair.viewport &&
        source.intent === pair.intent &&
        source.stratum === pair.stratum &&
        source.mode === mode &&
        source.repeatExact === true,
      `${pair.pairId}/${mode}: authorization metadata differs`
    );
    invariant(
      source.role ===
        (mode === "baseline"
          ? "atlas-v2-baseline"
          : "atlas-v2-r71-safe-frame-candidate") &&
        source.query ===
          (mode === "baseline"
            ? UI_SHELL_R71_AB_BASELINE_QUERY
            : UI_SHELL_R71_AB_CANDIDATE_QUERY),
      `${pair.pairId}/${mode}: authorized role or query differs`
    );
    invariant(path.isAbsolute(source.path), `${pair.pairId}/${mode}: source path must be absolute`);
    const expectedPath = path.resolve(formalRoot, source.relativePath);
    invariant(
      expectedPath === path.resolve(source.path) &&
        !path.relative(path.resolve(formalRoot), expectedPath).startsWith(".."),
      `${pair.pairId}/${mode}: source is outside the authorized formal round`
    );
    invariant(/^[a-f0-9]{64}$/u.test(source.sha256), `${pair.pairId}/${mode}: source hash is invalid`);
  }
}

function parseLedger(contents: string): Map<string, string> {
  const result = new Map<string, string>();
  for (const line of contents.trim().split(/\r?\n/u)) {
    const match = /^([a-f0-9]{64})  ([^/\\]+)$/u.exec(line);
    invariant(match?.[1] && match[2], "R7.1 evidence ledger contains an invalid entry");
    invariant(!result.has(match[2]), "R7.1 evidence ledger contains duplicate entries");
    result.set(match[2], match[1]);
  }
  return result;
}

function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function canonical(value: unknown): string {
  return JSON.stringify(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
