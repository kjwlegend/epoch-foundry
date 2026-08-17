import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export interface R7LedgerVerification {
  readonly contentFileCount: number;
  readonly ledgerFileCount: number;
  readonly hashesJsonSha256: string;
}

export async function writeR7HashManifests(root: string): Promise<void> {
  const contentFiles = (await recursiveFiles(root)).filter(
    (filename) => !isHashManifest(filename)
  );
  const entries = await hashEntries(root, contentFiles);
  const hashesJson = Buffer.from(
    `${JSON.stringify({
      schemaVersion: 1,
      sourceOnly: true,
      promotionApproved: false,
      runtimeApproved: false,
      aaaCertified: false,
      files: Object.fromEntries(entries.map((entry) => [entry.relative, entry.sha256]))
    }, null, 2)}\n`
  );
  await writeFile(path.join(root, "hashes.json"), hashesJson);
  const ledgerEntries = [
    ...entries,
    { relative: "hashes.json", sha256: sha256R7(hashesJson) }
  ].sort((left, right) => compareR7Paths(left.relative, right.relative));
  await writeFile(
    path.join(root, "hashes.sha256"),
    `${ledgerEntries.map((entry) => `${entry.sha256}  ${entry.relative}`).join("\n")}\n`
  );
}

export async function verifyR7HashManifests(root: string): Promise<R7LedgerVerification> {
  const hashesJsonBytes = await readFile(path.join(root, "hashes.json"));
  const hashesJson = parseHashesJson(hashesJsonBytes);
  const contentFiles = (await recursiveFiles(root)).filter(
    (filename) => !isHashManifest(filename)
  );
  const actualContent = await hashEntries(root, contentFiles);
  const expectedContent = Object.entries(hashesJson.files)
    .map(([relative, digest]) => ({ relative, sha256: digest }))
    .sort((left, right) => compareR7Paths(left.relative, right.relative));
  assertEqualEntries("hashes.json", actualContent, expectedContent);

  const ledgerBytes = await readFile(path.join(root, "hashes.sha256"), "utf8");
  const ledgerEntries = parseLedger(ledgerBytes);
  const expectedLedger = [
    ...actualContent,
    { relative: "hashes.json", sha256: sha256R7(hashesJsonBytes) }
  ].sort((left, right) => compareR7Paths(left.relative, right.relative));
  assertEqualEntries("hashes.sha256", ledgerEntries, expectedLedger);
  return {
    contentFileCount: actualContent.length,
    ledgerFileCount: ledgerEntries.length,
    hashesJsonSha256: sha256R7(hashesJsonBytes)
  };
}

export function sha256R7(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

export function compareR7Paths(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

function parseHashesJson(bytes: Buffer): { readonly files: Readonly<Record<string, string>> } {
  let value: unknown;
  try {
    value = JSON.parse(bytes.toString("utf8"));
  } catch (error) {
    throw new Error(`Invalid R7 hashes.json: ${String(error)}`);
  }
  if (!isRecord(value) || value.schemaVersion !== 1 || !isRecord(value.files)) {
    throw new Error("R7 hashes.json must contain schemaVersion 1 and a files object");
  }
  const files: Record<string, string> = {};
  for (const [relative, digest] of Object.entries(value.files)) {
    assertLedgerPath(relative);
    if (typeof digest !== "string" || !/^[0-9a-f]{64}$/.test(digest)) {
      throw new Error(`Invalid R7 SHA-256 for ${relative}`);
    }
    files[relative] = digest;
  }
  return { files };
}

function parseLedger(value: string): { readonly relative: string; readonly sha256: string }[] {
  if (!value.endsWith("\n")) throw new Error("R7 hashes.sha256 must end with a newline");
  const lines = value.slice(0, -1).split("\n");
  const entries = lines.map((line) => {
    const match = /^([0-9a-f]{64})  (.+)$/.exec(line);
    if (!match) throw new Error(`Invalid R7 hashes.sha256 line: ${line}`);
    const relative = match[2]!;
    assertLedgerPath(relative, true);
    return { sha256: match[1]!, relative };
  });
  const sorted = [...entries].sort((left, right) => compareR7Paths(left.relative, right.relative));
  assertEqualEntries("hashes.sha256 order", entries, sorted);
  return entries;
}

async function hashEntries(root: string, filenames: readonly string[]) {
  const entries = await Promise.all(
    filenames.map(async (filename) => ({
      relative: normalizeRelative(path.relative(root, filename)),
      sha256: sha256R7(await readFile(filename))
    }))
  );
  return entries.sort((left, right) => compareR7Paths(left.relative, right.relative));
}

async function recursiveFiles(root: string): Promise<string[]> {
  const entries = await readdir(root, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map(async (entry) => {
      const filename = path.join(root, entry.name);
      if (entry.isSymbolicLink()) throw new Error(`R7 output must not contain symlinks: ${filename}`);
      return entry.isDirectory() ? recursiveFiles(filename) : [filename];
    })
  );
  return nested.flat();
}

function assertEqualEntries(
  label: string,
  actual: readonly { readonly relative: string; readonly sha256: string }[],
  expected: readonly { readonly relative: string; readonly sha256: string }[]
): void {
  if (actual.length !== expected.length) {
    throw new Error(`${label} entry count mismatch: ${actual.length} !== ${expected.length}`);
  }
  for (let index = 0; index < actual.length; index += 1) {
    const left = actual[index]!;
    const right = expected[index]!;
    if (left.relative !== right.relative || left.sha256 !== right.sha256) {
      throw new Error(
        `${label} mismatch at ${index}: ${left.sha256}  ${left.relative} !== ${right.sha256}  ${right.relative}`
      );
    }
  }
}

function assertLedgerPath(relative: string, allowHashesJson = false): void {
  if (
    relative.length === 0 ||
    path.isAbsolute(relative) ||
    relative.includes("\\") ||
    relative.split("/").some((segment) => segment === "" || segment === "." || segment === "..") ||
    (isHashManifest(relative) && !(allowHashesJson && relative === "hashes.json"))
  ) {
    throw new Error(`Invalid R7 ledger path: ${relative}`);
  }
}

function normalizeRelative(relative: string): string {
  return relative.split(path.sep).join("/");
}

function isHashManifest(filename: string): boolean {
  const basename = path.basename(filename);
  return basename === "hashes.json" || basename === "hashes.sha256";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
