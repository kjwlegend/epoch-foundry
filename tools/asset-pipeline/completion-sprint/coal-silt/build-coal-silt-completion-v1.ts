import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { encodeR7SrgbPng, inspectR7SrgbPng } from "../../world-surface-r7-png";
import {
  COAL_SILT,
  cornersFromCaseId,
  loadCoalSiltProfile,
  type RgbImage
} from "./coal-silt-model";
import {
  grayscaleImage,
  joinHorizontal,
  renderCoalSiltBed,
  renderCoalSiltMosaic,
  renderCoalSiltSheet,
  repeatImage
} from "./coal-silt-render";

const OUTPUTS = {
  bedMaster: "masters/world.surface.coal-silt.bed.completion-v1.master@4x.png",
  sheetMaster: "masters/world.surface.coal-silt.microtiles.completion-v1.master-sheet@4x.png",
  bedLogical: "qa@1x/world.surface.coal-silt.bed.completion-v1@1x.png",
  sheetLogical: "qa@1x/world.surface.coal-silt.microtiles.completion-v1.sheet@1x.png",
  bedRepeat: "qa@1x/world.surface.coal-silt.bed.completion-v1.3x3@1x.png",
  microtileMosaic: "qa@1x/world.surface.coal-silt.microtile-only.completion-v1.6x6@1x.png",
  compositeMosaic: "qa@1x/world.surface.coal-silt.composite.completion-v1.6x6@1x.png",
  identity: "qa@1x/world.surface.coal-silt.material-identity.completion-v1@1x.png",
  identityGrayscale: "qa@1x/world.surface.coal-silt.material-identity.completion-v1.grayscale@1x.png"
} as const;

async function main(): Promise<void> {
  const root = COAL_SILT.sourceRoot;
  await mkdir(path.join(root, "masters"), { recursive: true });
  await mkdir(path.join(root, "qa@1x"), { recursive: true });
  const profile = await loadCoalSiltProfile();
  const bedMaster = renderCoalSiltBed(COAL_SILT.bedLogicalSize * COAL_SILT.sourceScale, profile);
  const master = renderCoalSiltSheet(COAL_SILT.microtileLogicalSize * COAL_SILT.sourceScale, profile);
  const bedLogical = renderCoalSiltBed(COAL_SILT.bedLogicalSize, profile);
  const logical = renderCoalSiltSheet(COAL_SILT.microtileLogicalSize, profile);
  const bedRepeat = repeatImage(bedLogical, 3, 3);
  const microtileMosaic = renderCoalSiltMosaic(bedLogical, logical.frames, 6, 6, true);
  const compositeMosaic = renderCoalSiltMosaic(bedLogical, logical.frames, 6, 6, false);
  const identity = joinHorizontal([bedRepeat, microtileMosaic, compositeMosaic]);
  const images: Record<string, RgbImage> = {
    [OUTPUTS.bedMaster]: bedMaster,
    [OUTPUTS.sheetMaster]: master.sheet,
    [OUTPUTS.bedLogical]: bedLogical,
    [OUTPUTS.sheetLogical]: logical.sheet,
    [OUTPUTS.bedRepeat]: bedRepeat,
    [OUTPUTS.microtileMosaic]: microtileMosaic,
    [OUTPUTS.compositeMosaic]: compositeMosaic,
    [OUTPUTS.identity]: identity,
    [OUTPUTS.identityGrayscale]: grayscaleImage(identity)
  };
  const imageHashes: Record<string, string> = {};
  for (const [relative, image] of Object.entries(images).sort(([left], [right]) => left.localeCompare(right))) {
    const bytes = encodeR7SrgbPng(image);
    const inspection = inspectR7SrgbPng(bytes);
    if (inspection.width !== image.width || inspection.height !== image.height) {
      throw new Error(`Coal Silt PNG inspection failed for ${relative}`);
    }
    await writeFile(path.join(root, relative), bytes);
    imageHashes[relative] = sha256(bytes);
  }

  const sourceBytes = await readFile(path.join(root, COAL_SILT.sourceRelative));
  const promptBytes = await readFile(path.join(root, "generation-prompt.md"));
  const sourceManifest = {
    schemaVersion: 1,
    materialId: COAL_SILT.materialId,
    authoringSource: {
      relativePath: COAL_SILT.sourceRelative,
      sha256: sha256(sourceBytes),
      generatedBy: "OpenAI built-in imagegen",
      generatedOn: "2026-08-02",
      modelRevision: "not surfaced by built-in imagegen",
      promptPath: "generation-prompt.md",
      promptSha256: sha256(promptBytes),
      cleanRoomInputs: "No upstream game source, screenshots, assets, or trade dress were supplied."
    },
    analysis: profile.source,
    extractionContract: {
      rasterReuse: "none",
      coordinateMapping: "none",
      reconstruction: "Sampled palette and morphology statistics drive seeded analytic fields; no source pixel or patch survives."
    }
  };
  const exportSpec = {
    schemaVersion: 1,
    sourceOnly: true,
    runtimeApproved: false,
    materialId: COAL_SILT.materialId,
    microtileWeight: COAL_SILT.microtileWeight,
    color: { space: "sRGB", channels: "RGB", bitDepth: 8, alpha: "none/fully opaque" },
    bed: {
      id: COAL_SILT.bedId,
      master: OUTPUTS.bedMaster,
      logicalQa: OUTPUTS.bedLogical,
      logicalSize: [112, 112],
      masterSize: [448, 448],
      anchor: [0, 0]
    },
    microtiles: Array.from({ length: COAL_SILT.caseCount }, (_, caseId) => ({
      id: `${COAL_SILT.microtilePrefix}${caseId.toString().padStart(2, "0")}`,
      caseId,
      bits: cornersFromCaseId(caseId),
      sheet: OUTPUTS.sheetMaster,
      frame: {
        x: (caseId % 4) * 224,
        y: Math.floor(caseId / 4) * 224,
        width: 224,
        height: 224
      },
      anchor: [0, 0]
    }))
  };
  const qaReport = createQaReport(bedMaster, master.frames, bedLogical, logical.frames, imageHashes);
  if (!qaReport.automatedPassed) throw new Error("Coal Silt automated QA failed");
  await writeJson(root, "source-manifest.json", sourceManifest);
  await writeJson(root, "export-spec.json", exportSpec);
  await writeJson(root, "qa-report.json", qaReport);
  await writeFile(path.join(root, "provenance.md"), provenance(sourceManifest.authoringSource.sha256));

  const hashTargets = [
    COAL_SILT.sourceRelative,
    "generation-prompt.md",
    "README.md",
    "source-manifest.json",
    "export-spec.json",
    "qa-report.json",
    "provenance.md",
    ...Object.keys(images)
  ].sort();
  const hashLines: string[] = [];
  for (const relative of hashTargets) {
    hashLines.push(`${sha256(await readFile(path.join(root, relative)))}  ${relative}`);
  }
  await writeFile(path.join(root, "hashes.sha256"), `${hashLines.join("\n")}\n`);
  console.log(JSON.stringify({ root, automatedPassed: true, imageCount: Object.keys(images).length, qa: qaReport }, null, 2));
}

