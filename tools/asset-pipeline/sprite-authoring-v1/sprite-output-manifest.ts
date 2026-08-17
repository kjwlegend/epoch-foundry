import { createHash } from "node:crypto";
import path from "node:path";
import type { SpriteFrameDefinition } from "./sprite-authoring-model";
import type { PackedSpriteFrame } from "./sprite-atlas-model";
import type { TrimmedSpriteRaster } from "./sprite-raster-trim";
import type {
  CreateSpriteCandidateOutputInput,
  SpriteBuildReport,
  SpriteCandidateFileInput,
  SpriteCandidateOutput,
  SpriteCandidateOutputFile,
  SpriteFileHashEntry,
  SpriteFileHashLedger,
  SpriteHashLedgerArtifacts,
  SpriteOutputPoint,
  SpriteOutputRect,
  SpriteOutputSize,
  SpritePackedAtlasFileInput,
  SpriteSetManifest,
  SpriteSetManifestAssetSet,
  SpriteSetManifestAtlas,
  SpriteSetManifestFrame
} from "./sprite-output-manifest-model";

export * from "./sprite-output-manifest-model";

const LOWERCASE_SHA256 = /^[0-9a-f]{64}$/;
const METADATA_PATHS = [
  "build-report.json",
  "hashes.json",
  "hashes.sha256",
  "sprite-set-manifest.json"
] as const;
const LEDGER_PATHS = new Set(["hashes.json", "hashes.sha256"]);

interface NormalizedFile {
  readonly path: string;
  readonly content: Buffer;
  readonly sha256: string;
}

interface IndexedAtlas extends SpritePackedAtlasFileInput {
  readonly path: string;
  readonly content: Uint8Array;
  readonly sha256: string;
}

/**
 * Creates candidate-only manifest/report/ledger bytes. This function performs
 * no filesystem writes and cannot promote a candidate into Runtime.
 */
export function createSpriteCandidateOutput(
  input: CreateSpriteCandidateOutputInput
): SpriteCandidateOutput {
  validateSourceSetHashes(input);
  const rasters = indexRasters(input);
  const atlasFiles = normalizeFiles(input.atlases);
  const atlases = indexAtlases(input, rasters, atlasFiles);
  const additionalFiles = normalizeFiles(input.additionalFiles ?? []);
  assertNoReservedInputPaths([...atlasFiles, ...additionalFiles]);
  assertUniquePaths([...atlasFiles, ...additionalFiles]);

  const spriteSetManifest = createSpriteSetManifest(input, rasters, atlases);
  const hashedFileCount = atlasFiles.length + additionalFiles.length + 2;
  const buildReport = createBuildReport(input, atlases, hashedFileCount);
  const serializedManifest = stableJson(spriteSetManifest);
  const serializedReport = stableJson(buildReport);
  const payloadFiles = normalizeFiles([
    ...atlasFiles,
    ...additionalFiles,
    { path: "sprite-set-manifest.json", content: serializedManifest },
    { path: "build-report.json", content: serializedReport }
  ]);
  const hashArtifacts = createHashArtifacts(payloadFiles);
  const files: SpriteCandidateOutputFile[] = [
    ...payloadFiles.map(({ path: filePath, content }) => ({ path: filePath, content })),
    { path: "hashes.json", content: Buffer.from(hashArtifacts.hashesJson, "utf8") },
    { path: "hashes.sha256", content: Buffer.from(hashArtifacts.hashesSha256, "utf8") }
  ].sort((left, right) => compareUnicodeCodePoints(left.path, right.path));
  return {
    spriteSetManifest,
    buildReport,
    hashLedger: hashArtifacts.ledger,
    serialized: {
      spriteSetManifest: serializedManifest,
      buildReport: serializedReport,
      hashesJson: hashArtifacts.hashesJson,
      hashesSha256: hashArtifacts.hashesSha256
    },
    files
  };
}

/** Creates the two non-self-referential hash ledgers for an arbitrary bundle. */
export function createSpriteHashLedger(
  files: readonly SpriteCandidateFileInput[]
): SpriteHashLedgerArtifacts {
  return createHashArtifacts(normalizeFiles(files, true));
}

