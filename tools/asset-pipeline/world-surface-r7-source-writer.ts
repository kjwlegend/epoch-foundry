import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import type { R7RgbImage } from "./world-surface-r7-corner-model";
import { writeR7HashManifests, verifyR7HashManifests, sha256R7 } from "./world-surface-r7-output-files";
import { R7OutputLease } from "./world-surface-r7-output-lease";
import { encodeR7SrgbPng } from "./world-surface-r7-png";
import {
  expectedR7Rgb,
  validateR7SrgbPngBytes,
  type R7ExpectedRgb,
  type ValidatedR7Png
} from "./world-surface-r7-png-validation";

export type R7InstallStep =
  | "before-backup"
  | "after-backup"
  | "after-install"
  | "after-post-install-verify"
  | "before-backup-cleanup";

export interface R7SourceWriterOptions {
  readonly runId?: string;
  readonly onInstallStep?: (
    step: R7InstallStep,
    paths: {
      readonly candidateRoot: string;
      readonly stagingRoot: string;
      readonly backupRoot: string;
    }
  ) => void | Promise<void>;
}

export class R7SourceWriter {
  readonly imageHashes: Record<string, string> = {};
  readonly imageValidations: Record<string, ValidatedR7Png> = {};
  readonly stagingRoot: string;
  readonly backupRoot: string;
  readonly lease: R7OutputLease;
  private readonly imageExpectations = new Map<string, R7ExpectedRgb>();
  private prepared = false;
  private closed = false;

  constructor(
    readonly candidateRoot: string,
    private readonly options: R7SourceWriterOptions = {}
  ) {
    const runId = options.runId ?? `${process.pid}-${randomUUID()}`;
    if (!/^[a-zA-Z0-9-]+$/.test(runId)) throw new Error(`Invalid R7 output run ID: ${runId}`);
    this.stagingRoot = `${candidateRoot}.staging-${runId}`;
    this.backupRoot = `${candidateRoot}.backup-${runId}`;
    this.lease = new R7OutputLease(candidateRoot, runId);
  }

  get explicitSrgbRgbOpaque(): boolean {
    const expectedCount = this.imageExpectations.size;
    return (
      expectedCount > 0 &&
      Object.keys(this.imageValidations).length === expectedCount &&
      Object.values(this.imageValidations).every(
        (validation) => validation.explicitSrgbRgbOpaque
      )
    );
  }

  async prepare(directories: readonly string[]): Promise<void> {
    if (this.prepared || this.closed) throw new Error("R7 source writer cannot be prepared twice");
    await this.lease.acquire();
    try {
      await mkdir(this.stagingRoot, { recursive: false });
      for (const directory of directories) {
        await mkdir(this.outputPath(directory), { recursive: true });
      }
      this.prepared = true;
    } catch (error) {
      await rm(this.stagingRoot, { recursive: true, force: true });
      await this.lease.release();
      throw error;
    }
  }

  async writeImage(relative: string, image: R7RgbImage): Promise<void> {
    this.assertWritable();
    const expected = expectedR7Rgb(image);
    const bytes = encodeR7SrgbPng(image);
    const filename = this.outputPath(relative);
    await writeFile(filename, bytes);
    const stagedBytes = await readFile(filename);
    this.imageExpectations.set(relative, expected);
    this.imageValidations[relative] = validateR7SrgbPngBytes(stagedBytes, expected);
    this.imageHashes[relative] = sha256R7(stagedBytes);
  }

  async writeJson(relative: string, value: unknown): Promise<void> {
    await this.writeText(relative, `${JSON.stringify(value, null, 2)}\n`);
  }

  async writeText(relative: string, value: string): Promise<void> {
    this.assertWritable();
    await writeFile(this.outputPath(relative), value);
  }

  async writeHashManifests(): Promise<void> {
    this.assertWritable();
    if (!this.explicitSrgbRgbOpaque) {
      throw new Error("R7 staged images have not all passed independent opaque-sRGB validation");
    }
    await writeR7HashManifests(this.stagingRoot);
    await this.verifyOutput(this.stagingRoot);
  }

