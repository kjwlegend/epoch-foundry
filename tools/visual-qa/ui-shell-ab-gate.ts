import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";

export interface UiShellAbGateReference {
  readonly path: string;
  readonly sha256: string;
  readonly reviewId: string;
  readonly reviewType: string;
  readonly decision: "PASS";
  readonly eligibleForFormalAnonymousAB: true;
}

export interface UiShellAbEvidenceContext {
  readonly kind: "diagnostic-pre-fix" | "formal-pass";
  readonly evidenceStatus: string;
  readonly blindRoundEligible: boolean;
  readonly blockingFindings: readonly string[];
  readonly gateReference: UiShellAbGateReference | null;
}

export async function loadUiShellAbEvidenceContext(
  decisionPath: string | undefined
): Promise<UiShellAbEvidenceContext> {
  if (!decisionPath) {
    return {
      kind: "diagnostic-pre-fix",
      evidenceStatus: "u4-diagnostic-pre-fix-capture-only",
      blindRoundEligible: false,
      blockingFindings: [
        "200-percent settings save actions are clipped without a clear scroll recovery",
        "high-contrast loom beam is approximately 90px instead of the accepted height"
      ],
      gateReference: null
    };
  }

  const absolutePath = path.resolve(decisionPath);
  const bytes = await readFile(absolutePath);
  const parsed: unknown = JSON.parse(bytes.toString("utf8"));
  invariant(isRecord(parsed), "gate decision must be an object");
  invariant(parsed.schemaVersion === 1, "unsupported gate schema");
  invariant(parsed.decision === "PASS", "gate decision is not PASS");
  invariant(
    parsed.eligibleForFormalAnonymousAB === true,
    "gate does not authorize formal anonymous A/B"
  );
  invariant(
    parsed.newBlockingRegressions === false,
    "gate contains a blocking regression"
  );
  invariant(
    isRecord(parsed.severityCounts) &&
      parsed.severityCounts.blocker === 0 &&
      parsed.severityCounts.major === 0,
    "gate contains blocker or major findings"
  );
  invariant(
    parsed.runtimeApproved === false &&
      parsed.aaaClaimApproved === false,
    "gate decision boundary changed unexpectedly"
  );
  invariant(
    typeof parsed.reviewId === "string" &&
      typeof parsed.reviewType === "string",
    "gate identity is invalid"
  );

  return {
    kind: "formal-pass",
    evidenceStatus:
      typeof parsed.evidenceStatus === "string"
        ? parsed.evidenceStatus
        : "u4-independent-pass-formal-ab-source-capture",
    blindRoundEligible: true,
    blockingFindings: [],
    gateReference: {
      path: path.relative(process.cwd(), absolutePath),
      sha256: createHash("sha256").update(bytes).digest("hex"),
      reviewId: parsed.reviewId,
      reviewType: parsed.reviewType,
      decision: "PASS",
      eligibleForFormalAnonymousAB: true
    }
  };
}

function isRecord(
  value: unknown
): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
