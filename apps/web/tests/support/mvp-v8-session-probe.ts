import { MVP_CIVILIZATION_DEFINITION } from "@fluxloom/content";
import { CURRENT_MVP_SAVE_SCHEMA_VERSION } from "@fluxloom/sim";
import {
  collectIndexedDb,
  collectLocalStorage
} from "./mvp-v8-browser-save-evidence";
import type {
  VersionEvidence
} from "./mvp-v8-session-fixtures";

export { collectRawHashDriftProof } from "./mvp-v8-browser-save-evidence";

export const evidenceVersion = 2 as const;

export async function createMvpSaveBoundaryProbe() {
  return {
    evidenceVersion,
    coverage: "measured" as const,
    validationBoundary: "sim-validator" as const,
    versions: canonicalVersions(),
    collectLocalStorage,
    collectIndexedDb
  };
}

function canonicalVersions(): VersionEvidence {
  return {
    schemaVersion: CURRENT_MVP_SAVE_SCHEMA_VERSION,
    contentVersion: MVP_CIVILIZATION_DEFINITION.contentVersion,
    rulesetVersion: MVP_CIVILIZATION_DEFINITION.rulesetVersion,
    worldGenerationVersion: MVP_CIVILIZATION_DEFINITION.worldGenerationVersion,
    scenarioVersion: MVP_CIVILIZATION_DEFINITION.scenarioVersion
  };
}