  async finalize(): Promise<void> {
    this.assertWritable();
    await this.verifyOutput(this.stagingRoot);
    const hadCurrent = await exists(this.candidateRoot);
    let backedUp = false;
    let installed = false;
    try {
      await this.installStep("before-backup");
      if (hadCurrent) {
        await rename(this.candidateRoot, this.backupRoot);
        backedUp = true;
      }
      await this.installStep("after-backup");
      await rename(this.stagingRoot, this.candidateRoot);
      installed = true;
      await this.installStep("after-install");
      await this.verifyOutput(this.candidateRoot);
      await this.installStep("after-post-install-verify");
      await this.installStep("before-backup-cleanup");
      if (backedUp) await rm(this.backupRoot, { recursive: true, force: true });
    } catch (error) {
      const rollbackErrors: unknown[] = [];
      if (installed) {
        try {
          await rm(this.candidateRoot, { recursive: true, force: true });
        } catch (rollbackError) {
          rollbackErrors.push(rollbackError);
        }
      }
      if (backedUp && (await exists(this.backupRoot))) {
        try {
          await rename(this.backupRoot, this.candidateRoot);
          await verifyR7HashManifests(this.candidateRoot);
        } catch (rollbackError) {
          rollbackErrors.push(rollbackError);
        }
      }
      await rm(this.stagingRoot, { recursive: true, force: true }).catch((cleanupError) => {
        rollbackErrors.push(cleanupError);
      });
      await this.lease.release().catch((leaseError) => rollbackErrors.push(leaseError));
      this.closed = true;
      if (rollbackErrors.length > 0) {
        throw new AggregateError([error, ...rollbackErrors], "R7 install and rollback failed");
      }
      throw error;
    }
    // The verified candidate is committed once the backup is removed. Releasing the
    // lease is deliberately outside the rollback block: if lock cleanup itself fails,
    // preserve the installed last-good output instead of deleting it without a backup.
    this.closed = true;
    await this.lease.release();
  }

  async abort(): Promise<void> {
    if (this.closed) return;
    await rm(this.stagingRoot, { recursive: true, force: true });
    await rm(this.backupRoot, { recursive: true, force: true });
    await this.lease.release();
    this.closed = true;
  }

  private async verifyOutput(root: string): Promise<void> {
    await verifyR7HashManifests(root);
    for (const [relative, expected] of [...this.imageExpectations.entries()].sort(
      ([left], [right]) => left < right ? -1 : left > right ? 1 : 0
    )) {
      validateR7SrgbPngBytes(await readFile(path.join(root, relative)), expected);
    }
  }

  private outputPath(relative: string): string {
    if (
      relative.length === 0 ||
      path.isAbsolute(relative) ||
      relative.split(/[\\/]/).some((segment) => segment === "" || segment === "." || segment === "..")
    ) {
      throw new Error(`Invalid R7 output path: ${relative}`);
    }
    return path.join(this.stagingRoot, relative);
  }

  private assertWritable(): void {
    if (!this.prepared || this.closed) throw new Error("R7 source writer is not writable");
  }

  private async installStep(step: R7InstallStep): Promise<void> {
    await this.options.onInstallStep?.(step, {
      candidateRoot: this.candidateRoot,
      stagingRoot: this.stagingRoot,
      backupRoot: this.backupRoot
    });
  }
}

export async function withR7SourceWriter<T>(
  candidateRoot: string,
  directories: readonly string[],
  build: (writer: R7SourceWriter) => Promise<T>,
  options?: R7SourceWriterOptions
): Promise<T> {
  const writer = new R7SourceWriter(candidateRoot, options);
  await writer.prepare(directories);
  try {
    const result = await build(writer);
    await writer.finalize();
    return result;
  } catch (error) {
    await writer.abort();
    throw error;
  }
}

export { sha256R7 } from "./world-surface-r7-output-files";

async function exists(candidate: string): Promise<boolean> {
  try {
    await stat(candidate);
    return true;
  } catch (error) {
    if (isNodeError(error) && error.code === "ENOENT") return false;
    throw error;
  }
}

function isNodeError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && "code" in error;
}
