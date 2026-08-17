import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import {
  listFileHashes,
  sha256,
  writeAtomic
} from "./world-surface-transition-mask-files";

const MASK_ROOT = path.resolve(
  "assets/source/sprites/world/world-surface-v1/masks"
);
const EDGE_ROOT = path.join(MASK_ROOT, "edge-warp");
const TOOL_ROOT = path.resolve("tools/asset-pipeline");
const TEST_ROOT = path.join(TOOL_ROOT, "tests");
const LICENSE_PATH = path.resolve(
  "assets/licenses/internal/world-surface-transition-masks-v1.md"
);

export async function writeWorldSurfaceMaskSourceHashes(): Promise<void> {
  const toolPaths = await relevantToolPaths();
  await writeHashManifest(
    [
      ...(await recursivePaths(EDGE_ROOT, ["hashes.sha256"])),
      LICENSE_PATH,
      ...toolPaths.filter((filePath) => path.basename(filePath).includes("edge-warp"))
    ],
    path.join(EDGE_ROOT, "hashes.sha256")
  );
  await writeHashManifest(
    [
      ...(await recursivePaths(MASK_ROOT, ["hashes.sha256"])),
      LICENSE_PATH,
      ...toolPaths,
      path.join(TOOL_ROOT, "README.md")
    ],
    path.join(MASK_ROOT, "hashes.sha256")
  );
}

async function relevantToolPaths(): Promise<readonly string[]> {
  const toolNames = (await readdir(TOOL_ROOT))
    .filter((name) => name.includes("world-surface-transition-mask") ||
      name.includes("world-surface-edge-warp"))
    .map((name) => path.join(TOOL_ROOT, name));
  const testNames = (await readdir(TEST_ROOT))
    .filter((name) => name.includes("world-surface-transition-mask") ||
      name.includes("world-surface-edge-warp"))
    .map((name) => path.join(TEST_ROOT, name));
  return [...toolNames, ...testNames].sort();
}

async function recursivePaths(
  root: string,
  excludedRelativePaths: readonly string[]
): Promise<readonly string[]> {
  return (await listFileHashes(root))
    .filter((entry) => !excludedRelativePaths.includes(entry.path))
    .map((entry) => path.join(root, entry.path));
}

async function writeHashManifest(
  inputPaths: readonly string[],
  outputPath: string
): Promise<void> {
  const uniquePaths = [...new Set(inputPaths)].sort();
  const lines = await Promise.all(uniquePaths.map(async (filePath) =>
    `${sha256(await readFile(filePath))}  ${path.relative(process.cwd(), filePath)}`
  ));
  await writeAtomic(outputPath, `${lines.join("\n")}\n`);
}