function createSpriteSetManifest(
  input: CreateSpriteCandidateOutputInput,
  rasters: ReadonlyMap<string, TrimmedSpriteRaster>,
  atlases: readonly IndexedAtlas[]
): SpriteSetManifest {
  const manifest = input.sourceSet.manifest;
  const atlasMetadata: SpriteSetManifestAtlas[] = atlases.map(({ atlas, path: file, sha256 }) => ({
    atlasGroup: atlas.atlasGroup,
    density: atlas.density,
    file,
    sha256,
    size: size(atlas.width, atlas.height),
    padding: atlas.padding,
    extrusion: atlas.extrusion
  }));
  const assetSets: SpriteSetManifestAssetSet[] = [...manifest.assetSets]
    .sort((left, right) => compareUnicodeCodePoints(left.assetSetId, right.assetSetId))
    .map((assetSet) => ({
      assetSetId: assetSet.assetSetId,
      family: assetSet.family,
      kind: assetSet.kind,
      atlasGroup: assetSet.atlasGroup,
      logicalSize: size(...assetSet.logicalSize),
      footprint: size(...assetSet.footprint),
      anchor: point(...assetSet.anchor),
      pivot: point(...assetSet.pivot),
      trim: assetSet.trim,
      edgeMode: assetSet.edgeMode,
      coverage: [...assetSet.coverage]
        .sort((left, right) => compareUnicodeCodePoints(left.state, right.state))
        .map((coverage) => ({
          state: coverage.state,
          directions: [...coverage.directions].sort(compareUnicodeCodePoints),
          frameCount: coverage.frameCount,
          playback: coverage.playback,
          reducedMotionFrame: coverage.reducedMotionFrame
        }))
    }));
  const frames: SpriteSetManifestFrame[] = [...manifest.frames]
    .sort(compareFrames)
    .map((frame) => frameManifest(frame, assetSets, rasters, atlases));
  return {
    schemaVersion: 1,
    status: "candidate",
    sourceSetId: manifest.sourceSetId,
    atlasSetId: manifest.atlasSetId,
    licenseRef: manifest.licenseRef,
    rendering: {
      colorSpace: manifest.rendering.colorSpace,
      alphaMode: manifest.rendering.alphaMode,
      outputDensities: [1, 2],
      rotation: false,
      mipmaps: false
    },
    atlases: atlasMetadata,
    assetSets,
    frames,
    promotion: { status: "not-promoted", runtimeManifestChanged: false }
  };
}

function frameManifest(
  frame: SpriteFrameDefinition,
  assetSets: readonly SpriteSetManifestAssetSet[],
  rasters: ReadonlyMap<string, TrimmedSpriteRaster>,
  atlases: readonly IndexedAtlas[]
): SpriteSetManifestFrame {
  const assetSet = required(assetSets.find(({ assetSetId }) => assetSetId === frame.assetSetId), frame.assetSetId);
  const variants = ([1, 2] as const).map((density) => {
    const raster = required(rasters.get(rasterKey(frame.frameId, density)), `${frame.frameId}@${density}x raster`);
    const atlas = required(
      atlases.find(({ atlas: candidate }) => candidate.atlasGroup === assetSet.atlasGroup && candidate.density === density),
      `${assetSet.atlasGroup}@${density}x atlas`
    );
    const packed = required(atlas.atlas.frames.find(({ frameId }) => frameId === frame.frameId), `${frame.frameId}@${density}x packed frame`);
    return {
      density,
      atlasGroup: atlas.atlas.atlasGroup,
      atlasFile: atlas.path,
      sourceSize: size(...raster.sourceSize),
      spriteSourceRect: rect(raster.spriteSourceRect),
      pivotWithinTrim: point(...raster.pivotWithinTrim),
      packedRect: packedRect(packed)
    };
  });
  return {
    frameId: frame.frameId,
    assetSetId: frame.assetSetId,
    state: frame.state,
    direction: frame.direction,
    index: frame.index,
    durationMs: frame.durationMs,
    events: [...frame.events]
      .sort((left, right) => left.offsetMs - right.offsetMs || compareUnicodeCodePoints(left.eventId, right.eventId))
      .map(({ eventId, offsetMs }) => ({ eventId, offsetMs })),
    source: { file: frame.source.file, sha256: frame.source.sha256 },
    variants
  };
}

