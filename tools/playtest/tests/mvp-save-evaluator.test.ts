import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { MVP_CIVILIZATION_DEFINITION } from "@fluxloom/content";
import { CURRENT_MVP_SAVE_SCHEMA_VERSION } from "@fluxloom/sim";
import { inspectMvpBaselineRuntime } from "../mvp-era-transition-baseline";
import { evaluateSave, type MvpSaveEvidence } from "../mvp-save-evaluator";
import type {
  MvpV2BackendEvidence,
  MvpV2FailureStage,
  MvpV2FailureStageEvidence,
  MvpV2InvalidCaseId,
  MvpV2PostCommitCleanupEvidence,
  MvpV2StorageSnapshot,
  MvpV2TransactionEvidence
} from "../mvp-save-evidence-contract";
import {
  MVP_V2_POST_COMMIT_CLEANUP_FAILURE_CASE_ID,
  MVP_V2_INVALID_CASE_IDS,
  type MvpV2SaveTransactionPhase,
  type MvpV2SaveOperation
} from "../mvp-save-evidence-contract";
import { runMvpEraTransitionPreflight } from "../mvp-era-transition-preflight";
import { MvpV8ProtectionRepositoryFixture } from "../../save-benchmark/mvp-v8-protection-repository";

type V2Snapshot = MvpV2StorageSnapshot;
type BackendKey = "localStorage" | "indexedDb";

