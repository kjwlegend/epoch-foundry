import { createHash } from "node:crypto";
import {
  mkdir,
  readFile,
  readdir,
  rename,
  rm,
  stat,
  writeFile
} from "node:fs/promises";
import { basename, dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  decodeUiShellPng,
  encodeSrgbStraightAlphaPng
} from "../ui-shell-atlas-png";
import { encodeSrgbRgbPng } from "../world-surface-tile-b-png";
import {
  ANCHOR,
  ATLAS_ID,
  COLUMNS,
  EXTRUSION,
  LOGICAL_SIZE,
  OUTPUT_DIRECTORY,
  OVERLAY_PROFILES,
  REPLACEMENT_CONFLICTS,
  ROWS,
  SLOT_SIZE,
  SOURCE_FAMILIES,
  normalizeFrameIdentity,
  overlayProfileId,
  type CardinalDirection,
  type SourceFamily
} from "./atlas-model";
import {
  decodeRgba,
  inspectSource,
  makeContactSheet,
  packAtlas,
  pngChunkTypes,
  validatePackedAtlas,
  type PackedAtlas,
  type Rect,
  type RgbaImage,
  type SourceRaster
} from "./atlas-raster";

interface InputFrame extends SourceRaster {
  readonly sourceFrameId: string;
  readonly familyId: string;
  readonly sourcePath: string;
  readonly sourceSha256: string;
  readonly sourceChunks: readonly string[];
  readonly sourceHadExplicitSrgb: boolean;
  readonly buildingId: string;
  readonly assetSetId: string;
  readonly state: "idle";
  readonly direction: CardinalDirection | "fixed-north";
  readonly sourceAliasApplied: boolean;
  readonly overlayProfileId: string;
  readonly sourceStats: ReturnType<typeof inspectSource>;
}

const toolRoot = dirname(fileURLToPath(import.meta.url));
const repositoryRoot = resolve(toolRoot, "../../..");
const outputRoot = join(repositoryRoot, OUTPUT_DIRECTORY);
const temporaryRoot = join(dirname(outputRoot), ".material-machines-completion-v1.tmp");

await build();

