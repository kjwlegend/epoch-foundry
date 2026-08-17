import { MVP_CIVILIZATION_DEFINITION } from "@fluxloom/content";
import { CURRENT_MVP_SAVE_SCHEMA_VERSION } from "@fluxloom/sim";
import type { MvpRequirementResult } from "./mvp-era-transition-contract";
import {
  createInsufficientSaveV2Result,
  type MvpSaveEvidenceV2,
  type MvpV2BackendEvidence,
  type MvpV2TransactionEvidence
} from "./mvp-save-evidence-contract";
import { validateMvpSaveEvidenceShape } from "./mvp-save-evidence-shape";
import { evaluateMvpSaveFailures } from "./mvp-save-failure-evaluator";
import { evaluateMvpSaveValidImport } from "./mvp-save-valid-import-evaluator";

export type { MvpSaveEvidenceV2 as MvpSaveEvidence } from "./mvp-save-evidence-contract";

export function evaluateSave(input: unknown): MvpRequirementResult {
  const extracted = extractVersionedSave(input);
  if (!extracted) {
    return createInsufficientSaveV2Result([
      "evidenceVersion=2 Save member required; legacy Save v1 evidence is not executable"
    ]);
  }
  if (extracted.fullGateProvenanceMissing) {
    return createInsufficientSaveV2Result([
      "full-gate Save v2 provenance must explicitly measure REQ-V5-MVP-005"
    ], extracted.evidenceSource);
  }
  return evaluateV2Save(extracted.save, extracted.evidenceSource);
}

function evaluateV2Save(
  input: unknown,
  evidenceSource: MvpRequirementResult["evidenceSource"]
): MvpRequirementResult {
  const shape = validateMvpSaveEvidenceShape(input);
  if (!shape.evidence) return createInsufficientSaveV2Result(shape.missing, evidenceSource);
  const evidence = shape.evidence;
  const missing = [...shape.missing];
  const violations: string[] = [];
  if (evidence.coverage !== "measured") missing.push("measured Save v2 evidence");
  if (evidence.validationBoundary !== "sim-validator") missing.push("synchronous Sim validator boundary");
  const versionGate = evaluateCanonicalVersions(evidence);
  missing.push(...versionGate.missing);
  violations.push(...versionGate.violations);
  if (violations.length > 0) {
    return {
      id: "REQ-V5-MVP-005",
      status: "FAIL",
      summary: "Save/Session v2 backend transaction contract rejected",
      evidenceSource,
      details: violations
    };
  }
  if (missing.length > 0) return createInsufficientSaveV2Result(missing, evidenceSource);
  evaluateBackend("localStorage", evidence.localStorage, missing, violations);
  evaluateBackend("indexedDb", evidence.indexedDb, missing, violations);

  if (violations.length > 0) {
    return {
      id: "REQ-V5-MVP-005",
      status: "FAIL",
      summary: "Save/Session v2 backend transaction contract rejected",
      evidenceSource,
      details: violations
    };
  }
  if (missing.length > 0) return createInsufficientSaveV2Result(missing, evidenceSource);
  return {
    id: "REQ-V5-MVP-005",
    status: "PASS",
    summary: "Save/Session v2 localStorage and IndexedDB evidence passed",
    evidenceSource,
    details: ["validated backend-specific atomic publication+activation commit and failure matrices"]
  };
}

function evaluateCanonicalVersions(evidence: MvpSaveEvidenceV2): {
  readonly missing: readonly string[];
  readonly violations: readonly string[];
} {
  const missing: string[] = [];
  const violations: string[] = [];
  const anchors = [
    ["schemaVersion", evidence.versions.schemaVersion, CURRENT_MVP_SAVE_SCHEMA_VERSION],
    ["contentVersion", evidence.versions.contentVersion, MVP_CIVILIZATION_DEFINITION.contentVersion],
    ["rulesetVersion", evidence.versions.rulesetVersion, MVP_CIVILIZATION_DEFINITION.rulesetVersion],
    ["worldGenerationVersion", evidence.versions.worldGenerationVersion, MVP_CIVILIZATION_DEFINITION.worldGenerationVersion],
    ["scenarioVersion", evidence.versions.scenarioVersion, MVP_CIVILIZATION_DEFINITION.scenarioVersion]
  ] as const;
  let firstMismatch: readonly [string, unknown, unknown] | null = null;
  for (const [field, actual, expected] of anchors) {
    if (actual === null) missing.push(`measured version anchor=${field}`);
    else if (actual !== expected && firstMismatch === null) firstMismatch = [field, actual, expected];
  }
  if (firstMismatch) {
    const [field, actual, expected] = firstMismatch;
    violations.push(`canonical version drift field=${field}; actual=${String(actual)} expected=${String(expected)}`);
  }
  return { missing, violations };
}