describe("MVP Save/Session QA v2 evaluator", () => {
  it.each([undefined, { evidenceVersion: 1 }, { evidenceVersion: 2, validImport: {} }])(
    "fails closed as INSUFFICIENT-EVIDENCE for %j",
    (evidence) => {
      const result = evaluateSave(evidence);
      expect(result.status).toBe("INSUFFICIENT-EVIDENCE");
      expect(result.status).not.toBe("PASS");
      expect(result.status).not.toBe("FAIL");
    }
  );

  it("requires v2 when evaluating the full baseline gate", () => {
    const baseline = inspectMvpBaselineRuntime();
    const result = evaluateSave(baseline);
    expect(result.status).toBe("INSUFFICIENT-EVIDENCE");
    expect(result.summary).toMatch(/v2/i);
    expect(evaluateSave({
      ...baseline,
      save: {
        evidenceVersion: 1,
        currentSlotUnwritten: true,
        currentPayloadUnchanged: true,
        existingSlotsUnwritten: true
      }
    }).status).toBe("INSUFFICIENT-EVIDENCE");
  });

  it("routes the versioned Save member through the main Era preflight REQ-005", async () => {
    const baseline = inspectMvpBaselineRuntime();
    const verdict = await runMvpEraTransitionPreflight({
      independentEvidence: {
        ...baseline,
        source: "candidate-adapter",
        provenance: {
          verification: "qa-independent-probe",
          probeId: "save-v2-main-preflight",
          measuredAtIso: null,
          measuredRequirements: ["REQ-V5-MVP-005"]
        },
        save: passingEvidence()
      }
    });
    expect(verdict.results.find(({ id }) => id === "REQ-V5-MVP-005")?.status).toBe("PASS");
  });

  it("passes only when both measured backends provide the atomic commit contract", () => {
    expect(evaluateSave(passingEvidence()).status).toBe("PASS");
    expect(evaluateSave({ ...passingEvidence(), indexedDb: null }).status).toBe("INSUFFICIENT-EVIDENCE");
    expect(evaluateSave({ ...passingEvidence(), localStorage: null }).status).toBe("INSUFFICIENT-EVIDENCE");
  });

  it("rejects the removed redundant top-level health field on direct and full-gate inputs", () => {
    const evidence = passingEvidence();
    expect(evaluateSave({ ...evidence, healthyActiveV8Before: true } as unknown).status).toBe("INSUFFICIENT-EVIDENCE");
    const baseline = inspectMvpBaselineRuntime();
    expect(evaluateSave({ ...baseline, save: { ...evidence, healthyActiveV8Before: true } }).status).toBe("INSUFFICIENT-EVIDENCE");
  });

  it("requires exact backend identity in top-level and nested transactions", () => {
    const evidence = passingEvidence();
    expect(evaluateSave({
      ...evidence,
      localStorage: { ...evidence.localStorage!, backend: "browser-indexeddb" }
    } as unknown).status).toBe("FAIL");
    expect(evaluateSave({
      ...evidence,
      indexedDb: {
        ...evidence.indexedDb!,
        validImport: {
          ...evidence.indexedDb!.validImport!,
          transaction: { ...evidence.indexedDb!.validImport!.transaction, repositoryKind: "browser-local-storage" }
        }
      }
    } as unknown).status).toBe("FAIL");
  });

  it("fails closed when measured version anchors are null", () => {
    const evidence = passingEvidence();
    expect(evaluateSave({ ...evidence, versions: { ...evidence.versions, schemaVersion: null } }).status).toBe("INSUFFICIENT-EVIDENCE");
    expect(evaluateSave({
      ...evidence,
      versions: { schemaVersion: null, contentVersion: null, rulesetVersion: null, worldGenerationVersion: null, scenarioVersion: null }
    }).status).toBe("INSUFFICIENT-EVIDENCE");
    expect(evaluateSave({
      ...evidence,
      versions: { ...evidence.versions, schemaVersion: null },
      indexedDb: null
    }).status).toBe("INSUFFICIENT-EVIDENCE");
  });

  it.each([
    "schemaVersion",
    "contentVersion",
    "rulesetVersion",
    "worldGenerationVersion",
    "scenarioVersion"
  ] as const)("rejects canonical version drift in %s", (field) => {
    const evidence = passingEvidence();
    const wrong = {
      ...evidence.versions,
      [field]: field === "schemaVersion" || field === "worldGenerationVersion" || field === "scenarioVersion"
        ? (evidence.versions[field] as number) + 1
        : `${evidence.versions[field]}-wrong`
    };
    const result = evaluateSave({ ...evidence, versions: wrong });
    expect(result.status).toBe("FAIL");
    expect(result.details.join(" ")).toContain(`field=${field}`);
  });

  it("rejects a synchronized wrong version tuple and routes canonical mismatch through main preflight", async () => {
    const evidence = passingEvidence();
    const wrong = {
      schemaVersion: CURRENT_MVP_SAVE_SCHEMA_VERSION + 1,
      contentVersion: `${MVP_CIVILIZATION_DEFINITION.contentVersion}-wrong`,
      rulesetVersion: `${MVP_CIVILIZATION_DEFINITION.rulesetVersion}-future`,
      worldGenerationVersion: MVP_CIVILIZATION_DEFINITION.worldGenerationVersion + 999,
      scenarioVersion: MVP_CIVILIZATION_DEFINITION.scenarioVersion + 99
    };
    const direct = evaluateSave({ ...evidence, versions: wrong });
    expect(direct.status).toBe("FAIL");
    expect(direct.details[0]).toMatch(/field=schemaVersion/);
    const baseline = inspectMvpBaselineRuntime();
    const verdict = await runMvpEraTransitionPreflight({
      independentEvidence: {
        ...baseline,
        source: "candidate-adapter",
        provenance: {
          verification: "qa-independent-probe",
          probeId: "save-v2-version-drift",
          measuredAtIso: null,
          measuredRequirements: ["REQ-V5-MVP-005"]
        },
        save: { ...evidence, versions: wrong }
      }
    });
    expect(verdict.results.find(({ id }) => id === "REQ-V5-MVP-005")?.status).toBe("FAIL");
  });

  it("prioritizes a non-null version drift over another null anchor", async () => {
    const evidence = passingEvidence();
    const mixed = {
      ...evidence.versions,
      schemaVersion: null,
      contentVersion: `${MVP_CIVILIZATION_DEFINITION.contentVersion}-drift`
    };
    const direct = evaluateSave({ ...evidence, versions: mixed });
    expect(direct.status).toBe("FAIL");
    expect(direct.details[0]).toContain("field=contentVersion");
    const baseline = inspectMvpBaselineRuntime();
    const verdict = await runMvpEraTransitionPreflight({
      independentEvidence: {
        ...baseline,
        source: "candidate-adapter",
        provenance: {
          verification: "qa-independent-probe",
          probeId: "save-v2-mixed-version-anchor",
          measuredAtIso: null,
          measuredRequirements: ["REQ-V5-MVP-005"]
        },
        save: { ...evidence, versions: mixed }
      }
    });
    expect(verdict.results.find(({ id }) => id === "REQ-V5-MVP-005")?.status).toBe("FAIL");
  });

  it("rejects an unknown extra invalid-import case", () => {
    const evidence = passingEvidence();
    const extra = {
      ...evidence.localStorage!.invalidImports[0]!,
      caseId: "unknown-extra-invalid-case"
    };
    expect(evaluateSave({
      ...evidence,
      localStorage: {
        ...evidence.localStorage!,
        invalidImports: [...evidence.localStorage!.invalidImports, extra]
      }
    } as unknown).status).toBe("FAIL");
  });

  it("requires REQ-005 provenance on a full-gate Save v2 member", async () => {
    const baseline = inspectMvpBaselineRuntime();
    const fullGate = {
      ...baseline,
      source: "candidate-adapter" as const,
      provenance: {
        ...baseline.provenance,
        verification: "qa-independent-probe" as const,
        probeId: "save-v2-provenance-missing-req005",
        measuredRequirements: ["REQ-V5-MVP-001"] as const
      },
      save: passingEvidence()
    };
    expect(evaluateSave(fullGate).status).toBe("INSUFFICIENT-EVIDENCE");
    const verdict = await runMvpEraTransitionPreflight({ independentEvidence: fullGate });
    expect(verdict.results.find(({ id }) => id === "REQ-V5-MVP-005")?.status).toBe("INSUFFICIENT-EVIDENCE");
  });

  it("rejects hidden repository calls when counts exceed ordered observations", () => {
    const evidence = passingEvidence();
    expect(evaluateSave({
      ...evidence,
      localStorage: {
        ...evidence.localStorage!,
        transaction: {
          ...evidence.localStorage!.transaction,
          repositoryCallCounts: { write: 99, create: 88, read: 77, validate: 66, commit: 55, delete: 44 }
        }
      }
    }).status).toBe("FAIL");
    const failure = evidence.indexedDb!.stageFailures.find(({ stage }) => stage === "read")!;
    expect(evaluateSave({
      ...evidence,
      indexedDb: {
        ...evidence.indexedDb!,
        stageFailures: evidence.indexedDb!.stageFailures.map((candidate) => candidate.stage === "read"
          ? { ...candidate, transaction: { ...failure.transaction, repositoryCallCounts: { write: 9, create: 8, read: 7, validate: 6, commit: 5, delete: 4 } } }
          : candidate)
      }
    }).status).toBe("FAIL");
  });

  it("accepts one atomic publication+activation observation, never a fake two-step boundary", () => {
    const evidence = passingEvidence();
    for (const backend of ["localStorage", "indexedDb"] as const) {
      const valid = evidence[backend]!.validImport!;
      const commitIndex = valid.writeObservations.length - 1;
      expect(valid.writeObservations[commitIndex]!.phase).toBe("commit");
      expect(valid.writeObservations[commitIndex]!.activeSlotId).toBe(valid.createdSlotId);
      expect(valid.writeObservations[commitIndex]!.visibleSlotIds).toContain(valid.createdSlotId);
      expect(valid.writeObservations[commitIndex]!.committed).toBe(true);
      const fakeTwoStep = {
        ...evidence,
        [backend]: {
          ...evidence[backend]!,
          validImport: {
            ...valid,
            writeObservations: valid.writeObservations.map((observation, index) =>
              index === commitIndex
                ? { ...observation, activeSlotId: valid.before!.activeSlotId }
                : observation
            )
          }
        }
      } as MvpSaveEvidence;
      expect(evaluateSave(fakeTwoStep).status).toBe("FAIL");

      const fakePreCommit = {
        ...evidence,
        [backend]: {
          ...evidence[backend]!,
          validImport: {
            ...valid,
            writeObservations: valid.writeObservations.map((observation, index) =>
              index === 1 ? { ...observation, committed: true } : observation
            )
          }
        }
      } as MvpSaveEvidence;
      expect(evaluateSave(fakePreCommit).status).toBe("FAIL");
    }
  });

  it("requires the complete stable invalid-import case set", () => {
    const evidence = passingEvidence();
    for (const backend of ["localStorage", "indexedDb"] as const) {
      const invalid = evidence[backend]!.invalidImports;
      expect(invalid.map(({ caseId }) => caseId)).toEqual([...MVP_V2_INVALID_CASE_IDS]);
      const missingCase = invalid.filter(({ caseId }) => caseId !== "future-version");
      expect(evaluateSave({
        ...evidence,
        [backend]: { ...evidence[backend]!, invalidImports: missingCase }
      } as MvpSaveEvidence).status).toBe("INSUFFICIENT-EVIDENCE");
    }
  });

  it("requires zero repository calls and unchanged bytes for every invalid case", () => {
    const evidence = passingEvidence();
    const invalid = evidence.localStorage!.invalidImports;
    const changed = invalid.map((candidate) => candidate.caseId === "reference-missing"
      ? {
          ...candidate,
          transaction: { ...candidate.transaction, repositoryCallCounts: { ...zeroCalls(), read: 1 } }
        }
      : candidate);
    expect(evaluateSave({ ...evidence, localStorage: { ...evidence.localStorage!, invalidImports: changed } }).status).toBe("FAIL");
  });

  it("requires V7 raw, canonical, backup, name and export preservation", () => {
    const evidence = passingEvidence();
    const v7 = evidence.indexedDb!.invalidImports.find(({ caseId }) => caseId === "protected-v7")!;
    expect(v7.v7Protection).not.toBeNull();
    expect(evaluateSave({
      ...evidence,
      indexedDb: {
        ...evidence.indexedDb!,
        invalidImports: evidence.indexedDb!.invalidImports.map((candidate) =>
          candidate.caseId === "protected-v7"
            ? { ...candidate, v7Protection: { ...candidate.v7Protection!, export: { ...candidate.v7Protection!.export, exactByteMatch: false } } }
            : candidate
        )
      }
    }).status).toBe("FAIL");
  });

  it("keeps localStorage rollback-failed write-disabled and allows normal commit evidence", () => {
    const evidence = passingEvidence();
    const commit = evidence.localStorage!.stageFailures.find(({ stage }) => stage === "commit")!;
    expect(commit.rollbackFailed).toBe(true);
    expect(commit.transaction.writeDisabledAfterFailure).toBe(true);
    expect(commit.transaction.subsequentWritesRejected).toBe(true);
    expect(evaluateSave({
      ...evidence,
      localStorage: {
        ...evidence.localStorage!,
        stageFailures: evidence.localStorage!.stageFailures.map((failure) =>
          failure.stage === "commit"
            ? { ...failure, transaction: { ...failure.transaction, writeDisabledAfterFailure: false } }
            : failure
        )
      }
    }).status).toBe("FAIL");
  });

  it("rejects a failure that self-reports committed at the stage or observation", () => {
    const evidence = passingEvidence();
    const committedFailure = evidence.localStorage!.stageFailures.map((failure) =>
      failure.stage === "read" ? { ...failure, committed: true } : failure
    );
    expect(evaluateSave({
      ...evidence,
      localStorage: { ...evidence.localStorage!, stageFailures: committedFailure }
    }).status).toBe("FAIL");

    const committedObservation = evidence.indexedDb!.stageFailures.map((failure) =>
      failure.stage === "read"
        ? { ...failure, writeObservations: failure.writeObservations.map((observation) => ({ ...observation, committed: true })) }
        : failure
    );
    expect(evaluateSave({
      ...evidence,
      indexedDb: { ...evidence.indexedDb!, stageFailures: committedObservation }
    }).status).toBe("FAIL");
  });

  it("requires a committed successful prefix and strictly increasing failure order", () => {
    const evidence = passingEvidence();
    const prefixNotCommitted = evidence.localStorage!.stageFailures.map((failure) =>
      failure.stage === "read"
        ? { ...failure, writeObservations: failure.writeObservations.map((observation, index) => index === 0 ? { ...observation, committed: false } : observation) }
        : failure
    );
    expect(evaluateSave({
      ...evidence,
      localStorage: { ...evidence.localStorage!, stageFailures: prefixNotCommitted }
    }).status).toBe("FAIL");

    const descendingOrder = evidence.indexedDb!.stageFailures.map((failure) =>
      failure.stage === "validate"
        ? { ...failure, writeObservations: failure.writeObservations.map((observation, index) => ({ ...observation, order: index === 1 ? 1 : observation.order })) }
        : failure
    );
    expect(evaluateSave({
      ...evidence,
      indexedDb: { ...evidence.indexedDb!, stageFailures: descendingOrder }
    }).status).toBe("FAIL");
  });

  it("models localStorage cleanup after the committed publication+activation", () => {
    const evidence = passingEvidence();
    expect(evaluateSave({
      ...evidence,
      localStorage: { ...evidence.localStorage!, postCommitCleanup: null }
    }).status).toBe("INSUFFICIENT-EVIDENCE");
    expect(evaluateSave({
      ...evidence,
      localStorage: {
        ...evidence.localStorage!,
        postCommitCleanup: {
          ...evidence.localStorage!.postCommitCleanup!,
          pendingSlotId: "slot.cleanup-orphan",
          pendingSlotRemoved: false,
          pendingSlotUnindexed: true,
          pendingSlotReturned: false,
          writeObservations: [{
            ...evidence.localStorage!.postCommitCleanup!.writeObservations[0]!,
            targetSlotId: "slot.cleanup-orphan"
          }]
        }
      }
    }).status).toBe("PASS");

    const visible = {
      ...evidence.localStorage!.postCommitCleanup!,
      pendingSlotId: "slot.cleanup-orphan",
      pendingSlotRemoved: false,
      pendingSlotUnindexed: false,
      pendingSlotReturned: false,
      publicSlotExposed: true
    };
    expect(evaluateSave({
      ...evidence,
      localStorage: { ...evidence.localStorage!, postCommitCleanup: visible }
    }).status).toBe("FAIL");

    const oldState = storage("slot.active", ["slot.active", "slot.existing"], "old-cleanup-state");
    expect(evaluateSave({
      ...evidence,
      localStorage: {
        ...evidence.localStorage!,
        postCommitCleanup: { ...evidence.localStorage!.postCommitCleanup!, before: oldState, after: oldState }
      }
    }).status).toBe("FAIL");

    const idbOrphan = evidence.indexedDb!.stageFailures.map((failure) =>
      failure.stage === "commit"
        ? { ...failure, transientSlotId: "slot.idb-orphan", transientSlotRemoved: false, transientSlotUnindexed: true, transientSlotReturned: false }
        : failure
    );
    expect(evaluateSave({
      ...evidence,
      indexedDb: { ...evidence.indexedDb!, stageFailures: idbOrphan }
    }).status).toBe("FAIL");
  });

  it("rejects missing or inconsistent post-commit cleanup failure evidence", async () => {
    const evidence = passingEvidence();
    const cleanup = evidence.localStorage!.postCommitCleanup!;
    const success = {
      ...cleanup,
      committed: true,
      cleanupFailed: false,
      stageError: null,
      pendingSlotId: null,
      pendingSlotRemoved: true,
      pendingSlotUnindexed: false,
      pendingSlotReturned: false,
      writeObservations: [{ ...cleanup.writeObservations[0]!, committed: true }]
    };
    expect(evaluateSave({
      ...evidence,
      localStorage: { ...evidence.localStorage!, postCommitCleanup: { ...success, stageError: { stage: "cleanup", operation: "delete", code: "cleanup-delete-failed" } } }
    } as unknown).status).toBe("FAIL");

    expect(evaluateSave({
      ...evidence,
      localStorage: {
        ...evidence.localStorage!,
        postCommitCleanup: { ...cleanup, caseId: "cleanup-success-not-failure" }
      }
    } as unknown).status).toBe("INSUFFICIENT-EVIDENCE");
    expect(evaluateSave({
      ...evidence,
      localStorage: { ...evidence.localStorage!, postCommitCleanup: success }
    } as unknown).status).toBe("FAIL");
    expect(evaluateSave({
      ...evidence,
      localStorage: {
        ...evidence.localStorage!,
        postCommitCleanup: {
          ...success,
          pendingSlotId: "slot.cleanup-pending",
          pendingSlotRemoved: false,
          pendingSlotUnindexed: true,
          pendingSlotReturned: false
        }
      }
    } as unknown).status).toBe("FAIL");
    expect(evaluateSave({
      ...evidence,
      localStorage: {
        ...evidence.localStorage!,
        postCommitCleanup: {
          ...cleanup,
          stageError: { stage: "read", operation: "read", code: "read-back-failed" }
        }
      }
    } as unknown).status).toBe("FAIL");

    const baseline = inspectMvpBaselineRuntime();
    const missingVerdict = await runMvpEraTransitionPreflight({
      independentEvidence: {
        ...baseline,
        source: "candidate-adapter",
        provenance: {
          verification: "qa-independent-probe",
          probeId: "save-v2-cleanup-failure-missing",
          measuredAtIso: null,
          measuredRequirements: ["REQ-V5-MVP-005"]
        },
        save: {
          ...evidence,
          localStorage: { ...evidence.localStorage!, postCommitCleanup: null }
        }
      }
    });
    expect(missingVerdict.results.find(({ id }) => id === "REQ-V5-MVP-005")?.status).toBe("INSUFFICIENT-EVIDENCE");

    const successVerdict = await runMvpEraTransitionPreflight({
      independentEvidence: {
        ...baseline,
        source: "candidate-adapter",
        provenance: {
          verification: "qa-independent-probe",
          probeId: "save-v2-cleanup-success-substitution",
          measuredAtIso: null,
          measuredRequirements: ["REQ-V5-MVP-005"]
        },
        save: {
          ...evidence,
          localStorage: { ...evidence.localStorage!, postCommitCleanup: success }
        }
      }
    });
    expect(successVerdict.results.find(({ id }) => id === "REQ-V5-MVP-005")?.status).toBe("FAIL");
  });

  it("requires public success and no rollback or transaction failure after cleanup error", () => {
    const evidence = passingEvidence();
    for (const mutation of [
      { operationSucceeded: false },
      { rollbackAttempted: true },
      { transactionFailed: true },
      { transaction: { ...evidence.localStorage!.postCommitCleanup!.transaction, writeDisabledAfterFailure: true } }
    ]) {
      expect(evaluateSave({
        ...evidence,
        localStorage: {
          ...evidence.localStorage!,
          postCommitCleanup: { ...evidence.localStorage!.postCommitCleanup!, ...mutation }
        }
      } as unknown).status).toBe("FAIL");
    }
  });

  it("requires the named cleanup failure to retain only hidden unindexed pending residue", async () => {
    const evidence = passingEvidence();
    const cleanup = evidence.localStorage!.postCommitCleanup!;
    const invalidResidueProofs = [
      { pendingSlotId: null, pendingSlotRemoved: true, pendingSlotUnindexed: false, pendingSlotReturned: false },
      { pendingSlotId: "", pendingSlotRemoved: false, pendingSlotUnindexed: true, pendingSlotReturned: false },
      { pendingSlotId: "slot.cleanup-pending", pendingSlotRemoved: true, pendingSlotUnindexed: true, pendingSlotReturned: false },
      { pendingSlotId: "slot.cleanup-pending", pendingSlotRemoved: false, pendingSlotUnindexed: false, pendingSlotReturned: false },
      { pendingSlotId: "slot.cleanup-pending", pendingSlotRemoved: false, pendingSlotUnindexed: true, pendingSlotReturned: true }
    ];
    for (const residueProof of invalidResidueProofs) {
      expect(evaluateSave({
        ...evidence,
        localStorage: {
          ...evidence.localStorage!,
          postCommitCleanup: { ...cleanup, ...residueProof }
        }
      } as unknown).status).toBe("FAIL");
    }
    const mismatchedObservation = {
      ...cleanup,
      writeObservations: [{ ...cleanup.writeObservations[0]!, targetSlotId: "slot.other-pending" }]
    };
    expect(evaluateSave({
      ...evidence,
      localStorage: { ...evidence.localStorage!, postCommitCleanup: mismatchedObservation }
    } as unknown).status).toBe("FAIL");

    const baseline = inspectMvpBaselineRuntime();
    const verdict = await runMvpEraTransitionPreflight({
      independentEvidence: {
        ...baseline,
        source: "candidate-adapter",
        provenance: {
          verification: "qa-independent-probe",
          probeId: "save-v2-cleanup-failure-no-residue",
          measuredAtIso: null,
          measuredRequirements: ["REQ-V5-MVP-005"]
        },
        save: {
          ...evidence,
          localStorage: {
            ...evidence.localStorage!,
            postCommitCleanup: {
              ...cleanup,
              pendingSlotId: null,
              pendingSlotRemoved: true,
              pendingSlotUnindexed: false,
              pendingSlotReturned: false
            }
          }
        }
      }
    });
    expect(verdict.results.find(({ id }) => id === "REQ-V5-MVP-005")?.status).toBe("FAIL");

    const mismatchedVerdict = await runMvpEraTransitionPreflight({
      independentEvidence: {
        ...baseline,
        source: "candidate-adapter",
        provenance: {
          verification: "qa-independent-probe",
          probeId: "save-v2-cleanup-failure-target-mismatch",
          measuredAtIso: null,
          measuredRequirements: ["REQ-V5-MVP-005"]
        },
        save: {
          ...evidence,
          localStorage: { ...evidence.localStorage!, postCommitCleanup: mismatchedObservation }
        }
      }
    });
    expect(mismatchedVerdict.results.find(({ id }) => id === "REQ-V5-MVP-005")?.status).toBe("FAIL");
  });

  it("does not force IndexedDB abort through cleanup, activation, or write-disable", () => {
    const evidence = passingEvidence();
    const indexedDb = evidence.indexedDb!;
    expect(indexedDb.stageFailures.map(({ stage }) => stage)).toEqual([
      "pre-save", "create", "read", "validate", "commit"
    ]);
    for (const failure of indexedDb.stageFailures) {
      expect(failure.transaction.writeDisabledAfterFailure).toBe(false);
      expect(failure.transaction.subsequentWritesRejected).toBe(false);
      expect(failure.transientSlotId).toBeNull();
    }
    expect(evaluateSave(evidence).status).toBe("PASS");
  });

  it("does not let structural fixtures claim final measured B1 PASS", () => {
    const evidence = passingEvidence();
    const structural = (backend: BackendKey): MvpV2BackendEvidence => ({
      ...evidence[backend]!,
      evidenceStatus: "structural-only",
      transaction: {
        ...evidence[backend]!.transaction,
        repositoryKind: "structural-fixture",
        atomicity: "structural-only",
        publicationCommit: "structural-only"
      }
    });
    expect(evaluateSave({ ...evidence, localStorage: structural("localStorage"), indexedDb: structural("indexedDb") }).status).toBe("INSUFFICIENT-EVIDENCE");
  });

  it("rejects visible-index and active-slot inconsistencies", () => {
    const evidence = passingEvidence();
    const after = evidence.localStorage!.validImport!.after!;
    expect(evaluateSave({
      ...evidence,
      localStorage: {
        ...evidence.localStorage!,
        validImport: {
          ...evidence.localStorage!.validImport!,
          writeObservations: evidence.localStorage!.validImport!.writeObservations.map((observation, index, observations) =>
            index === observations.length - 1
              ? { ...observation, activeSlotId: evidence.localStorage!.validImport!.before!.activeSlotId }
              : observation
          )
        }
      }
    }).status).toBe("FAIL");

  });

  it("requires the original active slot to remain a healthy validated V8 slot", () => {
    const evidence = passingEvidence();
    const after = evidence.localStorage!.validImport!.after!;
    expect(evaluateSave({
      ...evidence,
      localStorage: {
        ...evidence.localStorage!,
        validImport: {
          ...evidence.localStorage!.validImport!,
          after: {
            ...after,
            slots: after.slots.map((slot) => slot.slotId === "slot.active"
              ? { ...slot, schemaVersion: 7, canonicalSha256: "corrupt" }
              : slot)
          }
        }
      }
    }).status).toBe("FAIL");

  });

  it("does not treat an empty measured canonical digest as healthy V8 evidence", () => {
    const evidence = passingEvidence();
    const before = evidence.localStorage!.validImport!.before!;
    expect(evaluateSave({
      ...evidence,
      localStorage: {
        ...evidence.localStorage!,
        validImport: {
          ...evidence.localStorage!.validImport!,
          before: {
            ...before,
            slots: before.slots.map((slot) => slot.slotId === before.activeSlotId ? { ...slot, canonicalSha256: "" } : slot)
          }
        }
      }
    } as unknown).status).toBe("INSUFFICIENT-EVIDENCE");
  });

  it("keeps createSlot caller compatibility while exposing an atomic fixture commit", () => {
    const repository = new MvpV8ProtectionRepositoryFixture();
    repository.seedSlot({ slotId: "slot.active", serialized: JSON.stringify({ schemaVersion: CURRENT_MVP_SAVE_SCHEMA_VERSION }), backup: null }, true);
    repository.createSlot("slot.created", JSON.stringify({ schemaVersion: CURRENT_MVP_SAVE_SCHEMA_VERSION }));
    expect(repository.visibleSlotIds()).toEqual(["slot.active"]);
    expect(repository.activeSlot()).toBe("slot.active");
    repository.commitSlot("slot.created");
    expect(repository.visibleSlotIds()).toEqual(["slot.active", "slot.created"]);
    expect(repository.activeSlot()).toBe("slot.created");
  });
});