async function build(): Promise<void> {
  const inputs = await loadInputs();
  validateInputs(inputs);

  const one = packAtlas(inputs, 1);
  const two = packAtlas(inputs, 2);
  const packingFailures = [
    ...validatePackedAtlas(one, inputs),
    ...validatePackedAtlas(two, inputs)
  ];
  if (packingFailures.length > 0) {
    throw new Error(`Atlas packing failed: ${packingFailures.join("; ")}`);
  }

  const atlasBytes = new Map<1 | 2, Buffer>([
    [1, encodeSrgbStraightAlphaPng(one.image.width, one.image.height, one.image.rgba)],
    [2, encodeSrgbStraightAlphaPng(two.image.width, two.image.height, two.image.rgba)]
  ]);
  for (const [density, bytes] of atlasBytes) {
    const decoded = decodeUiShellPng(bytes);
    if (
      decoded.width !== COLUMNS * SLOT_SIZE * density ||
      decoded.height !== ROWS * SLOT_SIZE * density ||
      decoded.colorSpace !== "sRGB" || decoded.alphaMode !== "straight"
    ) {
      throw new Error(`Atlas @${density}x violates its PNG contract`);
    }
  }
  const contact = makeContactSheet(inputs);
  const contactBytes = encodeSrgbRgbPng(contact.width, contact.height, contact.rgb);

  await rm(temporaryRoot, { recursive: true, force: true });
  await mkdir(temporaryRoot, { recursive: true });
  await writeFile(join(temporaryRoot, "material-machines-completion-v1@1x.png"), atlasBytes.get(1)!);
  await writeFile(join(temporaryRoot, "material-machines-completion-v1@2x.png"), atlasBytes.get(2)!);
  await writeFile(join(temporaryRoot, "contact-sheet@1x.png"), contactBytes);

  const atlasDescriptors = [one, two].map((atlas) => atlasDescriptor(atlas, atlasBytes.get(atlas.density)!));
  const frames = inputs.map((input, index) => frameDescriptor(input, one, two, index));
  const aliases = frames
    .filter((frame) => frame.sourceAliasApplied)
    .map((frame) => ({ sourceFrameId: frame.sourceFrameId, frameKey: frame.frameKey }));

  await writeJson(join(temporaryRoot, "atlas.json"), {
    schemaVersion: 1,
    atlasId: ATLAS_ID,
    version: "1.0.0-staging.1",
    status: "loadable-staging-candidate",
    runtimeApproved: false,
    atlasApproved: false,
    humanApproved: false,
    aaaCertified: false,
    sourceFrameCount: frames.length,
    logicalSize: LOGICAL_SIZE,
    anchor: ANCHOR,
    encoding: {
      format: "png",
      colorSpace: "sRGB",
      colorSpaceChunk: "sRGB perceptual",
      alphaMode: "straight",
      transparentRgb: "zero",
      mipmaps: false,
      rotation: false,
      trim: "alpha-bounds-with-logical-source-rect-retained",
      packer: {
        name: "fluxloom-fixed-codepoint-grid",
        version: 1,
        sort: "canonical-frame-key-ascending",
        columns: COLUMNS,
        rows: ROWS,
        slotLogicalPixels: SLOT_SIZE
      },
      densityPolicy: "1x source pixels; deterministic nearest-neighbor duplication for 2x staging texture",
      extrusionLogicalPixels: EXTRUSION
    },
    atlases: atlasDescriptors,
    sourceIdAliases: aliases,
    replacementPolicy: {
      mode: "candidate-precedence-only-after-explicit-runtime-promotion",
      activation: "declared-not-activated",
      conflicts: REPLACEMENT_CONFLICTS
    },
    overlayProfiles: OVERLAY_PROFILES,
    frames: Object.fromEntries(frames.map((frame) => [frame.frameKey, {
      sourceFrameId: frame.sourceFrameId,
      buildingId: frame.buildingId,
      assetSetId: frame.assetSetId,
      state: frame.state,
      direction: frame.direction,
      logicalSize: frame.logicalSize,
      anchor: frame.anchor,
      sourceSize: frame.sourceSize,
      spriteSourceSize: frame.spriteSourceSize,
      pivotWithinTrim: frame.pivotWithinTrim,
      overlayProfileId: frame.overlayProfileId,
      densityFrames: frame.densityFrames
    }]))
  });

  await writeJson(join(temporaryRoot, "frame-manifest.json"), {
    schemaVersion: 1,
    atlasId: ATLAS_ID,
    status: "loadable-staging-candidate",
    runtimeApproved: false,
    frameCount: frames.length,
    frames
  });

  const missingSourceSrgb = inputs.filter((input) => !input.sourceHadExplicitSrgb);
  const decodedGpuBytes = atlasDescriptors.reduce((sum, atlas) => sum + atlas.decodedGpuBytes, 0);
  const unatlasedGpuBytes = inputs.length * 56 * 56 * 4 * (1 + 4);
  await writeJson(join(temporaryRoot, "validation-report.json"), {
    schemaVersion: 1,
    atlasId: ATLAS_ID,
    result: "PASS",
    status: "loadable-staging-candidate",
    runtimeApproved: false,
    input: {
      expectedFrameCount: 25,
      actualFrameCount: inputs.length,
      familyCounts: SOURCE_FAMILIES.map((family) => ({
        familyId: family.familyId,
        expected: family.expectedCount,
        actual: inputs.filter((input) => input.familyId === family.familyId).length
      })),
      dimensions: LOGICAL_SIZE,
      rgba8Frames: inputs.length,
      explicitSrgbFramesBeforeNormalization: inputs.length - missingSourceSrgb.length,
      framesMissingExplicitSrgbBeforeNormalization: missingSourceSrgb.map((input) => input.sourcePath),
      explicitSrgbFramesAfterAtlasNormalization: inputs.length,
      transparentRgbViolations: sum(inputs.map((input) => input.sourceStats.transparentRgbViolations)),
      visibleMagentaPixels: sum(inputs.map((input) => input.sourceStats.visibleMagentaPixels)),
      framesTouchingCanvasEdge: inputs.filter((input) => input.sourceStats.touchesCanvasEdge).length,
      minimumTransparentGuardPixels: Math.min(...inputs.flatMap((input) => Object.values(input.sourceStats.transparentGuard)))
    },
    identity: {
      sourceFrameIdsUnique: new Set(inputs.map((input) => input.sourceFrameId)).size === inputs.length,
      canonicalFrameKeysUnique: new Set(inputs.map((input) => input.frameKey)).size === inputs.length,
      sourceAliasCount: aliases.length,
      aliasPolicy: "retain sourceFrameId; canonical frameKey removes only the specialist asset. prefix",
      legacyConflictCount: REPLACEMENT_CONFLICTS.length,
      replacementActivated: false
    },
    bleedAndAlpha: {
      rotationAllowed: false,
      rotatedFrameCount: 0,
      trimPolicy: "alpha bounds retained through sourceSize and spriteSourceSize",
      extrusionLogicalPixels: EXTRUSION,
      atlases: [one, two].map((atlas) => ({
        density: atlas.density,
        extrusionPixels: EXTRUSION * atlas.density,
        minimumCellEdgeTransparentPaddingPixels: atlas.minimumCellEdgePaddingPixels,
        minimumInterFrameTransparentGapPixels: atlas.minimumCellEdgePaddingPixels * 2,
        extrusionPixelsWritten: atlas.extrusionPixelsWritten,
        visibleExtrusionPixels: atlas.visibleExtrusionPixels,
        exactFramePixelMatches: inputs.length,
        exactExtrusionMatches: inputs.length,
        dirtyPaddingPixels: 0,
        transparentRgbViolations: 0,
        outputPngChunks: decodeUiShellPng(atlasBytes.get(atlas.density)!).chunks
      }))
    },
    memory: {
      atlasCount: atlasDescriptors.length,
      atlases: atlasDescriptors.map(({ density, outputPixels, decodedGpuBytes: bytes, downloadBytes }) => ({
        density,
        outputPixels,
        decodedGpuBytes: bytes,
        downloadBytes
      })),
      totalDecodedGpuBytes: decodedGpuBytes,
      totalDownloadBytes: atlasDescriptors.reduce((sumValue, atlas) => sumValue + atlas.downloadBytes, 0),
      equivalentUnatlasedDecodedGpuBytes: unatlasedGpuBytes,
      stagingGridMemoryOverheadBytes: decodedGpuBytes - unatlasedGpuBytes,
      maximumTextureEdgePixels: Math.max(...atlasDescriptors.flatMap((atlas) => atlas.outputPixels)),
      limitTextureEdgePixels: 2048
    },
    stateCoverage: {
      rasterStates: ["idle"],
      allOtherStates: "programmatic-overlay",
      overlayProfileCount: OVERLAY_PROFILES.length
    }
  });

  await writeFile(join(temporaryRoot, "README.md"), generatedReadme(), "utf8");
  await writeHashLedger(temporaryRoot);
  await rm(outputRoot, { recursive: true, force: true });
  await rename(temporaryRoot, outputRoot);
}

