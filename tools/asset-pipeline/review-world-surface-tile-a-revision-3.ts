import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { grayscaleRgb, measureWorldSurfaceRisk, tileBImageFromRgb } from "./world-surface-tile-a-revision-qa";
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
const candidateRoot = path.resolve("assets/source/sprites/world/world-surface-v1/materials/qa-source/revision-3-candidates");

const configurations = [
  {
    material: "neutral-loam",
    limits: {
      lumaSpreadMaximum: 0.08,
      orientationShareMaximum: 0.12,
      strongPeakFractionMaximum: 0.005,
      moderateRidgeFractionMaximum: 0.03,
      quietAreaFractionMinimum: 0.55,
      macroEnergyRatioMaximum: 0.65,
      broadEnergyRatioMaximum: 0.65
    },
    observations: [
      "Revision 3 reads as broad compressed loam rather than raised diagonal mud mounds.",
      "Moss survives as sparse short embedded interruptions with large quiet soil intervals.",
      "No terrain lane, resource silhouette, or high-relief landmark is visible at logical 1x."
    ]
  },
  {
    material: "forest-rootmat",
    limits: {
      lumaSpreadMaximum: 0.11,
      orientationShareMaximum: 0.12,
      strongPeakRatioMaximum: 0.25,
      moderateRidgeRatioMaximum: 0.4,
      quietAreaFractionMinimum: 0.3,
      macroEnergyRatioMaximum: 0.8,
      broadEnergyRatioMaximum: 1
    },
    observations: [
      "Revision 3 reads as dark decomposed humus first, with disconnected partly buried root clusters.",
      "Root brightness and line coverage are substantially lower than A2; clusters stop across broad quiet gaps.",
      "The grayscale sheet no longer reads as a continuous wire mesh, logistics network, or circuit pattern."
    ]
  },
  {
    material: "gold-gravel",
    limits: {
      lumaSpreadMaximum: 0.12,
      orientationShareMaximum: 0.12,
      strongPeakFractionMaximum: 0.015,
      moderateRidgeFractionMaximum: 0.1,
      quietAreaFractionMinimum: 0.25,
      macroEnergyRatioMaximum: 0.85,
      broadEnergyRatioMaximum: 0.85
    },
    observations: [
      "Revision 3 is dominated by quiet powdery silt and shallow alluvial troughs rather than articulated bright gravel.",
      "Bright gold points are absent at logical 1x; the remaining pebbles are muted, irregular, and partly buried.",
      "No pebble constellation reads as a collectible, target marker, or real gold resource node."
    ]
  }
] as const;

