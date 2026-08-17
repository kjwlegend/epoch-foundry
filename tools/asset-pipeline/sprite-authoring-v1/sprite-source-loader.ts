import { createHash } from "node:crypto";
import { readFile, realpath, stat } from "node:fs/promises";
import path from "node:path";
import type {
  ValidatedSpriteSourceFrame,
  ValidatedSpriteSourceSet
} from "./sprite-authoring-model";
import { validateSpriteAuthoringManifestValue } from "./sprite-manifest-validation";
import {
  SPRITE_MAX_MANIFEST_BYTES,
  SPRITE_MAX_PROVENANCE_BYTES,
  SPRITE_MAX_SOURCE_FILE_BYTES,
  SPRITE_MAX_TOTAL_SOURCE_BYTES
} from "./sprite-authoring-limits";

const DEFAULT_SOURCE_BASE = path.resolve("assets/source/sprites");

export interface ReadSpriteSourceSetOptions {
  readonly sourceRoot: string;
  readonly sourceBase?: string;
}

export async function readValidatedSpriteSourceSet(
  options: ReadSpriteSourceSetOptions
): Promise<ValidatedSpriteSourceSet> {
  const sourceBase = await canonicalDirectory(
    options.sourceBase ?? DEFAULT_SOURCE_BASE,
    "sprite source base"
  );
  const sourceRoot = await canonicalDirectory(options.sourceRoot, "sprite source root");
  requireDescendant(sourceBase, sourceRoot, "sprite source root");

  const manifestPath = await canonicalRegularFile(
    path.join(sourceRoot, "authoring-manifest.json"),
    sourceRoot,
    "authoring manifest"
  );
  const provenancePath = await canonicalRegularFile(
    path.join(sourceRoot, "provenance.md"),
    sourceRoot,
    "provenance record"
  );
  await readBoundedFile(provenancePath, "provenance record", SPRITE_MAX_PROVENANCE_BYTES);
  const manifestBytes = await readBoundedFile(
    manifestPath,
    "authoring manifest",
    SPRITE_MAX_MANIFEST_BYTES
  );
  let value: unknown;
  try {
    value = JSON.parse(manifestBytes.toString("utf8")) as unknown;
  } catch (error) {
    throw new Error(`Authoring manifest is not valid JSON: ${errorMessage(error)}`);
  }
  const manifest = validateSpriteAuthoringManifestValue(value);
  const mastersRoot = await canonicalDirectory(
    path.join(sourceRoot, "masters"),
    "sprite masters directory"
  );
  requireDescendant(sourceRoot, mastersRoot, "sprite masters directory");

  const frames: ValidatedSpriteSourceFrame[] = [];
  const sourceBytesByPath = new Map<string, Buffer>();
  let totalSourceBytes = 0;
  for (const definition of manifest.frames) {
    const unresolved = path.resolve(sourceRoot, definition.source.file);
    const absolutePath = await canonicalRegularFile(
      unresolved,
      mastersRoot,
      `source frame ${definition.frameId}`
    );
    let bytes = sourceBytesByPath.get(absolutePath);
    if (!bytes) {
      bytes = await readBoundedFile(
        absolutePath,
        `source frame ${definition.frameId}`,
        SPRITE_MAX_SOURCE_FILE_BYTES
      );
      totalSourceBytes += bytes.length;
      if (totalSourceBytes > SPRITE_MAX_TOTAL_SOURCE_BYTES) {
        throw new Error(
          `sprite source set exceeds ${SPRITE_MAX_TOTAL_SOURCE_BYTES} unique source bytes`
        );
      }
      sourceBytesByPath.set(absolutePath, bytes);
    }
    const actualHash = sha256(bytes);
    if (actualHash !== definition.source.sha256) {
      throw new Error(
        `Source hash mismatch for ${definition.frameId}; expected ${definition.source.sha256}, got ${actualHash}`
      );
    }
    frames.push({ definition, absolutePath, bytes });
  }

  return {
    sourceRoot,
    manifestPath,
    manifestSha256: sha256(manifestBytes),
    manifest,
    frames
  };
}

async function canonicalDirectory(candidate: string, context: string): Promise<string> {
  const canonical = await realpath(path.resolve(candidate)).catch((error: unknown) => {
    throw new Error(`${context} cannot be resolved: ${errorMessage(error)}`);
  });
  const metadata = await stat(canonical);
  if (!metadata.isDirectory()) throw new Error(`${context} must be a directory`);
  return canonical;
}

async function canonicalRegularFile(
  candidate: string,
  allowedRoot: string,
  context: string
): Promise<string> {
  const canonical = await realpath(candidate).catch((error: unknown) => {
    throw new Error(`${context} cannot be resolved: ${errorMessage(error)}`);
  });
  requireDescendant(allowedRoot, canonical, context);
  const metadata = await stat(canonical);
  if (!metadata.isFile()) throw new Error(`${context} must be a regular file`);
  return canonical;
}

async function readBoundedFile(
  file: string,
  context: string,
  maximumBytes: number
): Promise<Buffer> {
  const metadata = await stat(file);
  if (metadata.size > maximumBytes) {
    throw new Error(`${context} exceeds ${maximumBytes} bytes`);
  }
  const bytes = await readFile(file);
  if (bytes.length > maximumBytes) {
    throw new Error(`${context} exceeds ${maximumBytes} bytes`);
  }
  return bytes;
}

function requireDescendant(parent: string, child: string, context: string): void {
  const relative = path.relative(parent, child);
  if (relative === "" || relative.startsWith(`..${path.sep}`) || relative === ".." || path.isAbsolute(relative)) {
    throw new Error(`${context} escapes its allowed root`);
  }
}

function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
