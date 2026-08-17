import { mkdir, rename, rm } from "node:fs/promises";
import path from "node:path";
import {
  atomicSpriteLeaseJson,
  readSpriteOutputLease,
  readSpriteOwnerLoose,
  resolveSpriteOutputRoot,
  spritePathExists,
  type SpriteOutputFileOperations,
  type SpriteOutputJournal,
  type SpriteOutputJournalPhase,
  type SpriteOutputTransactionPaths,
  type SpriteOutputVerifier
} from "./sprite-output-journal";
import {
  recoverSpriteOutputLeaseWithOperations,
  type SpriteOutputRecoveryResult
} from "./sprite-output-recovery";

export {
  markSpriteOutputLeaseStaleForTests,
  recoverStaleSpriteOutputLease
} from "./sprite-output-recovery";
export type { SpriteOutputRecoveryResult } from "./sprite-output-recovery";
export type {
  SpriteOutputFileOperations,
  SpriteOutputJournalPhase,
  SpriteOutputTransactionPaths,
  SpriteOutputVerificationPhase,
  SpriteOutputVerifier
} from "./sprite-output-journal";

const OPERATIONS: SpriteOutputFileOperations = { rename, rm };

export class SpriteOutputLease {
  private held = true;
  private journal: SpriteOutputJournal;

  private constructor(
    journal: SpriteOutputJournal,
    private readonly paths: SpriteOutputTransactionPaths,
    private readonly operations: SpriteOutputFileOperations
  ) {
    this.journal = journal;
  }

  static async acquire(input: {
    readonly token: string;
    readonly paths: SpriteOutputTransactionPaths;
    readonly verifyBundle: SpriteOutputVerifier;
    readonly operations?: SpriteOutputFileOperations;
  }): Promise<SpriteOutputLease> {
    const operations = input.operations ?? OPERATIONS;
    await mkdir(path.dirname(input.paths.outputRoot), { recursive: true });
    try {
      await mkdir(input.paths.leaseRoot);
    } catch (error) {
      if (!isNodeError(error) || error.code !== "EEXIST") throw error;
      await recoverSpriteOutputLeaseWithOperations(
        input.paths.outputRoot,
        input.verifyBundle,
        operations
      );
      await mkdir(input.paths.leaseRoot);
    }
    const journal: SpriteOutputJournal = {
      schemaVersion: 1,
      token: input.token,
      pid: process.pid,
      outputRoot: input.paths.outputRoot,
      stagingRoot: input.paths.stagingRoot,
      backupRoot: input.paths.backupRoot,
      phase: "acquired",
      hadCurrent: null
    };
    try {
      await atomicSpriteLeaseJson(
        input.paths.leaseRoot,
        "owner.json",
        { schemaVersion: 1, token: input.token, pid: process.pid },
        input.token,
        operations
      );
      await atomicSpriteLeaseJson(
        input.paths.leaseRoot,
        "journal.json",
        journal,
        input.token,
        operations
      );
    } catch (error) {
      await operations.rm(input.paths.leaseRoot, { recursive: true, force: true });
      throw error;
    }
    return new SpriteOutputLease(journal, input.paths, operations);
  }

  async setPhase(
    phase: SpriteOutputJournalPhase,
    hadCurrent = this.journal.hadCurrent
  ): Promise<void> {
    this.journal = { ...this.journal, phase, hadCurrent };
    await atomicSpriteLeaseJson(
      this.paths.leaseRoot,
      "journal.json",
      this.journal,
      this.journal.token,
      this.operations
    );
  }

  async release(): Promise<void> {
    if (!this.held) return;
    const { owner, journal } = await readSpriteOutputLease(this.paths.outputRoot);
    if (owner.token !== this.journal.token || journal.token !== this.journal.token) {
      throw new Error(`Sprite output lease ownership changed for ${this.paths.outputRoot}`);
    }
    await this.operations.rm(this.paths.leaseRoot, { recursive: true, force: true });
    this.held = false;
  }
}

/** Managed readers never mutate a held lease, including a stale one. */
export async function assertSpriteOutputLeaseFree(outputRoot: string): Promise<void> {
  const resolved = resolveSpriteOutputRoot(outputRoot);
  const leaseRoot = `${resolved}.install-lock`;
  if (!(await spritePathExists(leaseRoot))) return;
  const owner = await readSpriteOwnerLoose(leaseRoot);
  throw new Error(
    `Sprite output is being installed for ${resolved}${owner ? ` by ${owner}` : ""}`
  );
}

export async function recoverSpriteOutputLeaseForAcquire(input: {
  readonly outputRoot: string;
  readonly verifyBundle: SpriteOutputVerifier;
  readonly operations?: SpriteOutputFileOperations;
}): Promise<SpriteOutputRecoveryResult> {
  return recoverSpriteOutputLeaseWithOperations(
    resolveSpriteOutputRoot(input.outputRoot),
    input.verifyBundle,
    input.operations ?? OPERATIONS
  );
}

function isNodeError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && "code" in error;
}
