import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { PNG } from "pngjs";
import {
  horizontalCasesAreLegal,
  verticalCasesAreLegal,
  type R7RgbImage
} from "./world-surface-r7-corner-model";
import { downsampleNeutralR7FourToOne, splitNeutralR7LogicalFrames } from "./world-surface-neutral-r7-images";
import { grayscaleR7Image, renderR7CompositeWindow, repeatR7Image } from "./world-surface-r7-mosaic";
import { encodeR7SrgbPng, inspectR7SrgbPng } from "./world-surface-r7-png";
import {
  renderIronShaleBed,
  renderIronShaleMicrotileSheet,
  type IronShaleProfile
} from "./world-surface-iron-shale-completion-authoring";

const ROOT = path.resolve(
  "assets/source/sprites/world/world-surface-v1/materials/completion-sprint/iron-shale"
);
const INPUT_RELATIVE = "authoring-inputs/world.surface.iron-shale.input.imagegen-original.png";
const EXPECTED_SOURCE_HASH = "9395d42eb3bc7f5015054343fe97a8e8f9e410dcab497f87c32c9b1b3dd6cf75";

const outputPaths = {
  bedMaster: "masters/world.surface.iron-shale.bed.master@4x.png",
  microtileMaster: "masters/world.surface.iron-shale.microtiles.master-sheet@4x.png",
  bedLogical: "logical/world.surface.iron-shale.bed@1x.png",
  microtileLogical: "logical/world.surface.iron-shale.microtiles.sheet@1x.png",
  bedRepeat: "qa/world.surface.iron-shale.bed.3x3@1x.png",
  mosaic: "qa/world.surface.iron-shale.seed-49524f4e.origin.12x12@1x.png",
  mosaicGrayscale: "qa/world.surface.iron-shale.seed-49524f4e.origin.12x12.grayscale@1x.png"
} as const;

const sourceBytes = await readFile(path.join(ROOT, INPUT_RELATIVE));
const sourceHash = sha256(sourceBytes);
if (sourceHash !== EXPECTED_SOURCE_HASH) {
  throw new Error(`Iron-shale authoring input hash mismatch: ${sourceHash}`);
}
const source = PNG.sync.read(sourceBytes, { checkCRC: true, skipRescale: true });
if (source.width !== 1254 || source.height !== 1254 || source.data.length !== source.width * source.height * 4) {
  throw new Error("Iron-shale built-in imagegen source must remain the original 1254 x 1254 RGB/RGBA PNG");
}

const analysis = analyzeSource(source);
const profile = createProfile(analysis);
const bedMaster = renderIronShaleBed(profile);
const microtileMaster = renderIronShaleMicrotileSheet(profile);
const bedLogical = downsampleNeutralR7FourToOne(bedMaster);
const microtileLogical = downsampleNeutralR7FourToOne(microtileMaster);
const logicalFrames = splitNeutralR7LogicalFrames(microtileLogical);
const mosaic = renderR7CompositeWindow(
  bedLogical,
  logicalFrames,
  { seed: 0x49524f4e, originCellX: 0, originCellY: 0, widthCells: 12, heightCells: 12 },
  0.44
);

await mkdir(path.join(ROOT, "masters"), { recursive: true });
await mkdir(path.join(ROOT, "logical"), { recursive: true });
await mkdir(path.join(ROOT, "qa"), { recursive: true });

const images: Readonly<Record<string, R7RgbImage>> = {
  [outputPaths.bedMaster]: bedMaster,
  [outputPaths.microtileMaster]: microtileMaster,
  [outputPaths.bedLogical]: bedLogical,
  [outputPaths.microtileLogical]: microtileLogical,
  [outputPaths.bedRepeat]: repeatR7Image(bedLogical, 3, 3),
  [outputPaths.mosaic]: mosaic,
  [outputPaths.mosaicGrayscale]: grayscaleR7Image(mosaic)
};

const imageHashes: Record<string, string> = {};
for (const [relative, image] of Object.entries(images).sort(([left], [right]) => left.localeCompare(right))) {
  const bytes = encodeR7SrgbPng(image);
  inspectR7SrgbPng(bytes);
  await writeFile(path.join(ROOT, relative), bytes);
  imageHashes[relative] = sha256(bytes);
}

const seams = measureSeams(logicalFrames);
if (seams.horizontalMismatches !== 0 || seams.verticalMismatches !== 0 || seams.cornerMismatches !== 0) {
  throw new Error(`Iron-shale corner-consistent seam check failed: ${JSON.stringify(seams)}`);
}
const luminance = measureLuminance(mosaic);
if (luminance.p95 - luminance.p05 < 12) {
  throw new Error("Iron-shale grayscale structure is too flat for completion-candidate identity");
}

