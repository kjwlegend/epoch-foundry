import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { MVP_CIVILIZATION_DEFINITION } from "@fluxloom/content";
import { CURRENT_MVP_SAVE_SCHEMA_VERSION } from "@fluxloom/sim";
import { evaluateSave } from "../../playtest/mvp-save-evaluator";
import { loadMvpSaveBoundaryProbe } from "../mvp-v8-protection-candidate-loader";
import { runMvpV8ProtectionPreflight } from "../mvp-v8-protection-preflight";
import type { MvpV8ProtectionProbe } from "../mvp-v8-protection-cases";

describe("MVP Save v2 protection boundary", () => {
  it("returns versioned missing evidence without a real B1 Browser/IDB candidate", async () => {
    const evidence = await runMvpV8ProtectionPreflight();
    expect(evidence.evidenceVersion).toBe(2);
    expect(evidence.coverage).toBe("missing");
    expect(evaluateSave(evidence).status).toBe("INSUFFICIENT-EVIDENCE");
  });

  it("rejects a legacy evidenceVersion=1 save-boundary probe", async () => {
    const legacyProbe = { evidenceVersion: 1, collectValidImport: async () => null } as unknown as MvpV8ProtectionProbe;
    const evidence = await runMvpV8ProtectionPreflight({ probe: legacyProbe });
    expect(evidence.evidenceVersion).toBe(2);
    expect(evidence.coverage).toBe("missing");
    expect(evaluateSave(evidence).status).toBe("INSUFFICIENT-EVIDENCE");
  });

  it("fails closed when a probe carries the removed redundant top-level health flag", async () => {
    const probe = {
      evidenceVersion: 2,
      coverage: "measured",
      validationBoundary: "sim-validator",
      versions: {
        schemaVersion: CURRENT_MVP_SAVE_SCHEMA_VERSION,
        contentVersion: MVP_CIVILIZATION_DEFINITION.contentVersion,
        rulesetVersion: MVP_CIVILIZATION_DEFINITION.rulesetVersion,
        worldGenerationVersion: MVP_CIVILIZATION_DEFINITION.worldGenerationVersion,
        scenarioVersion: MVP_CIVILIZATION_DEFINITION.scenarioVersion
      },
      healthyActiveV8Before: false,
      collectLocalStorage: async () => null,
      collectIndexedDb: async () => null
    } as unknown as MvpV8ProtectionProbe;
    const evidence = await runMvpV8ProtectionPreflight({ probe });
    expect(evidence.coverage).toBe("missing");
    expect(evaluateSave(evidence).status).toBe("INSUFFICIENT-EVIDENCE");
  });

  it("dynamically loads the reviewed v2 B1 adapter contract for both backends", async () => {
    const directory = await mkdtemp(join(tmpdir(), "epoch-foundry-b1-adapter-"));
    const adapterPath = join(directory, "candidate.mjs");
    await writeFile(adapterPath, `
      export const evidenceVersion = 2;
      export const coverage = "measured";
      export const validationBoundary = "sim-validator";
      export const versions = {
        schemaVersion: ${CURRENT_MVP_SAVE_SCHEMA_VERSION},
        contentVersion: ${JSON.stringify(MVP_CIVILIZATION_DEFINITION.contentVersion)},
        rulesetVersion: ${JSON.stringify(MVP_CIVILIZATION_DEFINITION.rulesetVersion)},
        worldGenerationVersion: ${MVP_CIVILIZATION_DEFINITION.worldGenerationVersion},
        scenarioVersion: ${MVP_CIVILIZATION_DEFINITION.scenarioVersion}
      };
      const missingBackend = (backend) => ({
        backend,
        evidenceStatus: "insufficient-evidence",
        healthyActiveV8Before: null,
        transaction: {
          repositoryKind: "structural-fixture",
          atomicity: "missing",
          publicationCommit: "missing",
          repositoryCallCounts: null,
          writeDisabledAfterFailure: null,
          subsequentWritesRejected: null
        },
        validImport: null,
        invalidImports: [],
        preSaveFailure: null,
        stageFailures: [],
        postCommitCleanup: null
      });
      const collectLocalStorage = async () => missingBackend("browser-local-storage");
      const collectIndexedDb = async () => missingBackend("browser-indexeddb");
      export const createMvpSaveBoundaryProbe = async () => ({
        evidenceVersion,
        coverage,
        validationBoundary,
        versions,
        collectLocalStorage,
        collectIndexedDb
      });
    `);
    try {
      const probe = await loadMvpSaveBoundaryProbe(adapterPath);
      expect(probe).toBeDefined();
      if (!probe) throw new Error("dynamic v2 adapter did not load");
      const evidence = await runMvpV8ProtectionPreflight({ probe });
      expect(evidence.evidenceVersion).toBe(2);
      expect(evidence.localStorage?.backend).toBe("browser-local-storage");
      expect(evidence.indexedDb?.backend).toBe("browser-indexeddb");
      expect(evaluateSave(evidence).status).toBe("INSUFFICIENT-EVIDENCE");

      const driftedProbe = {
        ...probe,
        versions: {
          ...probe.versions,
          contentVersion: `${probe.versions.contentVersion}-drift`
        }
      };
      const driftedEvidence = await runMvpV8ProtectionPreflight({ probe: driftedProbe });
      const driftedResult = evaluateSave(driftedEvidence);
      expect(driftedResult.status).toBe("FAIL");
      expect(driftedResult.details.join(" ")).toContain("field=contentVersion");

      const nullVersionProbe = {
        ...probe,
        versions: { ...probe.versions, schemaVersion: null }
      };
      const nullVersionEvidence = await runMvpV8ProtectionPreflight({ probe: nullVersionProbe });
      const nullVersionResult = evaluateSave(nullVersionEvidence);
      expect(nullVersionResult.status).toBe("INSUFFICIENT-EVIDENCE");
      expect(nullVersionResult.details.join(" ")).toContain("anchor=schemaVersion");
      expect(evaluateSave(evidence).status).toBe("INSUFFICIENT-EVIDENCE");
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });
});
