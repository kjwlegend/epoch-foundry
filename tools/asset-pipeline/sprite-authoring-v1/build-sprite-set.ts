import { createRequire } from "node:module";
import { lstat, realpath } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium, type Browser } from "@playwright/test";
import type { PackedSpriteAtlas } from "./sprite-atlas-model";
import { packSpriteAtlas } from "./sprite-atlas-packer";
import {
  createPackedAtlasQa,
  encodePackedAtlasQa,
  type SpriteQaFrameVariantMetadata
} from "./sprite-contact-sheet";
import {
  createSpriteCandidateOutput,
  type SpritePackedAtlasFileInput
} from "./sprite-output-manifest";
import { publishSpriteCandidateBundle } from "./sprite-output-transaction";
import { encodeSrgbStraightAlphaPng } from "./sprite-png-codec";
import { rasterizeValidatedSpriteSourceSet } from "./sprite-rasterizer";
import { readValidatedSpriteSourceSet } from "./sprite-source-loader";
import { verifySpriteCandidateBundle } from "./verify-sprite-set";

const REPOSITORY_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../.."
);
const SOURCE_BASE = path.join(REPOSITORY_ROOT, "assets/source/sprites");
const OUTPUT_BASE = path.join(REPOSITORY_ROOT, "assets/generated/atlases");
const PLAYWRIGHT_VERSION = (
  createRequire(import.meta.url)("@playwright/test/package.json") as { version: string }
).version;

export interface BuildSpriteSetOptions {
  readonly sourceRoot: string;
  readonly outputRoot?: string;
}

/**
 * Test-only output seam. The CLI never exposes this base override: production
 * builds are always confined to the repository generated-atlas directory.
 */
export interface BuildSpriteSetTestOptions {
  readonly sourceRoot: string;
  readonly testOutputBase: string;
}

export interface BuildSpriteSetResult {
  readonly sourceRoot: string;
  readonly outputRoot: string;
  readonly sourceSetId: string;
  readonly atlasSetId: string;
  readonly sourceFrames: number;
  readonly atlases: number;
  readonly bundleFiles: number;
  readonly chromiumVersion: string | null;
  readonly stagingVerified: true;
  readonly installedVerified: true;
}

interface RasterizationEnvironment {
  readonly playwrightVersion: string;
  readonly chromiumVersion: string | null;
  readonly chromiumLaunched: boolean;
}

export async function buildSpriteSet(
  options: BuildSpriteSetOptions
): Promise<BuildSpriteSetResult> {
  const sourceSet = await readValidatedSpriteSourceSet({
    sourceRoot: options.sourceRoot,
    sourceBase: SOURCE_BASE
  });
  const outputRoot = await resolveProductionSpriteOutputRoot(
    sourceSet.manifest.atlasSetId,
    options.outputRoot
  );
  return buildValidatedSpriteSet(sourceSet, outputRoot);
}

/**
 * Builds into a caller-created real directory for isolated tests. This is a
 * direct import seam only and is intentionally unreachable from runCli.
 */
export async function buildSpriteSetForTests(
  options: BuildSpriteSetTestOptions
): Promise<BuildSpriteSetResult> {
  const sourceSet = await readValidatedSpriteSourceSet({
    sourceRoot: options.sourceRoot,
    sourceBase: SOURCE_BASE
  });
  const outputRoot = await resolveBoundSpriteOutputRoot({
    atlasSetId: sourceSet.manifest.atlasSetId,
    candidate: path.join(options.testOutputBase, sourceSet.manifest.atlasSetId),
    allowedBase: options.testOutputBase,
    boundaryName: "test-only sprite output base"
  });
  return buildValidatedSpriteSet(sourceSet, outputRoot);
}

