import { lstat, mkdir, rename, rm } from "node:fs/promises";
import path from "node:path";
import {
  atomicSpriteLeaseJson,
  readSpriteOutputLease,
  resolveSpriteOutputRoot,
  spritePathExists,
  spriteProcessIsAlive,
  type SpriteOutputFileOperations,
  type SpriteOutputJournalPhase,
  type SpriteOutputVerificationPhase,
  type SpriteOutputVerifier
} from "./sprite-output-journal";

export interface SpriteOutputRecoveryResult {
  readonly status: "absent" | "recovered";
  readonly action?:
    | "kept-output"
    | "restored-backup"
    | "completed-first-install"
    | "rolled-back-empty";
}

const OPERATIONS: SpriteOutputFileOperations = { rename, rm };
const FIRST_INSTALL_PHASES = new Set<SpriteOutputJournalPhase>([
  "before-install-rename",
  "after-install-rename",
  "after-installed-verify",
  "before-backup-cleanup",
  "after-backup-cleanup"
]);

export async function recoverStaleSpriteOutputLease(input: {
  readonly outputRoot: string;
  readonly verifyBundle: SpriteOutputVerifier;
}): Promise<SpriteOutputRecoveryResult> {
  return recoverSpriteOutputLeaseWithOperations(
    resolveSpriteOutputRoot(input.outputRoot),
    input.verifyBundle,
    OPERATIONS
  );
}

export async function recoverSpriteOutputLeaseWithOperations(
  outputRoot: string,
  verifyBundle: SpriteOutputVerifier,
  operations: SpriteOutputFileOperations
): Promise<SpriteOutputRecoveryResult> {
  const leaseRoot = `${outputRoot}.install-lock`;
  if (!(await spritePathExists(leaseRoot))) return { status: "absent" };
  const { owner, journal } = await readSpriteOutputLease(outputRoot);
  if (spriteProcessIsAlive(owner.pid)) {
    throw new Error(`Sprite output lease is already held by live pid ${owner.pid}`);
  }
  const recoveryRoot = path.join(leaseRoot, "recovery-lock");
  await mkdir(recoveryRoot).catch((error: unknown) => {
    throw new Error("Sprite output stale-lease recovery is already in progress", {
      cause: error
    });
  });

  const states = {
    output: await directoryState(journal.outputRoot),
    staging: await directoryState(journal.stagingRoot),
    backup: await directoryState(journal.backupRoot)
  };
  const outputValid = states.output &&
    await verifies(verifyBundle, journal.outputRoot, "installed");
  const stagingValid = states.staging &&
    await verifies(verifyBundle, journal.stagingRoot, "staging");
  const backupValid = states.backup &&
    await verifies(verifyBundle, journal.backupRoot, "installed");
  const committed = journal.phase === "after-installed-verify" ||
    journal.phase === "before-backup-cleanup" ||
    journal.phase === "after-backup-cleanup";
  let action: Exclude<SpriteOutputRecoveryResult["action"], undefined>;

  if (states.backup && !backupValid) {
    throw new Error("Sprite output recovery found an unverifiable backup; evidence retained");
  }
  if (backupValid && committed && outputValid) {
    await operations.rm(journal.backupRoot, { recursive: true, force: true });
    action = "kept-output";
  } else if (backupValid) {
    if (states.output) {
      await operations.rm(journal.outputRoot, { recursive: true, force: true });
    }
    await operations.rename(journal.backupRoot, journal.outputRoot);
    await verifyBundle(journal.outputRoot, "installed");
    action = "restored-backup";
  } else if (outputValid) {
    action = "kept-output";
  } else if (
    stagingValid &&
    journal.hadCurrent !== true &&
    FIRST_INSTALL_PHASES.has(journal.phase)
  ) {
    await operations.rename(journal.stagingRoot, journal.outputRoot);
    await verifyBundle(journal.outputRoot, "installed");
    action = "completed-first-install";
  } else if (!states.output && !states.backup) {
    action = "rolled-back-empty";
  } else {
    throw new Error("Sprite output recovery cannot prove a safe last-good bundle");
  }

  if (states.staging && action !== "completed-first-install") {
    await operations.rm(journal.stagingRoot, { recursive: true, force: true });
  }
  await operations.rm(leaseRoot, { recursive: true, force: true });
  return { status: "recovered", action };
}

/** Marks a simulated-crash lease stale; direct-import test seam only. */
export async function markSpriteOutputLeaseStaleForTests(
  outputRoot: string
): Promise<void> {
  const resolved = resolveSpriteOutputRoot(outputRoot);
  const { owner, journal, leaseRoot } = await readSpriteOutputLease(resolved);
  const pid = 99_999_999;
  await atomicSpriteLeaseJson(
    leaseRoot,
    "owner.json",
    { ...owner, pid },
    owner.token,
    OPERATIONS
  );
  await atomicSpriteLeaseJson(
    leaseRoot,
    "journal.json",
    { ...journal, pid },
    owner.token,
    OPERATIONS
  );
}

async function directoryState(candidate: string): Promise<boolean> {
  try {
    const stat = await lstat(candidate);
    if (!stat.isDirectory() || stat.isSymbolicLink()) {
      throw new Error(`Sprite recovery path must be a real directory: ${candidate}`);
    }
    return true;
  } catch (error) {
    if (isNodeError(error) && error.code === "ENOENT") return false;
    throw error;
  }
}

async function verifies(
  verify: SpriteOutputVerifier,
  root: string,
  phase: SpriteOutputVerificationPhase
): Promise<boolean> {
  try {
    await verify(root, phase);
    return true;
  } catch {
    return false;
  }
}

function isNodeError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && "code" in error;
}
