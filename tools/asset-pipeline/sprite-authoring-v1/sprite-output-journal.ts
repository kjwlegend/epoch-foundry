import {
  lstat,
  open,
  readFile,
  rename,
  rm
} from "node:fs/promises";
import path from "node:path";

export type SpriteOutputVerificationPhase = "staging" | "installed";
export type SpriteOutputJournalPhase =
  | "acquired"
  | "staging-verified"
  | "before-backup-rename"
  | "after-backup-rename"
  | "before-install-rename"
  | "after-install-rename"
  | "after-installed-verify"
  | "before-backup-cleanup"
  | "after-backup-cleanup";

export interface SpriteOutputTransactionPaths {
  readonly outputRoot: string;
  readonly stagingRoot: string;
  readonly backupRoot: string;
  readonly leaseRoot: string;
}

export interface SpriteOutputFileOperations {
  readonly rename: typeof rename;
  readonly rm: typeof rm;
}

export type SpriteOutputVerifier = (
  bundleRoot: string,
  phase: SpriteOutputVerificationPhase
) => void | Promise<void>;

export interface SpriteOutputJournal {
  readonly schemaVersion: 1;
  readonly token: string;
  readonly pid: number;
  readonly outputRoot: string;
  readonly stagingRoot: string;
  readonly backupRoot: string;
  readonly phase: SpriteOutputJournalPhase;
  readonly hadCurrent: boolean | null;
}

export interface SpriteOutputLeaseOwner {
  readonly schemaVersion: 1;
  readonly token: string;
  readonly pid: number;
}

const PHASES = new Set<SpriteOutputJournalPhase>([
  "acquired",
  "staging-verified",
  "before-backup-rename",
  "after-backup-rename",
  "before-install-rename",
  "after-install-rename",
  "after-installed-verify",
  "before-backup-cleanup",
  "after-backup-cleanup"
]);

export async function atomicSpriteLeaseJson(
  directory: string,
  filename: string,
  value: unknown,
  token: string,
  operations: SpriteOutputFileOperations
): Promise<void> {
  const destination = path.join(directory, filename);
  const temporary = path.join(directory, `.${filename}.tmp-${token}`);
  await operations.rm(temporary, { force: true });
  const handle = await open(temporary, "wx", 0o600);
  try {
    await handle.writeFile(`${JSON.stringify(value, null, 2)}\n`, "utf8");
    await handle.sync();
  } finally {
    await handle.close();
  }
  await operations.rename(temporary, destination);
  await syncDirectory(directory);
}

export async function readSpriteOutputLease(outputRoot: string): Promise<{
  readonly owner: SpriteOutputLeaseOwner;
  readonly journal: SpriteOutputJournal;
  readonly leaseRoot: string;
}> {
  const leaseRoot = `${outputRoot}.install-lock`;
  const stat = await lstat(leaseRoot);
  if (!stat.isDirectory() || stat.isSymbolicLink()) {
    throw new Error(`Sprite output lease must be a real directory: ${leaseRoot}`);
  }
  const owner = parseOwner(await readJson(path.join(leaseRoot, "owner.json")));
  const journal = parseJournal(await readJson(path.join(leaseRoot, "journal.json")));
  validateJournalPaths(outputRoot, leaseRoot, owner, journal);
  return { owner, journal, leaseRoot };
}

export async function readSpriteOwnerLoose(
  leaseRoot: string
): Promise<string | null> {
  try {
    const owner = parseOwner(await readJson(path.join(leaseRoot, "owner.json")));
    return `pid ${owner.pid} (${owner.token})`;
  } catch {
    return null;
  }
}

export function resolveSpriteOutputRoot(candidate: string): string {
  const resolved = path.resolve(candidate);
  if (resolved === path.dirname(resolved)) {
    throw new Error("Sprite output root cannot be a filesystem root");
  }
  return resolved;
}

export async function spritePathExists(candidate: string): Promise<boolean> {
  try {
    await lstat(candidate);
    return true;
  } catch (error) {
    if (isNodeError(error) && error.code === "ENOENT") return false;
    throw error;
  }
}

export function spriteProcessIsAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return !isNodeError(error) || error.code !== "ESRCH";
  }
}

function parseOwner(value: unknown): SpriteOutputLeaseOwner {
  const owner = object(value, "owner");
  exactKeys(owner, ["schemaVersion", "token", "pid"], "owner");
  if (owner.schemaVersion !== 1 || !validToken(owner.token) || !validPid(owner.pid)) {
    throw new Error("Invalid sprite output lease owner");
  }
  return owner as unknown as SpriteOutputLeaseOwner;
}

function parseJournal(value: unknown): SpriteOutputJournal {
  const journal = object(value, "journal");
  exactKeys(journal, [
    "schemaVersion",
    "token",
    "pid",
    "outputRoot",
    "stagingRoot",
    "backupRoot",
    "phase",
    "hadCurrent"
  ], "journal");
  if (
    journal.schemaVersion !== 1 ||
    !validToken(journal.token) ||
    !validPid(journal.pid) ||
    typeof journal.outputRoot !== "string" ||
    typeof journal.stagingRoot !== "string" ||
    typeof journal.backupRoot !== "string" ||
    typeof journal.phase !== "string" ||
    !PHASES.has(journal.phase as SpriteOutputJournalPhase) ||
    (journal.hadCurrent !== null && typeof journal.hadCurrent !== "boolean")
  ) {
    throw new Error("Invalid sprite output lease journal");
  }
  return journal as unknown as SpriteOutputJournal;
}

function validateJournalPaths(
  outputRoot: string,
  leaseRoot: string,
  owner: SpriteOutputLeaseOwner,
  journal: SpriteOutputJournal
): void {
  const parent = path.dirname(outputRoot);
  const basename = path.basename(outputRoot);
  if (
    owner.token !== journal.token ||
    owner.pid !== journal.pid ||
    journal.outputRoot !== outputRoot ||
    leaseRoot !== `${outputRoot}.install-lock` ||
    journal.stagingRoot !== path.join(parent, `.${basename}.staging-${journal.token}`) ||
    journal.backupRoot !== path.join(parent, `.${basename}.backup-${journal.token}`)
  ) {
    throw new Error("Sprite output lease journal paths or ownership are invalid");
  }
}

async function readJson(filename: string): Promise<unknown> {
  try {
    return JSON.parse(await readFile(filename, "utf8")) as unknown;
  } catch (error) {
    throw new Error(`Invalid sprite output lease journal: ${filename}`, {
      cause: error
    });
  }
}

async function syncDirectory(directory: string): Promise<void> {
  const handle = await open(directory, "r");
  try {
    await handle.sync();
  } catch (error) {
    if (
      !isNodeError(error) ||
      !["EINVAL", "ENOTSUP", "EPERM"].includes(error.code ?? "")
    ) {
      throw error;
    }
  } finally {
    await handle.close();
  }
}

function object(value: unknown, label: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`Invalid ${label}`);
  }
  return value as Record<string, unknown>;
}

function exactKeys(
  value: Record<string, unknown>,
  keys: readonly string[],
  label: string
): void {
  if (Object.keys(value).sort().join("\0") !== [...keys].sort().join("\0")) {
    throw new Error(`Invalid ${label} keys`);
  }
}

function validToken(value: unknown): value is string {
  return typeof value === "string" && /^\d+-[0-9a-f]{8}-[0-9a-f-]{27}$/.test(value);
}

function validPid(value: unknown): value is number {
  return Number.isSafeInteger(value) && Number(value) > 0;
}

function isNodeError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && "code" in error;
}