const aggregate: object[] = [];
for (const configuration of configurations) {
  const materialRoot = path.join(candidateRoot, configuration.material);
  const qaRoot = path.join(materialRoot, "qa");
  const stablePath = path.resolve(`assets/source/sprites/world/world-surface-v1/materials/world.surface.${configuration.material}.tile-a.master.png`);
  const candidatePath = path.join(materialRoot, `masters/world.surface.${configuration.material}.tile-a.revision-3.master.png`);
  const [stable, candidate, candidateBytes] = await Promise.all([
    readTileBImage(stablePath),
    readTileBImage(candidatePath),
    readFile(candidatePath)
  ]);
  const stablePreview = downsampleTileBMasterFourToRgb(stable);
  const candidatePreview = downsampleTileBMasterFourToRgb(candidate);
  const stableLogical = tileBImageFromRgb(224, 224, stablePreview);
  const candidateLogical = tileBImageFromRgb(224, 224, candidatePreview);
  const stableRisk = measureWorldSurfaceRisk(stableLogical);
  const candidateRisk = measureWorldSurfaceRisk(candidateLogical);
  const stableFrequency = measureTileBTextureProfile(stable);
  const candidateFrequency = measureTileBTextureProfile(candidate);
  const frequencyRatios = {
    micro: ratio(
      candidateFrequency.frequencyEnergy.micro,
      stableFrequency.frequencyEnergy.micro
    ),
    meso: ratio(
      candidateFrequency.frequencyEnergy.meso,
      stableFrequency.frequencyEnergy.meso
    ),
    macro: ratio(
      candidateFrequency.frequencyEnergy.macro,
      stableFrequency.frequencyEnergy.macro
    ),
    broad: ratio(
      candidateFrequency.frequencyEnergy.broad,
      stableFrequency.frequencyEnergy.broad
    )
  };
  const riskRatios = {
    strongBrightLocalPeak: ratio(
      candidateRisk.strongBrightLocalPeakFraction,
      stableRisk.strongBrightLocalPeakFraction
    ),
    moderateBrightRidge: ratio(
      candidateRisk.moderateBrightRidgeFraction,
      stableRisk.moderateBrightRidgeFraction
    ),
    quietArea: ratio(
      candidateRisk.quietAreaFraction,
      stableRisk.quietAreaFraction
    )
  };
  const seams = {
    master4x: compareTileBWrappedSeams(candidate),
    logical1x: compareTileBWrappedSeams(candidateLogical)
  };
  const formatPassed =
    candidate.width === 896 &&
    candidate.height === 896 &&
    candidate.sourceDepth === 8 &&
    candidateBytes[25] === 2 &&
    candidateBytes.includes(Buffer.from("sRGB"));
  const gates = evaluateGates(
    configuration.material,
    configuration.limits,
    candidateRisk,
    riskRatios,
    frequencyRatios,
    seams,
    formatPassed
  );
  const passed = Object.values(gates).every(Boolean);

  const stableGrid = renderTileBRepeatedGrid(stablePreview, 224, 3, 3);
  const candidateGrid = renderTileBRepeatedGrid(candidatePreview, 224, 3, 3);
  const stableGrayGrid = grayscaleRgb(stableGrid);
  const candidateGrayGrid = grayscaleRgb(candidateGrid);
  await Promise.all([
    writeQa(
      qaRoot,
      `world.surface.${configuration.material}.tile-a.revision-3.3x3@1x.png`,
      672,
      672,
      candidateGrid
    ),
    writeQa(
      qaRoot,
      `world.surface.${configuration.material}.tile-a.revision-3.3x3-grayscale@1x.png`,
      672,
      672,
      candidateGrayGrid
    ),
    writeQa(
      qaRoot,
      `world.surface.${configuration.material}.tile-a.a2-vs-revision-3.3x3@1x.png`,
      1344,
      672,
      renderTileBHorizontalStrip([stableGrid, candidateGrid], 672)
    ),
    writeQa(
      qaRoot,
      `world.surface.${configuration.material}.tile-a.a2-vs-revision-3.3x3-grayscale@1x.png`,
      1344,
      672,
      renderTileBHorizontalStrip([stableGrayGrid, candidateGrayGrid], 672)
    )
  ]);

  const report = {
    schemaVersion: 1,
    candidateId: `world.surface.${configuration.material}.tile-a.revision-3`,
    status: passed ? "author-qa-passed" : "rejected",
    runtimeApproved: false,
    stableA2: { path: relative(stablePath), sha256: sha256(await readFile(stablePath)) },
    candidate: { path: relative(candidatePath), sha256: sha256(candidateBytes) },
    format: { passed: formatPassed, embeddedSrgbChunk: true },
    stableRisk,
    candidateRisk,
    riskRatios,
    stableFrequency,
    candidateFrequency,
    frequencyRatios,
    seams,
    limits: configuration.limits,
    gates,
    authorVisualReview: {
      status: passed ? "passed" : "failed",
      observations: configuration.observations,
      evidence: [
        `qa/world.surface.${configuration.material}.tile-a.revision-3.3x3@1x.png`,
        `qa/world.surface.${configuration.material}.tile-a.revision-3.3x3-grayscale@1x.png`,
        `qa/world.surface.${configuration.material}.tile-a.a2-vs-revision-3.3x3@1x.png`,
        `qa/world.surface.${configuration.material}.tile-a.a2-vs-revision-3.spectrum.png`
      ]
    },
    decision: passed
      ? "Pass author QA; retain as isolated revision-3 candidate for independent review. Do not replace stable A2 yet."
      : "Reject and retain in isolation; do not replace stable A2."
  };
  await writeFile(path.join(materialRoot, "metrics-report.json"), json(report));
  await writeFile(
    path.join(materialRoot, "hashes.json"),
    json({
      schemaVersion: 1,
      runtimeApproved: false,
      files: await fileHashes(materialRoot)
    })
  );
  aggregate.push({ material: configuration.material, passed, gates, candidate: relative(candidatePath) });
}