function passingEvidence(): MvpSaveEvidence {
  return {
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
    localStorage: passingBackend("localStorage"),
    indexedDb: passingBackend("indexedDb")
  };
}

function passingBackend(backend: BackendKey): MvpV2BackendEvidence {
  const repositoryKind = backend === "localStorage" ? "browser-local-storage" : "browser-indexeddb";
  const before = storage("slot.active", ["slot.active", "slot.existing"], `${backend}:before`);
  const after = storage("slot.imported", ["slot.active", "slot.existing", "slot.imported"], `${backend}:after`);
  const transaction = transactionFor(backend, { write: 1, create: 1, read: 1, validate: 1, commit: 1, delete: 0 });
  return {
    backend: repositoryKind,
    evidenceStatus: "measured",
    healthyActiveV8Before: true,
    transaction,
    validImport: {
      accepted: true,
      fullValidationCompletedBeforeWrite: true,
      before,
      after,
      createdSlotId: "slot.imported",
      requestedExistingSlotId: "slot.existing",
      readBackValidated: true,
      exactReadBackPayloadMatch: true,
      transaction,
      writeObservations: [
        observation("pre-save", 1, "slot.active", "write", true, true, before),
        observation("create", 2, "slot.imported", "create", true, false, before),
        observation("read", 3, "slot.imported", "read", true, false, before),
        observation("validate", 4, "slot.imported", "validate", true, false, before),
        observation("commit", 5, "slot.imported", "commit", true, true, after)
      ]
    },
    invalidImports: MVP_V2_INVALID_CASE_IDS.map((caseId) => invalidImport(caseId, before, transactionFor(backend, zeroCalls()))),
    preSaveFailure: failure("pre-save", before, transactionFor(backend, failureCalls(backend, "pre-save")), backend),
    stageFailures: failureStages(backend, before),
    postCommitCleanup: backend === "localStorage" ? postCommitCleanup(after, transactionFor(backend, { write: 0, create: 0, read: 0, validate: 0, commit: 0, delete: 1 })) : null
  };
}

