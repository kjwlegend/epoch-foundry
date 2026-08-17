import { randomUUID } from "node:crypto";
import { mkdir, rename, rm } from "node:fs/promises";
import {
  SpriteOutputLease,
  type SpriteOutputFileOperations,
  type SpriteOutputJournalPhase,
  type SpriteOutputTransactionPaths,
  type SpriteOutputVerificationPhase
} from "./sprite-output-lease";
import {
  assertSpriteTransactionPathsUnused,
  collectSpriteOutputFailure,
  createSpriteOutputTransactionPaths,
  existingSpriteOutputKind,
  normalizeSpriteOutputFiles,
  resolveSpriteTransactionOutputRoot,
  writeSpriteOutputFiles,
  type SpriteOutputContent
} from "./sprite-output-transaction-files";

export {
  assertSpriteOutputLeaseFree,
  markSpriteOutputLeaseStaleForTests,
  recoverStaleSpriteOutputLease
} from "./sprite-output-lease";
export type {
  SpriteOutputJournalPhase,
  SpriteOutputTransactionPaths,
  SpriteOutputVerificationPhase
} from "./sprite-output-lease";
export type { SpriteOutputContent } from "./sprite-output-transaction-files";

export type SpriteOutputInstallStep =
  | "before-backup"
  | "after-backup"
  | "after-install"
  | "after-post-install-verify"
  | "before-backup-cleanup";

export type SpriteOutputCrashPoint =
  | Exclude<SpriteOutputJournalPhase, "acquired">
  | "after-backup-rename-before-journal"
  | "after-install-rename-before-journal"
  | "after-backup-cleanup-before-journal";

export interface PublishSpriteCandidateBundleInput {
  readonly outputRoot: string;
  readonly files: ReadonlyMap<string, SpriteOutputContent>;
  readonly verifyBundle: (
    bundleRoot: string,
    phase: SpriteOutputVerificationPhase
  ) => void | Promise<void>;
  readonly onInstallStep?: (
    step: SpriteOutputInstallStep,
    paths: SpriteOutputTransactionPaths
  ) => void | Promise<void>;
}

export interface SpriteOutputTransactionResult {
  readonly outputRoot: string;
  readonly files: readonly string[];
  readonly stagingVerified: true;
  readonly installedVerified: true;
}

export type SpriteOutputTransactionFileOperations = SpriteOutputFileOperations;

const DEFAULT_FILE_OPERATIONS: SpriteOutputTransactionFileOperations = {
  rename,
  rm
};

/**
 * Publishes one complete candidate directory. Inputs are sorted by code-point
 * path order before writing, and no wall-clock value enters the bundle.
 */
export async function publishSpriteCandidateBundle(
  input: PublishSpriteCandidateBundleInput
): Promise<SpriteOutputTransactionResult> {
  return publishSpriteCandidateBundleWithFileOperations(
    input,
    DEFAULT_FILE_OPERATIONS
  );
}

/** Direct-import test seam for deterministic filesystem-failure injection. */
export async function publishSpriteCandidateBundleForTests(
  input: PublishSpriteCandidateBundleInput,
  operations: Partial<SpriteOutputTransactionFileOperations>
): Promise<SpriteOutputTransactionResult> {
  return publishSpriteCandidateBundleWithFileOperations(input, {
    ...DEFAULT_FILE_OPERATIONS,
    ...operations
  });
}

/** Leaves journaled state in place at one phase to simulate process death. */
export async function publishSpriteCandidateBundleCrashForTests(
  input: PublishSpriteCandidateBundleInput,
  crashAt: SpriteOutputCrashPoint
): Promise<never> {
  await publishSpriteCandidateBundleWithFileOperations(
    input,
    DEFAULT_FILE_OPERATIONS,
    crashAt
  );
  throw new Error(`Expected simulated crash at ${crashAt}`);
}

