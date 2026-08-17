import {
  MVP_PLAYABLE_BOUNDS,
  type MvpGateEvidence,
  type MvpRequirementId,
  type MvpRequirementResult,
  type MvpStorageSnapshot
} from "./mvp-era-transition-contract";

export interface RequirementObservation {
  readonly violations: string[];
  readonly missing: string[];
}

export function newObservation(): RequirementObservation {
  return { violations: [], missing: [] };
}

export function requirementResult(
  id: MvpRequirementId,
  evidence: MvpGateEvidence,
  observation: RequirementObservation,
  summary: string
): MvpRequirementResult {
  const passed =
    observation.violations.length === 0 && observation.missing.length === 0;
  const independentlyVerified =
    evidence.provenance.verification === "baseline-observation" ||
    (evidence.provenance.verification === "qa-independent-probe" &&
      evidence.provenance.probeId !== null &&
      evidence.provenance.measuredRequirements.includes(id));
  const status = observation.violations.length > 0
    ? "FAIL"
    : !passed || (evidence.source === "candidate-adapter" && !independentlyVerified)
      ? "INSUFFICIENT-EVIDENCE"
      : "PASS";
  const details = [
    ...observation.violations,
    ...observation.missing.map((item) => `missing=${item}`)
  ];
  if (evidence.adapterError) details.push(`adapter error=${evidence.adapterError}`);
  return { id, status, summary, evidenceSource: evidence.source, details };
}

export function expectValue<T>(
  observation: RequirementObservation,
  actual: T | null,
  expected: T,
  label: string
): void {
  if (actual === null) observation.missing.push(label);
  else if (actual !== expected) {
    observation.violations.push(
      `${label}=${String(actual)} expected=${String(expected)}`
    );
  }
}

export function expectPosition(
  observation: RequirementObservation,
  actual: { readonly x: number; readonly y: number } | null,
  expected: { readonly x: number; readonly y: number },
  label: string
): void {
  if (actual === null) observation.missing.push(`${label} position`);
  else if (!samePosition(actual, expected)) {
    observation.violations.push(
      `${label} position is not (${expected.x},${expected.y})`
    );
  }
}

export function sameBounds(
  actual: MvpGateEvidence["scenario"]["bounds"]
): boolean {
  return (
    actual?.minX === MVP_PLAYABLE_BOUNDS.minX &&
    actual.maxX === MVP_PLAYABLE_BOUNDS.maxX &&
    actual.minY === MVP_PLAYABLE_BOUNDS.minY &&
    actual.maxY === MVP_PLAYABLE_BOUNDS.maxY
  );
}

export function samePosition(
  actual: { readonly x: number; readonly y: number } | null,
  expected: { readonly x: number; readonly y: number }
): boolean {
  return actual?.x === expected.x && actual.y === expected.y;
}

export function sameStringSet(
  left: readonly string[],
  right: readonly string[]
): boolean {
  return JSON.stringify([...left].sort()) === JSON.stringify([...right].sort());
}

export function sameStorageSnapshot(
  left: MvpStorageSnapshot,
  right: MvpStorageSnapshot
): boolean {
  return (
    left.activeSlotId === right.activeSlotId &&
    sameStringSet(left.slotIds, right.slotIds) &&
    sameStringSet(left.slotPayloadSha256, right.slotPayloadSha256) &&
    left.v7CanonicalBytes === right.v7CanonicalBytes &&
    left.v7BackupBytes === right.v7BackupBytes &&
    left.v7RawExportBytes === right.v7RawExportBytes &&
    sameStringSet(left.v8SlotIds, right.v8SlotIds) &&
    sameStringSet(left.storageKeys, right.storageKeys)
  );
}
