import { createHash } from "node:crypto";
import { access, readFile, readdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  grayscaleRgb,
  measureWorldSurfaceRisk,
  tileBImageFromRgb
} from "./world-surface-tile-a-revision-qa";
import {
  measureTileAEdgeDistanceContinuity,
  measureTileASubperiodAutocorrelation
} from "./world-surface-tile-a-r4-qa";
import { measureTileBTextureProfile } from "./world-surface-tile-b-candidate-qa-frequency";
import {
  renderTileBHorizontalStrip,
  renderTileBRepeatedGrid
} from "./world-surface-tile-b-candidate-qa-render";
import { compareTileBWrappedSeams } from "./world-surface-tile-b-candidate-qa-seam";
import { encodeSrgbRgbPng } from "./world-surface-tile-b-png";
import { downsampleTileBMasterFourToRgb } from "./world-surface-tile-b-prototype-qa";
import { readTileBImage } from "./world-surface-tile-b-process";

const repositoryRoot = process.cwd();
const candidateRoot = path.resolve(
  "assets/source/sprites/world/world-surface-v1/materials/qa-source/revision-4-candidates"
);

const configurations = [
  {
    material: "forest-rootmat",
    limits: {
      lumaSpreadMaximum: 0.14,
      orientationShareMaximum: 0.12,
      strongBrightLocalPeakFractionMaximum: 0.012,
      moderateBrightRidgeFractionMaximum: 0.12,
      quietAreaFractionMinimum: 0.28
    },
    authorVisualPassed: true,
    visualObservations: [
      "Dark decomposed humus remains the first read, with numerous small, low-salience root and twig fragments distributed through quiet substrate.",
      "The prior upper fork, horizontal hook, and lower curved cluster are absent; no small set of root silhouettes forms a nine-cell landmark grid.",
      "Rootmat identity survives grayscale as short interrupted linear fragments without becoming a wire mesh, logistics network, or road."
    ]
  },
  {
    material: "gold-gravel",
    limits: {
      lumaSpreadMaximum: 0.14,
      orientationShareMaximum: 0.12,
      strongBrightLocalPeakFractionMaximum: 0.012,
      moderateBrightRidgeFractionMaximum: 0.14,
      quietAreaFractionMinimum: 0.25
    },
    authorVisualPassed: true,
    visualObservations: [
      "The Revision 3 full-period diagonal sweep is replaced by short non-aligned, low-contrast alluvial pockets with no canvas-spanning lane.",
      "Muted irregular gravel silhouettes remain visible in grayscale, but no single bright point, nugget, coin, or pebble constellation becomes a nine-cell landmark.",
      "The substrate remains quieter than gameplay nodes and does not read as a road, conveyor bed, target, or harvestable resource."
    ]
  }
] as const;