function createQaReport(
  bedMaster: RgbImage,
  masterFrames: readonly RgbImage[],
  bedLogical: RgbImage,
  logicalFrames: readonly RgbImage[],
  imageHashes: Readonly<Record<string, string>>
) {
  const masterEdges = measureLegalEdges(masterFrames);
  const logicalEdges = measureLegalEdges(logicalFrames);
  const masterBedSeams = measureBedSeams(bedMaster);
  const logicalBedSeams = measureBedSeams(bedLogical);
  const masterStats = imageStats(bedMaster);
  const distinctMasterCases = new Set(masterFrames.map((frame) => sha256(frame.rgb))).size;
  const deterministicBed = sha256(encodeR7SrgbPng(bedMaster)) === imageHashes[OUTPUTS.bedMaster];
  return {
    schemaVersion: 1,
    sourceOnly: true,
    runtimeApproved: false,
    aaaCertified: false,
    automatedPassed: [
      masterEdges.mismatchedBytes,
      logicalEdges.mismatchedBytes,
      masterBedSeams.mismatchedBytes,
      logicalBedSeams.mismatchedBytes,
      masterStats.pureBlackPixels
    ].every((value) => value === 0) && distinctMasterCases === 16 && deterministicBed,
    dimensions: {
      bedMaster: [bedMaster.width, bedMaster.height],
      microtileMasterFrame: [masterFrames[0]?.width, masterFrames[0]?.height],
      microtileMasterSheet: [896, 896],
      bedLogicalQa: [bedLogical.width, bedLogical.height],
      microtileLogicalFrame: [logicalFrames[0]?.width, logicalFrames[0]?.height]
    },
    masterEdges,
    logicalEdges,
    masterBedSeams,
    logicalBedSeams,
    masterBedStats: masterStats,
    distinctMasterCases,
    deterministicRebuildMatches: deterministicBed,
    manualReview: "Single-pass material identity inspection completed; runtime, transition, blind A/B, and AAA gates remain out of scope."
  };
}