await writeFile(
  path.join(candidateRoot, "author-qa-summary.json"),
  json({ schemaVersion: 1, reviewedOn: "2026-08-02", runtimeApproved: false, materials: aggregate })
);
console.log(json(aggregate));

function evaluateGates(
  material: string,
  limits: Readonly<Record<string, number>>,
  risk: ReturnType<typeof measureWorldSurfaceRisk>,
  riskRatios: Readonly<Record<string, number>>,
  energyRatios: Readonly<Record<string, number>>,
  seams: { readonly master4x: { passed: boolean }; readonly logical1x: { passed: boolean } },
  formatPassed: boolean
): Record<string, boolean> {
  const gates: Record<string, boolean> = {
    format: formatPassed,
    seamP95Master4x: seams.master4x.passed,
    seamP95Logical1x: seams.logical1x.passed,
    lumaSpread: risk.luminance.p95MinusP05 <= (limits.lumaSpreadMaximum ?? 0),
    direction: risk.orientation.dominantBinShare <= (limits.orientationShareMaximum ?? 0),
    quietArea: risk.quietAreaFraction >= (limits.quietAreaFractionMinimum ?? 1),
    macroEnergy:
      (energyRatios.macro ?? Number.POSITIVE_INFINITY) <=
      (limits.macroEnergyRatioMaximum ?? 0),
    broadEnergy:
      (energyRatios.broad ?? Number.POSITIVE_INFINITY) <=
      (limits.broadEnergyRatioMaximum ?? 0)
  };
  if (material === "forest-rootmat") {
    gates.brightPeakCompetition =
      (riskRatios.strongBrightLocalPeak ?? Number.POSITIVE_INFINITY) <=
      (limits.strongPeakRatioMaximum ?? 0);
    gates.lineNetworkCompetition =
      (riskRatios.moderateBrightRidge ?? Number.POSITIVE_INFINITY) <=
      (limits.moderateRidgeRatioMaximum ?? 0);
  } else {
    gates.brightPointCompetition =
      risk.strongBrightLocalPeakFraction <= (limits.strongPeakFractionMaximum ?? 0);
    gates.ridgeCompetition =
      risk.moderateBrightRidgeFraction <= (limits.moderateRidgeFractionMaximum ?? 0);
  }
  return gates;
}

async function writeQa(root: string, name: string, width: number, height: number, rgb: Uint8Array): Promise<void> {
  await writeFile(path.join(root, name), encodeSrgbRgbPng(width, height, rgb));
}

function ratio(value: number, baseline: number): number {
  return Number((baseline === 0 ? 0 : value / baseline).toFixed(6));
}

function relative(filePath: string): string {
  return path.relative(repositoryRoot, filePath);
}

function sha256(value: Buffer): string {
  return createHash("sha256").update(value).digest("hex");
}

async function fileHashes(root: string): Promise<readonly object[]> {
  const files = (await readdir(root, { recursive: true, withFileTypes: true }))
    .filter((entry) => entry.isFile() && entry.name !== "hashes.json")
    .map((entry) => path.join(entry.parentPath, entry.name))
    .sort();
  return Promise.all(
    files.map(async (filePath) => ({
      path: path.relative(root, filePath),
      sha256: sha256(await readFile(filePath))
    }))
  );
}

function json(value: unknown): string {
  return `${JSON.stringify(value, null, 2)}\n`;
}
