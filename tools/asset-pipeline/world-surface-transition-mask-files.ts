import { createHash } from "node:crypto";
import {
  mkdir,
  readFile,
  readdir,
  rename,
  writeFile
} from "node:fs/promises";
import path from "node:path";

export interface FileHashEntry {
  readonly path: string;
  readonly sha256: string;
}

export function sha256(value: string | Buffer): string {
  return createHash("sha256").update(value).digest("hex");
}

export function stableJson(value: unknown): string {
  return `${JSON.stringify(value, null, 2)}\n`;
}

export async function writeAtomic(
  filePath: string,
  value: string | Buffer
): Promise<void> {
  await mkdir(path.dirname(filePath), { recursive: true });
  const temporaryPath = `${filePath}.tmp-${process.pid}`;
  await writeFile(temporaryPath, value);
  await rename(temporaryPath, filePath);
}

export async function listFileHashes(
  root: string
): Promise<readonly FileHashEntry[]> {
  const names = (await readdir(root, { recursive: true, withFileTypes: true }))
    .filter((entry) => entry.isFile())
    .map((entry) => path.join(entry.parentPath, entry.name))
    .sort();
  return Promise.all(
    names.map(async (filePath) => ({
      path: path.relative(root, filePath),
      sha256: sha256(await readFile(filePath))
    }))
  );
}

export async function hashTree(
  root: string,
  excludedNames: readonly string[]
): Promise<string> {
  const hash = createHash("sha256");
  for (const entry of await listFileHashes(root)) {
    if (excludedNames.includes(entry.path)) continue;
    hash.update(entry.path);
    hash.update("\0");
    hash.update(entry.sha256);
    hash.update("\0");
  }
  return hash.digest("hex");
}

export async function writeHashList(
  fixedPaths: readonly string[],
  directoryPath: string,
  outputPath: string,
  relativeRoot: string
): Promise<void> {
  const directoryFiles = (await readdir(directoryPath))
    .sort()
    .map((name) => path.join(directoryPath, name));
  const lines: string[] = [];
  for (const filePath of [...fixedPaths, ...directoryFiles].sort()) {
    lines.push(
      `${sha256(await readFile(filePath))}  ${path.relative(relativeRoot, filePath)}`
    );
  }
  await writeAtomic(outputPath, `${lines.join("\n")}\n`);
}
