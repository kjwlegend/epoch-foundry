import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";

export interface UiShellR6CatalogGateReference {
  readonly path: string;
  readonly sha256: string;
  readonly reviewId: string;
  readonly reviewType: string;
  readonly evidenceStatus: string;
  readonly decision: "PASS";
  readonly eligibleForFormalAnonymousAB: true;
  readonly identitySource: "explicit" | "derived-independent-evidence";
}

export async function loadUiShellR6CatalogGate(
  decisionPath: string | undefined
): Promise<UiShellR6CatalogGateReference> {
  invariant(
    decisionPath,
    "R6 catalog source capture requires FLUXLOOM_UI_SHELL_R6_CATALOG_GATE_DECISION"
  );
  const absolutePath = path.resolve(decisionPath);
  const bytes = await readFile(absolutePath);
  const parsed: unknown = JSON.parse(bytes.toString("utf8"));
  invariant(isRecord(parsed), "R6 gate decision must be an object");
  invariant(parsed.schemaVersion === 1, "unsupported R6 gate schema");
  invariant(parsed.decision === "PASS", "R6 gate decision is not PASS");
  invariant(
    parsed.eligibleForFormalAnonymousAB === true,
    "R6 gate does not authorize formal anonymous A/B"
  );
  invariant(
    parsed.newBlockingRegressions === false,
    "R6 gate contains a blocking regression"
  );
  invariant(
    isRecord(parsed.severityCounts) &&
      parsed.severityCounts.blocker === 0 &&
      parsed.severityCounts.major === 0,
    "R6 gate contains blocker or major findings"
  );
  invariant(
    parsed.runtimeApproved === false &&
      parsed.aaaClaimApproved === false &&
      parsed.humanApproved === false &&
      parsed.aaaCertified === false,
    "R6 gate changed the runtime, human, or AAA decision boundary"
  );
  const explicitIdentity =
    typeof parsed.reviewId === "string" &&
    typeof parsed.reviewType === "string" &&
    typeof parsed.evidenceStatus === "string";
  const evidence = parsed.evidence;
  const derivedIdentity =
    typeof parsed.candidate === "string" &&
    isRecord(evidence) &&
    evidence.visualFirstLock === "visual-first-lock.json" &&
    evidence.qaReport === "qa-report.md";
  invariant(
    explicitIdentity || derivedIdentity,
    "R6 gate identity or independent visual-first evidence is invalid"
  );
  const reviewId = explicitIdentity
    ? (parsed.reviewId as string)
    : (parsed.candidate as string);
  const reviewType = explicitIdentity
    ? (parsed.reviewType as string)
    : "independent-visual-first";
  const evidenceStatus = explicitIdentity
    ? (parsed.evidenceStatus as string)
    : "u4-r6-independent-pass";
  const scopeIdentity = [
    reviewId,
    reviewType,
    evidenceStatus,
    decisionPath
  ].join(" ");
  invariant(
    /(^|[^a-z0-9])r6([^a-z0-9]|$)/i.test(scopeIdentity),
    "gate does not identify the R6 catalog review"
  );

  return {
    path: path.relative(process.cwd(), absolutePath),
    sha256: createHash("sha256").update(bytes).digest("hex"),
    reviewId,
    reviewType,
    evidenceStatus,
    decision: "PASS",
    eligibleForFormalAnonymousAB: true,
    identitySource: explicitIdentity
      ? "explicit"
      : "derived-independent-evidence"
  };
}

function isRecord(
  value: unknown
): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function invariant(
  condition: unknown,
  message: string
): asserts condition {
  if (!condition) throw new Error(message);
}