async function publishSpriteCandidateBundleWithFileOperations(
  input: PublishSpriteCandidateBundleInput,
  operations: SpriteOutputTransactionFileOperations,
  crashAt?: SpriteOutputCrashPoint
): Promise<SpriteOutputTransactionResult> {
  const outputRoot = resolveSpriteTransactionOutputRoot(input.outputRoot);
  const files = normalizeSpriteOutputFiles(input.files);
  const runId = `${process.pid}-${randomUUID()}`;
  const paths = createSpriteOutputTransactionPaths(outputRoot, runId);
  const lease = await SpriteOutputLease.acquire({
    token: runId,
    paths,
    verifyBundle: input.verifyBundle,
    operations
  });
  let hadCurrent = false;
  let backedUp = false;
  let installed = false;

  try {
    await assertSpriteTransactionPathsUnused(paths);
    await mkdir(paths.stagingRoot);
    await writeSpriteOutputFiles(paths.stagingRoot, files);
    await input.verifyBundle(paths.stagingRoot, "staging");

    const current = await existingSpriteOutputKind(paths.outputRoot);
    hadCurrent = current === "directory";
    await recordPhase("staging-verified", hadCurrent);
    await input.onInstallStep?.("before-backup", paths);
    if (hadCurrent) {
      await recordPhase("before-backup-rename", hadCurrent);
      await operations.rename(paths.outputRoot, paths.backupRoot);
      backedUp = true;
      crashAfterOperation("after-backup-rename-before-journal");
      await recordPhase("after-backup-rename", hadCurrent);
    }
    await input.onInstallStep?.("after-backup", paths);

    await recordPhase("before-install-rename", hadCurrent);
    await operations.rename(paths.stagingRoot, paths.outputRoot);
    installed = true;
    crashAfterOperation("after-install-rename-before-journal");
    await recordPhase("after-install-rename", hadCurrent);
    await input.onInstallStep?.("after-install", paths);
    await input.verifyBundle(paths.outputRoot, "installed");
    await recordPhase("after-installed-verify", hadCurrent);
    await input.onInstallStep?.("after-post-install-verify", paths);
    await input.onInstallStep?.("before-backup-cleanup", paths);
    await recordPhase("before-backup-cleanup", hadCurrent);

    if (backedUp) {
      await operations.rm(paths.backupRoot, { recursive: true, force: true });
      backedUp = false;
      crashAfterOperation("after-backup-cleanup-before-journal");
    }
    await recordPhase("after-backup-cleanup", hadCurrent);
  } catch (error) {
    if (error instanceof SimulatedSpriteOutputCrash) throw error;
    const rollbackErrors: unknown[] = [];
    if (installed) {
      const removed = await collectSpriteOutputFailure(
        rollbackErrors,
        operations.rm(paths.outputRoot, { recursive: true, force: true })
      );
      if (removed) installed = false;
    }
    if (backedUp) {
      const restored = await collectSpriteOutputFailure(
        rollbackErrors,
        operations.rename(paths.backupRoot, paths.outputRoot)
      );
      if (restored) {
        backedUp = false;
        installed = false;
      }
    }
    await collectSpriteOutputFailure(
      rollbackErrors,
      operations.rm(paths.stagingRoot, { recursive: true, force: true })
    );
    // A failed rollback deliberately leaves the unique last-good backup and
    // install lock in place for diagnosis and to keep managed readers closed.
    if (rollbackErrors.length === 0) {
      await collectSpriteOutputFailure(rollbackErrors, lease.release());
    }
    if (rollbackErrors.length > 0) {
      throw new AggregateError(
        [error, ...rollbackErrors],
        "Sprite output transaction and rollback failed"
      );
    }
    throw error;
  }

  // At this point the installed bundle has passed the same verifier used for
  // staging and the old backup has been removed. Lease cleanup must not delete
  // that verified bundle if the lock itself was externally corrupted.
  await lease.release();
  return {
    outputRoot,
    files: files.map(({ relativePath }) => relativePath),
    stagingVerified: true,
    installedVerified: true
  };

  async function recordPhase(
    phase: SpriteOutputJournalPhase,
    current: boolean | null
  ): Promise<void> {
    await lease.setPhase(phase, current);
    if (crashAt === phase) throw new SimulatedSpriteOutputCrash(phase);
  }

  function crashAfterOperation(point: SpriteOutputCrashPoint): void {
    if (crashAt === point) throw new SimulatedSpriteOutputCrash(point);
  }
}

class SimulatedSpriteOutputCrash extends Error {
  constructor(point: SpriteOutputCrashPoint) {
    super(`Simulated sprite output process crash at ${point}`);
  }
}