async function buildValidatedSpriteSet(
  sourceSet: Awaited<ReturnType<typeof readValidatedSpriteSourceSet>>,
  outputRoot: string
): Promise<BuildSpriteSetResult> {
  const rasterized = await rasterizeSourceSet(sourceSet);
  const atlases = createAtlases(rasterized.rasters);
  const atlasFiles = atlases.map((atlas): SpritePackedAtlasFileInput => ({
    path: `${atlas.atlasGroup}@${atlas.density}x.png`,
    content: encodeSrgbStraightAlphaPng(atlas.width, atlas.height, atlas.rgba),
    atlas
  }));
  const frameVariants: SpriteQaFrameVariantMetadata[] = rasterized.rasters.map(
    (raster) => ({
      frameId: raster.frameId,
      density: raster.density,
      sourceSize: { width: raster.sourceSize[0], height: raster.sourceSize[1] },
      spriteSourceRect: { ...raster.spriteSourceRect },
      pivotWithinTrim: {
        x: raster.pivotWithinTrim[0],
        y: raster.pivotWithinTrim[1]
      }
    })
  );
  const qaFiles = encodePackedAtlasQa(
    createPackedAtlasQa({ manifest: sourceSet.manifest, atlases, frameVariants })
  );
  const environment: RasterizationEnvironment = {
    playwrightVersion: PLAYWRIGHT_VERSION,
    chromiumVersion: rasterized.chromiumVersion,
    chromiumLaunched: rasterized.chromiumVersion !== null
  };
  const candidate = createSpriteCandidateOutput({
    sourceSet,
    rasters: rasterized.rasters,
    atlases: atlasFiles,
    additionalFiles: [
      ...qaFiles,
      {
        path: "qa/rasterization-records.json",
        content: stableJson({
          schemaVersion: 1,
          tool: "sprite-authoring-v1",
          sourceSetId: sourceSet.manifest.sourceSetId,
          atlasSetId: sourceSet.manifest.atlasSetId,
          renderer: environment,
          records: rasterized.records
        })
      }
    ]
  });
  const installed = await publishSpriteCandidateBundle({
    outputRoot,
    files: new Map(candidate.files.map((file) => [file.path, file.content])),
    verifyBundle: async (bundleRoot) => {
      await verifySpriteCandidateBundle(bundleRoot);
    }
  });
  return {
    sourceRoot: sourceSet.sourceRoot,
    outputRoot: installed.outputRoot,
    sourceSetId: sourceSet.manifest.sourceSetId,
    atlasSetId: sourceSet.manifest.atlasSetId,
    sourceFrames: sourceSet.frames.length,
    atlases: atlases.length,
    bundleFiles: installed.files.length,
    chromiumVersion: rasterized.chromiumVersion,
    stagingVerified: installed.stagingVerified,
    installedVerified: installed.installedVerified
  };
}

async function rasterizeSourceSet(
  sourceSet: Awaited<ReturnType<typeof readValidatedSpriteSourceSet>>
) {
  const needsChromium = sourceSet.frames.some(({ definition }) =>
    definition.source.file.endsWith(".svg")
  );
  let browser: Browser | undefined;
  try {
    if (needsChromium) browser = await chromium.launch({ headless: true });
    const page = browser
      ? await browser.newPage({
          viewport: { width: 1280, height: 720 },
          colorScheme: "light",
          reducedMotion: "reduce"
        })
      : undefined;
    const result = await rasterizeValidatedSpriteSourceSet(sourceSet, page);
    return {
      ...result,
      chromiumVersion: browser?.version() ?? null
    };
  } finally {
    await browser?.close();
  }
}

function createAtlases(
  rasters: Awaited<ReturnType<typeof rasterizeSourceSet>>["rasters"]
): readonly PackedSpriteAtlas[] {
  const groups = new Map<string, typeof rasters>();
  for (const raster of rasters) {
    const key = `${raster.atlasGroup}\0${raster.density}`;
    groups.set(key, [...(groups.get(key) ?? []), raster]);
  }
  return [...groups.entries()]
    .sort(([left], [right]) => compareCodePoint(left, right))
    .map(([, members]) => {
      const density = members[0]?.density;
      if (density !== 1 && density !== 2) throw new Error("Atlas density is missing");
      return packSpriteAtlas(members, density);
    });
}

export function resolveDefaultSpriteOutputRoot(atlasSetId: string): string {
  assertSafeAtlasSetId(atlasSetId);
  return path.join(OUTPUT_BASE, atlasSetId);
}

/**
 * Resolves and validates the only production publication location accepted by
 * the builder. Both the repository and generated-atlas base must be real,
 * canonical directories, and the leaf is bound to atlasSetId.
 */
export async function resolveProductionSpriteOutputRoot(
  atlasSetId: string,
  candidate = resolveDefaultSpriteOutputRoot(atlasSetId)
): Promise<string> {
  assertSafeAtlasSetId(atlasSetId);
  const canonicalRepositoryRoot = await canonicalRealDirectory(
    REPOSITORY_ROOT,
    "repository root"
  );
  const canonicalOutputBase = await canonicalRealDirectory(
    OUTPUT_BASE,
    "repository generated-atlas base"
  );
  const expectedOutputBase = path.join(
    canonicalRepositoryRoot,
    "assets/generated/atlases"
  );
  if (canonicalOutputBase !== expectedOutputBase) {
    throw new Error(
      `Repository generated-atlas base escapes its canonical repository location: ${OUTPUT_BASE}`
    );
  }
  return resolveBoundSpriteOutputRoot({
    atlasSetId,
    candidate,
    allowedBase: canonicalOutputBase,
    boundaryName: "repository generated-atlas base"
  });
}

async function runCli(args: readonly string[]): Promise<void> {
  const parsed = parseCli(args);
  if (parsed.verifyRoot) {
    const result = await verifySpriteCandidateBundle(resolveReadOnlyVerifyRoot(parsed.verifyRoot));
    process.stdout.write(`${JSON.stringify({ status: "verified", bundle: result }, null, 2)}\n`);
    return;
  }
  if (!parsed.sourceRoot) throw new Error("A sprite source root is required");
  const result = await buildSpriteSet({
    sourceRoot: parsed.sourceRoot,
    ...(parsed.outputRoot ? { outputRoot: parsed.outputRoot } : {})
  });
  process.stdout.write(`${JSON.stringify({ status: "built", ...result }, null, 2)}\n`);
}