function evaluateBackend(
  expectedBackend: "localStorage" | "indexedDb",
  backend: MvpV2BackendEvidence | null,
  missing: string[],
  violations: string[]
): void {
  const label = expectedBackend === "localStorage" ? "localStorage" : "IndexedDB";
  if (!backend) {
    missing.push(`${label} measured Save v2 evidence`);
    return;
  }
  if (backend.evidenceStatus !== "measured") {
    missing.push(`${label} measured Save v2 evidence; structural/IE evidence cannot claim measured PASS`);
  }
  const expectedRepositoryKind = expectedBackend === "localStorage" ? "browser-local-storage" : "browser-indexeddb";
  if (backend.backend !== expectedRepositoryKind) {
    if (backend.evidenceStatus === "measured") violations.push(`${label} evidence backend identifier mismatch`);
    else missing.push(`${label} evidence backend identifier mismatch`);
  }
  if (backend.transaction.repositoryKind !== expectedRepositoryKind) {
    if (backend.evidenceStatus === "measured") violations.push(`${label} transaction repository kind does not match backend identifier`);
    else missing.push(`${label} transaction repository kind does not match backend identifier`);
  }
  if (backend.transaction.repositoryKind === "structural-fixture") {
    missing.push(`${label} real browser repository evidence; structural fixture cannot yield measured PASS`);
  }
  if (backend.evidenceStatus !== "measured" || backend.transaction.repositoryKind === "structural-fixture") return;
  if (backend.healthyActiveV8Before === null) missing.push(`${label} healthy active V8 before snapshot`);
  else if (!backend.healthyActiveV8Before) violations.push(`${label} active slot was not healthy V8 before import`);
  if (backend.transaction.repositoryCallCounts === null) missing.push(`${label} exact repository call counts`);
  if (expectedBackend === "localStorage") {
    if (backend.transaction.atomicity !== "explicit-rollback") violations.push("localStorage atomic commit lacks explicit rollback semantics");
    if (backend.transaction.publicationCommit !== "index-key-atomic") violations.push("localStorage INDEX_KEY is not the publication+activation commit");
  } else {
    if (backend.transaction.atomicity !== "single-transaction") violations.push("IndexedDB save is not one transaction");
    if (backend.transaction.publicationCommit !== "single-transaction") violations.push("IndexedDB slot/index/active metadata do not share one commit");
  }
  checkNestedTransactions(backend, expectedRepositoryKind, violations);
  checkBackendCallCounts(backend, label, missing, violations);
  const valid = evaluateMvpSaveValidImport(backend);
  const failures = evaluateMvpSaveFailures(backend);
  missing.push(...valid.missing, ...failures.missing);
  violations.push(...valid.violations, ...failures.violations);
}

function checkNestedTransactions(
  backend: MvpV2BackendEvidence,
  expectedRepositoryKind: "browser-local-storage" | "browser-indexeddb",
  violations: string[]
): void {
  const top = backend.transaction;
  const nested: readonly (MvpV2TransactionEvidence | null)[] = [
    backend.validImport?.transaction ?? null,
    ...backend.invalidImports.map(({ transaction }) => transaction),
    backend.preSaveFailure?.transaction ?? null,
    ...backend.stageFailures.map(({ transaction }) => transaction),
    backend.postCommitCleanup?.transaction ?? null
  ];
  for (const transaction of nested) {
    if (!transaction) continue;
    if (
      transaction.repositoryKind !== expectedRepositoryKind ||
      transaction.repositoryKind !== top.repositoryKind ||
      transaction.atomicity !== top.atomicity ||
      transaction.publicationCommit !== top.publicationCommit
    ) {
      violations.push(`${backend.backend} nested evidence transaction boundary differs from backend evidence`);
    }
  }
}

function checkBackendCallCounts(
  backend: MvpV2BackendEvidence,
  label: string,
  missing: string[],
  violations: string[]
): void {
  const counts = backend.transaction.repositoryCallCounts;
  if (!counts) {
    missing.push(`${label} exact repository call counts`);
    return;
  }
  const expected = { write: 0, create: 0, read: 0, validate: 0, commit: 0, delete: 0 };
  for (const observation of backend.validImport?.writeObservations ?? []) {
    if (observation.attempted) expected[observation.operation] += 1;
  }
  for (const key of Object.keys(expected) as (keyof typeof expected)[]) {
    if (counts[key] !== expected[key]) violations.push(`${label} call count ${key} does not match valid ordered observations`);
  }
}

function extractVersionedSave(input: unknown): {
  readonly save: unknown;
  readonly evidenceSource: MvpRequirementResult["evidenceSource"];
  readonly fullGateProvenanceMissing: boolean;
} | null {
  if (!isRecord(input)) return null;
  if (input.evidenceVersion === 2) {
    return { save: input, evidenceSource: "candidate-adapter", fullGateProvenanceMissing: false };
  }
  if (!Object.prototype.hasOwnProperty.call(input, "save")) return null;
  if (!isRecord(input.save) || input.save.evidenceVersion !== 2) return null;
  return {
    save: input.save,
    evidenceSource: input.source === "baseline-runtime" ? "baseline-runtime" : "candidate-adapter",
    fullGateProvenanceMissing: !hasSaveRequirementProvenance(input)
  };
}

function hasSaveRequirementProvenance(input: Record<string, unknown>): boolean {
  if (!isRecord(input.provenance) || !Array.isArray(input.provenance.measuredRequirements)) return false;
  return input.provenance.measuredRequirements.includes("REQ-V5-MVP-005");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