const buildReport = {
  schemaVersion: 1,
  materialId: "world.surface.iron-shale",
  candidateId: "completion-v1",
  status: "mechanical-source-candidate",
  sourceOnly: true,
  runtimeApproved: false,
  atlasApproved: false,
  humanApproved: false,
  aaaCertified: false,
  generationDate: "2026-08-02",
  authoringInput: {
    file: INPUT_RELATIVE,
    sha256: sourceHash,
    width: source.width,
    height: source.height,
    useBoundary: "statistics-only; no direct crop, resize, tile, or pixel transfer"
  },
  sourceAnalysis: analysis,
  reconstructedProfile: profile,
  outputs: Object.fromEntries(Object.entries(images).map(([relative, image]) => [relative, {
    width: image.width,
    height: image.height,
    sha256: imageHashes[relative],
    colorSpace: "sRGB",
    alpha: "opaque"
  }])),
  logicalFrameCount: 17,
  microtileWeight: 0.44,
  seamChecks: seams,
  grayscaleLuminance: luminance,
  limitations: [
    "Single authoring version only; no multi-candidate visual bake-off was run.",
    "Mechanical shared-edge continuity is verified, but independent visual-first review is not part of this completion worker.",
    "The family is not packed into the shared world-surface atlas and is not referenced by Runtime.",
    "The deterministic reconstruction uses source-derived palette statistics and original analytic shale geometry rather than source pixels."
  ]
};
await writeFile(path.join(ROOT, "build-report.json"), `${JSON.stringify(buildReport, null, 2)}\n`);
await writeHashLedger();

console.log(JSON.stringify({
  root: ROOT,
  sourceHash,
  imageHashes,
  seams,
  luminance,
  deterministicCandidate: true,
  runtimeApproved: false
}, null, 2));

interface SourceAnalysis {
  readonly meanRgb: readonly [number, number, number];
  readonly p20Rgb: readonly [number, number, number];
  readonly p50Rgb: readonly [number, number, number];
  readonly p80Rgb: readonly [number, number, number];
  readonly rustRgb: readonly [number, number, number];
  readonly sampledPixels: number;
}

function analyzeSource(source: PNG): SourceAnalysis {
  const pixels: Array<{ rgb: [number, number, number]; luminance: number }> = [];
  const sums: [number, number, number] = [0, 0, 0];
  const rustSums: [number, number, number] = [0, 0, 0];
  let rustCount = 0;
  for (let y = 0; y < source.height; y += 6) {
    for (let x = 0; x < source.width; x += 6) {
      const offset = (y * source.width + x) * 4;
      const rgb: [number, number, number] = [source.data[offset] ?? 0, source.data[offset + 1] ?? 0, source.data[offset + 2] ?? 0];
      const luminance = rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
      pixels.push({ rgb, luminance });
      for (let channel = 0; channel < 3; channel += 1) sums[channel] = (sums[channel] ?? 0) + (rgb[channel] ?? 0);
      if (rgb[0] > rgb[2] * 1.2 && rgb[0] > rgb[1] * 1.08) {
        rustCount += 1;
        for (let channel = 0; channel < 3; channel += 1) rustSums[channel] = (rustSums[channel] ?? 0) + (rgb[channel] ?? 0);
      }
    }
  }
  pixels.sort((left, right) => left.luminance - right.luminance);
  const quantile = (value: number) => pixels[Math.min(pixels.length - 1, Math.floor(value * pixels.length))]?.rgb ?? [60, 62, 65];
  return {
    meanRgb: tuple(sums.map((value) => Math.round(value / pixels.length))),
    p20Rgb: quantile(0.2),
    p50Rgb: quantile(0.5),
    p80Rgb: quantile(0.8),
    rustRgb: rustCount > 0 ? tuple(rustSums.map((value) => Math.round(value / rustCount))) : [103, 72, 53],
    sampledPixels: pixels.length
  };
}

function createProfile(analysis: SourceAnalysis): IronShaleProfile {
  const base = tuple(analysis.p50Rgb.map((value, index) => clamp(value * (index === 2 ? 1.02 : 0.98), 46, index === 2 ? 78 : 72)));
  const dark = tuple(analysis.p20Rgb.map((value, index) => clamp(
    Math.min(value * 0.94, base[index]! - (index === 2 ? 16 : 19)),
    25,
    base[index]! - 12
  )));
  const light = tuple(analysis.p80Rgb.map((value, index) => clamp(
    Math.max(value * 0.94, base[index]! + (index === 2 ? 28 : 24)),
    base[index]! + 18,
    index === 2 ? 112 : 104
  )));
  const rust = tuple(analysis.rustRgb.map((value, index) => clamp(value * (index === 0 ? 0.92 : 0.86), 45, index === 0 ? 115 : 92)));
  return { base, dark, light, rust };
}

