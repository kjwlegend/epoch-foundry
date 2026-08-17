import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { UiShellR71AbGateReference } from
  "./ui-shell-r71-ab-capture-config";
import {
  UI_SHELL_R71_AB_BASELINE_QUERY,
  UI_SHELL_R71_AB_CANDIDATE_QUERY
} from "./ui-shell-r71-ab-capture-config";

export interface UiShellR71AbGatePaths {
  readonly visualDecisionPath: string | undefined;
  readonly geometryDecisionPath: string | undefined;
  readonly accessibilityDecisionPath: string | undefined;
}

export async function loadUiShellR71AbGates(
  paths: UiShellR71AbGatePaths
): Promise<readonly UiShellR71AbGateReference[]> {
  invariant(paths.visualDecisionPath, "R7.1 capture requires FLUXLOOM_UI_SHELL_R71_AB_VISUAL_GATE_DECISION");
  invariant(paths.geometryDecisionPath, "R7.1 capture requires FLUXLOOM_UI_SHELL_R71_AB_GEOMETRY_GATE_DECISION");
  invariant(paths.accessibilityDecisionPath, "R7.1 capture requires FLUXLOOM_UI_SHELL_R71_AB_ACCESSIBILITY_GATE_DECISION");
  const resolved = [
    path.resolve(paths.visualDecisionPath),
    path.resolve(paths.geometryDecisionPath),
    path.resolve(paths.accessibilityDecisionPath)
  ];
  invariant(new Set(resolved).size === 3, "R7.1 requires three distinct independent gate decisions");
  const [visual, geometry, accessibility] = await Promise.all([
    loadVisualGate(resolved[0]!),
    loadGeometryGate(resolved[1]!),
    loadAccessibilityGate(resolved[2]!)
  ]);
  return [visual, geometry, accessibility];
}

async function loadVisualGate(
  filename: string
): Promise<UiShellR71AbGateReference> {
  const { bytes, parsed } = await readDecision(filename);
  assertPass(parsed, "severityCounts");
  invariant(parsed.eligibleForFormalAnonymousAB === true, "R7.1 visual gate does not authorize formal A/B");
  invariant(parsed.candidateUrl === UI_SHELL_R71_AB_CANDIDATE_QUERY, "R7.1 visual gate candidate query differs");
  invariant(parsed.referenceUrl === UI_SHELL_R71_AB_BASELINE_QUERY, "R7.1 visual gate baseline query differs");
  assertFalseApprovals(parsed, "R7.1 visual gate");
  invariant(parsed.visualAuthority === "visual-first-lock.json", "R7.1 visual gate authority differs");
  const lockPath = path.join(path.dirname(filename), "visual-first-lock.json");
  const lockBytes = await readFile(lockPath);
  const lock: unknown = JSON.parse(lockBytes.toString("utf8"));
  invariant(isRecord(lock), "R7.1 visual-first lock must be an object");
  invariant(lock.reviewId === parsed.reviewId, "R7.1 visual lock review identity differs");
  invariant(lock.verdict === "PASS", "R7.1 visual lock is not PASS");
  invariant(lock.eligibleForFormalAnonymousAB === true, "R7.1 visual lock is not formal-A/B eligible");
  assertZeroCounts(lock.severityCounts, "R7.1 visual lock");
  invariant(lock.runtime === false && lock.human === false && lock.AAA === false, "R7.1 visual lock changed approval boundaries");
  const lockHash = sha256(lockBytes);
  invariant(parsed.visualLockSha256 === lockHash, "R7.1 visual lock SHA-256 differs from decision");
  return reference(
    "visual-first",
    filename,
    bytes,
    stringField(parsed, "reviewId"),
    true,
    [{
      path: relative(lockPath),
      sha256: lockHash,
      role: "visual-first-lock"
    }]
  );
}