function failureStages(backend: BackendKey, snapshotValue: V2Snapshot): readonly MvpV2FailureStageEvidence[] {
  const stages: readonly MvpV2FailureStage[] = ["pre-save", "create", "read", "validate", "commit"];
  return stages.map((stage) => failure(stage, snapshotValue, transactionFor(backend, failureCalls(backend, stage)), backend));
}

function failure(
  stage: MvpV2FailureStage,
  snapshotValue: V2Snapshot,
  transaction: MvpV2TransactionEvidence,
  backend: BackendKey
): MvpV2FailureStageEvidence {
  const operation: MvpV2SaveOperation = stage === "pre-save" ? "write" : stage;
  const code = stage === "pre-save" ? "pre-save-write-failed" : stage === "create" ? "create-failed" : stage === "read" ? "read-back-failed" : stage === "validate" ? "sim-validation-failed" : "atomic-commit-failed";
  const failureTransaction = {
    ...transaction,
    writeDisabledAfterFailure: stage === "commit" && backend === "localStorage",
    subsequentWritesRejected: stage === "commit" && backend === "localStorage"
  };
  return {
    stage,
    attempted: true,
    committed: false,
    rollbackFailed: stage === "commit" && backend === "localStorage",
    stageError: { stage, operation, code } as MvpV2FailureStageEvidence["stageError"],
    before: snapshotValue,
    after: snapshotValue,
    sessionUnchanged: true,
    storageUnchanged: true,
    transientSlotId: null,
    transientSlotRemoved: null,
    transientSlotUnindexed: null,
    transientSlotReturned: null,
    publicSlotExposed: false,
    partialSlotActive: false,
    transaction: failureTransaction,
    writeObservations: failureObservations(stage, snapshotValue)
  };
}

