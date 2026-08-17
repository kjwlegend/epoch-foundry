import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export async function writeBlindPackageHashes(
  outputRoot: string
): Promise<string> {
  const ledgerPath = path.join(
    outputRoot,
    "private",
    "package-hashes.sha256"
  );
  const files = await recursiveFiles(outputRoot);
  const lines = await Promise.all(
    files
      .filter((filename) => path.resolve(filename) !== path.resolve(ledgerPath))
      .map(async (filename) => {
        const digest = createHash("sha256")
          .update(await readFile(filename))
          .digest("hex");
        return `${digest}  ${path.relative(outputRoot, filename)}`;
      })
  );
  await writeFile(ledgerPath, `${lines.sort().join("\n")}\n`);
  return ledgerPath;
}

export async function verifyBlindPackageHashes(
  outputRoot: string
): Promise<number> {
  const ledgerPath = path.join(
    outputRoot,
    "private",
    "package-hashes.sha256"
  );
  const entries = (await readFile(ledgerPath, "utf8"))
    .trim()
    .split("\n")
    .filter(Boolean);
  for (const entry of entries) {
    const match = /^([a-f0-9]{64})  (.+)$/.exec(entry);
    if (!match?.[1] || !match[2]) {
      throw new Error(`Invalid package hash entry: ${entry}`);
    }
    const actual = createHash("sha256")
      .update(await readFile(path.join(outputRoot, match[2])))
      .digest("hex");
    if (actual !== match[1]) {
      throw new Error(`Package hash mismatch: ${match[2]}`);
    }
  }
  const files = await recursiveFiles(outputRoot);
  if (entries.length !== files.length - 1) {
    throw new Error("Package hash ledger does not cover every file");
  }
  return entries.length;
}

async function recursiveFiles(root: string): Promise<string[]> {
  const entries = await readdir(root, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map((entry) => {
      const filename = path.join(root, entry.name);
      return entry.isDirectory() ? recursiveFiles(filename) : [filename];
    })
  );
  return nested.flat();
}
