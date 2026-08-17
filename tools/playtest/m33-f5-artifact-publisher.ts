import { randomUUID } from "node:crypto";
import {
  access,
  mkdir,
  readFile,
  readdir,
  rename,
  rm,
  writeFile
} from "node:fs/promises";
import { basename, dirname, join } from "node:path";
import {
  sha256Text,
  type M33F5FixturePack
} from "./m33-f5-fixture-pack";

const MANIFEST_FILENAME = "manifest.json";
const SIDECAR_FILENAME = "manifest.sha256";

export async function publishM33F5FixturePack(
  pack: M33F5FixturePack,
  outputDirectory: string
): Promise<void> {
  assertPackIntegrity(pack);
  const parent = dirname(outputDirectory);
  const directoryName = basename(outputDirectory);
  const suffix = `${process.pid}-${randomUUID()}`;
  const staging = join(
    parent,
    `.${directoryName}.stage-${suffix}`
  );
  const backup = join(
    parent,
    `.${directoryName}.backup-${suffix}`
  );
  let previousMoved = false;
  let stagedPublished = false;

  await mkdir(parent, { recursive: true });
  await mkdir(staging);

  try {
    await writePack(pack, staging);
    await validateM33F5PublishedDirectory(pack, staging);

    if (await pathExists(outputDirectory)) {
      await rename(outputDirectory, backup);
      previousMoved = true;
    }
    await rename(staging, outputDirectory);
    stagedPublished = true;
    await validateM33F5PublishedDirectory(
      pack,
      outputDirectory
    );
    if (previousMoved) {
      await rm(backup, { recursive: true, force: true });
    }
  } catch (error) {
    if (stagedPublished) {
      await rm(outputDirectory, {
        recursive: true,
        force: true
      });
    }
    if (
      previousMoved &&
      (await pathExists(backup)) &&
      !(await pathExists(outputDirectory))
    ) {
      await rename(backup, outputDirectory);
    }
    throw error;
  } finally {
    await rm(staging, { recursive: true, force: true });
    if (!previousMoved || (await pathExists(outputDirectory))) {
      await rm(backup, { recursive: true, force: true });
    }
  }
}

export async function validateM33F5PublishedDirectory(
  pack: M33F5FixturePack,
  directory: string
): Promise<void> {
  const filenames = await readdir(directory);
  assertM33F5ArtifactFileSet(pack, filenames);

  const [manifest, sidecar, ...saves] = await Promise.all([
    readFile(join(directory, MANIFEST_FILENAME), "utf8"),
    readFile(join(directory, SIDECAR_FILENAME), "utf8"),
    ...pack.artifacts.map(({ filename }) =>
      readFile(join(directory, filename), "utf8")
    )
  ]);
  if (
    manifest !== pack.manifestJson ||
    sha256Text(manifest) !== pack.manifestSha256 ||
    sidecar !== `${pack.manifestSha256}  manifest.json\n`
  ) {
    throw new Error("M3.3 F5 published manifest integrity failed");
  }
  for (const [index, artifact] of pack.artifacts.entries()) {
    const serialized = saves[index];
    if (
      serialized !== artifact.serialized ||
      sha256Text(serialized ?? "") !== artifact.sha256
    ) {
      throw new Error(
        `M3.3 F5 published save integrity failed: ${artifact.filename}`
      );
    }
  }
}

export function assertM33F5ArtifactFileSet(
  pack: M33F5FixturePack,
  filenames: readonly string[]
): void {
  const expected = expectedFilenames(pack);
  const received = [...filenames].sort();
  if (
    received.length !== expected.length ||
    received.some((filename, index) => filename !== expected[index])
  ) {
    throw new Error(
      `M3.3 F5 artifact set mismatch: expected ${expected.join(
        ", "
      )}; received ${received.join(", ")}`
    );
  }
}

function assertPackIntegrity(pack: M33F5FixturePack): void {
  if (sha256Text(pack.manifestJson) !== pack.manifestSha256) {
    throw new Error("M3.3 F5 in-memory manifest hash mismatch");
  }
  const filenames = pack.artifacts.map(({ filename }) => filename);
  if (new Set(filenames).size !== filenames.length) {
    throw new Error("M3.3 F5 pack has duplicate save filenames");
  }
  for (const artifact of pack.artifacts) {
    if (sha256Text(artifact.serialized) !== artifact.sha256) {
      throw new Error(
        `M3.3 F5 in-memory save hash mismatch: ${artifact.filename}`
      );
    }
  }
}

async function writePack(
  pack: M33F5FixturePack,
  directory: string
): Promise<void> {
  await Promise.all([
    ...pack.artifacts.map((artifact) =>
      writeFile(
        join(directory, artifact.filename),
        artifact.serialized,
        "utf8"
      )
    ),
    writeFile(
      join(directory, MANIFEST_FILENAME),
      pack.manifestJson,
      "utf8"
    ),
    writeFile(
      join(directory, SIDECAR_FILENAME),
      `${pack.manifestSha256}  manifest.json\n`,
      "utf8"
    )
  ]);
}

function expectedFilenames(
  pack: M33F5FixturePack
): readonly string[] {
  return [
    ...pack.artifacts.map(({ filename }) => filename),
    MANIFEST_FILENAME,
    SIDECAR_FILENAME
  ].sort();
}

async function pathExists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}