function invalidImport(
  caseId: MvpV2InvalidCaseId,
  snapshotValue: V2Snapshot,
  transaction: MvpV2TransactionEvidence
) {
  return {
    caseId,
    reason: `rejected ${caseId}`,
    rejected: true,
    validationCompletedBeforeWrite: true,
    before: snapshotValue,
    after: snapshotValue,
    v7Protection: caseId === "protected-v7" ? v7Protection() : null,
    transaction,
    writeObservations: []
  } as const;
}

function transactionFor(
  backend: BackendKey,
  repositoryCallCounts: MvpV2TransactionEvidence["repositoryCallCounts"]
): MvpV2TransactionEvidence {
  return {
    repositoryKind: backend === "localStorage" ? "browser-local-storage" : "browser-indexeddb",
    atomicity: backend === "localStorage" ? "explicit-rollback" : "single-transaction",
    publicationCommit: backend === "localStorage" ? "index-key-atomic" : "single-transaction",
    repositoryCallCounts,
    writeDisabledAfterFailure: null,
    subsequentWritesRejected: null
  };
}

function failureCalls(backend: BackendKey, stage: MvpV2SaveTransactionPhase) {
  void backend;
  const stages: readonly MvpV2FailureStage[] = ["pre-save", "create", "read", "validate", "commit"];
  const counts = zeroCalls();
  for (const prefixStage of stages.slice(0, stages.indexOf(stage as MvpV2FailureStage) + 1)) {
    const operation = prefixStage === "pre-save" ? "write" : prefixStage;
    counts[operation] += 1;
  }
  return counts;
}

