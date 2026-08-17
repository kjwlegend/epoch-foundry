import { lstat, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { SpriteOutputTransactionPaths } from "./sprite-output-journal";

export type SpriteOutputContent = string | Uint8Array;

export interface NormalizedSpriteOutputFile {
  readonly relativePath: string;
  readonly bytes: Buffer;
}

export function normalizeSpriteOutputFiles(
  input: ReadonlyMap<string, SpriteOutputContent>
): readonly NormalizedSpriteOutputFile[] {
  if (input.size === 0) throw new Error("Sprite candidate bundle must contain files");
  const files = [...input.entries()]
    .map(([relativePath, content]) => ({
      relativePath: validateRelativeFilePath(relativePath),
      bytes: typeof content === "string"
        ? Buffer.from(content, "utf8")
        : Buffer.from(content)
    }))
    .sort((left, right) => compareCodePoints(left.relativePath, right.relativePath));
  for (let index = 0; index < files.length; index += 1) {
    const candidate = files[index]?.relativePath;
    if (!candidate) continue;
    for (let ancestor = 0; ancestor < index; ancestor += 1) {
      const earlier = files[ancestor]?.relativePath;
      if (earlier && candidate.startsWith(`${earlier}/`)) {
        throw new Error(`Sprite output path is both a file and directory: ${earlier}`);
      }
    }
  }
  return files;
}

export async function writeSpriteOutputFiles(
  stagingRoot: string,
  files: readonly NormalizedSpriteOutputFile[]
): Promise<void> {
  for (const file of files) {
    const filename = path.join(stagingRoot, file.relativePath);
    await mkdir(path.dirname(filename), { recursive: true });
    await writeFile(filename, file.bytes, { flag: "wx" });
  }
}

export async function assertSpriteTransactionPathsUnused(
  paths: SpriteOutputTransactionPaths
): Promise<void> {
  for (const candidate of [paths.stagingRoot, paths.backupRoot]) {
    if (await spriteTransactionPathExists(candidate)) {
      throw new Error(`Unique sprite transaction path already exists: ${candidate}`);
    }
  }
}

export async function existingSpriteOutputKind(
  candidate: string
): Promise<"absent" | "directory"> {
  try {
    const value = await lstat(candidate);
    if (!value.isDirectory() || value.isSymbolicLink()) {
      throw new Error(`Sprite output root must be a real directory: ${candidate}`);
    }
    return "directory";
  } catch (error) {
    if (isNodeError(error) && error.code === "ENOENT") return "absent";
    throw error;
  }
}

export function resolveSpriteTransactionOutputRoot(candidate: string): string {
  const resolved = path.resolve(candidate);
  if (resolved === path.dirname(resolved)) {
    throw new Error(`Sprite output root cannot be a filesystem root: ${candidate}`);
  }
  return resolved;
}

export function createSpriteOutputTransactionPaths(
  outputRoot: string,
  token: string
): SpriteOutputTransactionPaths {
  const parent = path.dirname(outputRoot);
  const basename = path.basename(outputRoot);
  return {
    outputRoot,
    stagingRoot: path.join(parent, `.${basename}.staging-${token}`),
    backupRoot: path.join(parent, `.${basename}.backup-${token}`),
    leaseRoot: `${outputRoot}.install-lock`
  };
}

export async function collectSpriteOutputFailure(
  failures: unknown[],
  action: Promise<unknown>
): Promise<boolean> {
  try {
    await action;
    return true;
  } catch (error) {
    failures.push(error);
    return false;
  }
}

function validateRelativeFilePath(candidate: string): string {
  if (
    candidate.length === 0 ||
    candidate.includes("\0") ||
    candidate.includes("\\") ||
    path.posix.isAbsolute(candidate) ||
    path.win32.isAbsolute(candidate)
  ) {
    throw new Error(`Invalid sprite output path: ${candidate}`);
  }
  const segments = candidate.split("/");
  if (
    segments.some((segment) => segment === "" || segment === "." || segment === "..") ||
    path.posix.normalize(candidate) !== candidate
  ) {
    throw new Error(`Invalid sprite output path: ${candidate}`);
  }
  return candidate;
}

async function spriteTransactionPathExists(candidate: string): Promise<boolean> {
  try {
    await lstat(candidate);
    return true;
  } catch (error) {
    if (isNodeError(error) && error.code === "ENOENT") return false;
    throw error;
  }
}

function compareCodePoints(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

function isNodeError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && "code" in error;
}