async function loadInputs(): Promise<InputFrame[]> {
  const output: InputFrame[] = [];
  for (const family of SOURCE_FAMILIES) {
    const directory = join(repositoryRoot, family.directory);
    const filenames = (await readdir(directory))
      .filter((name) => name.endsWith(".png"))
      .sort(codepointCompare);
    if (filenames.length !== family.expectedCount) {
      throw new Error(`${family.familyId}: expected ${family.expectedCount} PNGs; received ${filenames.length}`);
    }
    for (const filename of filenames) output.push(await loadInput(family, join(directory, filename)));
  }
  return output.sort((left, right) => codepointCompare(left.frameKey, right.frameKey));
}

async function loadInput(family: SourceFamily, absolutePath: string): Promise<InputFrame> {
  const bytes = await readFile(absolutePath);
  const image = decodeRgba(bytes);
  const sourceFrameId = basename(absolutePath, ".png");
  const identity = normalizeFrameIdentity(sourceFrameId);
  const sourceStats = inspectSource(image);
  const sourceChunks = pngChunkTypes(bytes);
  return {
    ...identity,
    frameKey: identity.frameKey,
    familyId: family.familyId,
    sourcePath: relative(repositoryRoot, absolutePath),
    sourceSha256: sha256(bytes),
    sourceChunks,
    sourceHadExplicitSrgb: sourceChunks.includes("sRGB"),
    sourceFrameId,
    overlayProfileId: overlayProfileId(identity.buildingId),
    image,
    alphaBounds: sourceStats.alphaBounds,
    sourceStats
  };
}

function validateInputs(inputs: readonly InputFrame[]): void {
  const failures: string[] = [];
  if (inputs.length !== COLUMNS * ROWS) failures.push(`expected 25 frames; received ${inputs.length}`);
  if (new Set(inputs.map((input) => input.sourceFrameId)).size !== inputs.length) failures.push("duplicate source frame id");
  if (new Set(inputs.map((input) => input.frameKey)).size !== inputs.length) failures.push("duplicate canonical frame key");
  for (const input of inputs) {
    if (input.image.width !== LOGICAL_SIZE[0] || input.image.height !== LOGICAL_SIZE[1]) {
      failures.push(`${input.sourcePath}: expected 56x56`);
    }
    if (input.sourceStats.transparentRgbViolations !== 0) failures.push(`${input.sourcePath}: dirty transparent RGB`);
    if (input.sourceStats.visibleMagentaPixels !== 0) failures.push(`${input.sourcePath}: visible magenta remains`);
    if (Math.min(...Object.values(input.sourceStats.transparentGuard)) < 2) failures.push(`${input.sourcePath}: guard below 2px`);
  }
  if (failures.length > 0) throw new Error(`Input validation failed: ${failures.join("; ")}`);
}