function failureObservations(stage: MvpV2FailureStage, snapshotValue: V2Snapshot) {
  const stages: readonly MvpV2FailureStage[] = ["pre-save", "create", "read", "validate", "commit"];
  const failedIndex = stages.indexOf(stage);
  return stages.slice(0, failedIndex + 1).map((phase, index) => {
    const operation: MvpV2SaveOperation = phase === "pre-save" ? "write" : phase;
    return observation(
      phase,
      index + 1,
      phase === "pre-save" ? "slot.active" : "slot.imported",
      operation,
      true,
      index < failedIndex,
      snapshotValue
    );
  });
}

function postCommitCleanup(
  committedSnapshot: V2Snapshot,
  transaction: MvpV2TransactionEvidence
): MvpV2PostCommitCleanupEvidence {
  return {
    caseId: MVP_V2_POST_COMMIT_CLEANUP_FAILURE_CASE_ID,
    operationSucceeded: true,
    rollbackAttempted: false,
    transactionFailed: false,
    attempted: true,
    committed: false,
    cleanupFailed: true,
    stageError: { stage: "cleanup", operation: "delete", code: "cleanup-delete-failed" },
    before: committedSnapshot,
    after: committedSnapshot,
    pendingSlotId: "slot.cleanup-pending",
    pendingSlotRemoved: false,
    pendingSlotUnindexed: true,
    pendingSlotReturned: false,
    publicSlotExposed: false,
    partialSlotActive: false,
    transaction: { ...transaction, writeDisabledAfterFailure: false, subsequentWritesRejected: false },
    writeObservations: [observation("cleanup", 1, "slot.cleanup-pending", "delete", true, false, committedSnapshot)]
  };
}

