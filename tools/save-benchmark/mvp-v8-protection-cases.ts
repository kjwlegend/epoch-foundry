import type {
  MvpV2BackendEvidence,
  MvpSaveEvidenceV2,
  MvpV2VersionEvidence
} from "../playtest/mvp-save-evidence-contract";

export interface MvpV8ProtectionProbeV2 {
  readonly evidenceVersion: 2;
  readonly coverage: "measured";
  readonly validationBoundary: "sim-validator";
  readonly versions: MvpV2VersionEvidence;
  readonly collectLocalStorage: () => Promise<MvpV2BackendEvidence>;
  readonly collectIndexedDb: () => Promise<MvpV2BackendEvidence>;
}

export type MvpV8ProtectionProbe = MvpV8ProtectionProbeV2;

export interface MvpSaveBoundaryCandidate {
  readonly evidenceVersion: 2;
  createMvpSaveBoundaryProbe: () => Promise<MvpV8ProtectionProbe>;
}

export function isV2Probe(value: unknown): value is MvpV8ProtectionProbeV2 {
  if (!isRecord(value)) return false;
  if (
    value.evidenceVersion !== 2 ||
    value.coverage !== "measured" ||
    value.validationBoundary !== "sim-validator" ||
    !isVersions(value.versions)
  ) return false;
  if (Object.prototype.hasOwnProperty.call(value, "healthyActiveV8Before")) return false;
  return typeof value.collectLocalStorage === "function" && typeof value.collectIndexedDb === "function";
}

function isVersions(value: unknown): value is MvpV2VersionEvidence {
  if (!isRecord(value)) return false;
  return (
    isSafeIntegerOrNull(value.schemaVersion) &&
    isStringOrNull(value.contentVersion) &&
    isStringOrNull(value.rulesetVersion) &&
    isSafeIntegerOrNull(value.worldGenerationVersion) &&
    isSafeIntegerOrNull(value.scenarioVersion)
  );
}

function isSafeIntegerOrNull(value: unknown): value is number | null {
  return (typeof value === "number" && Number.isSafeInteger(value)) || value === null;
}

function isStringOrNull(value: unknown): value is string | null {
  return typeof value === "string" || value === null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export type { MvpSaveEvidenceV2 };
