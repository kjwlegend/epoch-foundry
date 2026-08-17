import { createHash } from "node:crypto";
import {
  mkdtemp,
  readFile,
  readdir,
  rm,
  stat
} from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { buildMachineCandidateSet } from "./build-machine-candidate-set";
import type { VerifiedFile } from "./machine-candidate-release-model";
import { requireValue } from "./machine-candidate-release-validation";

export async function verifyCandidateDeterministicRebuild(input: {
  readonly sourceRoot: string;
  readonly expectedFiles: Readonly<Record<string, VerifiedFile>>;
}): Promise<Readonly<Record<string, VerifiedFile>>> {
  const temporaryRoot = await mkdtemp(
    path.join(os.tmpdir(), "fluxloom-machine-release-")
  );
  try {
    await buildMachineCandidateSet({
      sourceRoot: input.sourceRoot,
      generatedRoot: temporaryRoot
    });
    const rebuiltFiles = await collectGeneratedFiles(
      path.join(temporaryRoot, "runtime-candidate")
    );
    const expectedNames = Object.keys(input.expectedFiles);
    const rebuiltNames = Object.keys(rebuiltFiles);
    if (
      expectedNames.length !== rebuiltNames.length ||
      expectedNames.some(
        (name, index) => name !== rebuiltNames[index]
      )
    ) {
      throw new Error(
        "Deterministic rebuild produced a different file set"
      );
    }
    for (const name of expectedNames) {
      const expected = requireValue(
        input.expectedFiles[name],
        `Missing expected file ${name}`
      );
      const rebuilt = requireValue(
        rebuiltFiles[name],
        `Missing rebuilt file ${name}`
      );
      if (
        expected.bytes !== rebuilt.bytes ||
        expected.sha256 !== rebuilt.sha256
      ) {
        throw new Error(
          `Deterministic rebuild differs for ${name}`
        );
      }
    }
    return rebuiltFiles;
  } finally {
    await rm(temporaryRoot, { recursive: true, force: true });
  }
}

export async function collectGeneratedFiles(
  root: string
): Promise<Readonly<Record<string, VerifiedFile>>> {
  const files: Record<string, VerifiedFile> = {};
  await visit(root, "");
  return Object.fromEntries(
    Object.entries(files).sort(([first], [second]) =>
      first.localeCompare(second)
    )
  );

  async function visit(
    directory: string,
    prefix: string
  ): Promise<void> {
    const entries = await readdir(directory, {
      withFileTypes: true
    });
    entries.sort((first, second) =>
      first.name.localeCompare(second.name)
    );
    for (const entry of entries) {
      const relativePath = prefix
        ? path.posix.join(prefix, entry.name)
        : entry.name;
      const absolutePath = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        await visit(absolutePath, relativePath);
      } else if (entry.isFile()) {
        const bytes = await readFile(absolutePath);
        files[relativePath] = {
          bytes: bytes.byteLength,
          sha256: sha256(bytes)
        };
      } else {
        throw new Error(
          `Generated output contains unsupported entry ${relativePath}`
        );
      }
    }
  }
}

export async function readGeneratedFile(
  root: string,
  filename: string
): Promise<{ readonly path: string; readonly bytes: Buffer }> {
  const absolutePath = path.resolve(root, filename);
  assertReleasePathInside(
    root,
    absolutePath,
    `generated file ${filename}`
  );
  if (!(await stat(absolutePath)).isFile()) {
    throw new Error(`${filename} is not a generated file`);
  }
  return {
    path: absolutePath,
    bytes: await readFile(absolutePath)
  };
}

export function assertCandidateHash(
  label: string,
  bytes: Buffer,
  expected: string
): void {
  const actual = sha256(bytes);
  if (!/^[a-f0-9]{64}$/.test(expected) || actual !== expected) {
    throw new Error(`${label} SHA-256 mismatch`);
  }
}

export function assertReleasePathInside(
  root: string,
  candidate: string,
  label: string
): void {
  const relativePath = path.relative(
    path.resolve(root),
    path.resolve(candidate)
  );
  if (
    relativePath === "" ||
    (!relativePath.startsWith("..") &&
      !path.isAbsolute(relativePath))
  ) {
    return;
  }
  throw new Error(`${label} must remain inside ${root}`);
}

export function repoRelativePath(
  root: string,
  candidate: string
): string {
  return path.relative(root, candidate).split(path.sep).join("/");
}

export function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}