function measureSeams(frames: readonly R7RgbImage[]) {
  let horizontalPairs = 0;
  let verticalPairs = 0;
  let horizontalMismatches = 0;
  let verticalMismatches = 0;
  for (let first = 0; first < 16; first += 1) {
    for (let second = 0; second < 16; second += 1) {
      if (horizontalCasesAreLegal(first, second)) {
        horizontalPairs += 1;
        horizontalMismatches += compareVerticalEdges(frames[first]!, frames[second]!);
      }
      if (verticalCasesAreLegal(first, second)) {
        verticalPairs += 1;
        verticalMismatches += compareHorizontalEdges(frames[first]!, frames[second]!);
      }
    }
  }
  let cornerMismatches = 0;
  for (let bit = 0; bit <= 1; bit += 1) {
    const samples: string[] = [];
    for (let caseId = 0; caseId < 16; caseId += 1) {
      const frame = frames[caseId]!;
      const corners = [[0, 0, 8], [55, 0, 4], [55, 55, 2], [0, 55, 1]] as const;
      for (const [x, y, mask] of corners) if (((caseId & mask) !== 0 ? 1 : 0) === bit) samples.push(getPixel(frame, x, y).join(","));
    }
    cornerMismatches += new Set(samples).size - 1;
  }
  return { horizontalPairs, verticalPairs, horizontalMismatches, verticalMismatches, cornerMismatches };
}

function compareVerticalEdges(left: R7RgbImage, right: R7RgbImage): number {
  let mismatch = 0;
  for (let y = 0; y < left.height; y += 1) for (let channel = 0; channel < 3; channel += 1) {
    if (left.rgb[(y * left.width + left.width - 1) * 3 + channel] !== right.rgb[y * right.width * 3 + channel]) mismatch += 1;
  }
  return mismatch;
}

function compareHorizontalEdges(top: R7RgbImage, bottom: R7RgbImage): number {
  let mismatch = 0;
  for (let x = 0; x < top.width; x += 1) for (let channel = 0; channel < 3; channel += 1) {
    if (top.rgb[((top.height - 1) * top.width + x) * 3 + channel] !== bottom.rgb[x * 3 + channel]) mismatch += 1;
  }
  return mismatch;
}

function measureLuminance(image: R7RgbImage) {
  const values: number[] = [];
  for (let offset = 0; offset < image.rgb.length; offset += 3) {
    values.push((image.rgb[offset] ?? 0) * 0.2126 + (image.rgb[offset + 1] ?? 0) * 0.7152 + (image.rgb[offset + 2] ?? 0) * 0.0722);
  }
  values.sort((left, right) => left - right);
  const pick = (q: number) => Number((values[Math.floor((values.length - 1) * q)] ?? 0).toFixed(4));
  return { p05: pick(0.05), p50: pick(0.5), p95: pick(0.95) };
}

function getPixel(image: R7RgbImage, x: number, y: number): readonly number[] {
  const offset = (y * image.width + x) * 3;
  return [image.rgb[offset] ?? 0, image.rgb[offset + 1] ?? 0, image.rgb[offset + 2] ?? 0];
}

async function writeHashLedger(): Promise<void> {
  const files = await listFiles(ROOT);
  const entries: string[] = [];
  for (const file of files.filter((file) => file !== "hashes.sha256")) {
    entries.push(`${sha256(await readFile(path.join(ROOT, file)))}  ${file}`);
  }
  await writeFile(path.join(ROOT, "hashes.sha256"), `${entries.join("\n")}\n`);
}

async function listFiles(root: string, relative = ""): Promise<string[]> {
  const current = path.join(root, relative);
  const entries = await readdir(current);
  const files: string[] = [];
  for (const entry of entries.sort()) {
    const child = path.join(relative, entry);
    const metadata = await stat(path.join(root, child));
    if (metadata.isDirectory()) files.push(...await listFiles(root, child));
    else files.push(child);
  }
  return files;
}

function sha256(bytes: Uint8Array): string { return createHash("sha256").update(bytes).digest("hex"); }
function clamp(value: number, minimum: number, maximum: number): number { return Math.max(minimum, Math.min(maximum, Math.round(value))); }
function tuple(values: readonly number[]): [number, number, number] { return [values[0] ?? 0, values[1] ?? 0, values[2] ?? 0]; }