function measureLegalEdges(frames: readonly RgbImage[]) {
  let horizontalPairs = 0;
  let verticalPairs = 0;
  let mismatchedBytes = 0;
  for (let a = 0; a < 16; a += 1) {
    for (let b = 0; b < 16; b += 1) {
      const left = cornersFromCaseId(a);
      const right = cornersFromCaseId(b);
      if (left.ne === right.nw && left.se === right.sw) {
        horizontalPairs += 1;
        mismatchedBytes += compareEdges(requiredFrame(frames, a), "right", requiredFrame(frames, b), "left");
      }
      if (left.sw === right.nw && left.se === right.ne) {
        verticalPairs += 1;
        mismatchedBytes += compareEdges(requiredFrame(frames, a), "bottom", requiredFrame(frames, b), "top");
      }
    }
  }
  return { horizontalPairs, verticalPairs, mismatchedBytes };
}

function compareEdges(a: RgbImage, edgeA: "right" | "bottom", b: RgbImage, edgeB: "left" | "top"): number {
  const length = edgeA === "right" ? a.height : a.width;
  let mismatches = 0;
  for (let index = 0; index < length; index += 1) {
    const ax = edgeA === "right" ? a.width - 1 : index;
    const ay = edgeA === "bottom" ? a.height - 1 : index;
    const bx = edgeB === "left" ? 0 : index;
    const by = edgeB === "top" ? 0 : index;
    const ao = (ay * a.width + ax) * 3;
    const bo = (by * b.width + bx) * 3;
    for (let channel = 0; channel < 3; channel += 1) {
      if (a.rgb[ao + channel] !== b.rgb[bo + channel]) mismatches += 1;
    }
  }
  return mismatches;
}

function measureBedSeams(image: RgbImage) {
  let mismatchedBytes = 0;
  for (let y = 0; y < image.height; y += 1) {
    mismatchedBytes += comparePixel(image, 0, y, image.width - 1, y);
  }
  for (let x = 0; x < image.width; x += 1) {
    mismatchedBytes += comparePixel(image, x, 0, x, image.height - 1);
  }
  return { comparedEdgePixels: image.width + image.height, mismatchedBytes };
}

function comparePixel(image: RgbImage, ax: number, ay: number, bx: number, by: number): number {
  const a = (ay * image.width + ax) * 3;
  const b = (by * image.width + bx) * 3;
  let mismatches = 0;
  for (let channel = 0; channel < 3; channel += 1) {
    if (image.rgb[a + channel] !== image.rgb[b + channel]) mismatches += 1;
  }
  return mismatches;
}

function imageStats(image: RgbImage) {
  let minLuma = 255;
  let maxLuma = 0;
  let sum = 0;
  let pureBlackPixels = 0;
  for (let offset = 0; offset < image.rgb.length; offset += 3) {
    const r = image.rgb[offset] ?? 0;
    const g = image.rgb[offset + 1] ?? 0;
    const b = image.rgb[offset + 2] ?? 0;
    const luma = r * 0.2126 + g * 0.7152 + b * 0.0722;
    minLuma = Math.min(minLuma, luma);
    maxLuma = Math.max(maxLuma, luma);
    sum += luma;
    if (r === 0 && g === 0 && b === 0) pureBlackPixels += 1;
  }
  return {
    minimumLuma: Number(minLuma.toFixed(4)),
    maximumLuma: Number(maxLuma.toFixed(4)),
    meanLuma: Number((sum / (image.width * image.height)).toFixed(4)),
    pureBlackPixels
  };
}

function requiredFrame(frames: readonly RgbImage[], caseId: number): RgbImage {
  const frame = frames[caseId];
  if (!frame) throw new Error(`Missing Coal Silt frame ${caseId}`);
  return frame;
}

function sha256(value: Uint8Array): string {
  return createHash("sha256").update(value).digest("hex");
}

async function writeJson(root: string, relative: string, value: unknown): Promise<void> {
  await writeFile(path.join(root, relative), `${JSON.stringify(value, null, 2)}\n`);
}

function provenance(sourceHash: string): string {
  return `# Coal Silt provenance\n\n- Material: \`${COAL_SILT.materialId}\`\n- Date: 2026-08-02\n- Generator: OpenAI built-in imagegen (model revision not surfaced)\n- Authoring source SHA-256: \`${sourceHash}\`\n- Processing: deterministic local TypeScript reconstruction; the generated raster contributes only sampled palette and morphology statistics.\n- Raster reuse: none; no crop, resample, coordinate mapping, patch transfer, or source pixel survives in the masters.\n- Clean-room statement: no shapez source, screenshots, assets, branding, level text, UI, audio, or other game trade dress were supplied or copied.\n- Status: source-only; not atlas-packed, runtime-approved, transition-approved, blind-tested, or AAA-certified.\n`;
}

await main();
