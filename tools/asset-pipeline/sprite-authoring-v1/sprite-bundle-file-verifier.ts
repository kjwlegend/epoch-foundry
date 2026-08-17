import type { Dirent } from "node:fs";
import { lstat, opendir, readFile, realpath } from "node:fs/promises";
import path from "node:path";
import type { SpriteFileHashLedger } from "./sprite-output-manifest-model";
import {
  arrayValue,
  exactKeys,
  integerValue,
  literalValue,
  nonEmptyArrayValue,
  recordValue,
  stringValue,
  uniqueValues
} from "./sprite-manifest-value-guards";
import {
  decodeUtf8,
  parseAnyJson,
  parseCanonicalJson,
  assertSorted,
  compareCodePoints,
  sameOrdered,
  sha256,
  sha256Value,
  validateBundlePath
} from "./sprite-verifier-values";
import { decodeSrgbStraightAlphaPng } from "./sprite-png-codec";
import {
  inspectSpritePng,
  SPRITE_PNG_MAX_FILE_BYTES
} from "./sprite-png-structure";

const LEDGER_FILES = ["hashes.json", "hashes.sha256"] as const;
const MAX_BUNDLE_FILES = 8_192;
const MAX_BUNDLE_DEPTH = 1;
const MAX_BUNDLE_FILE_BYTES = SPRITE_PNG_MAX_FILE_BYTES;
const MAX_BUNDLE_TOTAL_BYTES = 512 * 1024 * 1024;

export interface SpriteBundleFile {
  readonly path: string;
  readonly bytes: Buffer;
}

export interface VerifiedSpriteBundleFiles {
  readonly canonicalRoot: string;
  readonly files: readonly SpriteBundleFile[];
  readonly filesByPath: ReadonlyMap<string, SpriteBundleFile>;
  readonly ledger: SpriteFileHashLedger;
  readonly pngCount: number;
  readonly jsonCount: number;
  readonly hashesJsonSha256: string;
  readonly hashesSha256Sha256: string;
}

export async function readVerifiedSpriteBundleFiles(
  bundleRoot: string
): Promise<VerifiedSpriteBundleFiles> {
  const canonicalRoot = await canonicalDirectory(bundleRoot);
  const files = await collectBundleFiles(canonicalRoot);
  const filesByPath = new Map(files.map((file) => [file.path, file]));
  const hashesJson = requiredBundleFile(filesByPath, "hashes.json");
  const hashesSha256 = requiredBundleFile(filesByPath, "hashes.sha256");
  const ledger = parseHashLedger(hashesJson.bytes);
  verifyLedgerFileSet(files, ledger);
  verifyGnuLedger(hashesSha256.bytes, ledger);
  verifyLedgerContent(filesByPath, ledger);

  let pngCount = 0;
  let jsonCount = 1;
  for (const entry of ledger.files) {
    const file = requiredBundleFile(filesByPath, entry.path);
    if (entry.path.endsWith(".png")) {
      try {
        inspectSpritePng(file.bytes, { canonicalGenerated: true });
        // Decode one bounded image at a time. Atlas pixels are decoded again
        // only after the manifest identifies the small trusted atlas subset.
        decodeSrgbStraightAlphaPng(file.bytes);
      } catch (error) {
        throw new Error(`Invalid sRGB straight-alpha RGBA PNG: ${entry.path}`, { cause: error });
      }
      pngCount += 1;
    }
    if (entry.path.endsWith(".json")) {
      parseAnyJson(file.bytes, entry.path);
      jsonCount += 1;
    }
  }
  return {
    canonicalRoot,
    files,
    filesByPath,
    ledger,
    pngCount,
    jsonCount,
    hashesJsonSha256: sha256(hashesJson.bytes),
    hashesSha256Sha256: sha256(hashesSha256.bytes)
  };
}

export function requiredBundleFile(
  files: ReadonlyMap<string, SpriteBundleFile>,
  filename: string
): SpriteBundleFile {
  const file = files.get(filename);
  if (!file) throw new Error(`Missing sprite bundle file: ${filename}`);
  return file;
}

async function canonicalDirectory(candidate: string): Promise<string> {
  const resolved = path.resolve(candidate);
  const original = await lstat(resolved).catch((error: unknown) => {
    throw new Error(`Sprite bundle root is not readable: ${resolved}`, { cause: error });
  });
  if (!original.isDirectory() || original.isSymbolicLink()) {
    throw new Error(`Sprite bundle root must be a real directory: ${resolved}`);
  }
  const canonical = await realpath(resolved);
  const canonicalStat = await lstat(canonical);
  if (!canonicalStat.isDirectory() || canonicalStat.isSymbolicLink()) {
    throw new Error(`Sprite bundle root must resolve to a real directory: ${resolved}`);
  }
  return canonical;
}