const aggregate: object[] = [];
for (const configuration of configurations) {
  const materialRoot = path.join(candidateRoot, configuration.material);
  const qaRoot = path.join(materialRoot, "qa");
  const priorPath = path.resolve(
    `assets/source/sprites/world/world-surface-v1/materials/qa-source/revision-3-candidates/${configuration.material}/masters/world.surface.${configuration.material}.tile-a.revision-3.master.png`
  );
  const preEncodePath = path.join(
    materialRoot,
    `masters/world.surface.${configuration.material}.tile-a.revision-4.master.pre-encode.png`
  );
  const candidatePath = path.join(
    materialRoot,
    `masters/world.surface.${configuration.material}.tile-a.revision-4.master.png`
  );
  await normalizeSrgbMaster(preEncodePath, candidatePath);
  const [prior, candidate, candidateBytes] = await Promise.all([
    readTileBImage(priorPath),
    readTileBImage(candidatePath),
    readFile(candidatePath)
  ]);
  const priorPreview = downsampleTileBMasterFourToRgb(prior);
  const candidatePreview = downsampleTileBMasterFourToRgb(candidate);
  const priorLogical = tileBImageFromRgb(224, 224, priorPreview);
  const candidateLogical = tileBImageFromRgb(224, 224, candidatePreview);
  const priorGrid = renderTileBRepeatedGrid(priorPreview, 224, 3, 3);
  const candidateGrid = renderTileBRepeatedGrid(candidatePreview, 224, 3, 3);
  const candidateGrayGrid = grayscaleRgb(candidateGrid);
  const priorGrayGrid = grayscaleRgb(priorGrid);
  await Promise.all([
    writeQa(
      qaRoot,
      `world.surface.${configuration.material}.tile-a.revision-4.3x3@1x.png`,
      672,
      672,
      candidateGrid
    ),
    writeQa(
      qaRoot,
      `world.surface.${configuration.material}.tile-a.revision-4.3x3-grayscale@1x.png`,
      672,
      672,
      candidateGrayGrid
    ),
    writeQa(
      qaRoot,
      `world.surface.${configuration.material}.tile-a.revision-3-vs-revision-4.3x3@1x.png`,
      1344,
      672,
      renderTileBHorizontalStrip([priorGrid, candidateGrid], 672)
    ),
    writeQa(
      qaRoot,
      `world.surface.${configuration.material}.tile-a.revision-3-vs-revision-4.3x3-grayscale@1x.png`,
      1344,
      672,
      renderTileBHorizontalStrip([priorGrayGrid, candidateGrayGrid], 672)
    )
  ]);

  const risk = measureWorldSurfaceRisk(candidateLogical);
  const priorRisk = measureWorldSurfaceRisk(priorLogical);
  const seams = {
    master4x: compareTileBWrappedSeams(candidate),
    logical1x: compareTileBWrappedSeams(candidateLogical)
  };
  const textureProfile = measureTileBTextureProfile(candidate);
  const priorTextureProfile = measureTileBTextureProfile(prior);
  const edgeDistanceContinuity = measureTileAEdgeDistanceContinuity(candidate);
  const subperiodAutocorrelation = measureTileASubperiodAutocorrelation(
    candidateLogical
  );
  const formatPassed =
    candidate.width === 896 &&
    candidate.height === 896 &&
    candidate.sourceDepth === 8 &&
    candidateBytes[25] === 2 &&
    candidateBytes.includes(Buffer.from("sRGB"));
  const automatedGates = {
    format: formatPassed,
    seamP95Master4x: seams.master4x.passed,
    seamP95Logical1x: seams.logical1x.passed,
    lumaSpread:
      risk.luminance.p95MinusP05 <= configuration.limits.lumaSpreadMaximum,
    direction:
      risk.orientation.dominantBinShare <=
      configuration.limits.orientationShareMaximum,
    quietArea:
      risk.quietAreaFraction >= configuration.limits.quietAreaFractionMinimum,
    brightPointCompetition:
      risk.strongBrightLocalPeakFraction <=
      configuration.limits.strongBrightLocalPeakFractionMaximum,
    ridgeCompetition:
      risk.moderateBrightRidgeFraction <=
      configuration.limits.moderateBrightRidgeFractionMaximum,
    subperiodAutocorrelation: subperiodAutocorrelation.passed,
    edgeDistanceGradientFrequencyContinuity: edgeDistanceContinuity.passed
  };
  const automatedPassed = Object.values(automatedGates).every(Boolean);
  const passed = automatedPassed && configuration.authorVisualPassed;
  const report = {
    schemaVersion: 1,
    candidateId: `world.surface.${configuration.material}.tile-a.revision-4`,
    status: passed ? "author-qa-passed" : "rejected-fail-closed",
    runtimeApproved: false,
    priorRevision3: {
      path: relative(priorPath),
      sha256: sha256(await readFile(priorPath)),
      risk: priorRisk,
      textureProfile: priorTextureProfile
    },
    candidate: {
      path: relative(candidatePath),
      sha256: sha256(candidateBytes)
    },
    format: {
      passed: formatPassed,
      dimensions: [candidate.width, candidate.height],
      bitDepth: candidate.sourceDepth,
      channels: 3,
      alpha: false,
      colorSpace: candidate.colorSpace,
      explicitSrgbChunk: candidateBytes.includes(Buffer.from("sRGB"))
    },
    risk,
    textureProfile,
    seams,
    subperiodAutocorrelation,
    edgeDistanceContinuity,
    limits: configuration.limits,
    automatedGates,
    automatedPassed,
    authorVisualReview: {
      status: configuration.authorVisualPassed ? "passed" : "failed",
      observations: configuration.visualObservations,
      failClosedRules: [
        "Any memorable landmark repeated across the 3x3 sheet is a failure.",
        "Any full-period sweep, lane, stripe, or global directional composition is a failure.",
        "Loss of functional material identity in grayscale is a failure.",
        "Any collectible, resource-node, logistics, circuit, or road reading is a failure."
      ],
      evidence: [
        `qa/world.surface.${configuration.material}.tile-a.revision-4.3x3@1x.png`,
        `qa/world.surface.${configuration.material}.tile-a.revision-4.3x3-grayscale@1x.png`,
        `qa/world.surface.${configuration.material}.tile-a.revision-3-vs-revision-4.3x3@1x.png`,
        `qa/world.surface.${configuration.material}.tile-a.revision-4.spectrum.png`
      ]
    },
    decision: passed
      ? "Pass author source QA; retain only as isolated Revision 4 candidate for independent review. Do not promote or create Tile-B."
      : "FAIL CLOSED. Retain as rejected isolated evidence; do not promote and do not create Tile-B."
  };
  await writeFile(path.join(materialRoot, "metrics-report.json"), json(report));
  aggregate.push({
    material: configuration.material,
    passed,
    automatedPassed,
    authorVisualPassed: configuration.authorVisualPassed,
    automatedGates,
    candidate: relative(candidatePath)
  });
}

