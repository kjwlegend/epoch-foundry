import { createHash } from "node:crypto";
import { mkdir, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  UI_SHELL_R71_AB_BOUNDARY,
  UI_SHELL_R71_AB_DETERMINISM_REPORT,
  UI_SHELL_R71_AB_EVIDENCE_LEDGER,
  UI_SHELL_R71_AB_PROFILE,
  UI_SHELL_R71_AB_SOURCE_AUTHORIZATION,
  type UiShellR71AbDeterminismResult,
  type UiShellR71AbFormalSourceAuthorization,
  type UiShellR71AbWrittenEvidence
} from "./ui-shell-r71-ab-contract";

export async function materializeUiShellR71AbDeterminismEvidence(
  outputDirectory: string,
  result: UiShellR71AbDeterminismResult
): Promise<UiShellR71AbWrittenEvidence> {
  const outputRoot = path.resolve(outputDirectory);
  invariant(
    !isSameOrWithin(outputRoot, result.formalRound.root) &&
      !isSameOrWithin(outputRoot, result.repeatRound.root),
    "determinism evidence must be outside both capture rounds"
  );
  const reportPath = path.join(outputRoot, UI_SHELL_R71_AB_DETERMINISM_REPORT);
  const authorizationPath = path.join(
    outputRoot,
    UI_SHELL_R71_AB_SOURCE_AUTHORIZATION
  );
  const ledgerPath = path.join(outputRoot, UI_SHELL_R71_AB_EVIDENCE_LEDGER);
  await mkdir(outputRoot, { recursive: true });
  const existingFiles = await readdir(outputRoot);
  invariant(
    existingFiles.every((filename) => [
      UI_SHELL_R71_AB_DETERMINISM_REPORT,
      UI_SHELL_R71_AB_SOURCE_AUTHORIZATION,
      UI_SHELL_R71_AB_EVIDENCE_LEDGER
    ].includes(filename)),
    "determinism evidence directory contains unrelated files"
  );
  const reportBytes = jsonBytes(result);
  const reportSha256 = sha256(reportBytes);
  const authorization: UiShellR71AbFormalSourceAuthorization = {
    schemaVersion: 1,
    kind: "ui-shell-r71-ab-formal-source-authorization",
    status: "authorized",
    authorized: true,
    formalSourceUnique: true,
    comparisonProfile: UI_SHELL_R71_AB_PROFILE,
    comparisonBoundary: UI_SHELL_R71_AB_BOUNDARY,
    canonicalPolicy: {
      context: "context-01",
      selection: "precommitted-context-01",
      comparison: "all-context-warm-final-and-cross-round-raw-exact",
      tolerance: "none",
      postProcessing: "forbidden"
    },
    formalRound: result.formalRound,
    repeatRound: result.repeatRound,
    captures: 24,
    pairs: result.authorizedPairs,
    sources: result.authorizedPairs.flatMap(({ baseline, candidate }) => [
      baseline,
      candidate
    ]),
    determinismReport: {
      path: UI_SHELL_R71_AB_DETERMINISM_REPORT,
      sha256: reportSha256
    },
    eligibleForAnonymousPackaging: true,
    preferenceDecision: "not-collected",
    runtimeApproved: false,
    humanApproved: false,
    aaaCertified: false
  };
  const authorizationBytes = jsonBytes(authorization);
  const authorizationSha256 = sha256(authorizationBytes);
  await Promise.all([
    writeFile(reportPath, reportBytes),
    writeFile(authorizationPath, authorizationBytes)
  ]);
  await writeFile(
    ledgerPath,
    [
      `${reportSha256}  ${UI_SHELL_R71_AB_DETERMINISM_REPORT}`,
      `${authorizationSha256}  ${UI_SHELL_R71_AB_SOURCE_AUTHORIZATION}`
    ].sort().join("\n") + "\n"
  );
  return {
    determinismReportPath: reportPath,
    determinismReportSha256: reportSha256,
    sourceAuthorizationPath: authorizationPath,
    sourceAuthorizationSha256: authorizationSha256,
    hashLedgerPath: ledgerPath,
    authorization
  };
}

function isSameOrWithin(candidate: string, parent: string): boolean {
  const relative = path.relative(path.resolve(parent), path.resolve(candidate));
  return relative === "" ||
    (!relative.startsWith("..") && !path.isAbsolute(relative));
}

function jsonBytes(value: unknown): Buffer {
  return Buffer.from(`${JSON.stringify(value, null, 2)}\n`);
}

function sha256(bytes: Buffer): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