function observation(
  phase: MvpV2SaveTransactionPhase,
  order: number,
  targetSlotId: string,
  operation: MvpV2SaveOperation,
  attempted: boolean,
  committed: boolean,
  snapshotValue: V2Snapshot
) {
  return {
    phase,
    order,
    targetSlotId,
    operation,
    attempted,
    committed,
    schemaVersion: CURRENT_MVP_SAVE_SCHEMA_VERSION,
    activeSlotId: snapshotValue.activeSlotId,
    visibleSlotIds: snapshotValue.visibleSlotIds,
    visibleIndexHash: snapshotValue.visibleIndexHash
  } as const;
}

function storage(activeSlotId: string, visibleSlotIds: readonly string[], label: string): V2Snapshot {
  const slots = visibleSlotIds.map((slotId) => slot(slotId, slotId === "slot.imported" ? "imported" : slotId));
  return {
    activeSlotId,
    visibleSlotIds,
    visibleIndexHash: `index:${label}`,
    slots,
    storageHash: `storage:${label}`
  };
}

function slot(slotId: string, hash: string) {
  return {
    slotId,
    schemaVersion: CURRENT_MVP_SAVE_SCHEMA_VERSION,
    canonicalSha256: sha256(`canonical:${hash}`),
    backupSha256: sha256(`backup:${hash}`)
  };
}

function zeroCalls() {
  return { write: 0, create: 0, read: 0, validate: 0, commit: 0, delete: 0 };
}

function v7Protection() {
  const preserved = (value: string) => {
    const digest = sha256(value);
    return { beforeSha256: digest, afterSha256: digest, exactByteMatch: true, recoverable: true };
  };
  return {
    rawBytes: preserved("raw-v7"),
    canonicalSlot: preserved("canonical-v7"),
    backup: preserved("backup-v7"),
    nameMetadata: preserved("name-metadata-v7"),
    export: preserved("export-v7")
  };
}

function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}