await writeFile(
  path.join(candidateRoot, "author-qa-summary.json"),
  json({
    schemaVersion: 1,
    reviewedOn: "2026-08-02",
    runtimeApproved: false,
    materials: aggregate
  })
);
await writeHashes();
console.log(json(aggregate));

async function normalizeSrgbMaster(
  preEncodePath: string,
  candidatePath: string
): Promise<void> {
  try {
    await access(preEncodePath);
  } catch (error) {
    if (isNotFound(error)) return;
    throw error;
  }
  const image = await readTileBImage(preEncodePath);
  const rgb = new Uint8Array(image.width * image.height * 3);
  for (let pixel = 0; pixel < image.width * image.height; pixel += 1) {
    rgb[pixel * 3] = image.rgba[pixel * 4] ?? 0;
    rgb[pixel * 3 + 1] = image.rgba[pixel * 4 + 1] ?? 0;
    rgb[pixel * 3 + 2] = image.rgba[pixel * 4 + 2] ?? 0;
  }
  await writeFile(
    candidatePath,
    encodeSrgbRgbPng(image.width, image.height, rgb)
  );
  await unlink(preEncodePath);
}

async function writeQa(
  root: string,
  name: string,
  width: number,
  height: number,
  rgb: Uint8Array
): Promise<void> {
  await writeFile(path.join(root, name), encodeSrgbRgbPng(width, height, rgb));
}

async function writeHashes(): Promise<void> {
  for (const configuration of configurations) {
    const materialRoot = path.join(candidateRoot, configuration.material);
    const files = (await readdir(materialRoot, {
      recursive: true,
      withFileTypes: true
    }))
      .filter((entry) => entry.isFile() && entry.name !== "hashes.json")
      .map((entry) => path.join(entry.parentPath, entry.name))
      .sort();
    const hashes = await Promise.all(
      files.map(async (filePath) => ({
        path: path.relative(materialRoot, filePath),
        sha256: sha256(await readFile(filePath))
      }))
    );
    await writeFile(
      path.join(materialRoot, "hashes.json"),
      json({ schemaVersion: 1, runtimeApproved: false, files: hashes })
    );
  }
}

function isNotFound(error: unknown): boolean {
  return (
    error instanceof Error &&
    "code" in error &&
    (error as NodeJS.ErrnoException).code === "ENOENT"
  );
}

function relative(filePath: string): string {
  return path.relative(repositoryRoot, filePath);
}

function sha256(value: Buffer): string {
  return createHash("sha256").update(value).digest("hex");
}

function json(value: unknown): string {
  return `${JSON.stringify(value, null, 2)}\n`;
}