function createBuildReport(
  input: CreateSpriteCandidateOutputInput,
  atlases: readonly IndexedAtlas[],
  hashedFileCount: number
): SpriteBuildReport {
  const manifest = input.sourceSet.manifest;
  return {
    schemaVersion: 1,
    status: "candidate",
    tool: "sprite-authoring-v1",
    source: {
      sourceSetId: manifest.sourceSetId,
      atlasSetId: manifest.atlasSetId,
      authoringManifest: { file: "authoring-manifest.json", sha256: input.sourceSet.manifestSha256 },
      files: [...input.sourceSet.frames]
        .sort((left, right) => compareFrames(left.definition, right.definition))
        .map(({ definition, bytes }) => ({
          frameId: definition.frameId,
          file: definition.source.file,
          sha256: definition.source.sha256,
          bytes: bytes.byteLength
        }))
    },
    counts: {
      assetSets: manifest.assetSets.length,
      sourceFrames: manifest.frames.length,
      trimmedRasters: input.rasters.length,
      packedAtlases: atlases.length,
      packedFrames: atlases.reduce((total, { atlas }) => total + atlas.frames.length, 0),
      hashedFiles: hashedFileCount,
      bundleFiles: hashedFileCount + 2
    },
    determinism: {
      ordering: "unicode-code-point",
      timestampsIncluded: false,
      randomnessIncluded: false,
      atlasRotation: false
    },
    checks: [
      { checkId: "atlas-frame-coverage", status: "passed" },
      { checkId: "output-path-safety", status: "passed" },
      { checkId: "source-hash-integrity", status: "passed" },
      { checkId: "two-density-metadata", status: "passed" }
    ],
    promotion: { status: "not-promoted", runtimeManifestChanged: false }
  };
}

function indexRasters(
  input: CreateSpriteCandidateOutputInput
): ReadonlyMap<string, TrimmedSpriteRaster> {
  const frameIds = new Set(input.sourceSet.manifest.frames.map(({ frameId }) => frameId));
  const result = new Map<string, TrimmedSpriteRaster>();
  for (const raster of input.rasters) {
    if (!frameIds.has(raster.frameId) || (raster.density !== 1 && raster.density !== 2)) {
      throw new Error(`Unexpected trimmed raster ${raster.frameId}@${raster.density}x`);
    }
    const key = rasterKey(raster.frameId, raster.density);
    if (result.has(key)) throw new Error(`Duplicate trimmed raster ${key}`);
    result.set(key, raster);
  }
  for (const frameId of frameIds) {
    for (const density of [1, 2] as const) {
      if (!result.has(rasterKey(frameId, density))) throw new Error(`Missing trimmed raster ${frameId}@${density}x`);
    }
  }
  return result;
}