function atlasDescriptor(atlas: PackedAtlas, bytes: Buffer): {
  readonly density: 1 | 2;
  readonly label: string;
  readonly file: string;
  readonly outputPixels: readonly [number, number];
  readonly padding: number;
  readonly extrusion: number;
  readonly rotation: false;
  readonly frameCount: number;
  readonly decodedGpuBytes: number;
  readonly downloadBytes: number;
  readonly sha256: string;
} {
  return {
    density: atlas.density,
    label: `${atlas.density}x`,
    file: `${OUTPUT_DIRECTORY}/material-machines-completion-v1@${atlas.density}x.png`,
    outputPixels: [atlas.image.width, atlas.image.height],
    padding: atlas.minimumCellEdgePaddingPixels,
    extrusion: EXTRUSION * atlas.density,
    rotation: false,
    frameCount: atlas.frames.length,
    decodedGpuBytes: atlas.image.width * atlas.image.height * 4,
    downloadBytes: bytes.length,
    sha256: sha256(bytes)
  };
}

function frameDescriptor(input: InputFrame, one: PackedAtlas, two: PackedAtlas, index: number) {
  const oneFrame = one.frames[index]!;
  const twoFrame = two.frames[index]!;
  return {
    frameKey: input.frameKey,
    sourceFrameId: input.sourceFrameId,
    sourceAliasApplied: input.sourceAliasApplied,
    buildingId: input.buildingId,
    assetSetId: input.assetSetId,
    state: input.state,
    direction: input.direction,
    logicalSize: LOGICAL_SIZE,
    anchor: ANCHOR,
    sourceSize: { width: 56, height: 56 },
    spriteSourceSize: input.alphaBounds,
    pivotWithinTrim: oneFrame.pivotWithinTrim,
    overlayProfileId: input.overlayProfileId,
    source: {
      familyId: input.familyId,
      path: input.sourcePath,
      sha256: input.sourceSha256,
      pngChunks: input.sourceChunks,
      hadExplicitSrgb: input.sourceHadExplicitSrgb,
      normalizedAtlasColorSpace: "sRGB"
    },
    densityFrames: {
      "1x": packedDescriptor(oneFrame, 1),
      "2x": packedDescriptor(twoFrame, 2)
    }
  };
}

function packedDescriptor(frame: PackedAtlas["frames"][number], density: 1 | 2) {
  return {
    atlasDensity: density,
    frame: rectArray(frame.frame),
    extrusionRect: rectArray(frame.extrusionRect),
    rotated: false,
    trimmed: true
  };
}

function rectArray(rect: Rect): readonly [number, number, number, number] {
  return [rect.x, rect.y, rect.width, rect.height];
}

async function writeHashLedger(root: string): Promise<void> {
  const paths = (await listFiles(root)).sort(codepointCompare);
  const files = await Promise.all(paths.map(async (path) => ({
    path,
    sha256: sha256(await readFile(join(root, path)))
  })));
  await writeJson(join(root, "hashes.json"), {
    schemaVersion: 1,
    algorithm: "sha256",
    files
  });
  await writeFile(
    join(root, "hashes.sha256"),
    `${files.map(({ path, sha256: hash }) => `${hash}  ${path}`).join("\n")}\n`,
    "utf8"
  );
}

async function listFiles(root: string, directory = ""): Promise<string[]> {
  const entries = await readdir(join(root, directory), { withFileTypes: true });
  const output: string[] = [];
  for (const entry of entries.sort((left, right) => codepointCompare(left.name, right.name))) {
    const path = directory ? `${directory}/${entry.name}` : entry.name;
    if (entry.isDirectory()) output.push(...await listFiles(root, path));
    else if (entry.isFile() && path !== "hashes.json" && path !== "hashes.sha256") output.push(path);
  }
  return output;
}

async function writeJson(path: string, value: unknown): Promise<void> {
  await writeFile(path, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

function generatedReadme(): string {
  return `# Material Machines Completion V1 staging atlas\n\n` +
    `This generated directory contains 25 idle machine frames in deterministic 1x and 2x PNG atlases. It is loadable staging evidence only. \`runtimeApproved\`, \`atlasApproved\`, \`humanApproved\`, and \`aaaCertified\` remain false.\n\n` +
    `The atlas uses canonical \`building.*\` frame keys while preserving original source frame IDs. Twelve specialist sources missing an explicit sRGB chunk were decoded and normalized into explicit-sRGB atlas textures. Every non-idle state remains a programmatic overlay. Legacy candidate conflicts are declared but not activated.\n\n` +
    `Generated by \`tools/asset-pipeline/material-machines-completion-v1/build.ts\`; do not hand-edit.\n`;
}

function sum(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

function codepointCompare(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}