async function collectBundleFiles(root: string): Promise<readonly SpriteBundleFile[]> {
  const output: SpriteBundleFile[] = [];
  let totalBytes = 0;
  let visitedEntries = 0;
  await visit(root, 0);
  return output.sort((left, right) => compareCodePoints(left.path, right.path));

  async function visit(directory: string, depth: number): Promise<void> {
    if (depth > MAX_BUNDLE_DEPTH) {
      throw new Error(`Sprite bundle exceeds maximum directory depth ${MAX_BUNDLE_DEPTH}`);
    }
    const entries: Dirent[] = [];
    const directoryHandle = await opendir(directory);
    for await (const entry of directoryHandle) {
      visitedEntries += 1;
      if (visitedEntries > MAX_BUNDLE_FILES) {
        throw new Error(`Sprite bundle exceeds ${MAX_BUNDLE_FILES} filesystem entries`);
      }
      entries.push(entry);
    }
    entries.sort((left, right) => compareCodePoints(left.name, right.name));
    for (const entry of entries) {
      const filename = path.join(directory, entry.name);
      const stat = await lstat(filename);
      const relative = path.relative(root, filename).split(path.sep).join("/");
      if (entry.isSymbolicLink() || stat.isSymbolicLink()) {
        throw new Error(`Sprite bundle must not contain symlinks: ${relative}`);
      }
      if (entry.isDirectory() && stat.isDirectory()) {
        if (relative !== "qa") {
          throw new Error(`Sprite bundle contains an unexpected directory: ${relative}`);
        }
        await visit(filename, depth + 1);
      } else if (!entry.isFile() || !stat.isFile()) {
        throw new Error(`Sprite bundle must not contain special files: ${relative}`);
      } else {
        if (stat.size > MAX_BUNDLE_FILE_BYTES) {
          throw new Error(`Sprite bundle file exceeds ${MAX_BUNDLE_FILE_BYTES} bytes: ${relative}`);
        }
        totalBytes += stat.size;
        if (totalBytes > MAX_BUNDLE_TOTAL_BYTES) {
          throw new Error(`Sprite bundle exceeds ${MAX_BUNDLE_TOTAL_BYTES} total bytes`);
        }
        output.push({ path: validateBundlePath(relative), bytes: await readFile(filename) });
      }
    }
  }
}

function parseHashLedger(bytes: Buffer): SpriteFileHashLedger {
  const root = recordValue(parseCanonicalJson(bytes, "hashes.json"), "hashes.json");
  exactKeys(root, [
    "schemaVersion", "status", "algorithm", "ordering", "excludedSelfFiles", "files"
  ], "hashes.json");
  literalValue(root.schemaVersion, 1, "hashes.json.schemaVersion");
  literalValue(root.status, "candidate", "hashes.json.status");
  literalValue(root.algorithm, "sha256", "hashes.json.algorithm");
  literalValue(root.ordering, "unicode-code-point", "hashes.json.ordering");
  const excluded = arrayValue(root.excludedSelfFiles, "hashes.json.excludedSelfFiles");
  if (excluded.length !== 2 || excluded[0] !== LEDGER_FILES[0] || excluded[1] !== LEDGER_FILES[1]) {
    throw new Error("hashes.json.excludedSelfFiles must equal the two ledger files");
  }
  const files = nonEmptyArrayValue(root.files, "hashes.json.files").map((candidate, index) => {
    const context = `hashes.json.files[${index}]`;
    const entry = recordValue(candidate, context);
    exactKeys(entry, ["path", "bytes", "sha256"], context);
    return {
      path: validateBundlePath(stringValue(entry.path, `${context}.path`), true),
      bytes: integerValue(entry.bytes, `${context}.bytes`, 0),
      sha256: sha256Value(entry.sha256, `${context}.sha256`)
    };
  });
  uniqueValues(files.map((entry) => entry.path), "hashes.json file paths");
  assertSorted(files.map((entry) => entry.path), "hashes.json file paths");
  return {
    schemaVersion: 1,
    status: "candidate",
    algorithm: "sha256",
    ordering: "unicode-code-point",
    excludedSelfFiles: ["hashes.json", "hashes.sha256"],
    files
  };
}

function verifyLedgerFileSet(
  files: readonly SpriteBundleFile[],
  ledger: SpriteFileHashLedger
): void {
  const actual = files.map((file) => file.path);
  const expected = [...ledger.files.map((file) => file.path), ...LEDGER_FILES].sort(compareCodePoints);
  if (sameOrdered(actual, expected)) return;
  const actualSet = new Set(actual);
  const expectedSet = new Set(expected);
  throw new Error(
    `Sprite bundle file set mismatch; missing=[${expected.filter((file) => !actualSet.has(file))}] ` +
    `extra=[${actual.filter((file) => !expectedSet.has(file))}]`
  );
}

function verifyLedgerContent(
  files: ReadonlyMap<string, SpriteBundleFile>,
  ledger: SpriteFileHashLedger
): void {
  for (const entry of ledger.files) {
    const file = requiredBundleFile(files, entry.path);
    if (file.bytes.byteLength !== entry.bytes) throw new Error(`Ledger byte size mismatch for ${entry.path}`);
    if (sha256(file.bytes) !== entry.sha256) throw new Error(`Ledger SHA-256 mismatch for ${entry.path}`);
  }
}

function verifyGnuLedger(bytes: Buffer, ledger: SpriteFileHashLedger): void {
  const value = decodeUtf8(bytes, "hashes.sha256");
  if (!value.endsWith("\n")) throw new Error("hashes.sha256 must end with one newline");
  const lines = value.slice(0, -1).split("\n");
  if (lines.length !== ledger.files.length) throw new Error("hashes.sha256 entry count mismatch");
  const entries = lines.map((line, index) => {
    const match = /^([0-9a-f]{64})  (.+)$/.exec(line);
    if (!match) throw new Error(`Invalid GNU hashes.sha256 line ${index + 1}`);
    return { sha256: match[1] as string, path: validateBundlePath(match[2] as string, true) };
  });
  uniqueValues(entries.map((entry) => entry.path), "hashes.sha256 file paths");
  assertSorted(entries.map((entry) => entry.path), "hashes.sha256 file paths");
  for (let index = 0; index < entries.length; index += 1) {
    const actual = entries[index];
    const expected = ledger.files[index];
    if (!actual || !expected || actual.path !== expected.path || actual.sha256 !== expected.sha256) {
      throw new Error(`hashes.sha256 does not match hashes.json at entry ${index}`);
    }
  }
  const canonical = ledger.files.map((entry) => `${entry.sha256}  ${entry.path}\n`).join("");
  if (value !== canonical) throw new Error("hashes.sha256 is not canonical GNU SHA-256 format");
}
