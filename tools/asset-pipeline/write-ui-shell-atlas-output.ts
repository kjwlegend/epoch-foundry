import { mkdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { sha256 } from "./ui-shell-atlas-source";
import type { UiShellEncodedAtlas } from "./ui-shell-atlas-manifest";
import { compareUiShellAssetIds } from "./ui-shell-atlas-order";

export async function writeUiShellAtlasOutput(input: {
  readonly outputRoot: string;
  readonly manifestPath: string;
  readonly atlases: readonly UiShellEncodedAtlas[];
  readonly manifest: Record<string, unknown>;
  readonly report: Record<string, unknown>;
}): Promise<void> {
  const outputRoot = path.resolve(input.outputRoot);
  const manifestPath = path.resolve(input.manifestPath);
  const temporaryRoot = `${outputRoot}.tmp-${process.pid}`;
  const backupRoot = `${outputRoot}.previous`;
  const temporaryManifest = `${manifestPath}.tmp-${process.pid}`;
  const backupManifest = `${manifestPath}.previous`;
  await Promise.all([
    mkdir(path.dirname(outputRoot), { recursive: true }),
    mkdir(path.dirname(manifestPath), { recursive: true }),
    rm(temporaryRoot, { recursive: true, force: true }),
    rm(temporaryManifest, { force: true })
  ]);
  await mkdir(temporaryRoot, { recursive: true });
  try {
    for (const atlas of input.atlases) {
      await writeFile(path.join(temporaryRoot, path.basename(atlas.file)), atlas.bytes);
    }
    const reportBytes = Buffer.from(`${JSON.stringify(input.report, null, 2)}\n`);
    await writeFile(path.join(temporaryRoot, "build-report.json"), reportBytes);
    const ledgerEntries = [
      ...input.atlases.map((atlas) => ({
        file: path.basename(atlas.file),
        sha256: sha256(atlas.bytes)
      })),
      { file: "build-report.json", sha256: sha256(reportBytes) }
    ].sort((left, right) => compareUiShellAssetIds(left.file, right.file));
    await writeFile(
      path.join(temporaryRoot, "hashes.sha256"),
      `${ledgerEntries.map((entry) => `${entry.sha256}  ${entry.file}`).join("\n")}\n`
    );
    await writeFile(
      temporaryManifest,
      `${JSON.stringify(input.manifest, null, 2)}\n`,
      "utf8"
    );
    await replaceOutputTransaction({
      temporaryRoot,
      outputRoot,
      backupRoot,
      temporaryManifest,
      manifestPath,
      backupManifest
    });
  } finally {
    await Promise.all([
      rm(temporaryRoot, { recursive: true, force: true }),
      rm(temporaryManifest, { force: true })
    ]);
  }
}

async function replaceOutputTransaction(input: {
  readonly temporaryRoot: string;
  readonly outputRoot: string;
  readonly backupRoot: string;
  readonly temporaryManifest: string;
  readonly manifestPath: string;
  readonly backupManifest: string;
}): Promise<void> {
  await Promise.all([
    rm(input.backupRoot, { recursive: true, force: true }),
    rm(input.backupManifest, { force: true })
  ]);
  const outputExists = await exists(input.outputRoot);
  const manifestExists = await exists(input.manifestPath);
  let outputBackedUp = false;
  let manifestBackedUp = false;
  let newOutputInstalled = false;
  let newManifestInstalled = false;
  try {
    if (outputExists) {
      await rename(input.outputRoot, input.backupRoot);
      outputBackedUp = true;
    }
    if (manifestExists) {
      await rename(input.manifestPath, input.backupManifest);
      manifestBackedUp = true;
    }
    await rename(input.temporaryRoot, input.outputRoot);
    newOutputInstalled = true;
    await rename(input.temporaryManifest, input.manifestPath);
    newManifestInstalled = true;
    await Promise.all([
      rm(input.backupRoot, { recursive: true, force: true }),
      rm(input.backupManifest, { force: true })
    ]);
  } catch (error) {
    if (newManifestInstalled) await rm(input.manifestPath, { force: true });
    if (newOutputInstalled) await rm(input.outputRoot, { recursive: true, force: true });
    if (outputBackedUp && (await exists(input.backupRoot))) {
      await rename(input.backupRoot, input.outputRoot);
    }
    if (manifestBackedUp && (await exists(input.backupManifest))) {
      await rename(input.backupManifest, input.manifestPath);
    }
    throw error;
  }
}

async function exists(candidate: string): Promise<boolean> {
  return stat(candidate).then(() => true).catch(() => false);
}

export async function readUiShellOutputBytes(root: string): Promise<Map<string, Buffer>> {
  const names = [
    "build-report.json",
    "fullscreen-ui-shell-v1@1x.png",
    "fullscreen-ui-shell-v1@2x.png",
    "hashes.sha256"
  ];
  return new Map(
    await Promise.all(names.map(async (name) => [name, await readFile(path.join(root, name))] as const))
  );
}