async function loadGeometryGate(
  filename: string
): Promise<UiShellR71AbGateReference> {
  const { bytes, parsed } = await readDecision(filename);
  assertPass(parsed, "counts");
  invariant(parsed.eligibleForFormalAnonymousAB === true, "R7.1 geometry gate does not authorize formal A/B");
  invariant(typeof parsed.scope === "string" && /R7\.1/i.test(parsed.scope), "geometry gate does not identify R7.1");
  assertFalseApprovals(parsed, "R7.1 geometry gate");
  const reviewId = typeof parsed.reviewId === "string"
    ? parsed.reviewId
    : path.basename(path.dirname(filename));
  return reference("geometry", filename, bytes, reviewId, true, []);
}

async function loadAccessibilityGate(
  filename: string
): Promise<UiShellR71AbGateReference> {
  const { bytes, parsed } = await readDecision(filename);
  assertPass(parsed, "severityCounts");
  invariant(parsed.accessibilityIsolationGatePassed === true, "R7.1 accessibility/isolation gate did not pass");
  invariant(parsed.formalAnonymousABAuthorization === "not_decided_by_this_accessibility-only_audit", "R7.1 accessibility gate overclaimed formal authorization");
  invariant(typeof parsed.scope === "string" && /R7\.1/i.test(parsed.scope), "accessibility gate does not identify R7.1");
  assertFalseApprovals(parsed, "R7.1 accessibility gate");
  return reference(
    "accessibility-keyboard-isolation",
    filename,
    bytes,
    stringField(parsed, "reviewId"),
    false,
    []
  );
}

async function readDecision(filename: string): Promise<{
  readonly bytes: Buffer;
  readonly parsed: Record<string, unknown>;
}> {
  const bytes = await readFile(filename);
  const parsed: unknown = JSON.parse(bytes.toString("utf8"));
  invariant(isRecord(parsed), `${filename}: gate decision must be an object`);
  invariant(parsed.schemaVersion === 1, `${filename}: unsupported gate schema`);
  return { bytes, parsed };
}

function assertPass(
  parsed: Record<string, unknown>,
  countField: "counts" | "severityCounts"
): void {
  invariant(parsed.decision === "PASS", "R7.1 gate decision is not PASS");
  assertZeroCounts(parsed[countField], "R7.1 gate");
}

function assertZeroCounts(value: unknown, label: string): void {
  invariant(
    isRecord(value) && value.blocker === 0 &&
      value.major === 0 && value.minor === 0,
    `${label} contains blocker, major, or minor findings`
  );
}

function assertFalseApprovals(
  parsed: Record<string, unknown>,
  label: string
): void {
  const boundaries = parsed.approvalBoundaries;
  invariant(isRecord(boundaries), `${label} approval boundaries are missing`);
  invariant(
    boundaries.runtimeApproved === false &&
      boundaries.humanApproved === false &&
      boundaries.aaaCertified === false,
    `${label} changed runtime, human, or AAA approval`
  );
}

function reference(
  gateType: UiShellR71AbGateReference["gateType"],
  filename: string,
  bytes: Buffer,
  reviewId: string,
  eligibleForFormalAnonymousAB: boolean,
  supportingFiles: UiShellR71AbGateReference["supportingFiles"]
): UiShellR71AbGateReference {
  return {
    gateType,
    reviewId,
    decisionPath: relative(filename),
    decisionSha256: sha256(bytes),
    decision: "PASS",
    severityCounts: { blocker: 0, major: 0, minor: 0 },
    eligibleForFormalAnonymousAB,
    runtimeApproved: false,
    humanApproved: false,
    aaaCertified: false,
    supportingFiles
  };
}

function stringField(
  record: Record<string, unknown>,
  field: string
): string {
  const value = record[field];
  invariant(typeof value === "string" && value.length > 0, `${field} is missing`);
  return value;
}

function relative(filename: string): string {
  return path.relative(process.cwd(), path.resolve(filename));
}

function sha256(bytes: Buffer): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
