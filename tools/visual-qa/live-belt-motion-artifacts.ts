import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { sha256 } from "./capture-belt-motion-evidence-model";

export async function writeLiveMotionHashLedger(root: string): Promise<{
  readonly file: "SHA256SUMS.txt";
  readonly sha256: string;
  readonly entryCount: number;
}> {
  const files = (await filesBelow(root))
    .filter((file) => file !== "SHA256SUMS.txt")
    .sort((first, second) => first.localeCompare(second));
  const entries = await Promise.all(files.map(async (file) => ({
    file,
    sha256: sha256(await readFile(path.join(root, file)))
  })));
  const value = `${entries.map(({ file, sha256: hash }) => `${hash}  ${file}`).join("\n")}\n`;
  await writeFile(path.join(root, "SHA256SUMS.txt"), value, "utf8");
  return {
    file: "SHA256SUMS.txt",
    sha256: sha256(value),
    entryCount: entries.length
  };
}

async function filesBelow(root: string, relative = ""): Promise<readonly string[]> {
  const directory = path.join(root, relative);
  const entries = await readdir(directory, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const child = relative ? path.join(relative, entry.name) : entry.name;
    if (entry.isDirectory()) {
      files.push(...await filesBelow(root, child));
    } else if (entry.isFile()) {
      files.push(child);
    }
  }
  return files;
}
