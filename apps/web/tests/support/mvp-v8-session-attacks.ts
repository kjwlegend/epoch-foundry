import {
  createImportEnvelope,
  createMvpV8Serialized,
  createV7Serialized
} from "./mvp-v8-session-fixtures";
import type { Phase, FailureStage } from "./mvp-v8-session-fixtures";

export const INVALID_CASES = [
  "malformed",
  "protected-v7",
  "future-version",
  "content-version-mismatch",
  "ruleset-version-mismatch",
  "reference-missing",
  "civilization-half-state",
  "world-bounds-mismatch",
  "authority-anchor-mismatch"
] as const;

export const FAILURE_STAGES: readonly FailureStage[] = [
  "pre-save",
  "create",
  "read",
  "validate",
  "commit"
];

export function createFutureImport(): string {
  return createImportEnvelope(
    "Future",
    JSON.stringify({ schemaVersion: 9 })
  );
}

export function createContentMismatchImport(): string {
  const save = JSON.parse(createMvpV8Serialized()) as Record<
    string,
    unknown
  >;
  save.contentVersion = "materials.1.4.0-mvp.other";
  return createImportEnvelope("Content mismatch", JSON.stringify(save));
}

export function createRulesetMismatchImport(): string {
  const save = JSON.parse(createMvpV8Serialized()) as Record<
    string,
    unknown
  >;
  save.rulesetVersion = "materials.1.4.0-mvp.other";
  return createImportEnvelope("Ruleset mismatch", JSON.stringify(save));
}

export function createReferenceInvalidImport(): string {
  const save = JSON.parse(createMvpV8Serialized()) as {
    headquarters: Record<string, unknown>;
  } & Record<string, unknown>;
  save.headquarters = {
    ...save.headquarters,
    id: "headquarters.invalid"
  };
  return createImportEnvelope("Reference invalid", JSON.stringify(save));
}

export function createV7Import(): string {
  return createImportEnvelope("V7", createV7Serialized());
}

export function createInvalidImport(
  caseId: (typeof INVALID_CASES)[number]
): string {
  switch (caseId) {
    case "malformed":
      return createNegativeImport("malformed");
    case "protected-v7":
      return createV7Import();
    case "future-version":
      return createNegativeImport("future");
    case "content-version-mismatch":
      return createNegativeImport("content-mismatch");
    case "ruleset-version-mismatch":
      return createNegativeImport("rules-mismatch");
    case "reference-missing":
      return createNegativeImport("invalid-reference");
    case "civilization-half-state":
      return createNegativeImport("half-state");
    case "world-bounds-mismatch":
      return createNegativeImport("world-bounds-tampered");
    case "authority-anchor-mismatch":
      return createNegativeImport("hq-anchor-tampered");
  }
}

export function createNegativeImport(caseId: string): string {
  switch (caseId) {
    case "malformed":
      return "{";
    case "v7":
      return createV7Import();
    case "future":
      return createFutureImport();
    case "content-mismatch":
      return createContentMismatchImport();
    case "rules-mismatch":
      return createRulesetMismatchImport();
    case "missing-definition":
      return mutateMvpV8Import("Missing definition", (save) => {
        delete save.headquarters;
      });
    case "missing-content":
      return mutateMvpV8Import("Missing content", (save) => {
        delete save.contentVersion;
      });
    case "invalid-reference":
      return mutateMvpV8Import("Invalid reference", (save) => {
        const targets = save.supplyTargets as Array<Record<string, unknown>>;
        targets[0] = {
          ...targets[0],
          targetId: "supply.invalid"
        };
      });
    case "half-state":
      return mutateMvpV8Import("Half state", (save) => {
        delete save.settlement;
      });
    case "world-bounds-tampered":
      return mutateMvpV8Import("World bounds", (save) => {
        const bounds = save.worldBounds as Record<string, unknown>;
        bounds.maxX = 999;
      });
    case "hq-anchor-tampered":
      return mutateMvpV8Import("HQ anchor", (save) => {
        const headquarters = save.headquarters as Record<string, unknown>;
        headquarters.position = { x: 999, y: 999 };
      });
    case "settlement-anchor-tampered":
      return mutateMvpV8Import("Settlement anchor", (save) => {
        const settlement = save.settlement as Record<string, unknown>;
        settlement.position = { x: 999, y: 999 };
      });
    case "validated-state-cross-definition-reuse":
      return mutateMvpV8Import("Cross definition", (save) => {
        const settlement = save.settlement as Record<string, unknown>;
        settlement.definitionId = "settlement.invalid-definition";
      });
    case "post-brand-mutation":
      return mutateMvpV8Import("Post brand", (save) => {
        save.scenarioId = "scenario.post-brand";
      });
    default:
      throw new Error(`Unsupported Q-SAVE v2 case ${caseId}`);
  }
}

function mutateMvpV8Import(
  slotName: string,
  mutate: (save: Record<string, unknown>) => void
): string {
  const save = JSON.parse(createMvpV8Serialized()) as Record<
    string,
    unknown
  >;
  mutate(save);
  return createImportEnvelope(slotName, JSON.stringify(save));
}

export function failureError(stage: Phase): {
  readonly stage: Phase;
  readonly operation: "write" | "create" | "read" | "validate" | "commit" | "delete";
  readonly code: string;
} {
  switch (stage) {
    case "pre-save":
      return { stage, operation: "write", code: "pre-save-write-failed" };
    case "create":
      return { stage, operation: "create", code: "create-failed" };
    case "read":
      return { stage, operation: "read", code: "read-back-failed" };
    case "validate":
      return { stage, operation: "validate", code: "sim-validation-failed" };
    case "commit":
      return { stage, operation: "commit", code: "atomic-commit-failed" };
    case "cleanup":
      return { stage, operation: "delete", code: "cleanup-delete-failed" };
  }
}
