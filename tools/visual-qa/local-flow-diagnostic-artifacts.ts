import { createHash } from "node:crypto";
import {
  readdir,
  readFile,
  rename,
  rm
} from "node:fs/promises";
import path from "node:path";

export interface HashedArtifact {
  readonly file: string;
  readonly sha256: string;
}

export async function hashDirectory(
  root: string
): Promise<string> {
  const files = await listFiles(root);
  const hash = createHash("sha256");
  for (const absolutePath of files) {
    const relativePath = path
      .relative(root, absolutePath)
      .split(path.sep)
      .join("/");
    hash.update(relativePath);
    hash.update("\0");
    hash.update(await readFile(absolutePath));
    hash.update("\0");
  }
  return hash.digest("hex");
}

export async function sha256File(
  absolutePath: string
): Promise<string> {
  return createHash("sha256")
    .update(await readFile(absolutePath))
    .digest("hex");
}

export function renderSha256Sums(
  artifacts: readonly HashedArtifact[]
): string {
  return `${[...artifacts]
    .sort((first, second) =>
      first.file.localeCompare(second.file)
    )
    .map(({ sha256, file }) => `${sha256}  ${file}`)
    .join("\n")}\n`;
}

export async function publishStagedDirectory(
  stagingRoot: string,
  outputRoot: string
): Promise<void> {
  const backupRoot = `${outputRoot}.previous-${process.pid}`;
  await rm(backupRoot, { recursive: true, force: true });
  let movedPrevious = false;
  try {
    await rename(outputRoot, backupRoot);
    movedPrevious = true;
  } catch (error) {
    if (!isMissingPath(error)) throw error;
  }
  try {
    await rename(stagingRoot, outputRoot);
  } catch (error) {
    if (movedPrevious) {
      await rename(backupRoot, outputRoot);
    }
    throw error;
  }
  if (movedPrevious) {
    await rm(backupRoot, { recursive: true, force: true });
  }
}

async function listFiles(root: string): Promise<string[]> {
  const entries = await readdir(root, {
    withFileTypes: true
  });
  const files: string[] = [];
  for (const entry of entries.sort((first, second) =>
    first.name.localeCompare(second.name)
  )) {
    const absolutePath = path.join(root, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await listFiles(absolutePath)));
    } else if (entry.isFile()) {
      files.push(absolutePath);
    }
  }
  return files;
}

function isMissingPath(error: unknown): boolean {
  return (
    error instanceof Error &&
    "code" in error &&
    error.code === "ENOENT"
  );
}
