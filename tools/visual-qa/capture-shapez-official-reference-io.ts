import { execFile } from "node:child_process";
import { mkdir, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export async function gitOutput(
  args: readonly string[],
  timeout = 30_000
): Promise<string> {
  const result = await execFileAsync("git", args, {
    cwd: process.cwd(),
    encoding: "utf8",
    timeout,
    maxBuffer: 1024 * 1024
  });
  return String(result.stdout).trim();
}

export async function probeDecodedVideoFrameCount(
  file: string
): Promise<number> {
  const result = await execFileAsync("ffprobe", [
    "-v", "error",
    "-count_frames",
    "-select_streams", "v:0",
    "-show_entries", "stream=nb_read_frames",
    "-of", "default=noprint_wrappers=1:nokey=1",
    file
  ], {
    cwd: process.cwd(),
    encoding: "utf8",
    timeout: 30_000,
    maxBuffer: 1024 * 1024
  });
  const count = Number.parseInt(String(result.stdout).trim(), 10);
  if (!Number.isSafeInteger(count) || count <= 0) {
    throw new Error(`ffprobe returned invalid decoded frame count: ${result.stdout}`);
  }
  return count;
}

export async function writeJson(file: string, value: unknown): Promise<void> {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, `${JSON.stringify(value, null, 2)}\n`);
}

export async function listFiles(
  root: string,
  prefix = ""
): Promise<string[]> {
  const entries = await readdir(path.join(root, prefix), {
    withFileTypes: true
  });
  const files: string[] = [];
  for (const entry of entries.sort((left, right) =>
    left.name.localeCompare(right.name)
  )) {
    const relative = path.join(prefix, entry.name);
    if (entry.isDirectory()) files.push(...(await listFiles(root, relative)));
    else if (entry.isFile()) files.push(relative.split(path.sep).join("/"));
  }
  return files;
}

export function referenceRoundId(): string {
  const value =
    process.env.FLUXLOOM_SHAPEZ_REFERENCE_ROUND ??
    "r-shapez-official-reference-20260803-public-ui-v1";
  if (!/^r-[a-z0-9-]+$/.test(value)) {
    throw new Error(
      "FLUXLOOM_SHAPEZ_REFERENCE_ROUND must use lowercase r-<kebab-case>"
    );
  }
  return value;
}