function parseCli(args: readonly string[]): {
  readonly sourceRoot?: string;
  readonly outputRoot?: string;
  readonly verifyRoot?: string;
} {
  let sourceRoot: string | undefined;
  let outputRoot: string | undefined;
  let verifyRoot: string | undefined;
  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index] ?? "";
    if (argument === "--source" || argument === "--output" || argument === "--verify") {
      const value = args[index + 1];
      if (!value || value.startsWith("--")) throw new Error(`${argument} requires a path`);
      if (argument === "--source") sourceRoot = unique(sourceRoot, value, argument);
      if (argument === "--output") outputRoot = unique(outputRoot, value, argument);
      if (argument === "--verify") verifyRoot = unique(verifyRoot, value, argument);
      index += 1;
    } else if (argument.startsWith("--source=")) {
      sourceRoot = unique(sourceRoot, argument.slice(9), "--source");
    } else if (argument.startsWith("--output=")) {
      outputRoot = unique(outputRoot, argument.slice(9), "--output");
    } else if (argument.startsWith("--verify=")) {
      verifyRoot = unique(verifyRoot, argument.slice(9), "--verify");
    } else if (argument.startsWith("--")) {
      throw new Error(`Unknown sprite build option: ${argument}`);
    } else {
      sourceRoot = unique(sourceRoot, argument, "source positional");
    }
  }
  if (verifyRoot && (sourceRoot || outputRoot)) {
    throw new Error("--verify cannot be combined with build inputs");
  }
  return {
    ...(sourceRoot ? { sourceRoot } : {}),
    ...(outputRoot ? { outputRoot } : {}),
    ...(verifyRoot ? { verifyRoot } : {})
  };
}

function unique(current: string | undefined, value: string, option: string): string {
  if (!value) throw new Error(`${option} requires a non-empty path`);
  if (current !== undefined) throw new Error(`${option} was provided more than once`);
  return value;
}

interface BoundSpriteOutputRootInput {
  readonly atlasSetId: string;
  readonly candidate: string;
  readonly allowedBase: string;
  readonly boundaryName: string;
}

function resolveReadOnlyVerifyRoot(candidate: string): string {
  const resolved = path.resolve(candidate);
  if (resolved === path.parse(resolved).root) {
    throw new Error("Sprite verification root cannot be a filesystem root");
  }
  return resolved;
}

async function resolveBoundSpriteOutputRoot(
  input: BoundSpriteOutputRootInput
): Promise<string> {
  assertSafeAtlasSetId(input.atlasSetId);
  const canonicalBase = await canonicalRealDirectory(
    input.allowedBase,
    input.boundaryName
  );
  const expected = path.join(canonicalBase, input.atlasSetId);
  const resolved = path.resolve(input.candidate);
  if (resolved !== expected) {
    throw new Error(
      `Sprite output must exactly match atlasSetId directory ${expected}; received ${resolved}`
    );
  }
  const canonicalParent = await canonicalRealDirectory(
    path.dirname(resolved),
    "sprite output parent"
  );
  if (canonicalParent !== canonicalBase) {
    throw new Error(`Sprite output parent escapes its allowed base: ${resolved}`);
  }
  try {
    const stat = await lstat(resolved);
    if (!stat.isDirectory() || stat.isSymbolicLink()) {
      throw new Error(`Sprite output must be a real directory when present: ${resolved}`);
    }
    const canonicalOutput = await realpath(resolved);
    if (canonicalOutput !== expected) {
      throw new Error(`Sprite output resolves outside its atlasSetId directory: ${resolved}`);
    }
  } catch (error) {
    if (!isNodeError(error) || error.code !== "ENOENT") throw error;
  }
  return expected;
}

async function canonicalRealDirectory(
  candidate: string,
  label: string
): Promise<string> {
  const resolved = path.resolve(candidate);
  let stat;
  try {
    stat = await lstat(resolved);
  } catch (error) {
    throw new Error(`${label} must be an existing real directory: ${resolved}`, {
      cause: error
    });
  }
  if (!stat.isDirectory() || stat.isSymbolicLink()) {
    throw new Error(`${label} must be a real directory, not a symlink: ${resolved}`);
  }
  const canonical = await realpath(resolved);
  const canonicalStat = await lstat(canonical);
  if (!canonicalStat.isDirectory() || canonicalStat.isSymbolicLink()) {
    throw new Error(`${label} must resolve to a real directory: ${resolved}`);
  }
  return canonical;
}

function assertSafeAtlasSetId(atlasSetId: string): void {
  if (!/^atlas\.sprite\.[a-z][a-z0-9-]*(?:\.[a-z][a-z0-9-]*)*$/.test(atlasSetId)) {
    throw new Error("atlasSetId is not safe for a generated output directory");
  }
}

function isNodeError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && "code" in error;
}

function stableJson(value: unknown): string {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function compareCodePoint(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

const entry = process.argv[1];
if (entry && import.meta.url === pathToFileURL(path.resolve(entry)).href) {
  runCli(process.argv.slice(2)).catch((error: unknown) => {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
  });
}
