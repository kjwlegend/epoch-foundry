import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { spawn } from "node:child_process";
import {
  materialB1Config,
  materialB1Paths,
  type MaterialB1Id
} from "./world-surface-material-b1-config";
import {
  adjustMaterialB1Contrast,
  flattenMaterialB1BroadLuminance,
  matchMaterialB1ChannelMoments
} from "./world-surface-material-b1-normalize";
import { encodeSrgbRgbPng } from "./world-surface-tile-b-png";
import {
  readTileBImage,
  readTileBToolVersions
} from "./world-surface-tile-b-process";

const materialId = parseMaterialId(process.argv[2]);
const config = materialB1Config(materialId);
const paths = materialB1Paths(config);
const toolHome = path.resolve(".tmp/world-surface-material-b1-tool-home");
await mkdir(path.dirname(paths.authoredMaster), { recursive: true });
await mkdir(toolHome, { recursive: true });

const normalizeCommand = [
  "magick", config.rawImagegenPath, "-filter", "Lanczos", "-resize", "1024x1024!",
  "-strip", "-colorspace", "sRGB", "-alpha", "off", "-define", "png:color-type=2",
  paths.normalizedSource
];
await run(normalizeCommand[0] ?? "magick", normalizeCommand.slice(1));
const periodizeCommand = [
  "gmic", paths.normalizedSource, "-frame_seamless", "32,7,16,0",
  "-periodize_poisson", "-output", paths.periodicSource
];
await run(periodizeCommand[0] ?? "gmic", periodizeCommand.slice(1), {
  HOME: toolHome,
  OMP_NUM_THREADS: "1",
  GMIC_THREADS: "1",
  LC_ALL: "C"
});
const masterCommand = [
  "magick", paths.periodicSource, "-filter", "Lanczos", "-resize", "896x896!",
  "-strip", "-colorspace", "sRGB", "-alpha", "off", "-define", "png:color-type=2",
  paths.authoredMaster
];
await run(masterCommand[0] ?? "magick", masterCommand.slice(1));

const [tileA, authored] = await Promise.all([
  readTileBImage(config.tileAPath),
  readTileBImage(paths.authoredMaster)
]);
const palette = matchMaterialB1ChannelMoments(tileA, authored);
await writeFile(
  paths.paletteMatchedMaster,
  encodeSrgbRgbPng(896, 896, palette.rgb)
);
const tiledSize = config.sourcePeriodPixels * 2;
const cropOffset = Math.floor((tiledSize - 896) / 2);
const scaleCommand = [
  "magick", paths.paletteMatchedMaster, "-filter", "Lanczos", "-resize",
  `${config.sourcePeriodPixels}x${config.sourcePeriodPixels}!`, "-write", "mpr:tile",
  "+delete", "-size", `${tiledSize}x${tiledSize}`, "tile:mpr:tile", "-crop",
  `896x896+${cropOffset}+${cropOffset}`, "+repage", "-strip", "-colorspace", "sRGB",
  "-alpha", "off", "-depth", "8", "-define", "png:color-type=2", paths.scaleBalancedMaster
];
await run(scaleCommand[0] ?? "magick", scaleCommand.slice(1));
const scaleBalanced = await readTileBImage(paths.scaleBalancedMaster);
await writeFile(
  paths.broadFlattenedMaster,
  encodeSrgbRgbPng(
    896,
    896,
    flattenMaterialB1BroadLuminance(
      scaleBalanced,
      config.broadFlattenRadius,
      config.broadFlattenStrength
    )
  )
);
const broadFlattened = await readTileBImage(paths.broadFlattenedMaster);
const contrast = adjustMaterialB1Contrast(
  tileA,
  broadFlattened,
  config.finalContrastSlope
);
await writeFile(
  paths.frequencyBalancedMaster,
  encodeSrgbRgbPng(896, 896, contrast.rgb)
);
const tools = await readTileBToolVersions(toolHome);
const outputPaths = [
  paths.normalizedSource,
  paths.periodicSource,
  paths.authoredMaster,
  paths.paletteMatchedMaster,
  paths.scaleBalancedMaster,
  paths.broadFlattenedMaster,
  paths.frequencyBalancedMaster
];
await writeFile(
  path.join(config.candidateRoot, "processing-report.json"),
  stableJson({
    schemaVersion: 1,
    candidateId: config.candidateId,
    runtimeApproved: false,
    input: { path: relative(config.rawImagegenPath), sha256: await fileHash(config.rawImagegenPath) },
    parameters: {
      normalizedSize: 1024,
      masterSize: 896,
      frameSeamless: [32, 7, 16, 0],
      periodizePoisson: true,
      sourcePeriodPixels: config.sourcePeriodPixels,
      broadFlattenRadius: config.broadFlattenRadius,
      broadFlattenStrength: config.broadFlattenStrength,
      finalContrastSlope: config.finalContrastSlope,
      paletteAffine: palette.affine,
      contrastAffine: contrast.affine
    },
    commands: { normalizeCommand, periodizeCommand, masterCommand, scaleCommand },
    environment: { HOME: "<ISOLATED_TOOL_HOME>", OMP_NUM_THREADS: "1", GMIC_THREADS: "1", LC_ALL: "C" },
    tools,
    outputs: await Promise.all(outputPaths.map(async (filePath) => ({
      path: relative(filePath),
      sha256: await fileHash(filePath)
    })))
  })
);
console.log(stableJson({ candidateId: config.candidateId, prepared: true, runtimeApproved: false }));

async function run(
  executable: string,
  argumentsValue: readonly string[],
  environment: Readonly<Record<string, string>> = {}
): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const child = spawn(executable, argumentsValue, {
      env: { ...process.env, ...environment },
      stdio: ["ignore", "ignore", "pipe"]
    });
    const errorChunks: Buffer[] = [];
    child.stderr.on("data", (chunk: Buffer) => errorChunks.push(chunk));
    child.on("error", reject);
    child.on("close", (code) => code === 0
      ? resolve()
      : reject(new Error(`${executable} exited ${code}: ${Buffer.concat(errorChunks)}`)));
  });
}

function parseMaterialId(value: string | undefined): MaterialB1Id {
  if (
    value !== "neutral-loam" &&
    value !== "copper-clay" &&
    value !== "coal-silt"
  ) {
    throw new Error("Expected material id neutral-loam, copper-clay, or coal-silt");
  }
  return value;
}

async function fileHash(filePath: string): Promise<string> {
  return createHash("sha256").update(await readFile(filePath)).digest("hex");
}

function relative(filePath: string): string {
  return path.relative(process.cwd(), filePath);
}

function stableJson(value: unknown): string {
  return `${JSON.stringify(value, null, 2)}\n`;
}