function indexAtlases(
  input: CreateSpriteCandidateOutputInput,
  rasters: ReadonlyMap<string, TrimmedSpriteRaster>,
  normalized: readonly NormalizedFile[]
): readonly IndexedAtlas[] {
  const filesByPath = new Map(normalized.map((file) => [file.path, file]));
  const expected = new Map<string, Set<string>>();
  const assetGroups = new Map(input.sourceSet.manifest.assetSets.map((assetSet) => [assetSet.assetSetId, assetSet.atlasGroup]));
  for (const frame of input.sourceSet.manifest.frames) {
    const group = required(assetGroups.get(frame.assetSetId), frame.assetSetId);
    for (const density of [1, 2] as const) {
      const key = atlasKey(group, density);
      const ids = expected.get(key) ?? new Set<string>();
      ids.add(frame.frameId);
      expected.set(key, ids);
    }
  }
  const indexed = input.atlases.map((entry) => {
    const normalizedFile = required(filesByPath.get(validateOutputPath(entry.path)), entry.path);
    const key = atlasKey(entry.atlas.atlasGroup, entry.atlas.density);
    const expectedFrames = expected.get(key);
    if (!expectedFrames) throw new Error(`Unexpected packed atlas ${key}`);
    const actual = new Set<string>();
    for (const frame of entry.atlas.frames) {
      if (actual.has(frame.frameId)) throw new Error(`Duplicate packed frame ${frame.frameId} in ${key}`);
      actual.add(frame.frameId);
      const raster = required(rasters.get(rasterKey(frame.frameId, entry.atlas.density)), `${frame.frameId}@${entry.atlas.density}x raster`);
      if (raster.atlasGroup !== entry.atlas.atlasGroup || frame.width !== raster.width || frame.height !== raster.height) {
        throw new Error(`Packed frame ${frame.frameId} does not match trimmed raster metadata`);
      }
    }
    if (!sameValues(actual, expectedFrames)) throw new Error(`Packed atlas frame coverage mismatch for ${key}`);
    return { ...entry, path: normalizedFile.path, content: normalizedFile.content, sha256: normalizedFile.sha256 };
  });
  const keys = indexed.map(({ atlas }) => atlasKey(atlas.atlasGroup, atlas.density));
  if (new Set(keys).size !== keys.length) throw new Error("Duplicate packed atlas group/density");
  for (const key of expected.keys()) if (!keys.includes(key)) throw new Error(`Missing packed atlas ${key}`);
  return indexed.sort((left, right) =>
    compareUnicodeCodePoints(left.atlas.atlasGroup, right.atlas.atlasGroup) || left.atlas.density - right.atlas.density
  );
}

function validateSourceSetHashes(input: CreateSpriteCandidateOutputInput): void {
  assertSha256(input.sourceSet.manifestSha256, "authoring manifest SHA-256");
  const definitions = new Map(input.sourceSet.manifest.frames.map((frame) => [frame.frameId, frame]));
  if (definitions.size !== input.sourceSet.manifest.frames.length) throw new Error("Duplicate source manifest frame ID");
  const seen = new Set<string>();
  for (const sourceFrame of input.sourceSet.frames) {
    const definition = required(definitions.get(sourceFrame.definition.frameId), sourceFrame.definition.frameId);
    if (seen.has(definition.frameId)) throw new Error(`Duplicate validated source frame ${definition.frameId}`);
    seen.add(definition.frameId);
    assertSha256(definition.source.sha256, `${definition.frameId} source SHA-256`);
    if (definition.source.file !== sourceFrame.definition.source.file || definition.source.sha256 !== sourceFrame.definition.source.sha256) {
      throw new Error(`Validated source definition mismatch for ${definition.frameId}`);
    }
    if (sha256(sourceFrame.bytes) !== definition.source.sha256) throw new Error(`Validated source bytes mismatch for ${definition.frameId}`);
  }
  if (!sameValues(seen, new Set(definitions.keys()))) throw new Error("Validated source frame coverage mismatch");
}

function createHashArtifacts(files: readonly NormalizedFile[]): SpriteHashLedgerArtifacts {
  const entries: SpriteFileHashEntry[] = files.map(({ path: filePath, content, sha256: digest }) => ({
    path: filePath,
    bytes: content.byteLength,
    sha256: digest
  }));
  const ledger: SpriteFileHashLedger = {
    schemaVersion: 1,
    status: "candidate",
    algorithm: "sha256",
    ordering: "unicode-code-point",
    excludedSelfFiles: ["hashes.json", "hashes.sha256"],
    files: entries
  };
  return {
    ledger,
    hashesJson: stableJson(ledger),
    hashesSha256: entries.map(({ sha256: digest, path: filePath }) => `${digest}  ${filePath}\n`).join("")
  };
}

function normalizeFiles(
  files: readonly SpriteCandidateFileInput[],
  rejectLedgerPaths = false
): readonly NormalizedFile[] {
  const normalized = files.map((file) => {
    const filePath = validateOutputPath(file.path);
    if (rejectLedgerPaths && LEDGER_PATHS.has(filePath)) throw new Error(`Hash ledger cannot hash itself: ${filePath}`);
    const content = typeof file.content === "string" ? Buffer.from(file.content, "utf8") : Buffer.from(file.content);
    const digest = sha256(content);
    if (file.expectedSha256 !== undefined) {
      assertSha256(file.expectedSha256, `${filePath} expected SHA-256`);
      if (file.expectedSha256 !== digest) throw new Error(`Output hash mismatch for ${filePath}`);
    }
    return { path: filePath, content, sha256: digest };
  }).sort((left, right) => compareUnicodeCodePoints(left.path, right.path));
  assertUniquePaths(normalized);
  return normalized;
}

function validateOutputPath(candidate: string): string {
  if (
    candidate.length === 0 || /[\0\r\n\\]/.test(candidate) ||
    path.posix.isAbsolute(candidate) || path.win32.isAbsolute(candidate) ||
    candidate.split("/").some((segment) => segment === "" || segment === "." || segment === "..") ||
    path.posix.normalize(candidate) !== candidate
  ) throw new Error(`Invalid sprite output path: ${candidate}`);
  return candidate;
}

function assertUniquePaths(files: readonly { readonly path: string }[]): void {
  const paths = files.map(({ path: filePath }) => filePath).sort(compareUnicodeCodePoints);
  if (new Set(paths).size !== paths.length) throw new Error("Duplicate sprite output path");
  for (let index = 0; index < paths.length; index += 1) {
    const candidate = paths[index];
    if (!candidate) continue;
    if (paths.some((other, otherIndex) => otherIndex !== index && candidate.startsWith(`${other}/`))) {
      throw new Error(`Sprite output path is both a file and directory: ${candidate}`);
    }
  }
}

function assertNoReservedInputPaths(files: readonly { readonly path: string }[]): void {
  for (const { path: filePath } of files) {
    if ((METADATA_PATHS as readonly string[]).includes(filePath)) throw new Error(`Reserved sprite metadata path: ${filePath}`);
  }
}

function assertSha256(candidate: string, context: string): void {
  if (!LOWERCASE_SHA256.test(candidate)) throw new Error(`${context} must be a lowercase SHA-256`);
}

function sha256(content: Uint8Array): string {
  return createHash("sha256").update(content).digest("hex");
}

function stableJson(value: unknown): string {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function compareFrames(left: SpriteFrameDefinition, right: SpriteFrameDefinition): number {
  return compareUnicodeCodePoints(left.frameId, right.frameId);
}

export function compareUnicodeCodePoints(left: string, right: string): number {
  const leftPoints = [...left];
  const rightPoints = [...right];
  for (let index = 0; index < Math.min(leftPoints.length, rightPoints.length); index += 1) {
    const difference = (leftPoints[index]?.codePointAt(0) ?? 0) - (rightPoints[index]?.codePointAt(0) ?? 0);
    if (difference !== 0) return difference;
  }
  return leftPoints.length - rightPoints.length;
}

function rasterKey(frameId: string, density: 1 | 2): string { return `${frameId}|${density}`; }
function atlasKey(group: string, density: 1 | 2): string { return `${group}|${density}`; }
function size(width: number, height: number): SpriteOutputSize { return { width, height }; }
function point(x: number, y: number): SpriteOutputPoint { return { x, y }; }
function rect(value: SpriteOutputRect): SpriteOutputRect { return { x: value.x, y: value.y, width: value.width, height: value.height }; }
function packedRect(value: PackedSpriteFrame): SpriteOutputRect { return { x: value.x, y: value.y, width: value.width, height: value.height }; }
function required<T>(value: T | undefined, context: string): T { if (value === undefined) throw new Error(`Missing ${context}`); return value; }
function sameValues(left: ReadonlySet<string>, right: ReadonlySet<string>): boolean { return left.size === right.size && [...left].every((value) => right.has(value)); }
