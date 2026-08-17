import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  neutralB2Config,
  neutralB2Paths
} from "./world-surface-neutral-b2-config";
import {
  matchNeutralB2LogicalChromaMoments,
  rebalanceNeutralB2Frequency
} from "./world-surface-neutral-b2-frequency";
import { matchMaterialB1ChannelMoments } from "./world-surface-material-b1-normalize";
import { encodeSrgbRgbPng } from "./world-surface-tile-b-png";
import {
  readTileBImage,
  readTileBToolVersions
} from "./world-surface-tile-b-process";

await Promise.all([
  mkdir(path.dirname(neutralB2Paths.normalizedSource), { recursive: true }),
  mkdir(path.dirname(neutralB2Paths.authoredMaster), { recursive: true }),
  mkdir(neutralB2Paths.toolHome, { recursive: true })
]);

const normalizeCommand = [
  "magick",
  neutralB2Config.rawImagegenPath,
  "-filter",
  "Lanczos",
  "-resize",
  "1024x1024!",
  "-strip",
  "-colorspace",
  "sRGB",
  "-alpha",
  "off",
  "-define",
  "png:color-type=2",
  neutralB2Paths.normalizedSource
];
await run(normalizeCommand);

const synthesis = [
  1024,
  1024,
  neutralB2Config.synthesis.scales,
  neutralB2Config.synthesis.patchSize,
  neutralB2Config.synthesis.blendingSize,
  neutralB2Config.synthesis.precision
].join(",");
const synthesizeCommand = [
  "gmic",
  neutralB2Paths.normalizedSource,
  "-srand",
  String(neutralB2Config.seed),
  "-syntexturize_matchpatch",
  synthesis,
  "-output",
  neutralB2Paths.synthesizedSource
];
await run(synthesizeCommand, toolEnvironment());

const masterCommand = [
  "magick",
  neutralB2Paths.synthesizedSource,
  "-filter",
  "Lanczos",
  "-resize",
  "896x896!",
  "-strip",
  "-colorspace",
  "sRGB",
  "-alpha",
  "off",
  "-depth",
  "8",
  "-define",
  "png:color-type=2",
  neutralB2Paths.authoredMaster
];
await run(masterCommand);

const [tileA, authored] = await Promise.all([
  readTileBImage(neutralB2Config.tileAPath),
  readTileBImage(neutralB2Paths.authoredMaster)
]);
const frequencyRgb = rebalanceNeutralB2Frequency(
  authored,
  neutralB2Config.frequencyGains
);
await writeFile(
  neutralB2Paths.frequencyBalancedMaster,
  encodeSrgbRgbPng(896, 896, frequencyRgb)
);
const frequencyBalanced = await readTileBImage(
  neutralB2Paths.frequencyBalancedMaster
);
const palette = matchMaterialB1ChannelMoments(tileA, frequencyBalanced);
await writeFile(
  neutralB2Paths.paletteMatchedMaster,
  encodeSrgbRgbPng(896, 896, palette.rgb)
);
const paletteMatched = await readTileBImage(neutralB2Paths.paletteMatchedMaster);
const chroma = matchNeutralB2LogicalChromaMoments(tileA, paletteMatched, 4);
await writeFile(
  neutralB2Paths.chromaMatchedMaster,
  encodeSrgbRgbPng(896, 896, chroma.rgb)
);

const outputPaths = [
  neutralB2Paths.normalizedSource,
  neutralB2Paths.synthesizedSource,
  neutralB2Paths.authoredMaster,
  neutralB2Paths.frequencyBalancedMaster,
  neutralB2Paths.paletteMatchedMaster,
  neutralB2Paths.chromaMatchedMaster
];
await writeFile(
  path.join(neutralB2Config.candidateRoot, "processing-report.json"),
  stableJson({
    schemaVersion: 1,
    candidateId: neutralB2Config.candidateId,
    candidateStatus: "isolated-source-candidate",
    runtimeApproved: false,
    imagegenCallCount: 1,
    imagegenReferenceImages: 0,
    input: {
      path: relative(neutralB2Config.rawImagegenPath),
      sha256: await fileHash(neutralB2Config.rawImagegenPath)
    },
    parameters: {
      seed: neutralB2Config.seed,
      normalizedSize: 1024,
      masterSize: 896,
      synthesis: neutralB2Config.synthesis,
      periodizePoisson: false,
      seamStrategy: "one-pixel exact opposite-edge lock after authored processing",
      frequencyGains: neutralB2Config.frequencyGains,
      paletteAffine: palette.affine,
      logicalChromaAffine: chroma.affine,
      logicalChromaDownsampleFactor: 4
    },
    commands: {
      normalize: normalizedCommand(normalizeCommand),
      synthesize: normalizedCommand(synthesizeCommand),
      master: normalizedCommand(masterCommand)
    },
    environment: toolEnvironment(true),
    tools: await readTileBToolVersions(neutralB2Paths.toolHome),
    outputs: await Promise.all(
      outputPaths.map(async (filePath) => ({
        path: relative(filePath),
        sha256: await fileHash(filePath)
      }))
    )
  })
);

console.log(
  stableJson({
    candidateId: neutralB2Config.candidateId,
    prepared: true,
    runtimeApproved: false
  })
);

async function run(
  command: readonly string[],
  environment: Readonly<Record<string, string>> = {}
): Promise<void> {
  const executable = command[0];
  if (!executable) throw new Error("Missing executable");
  await new Promise<void>((resolve, reject) => {
    const child = spawn(executable, command.slice(1), {
      env: { ...process.env, ...environment },
      stdio: ["ignore", "ignore", "pipe"]
    });
    const errorChunks: Buffer[] = [];
    child.stderr.on("data", (chunk: Buffer) => errorChunks.push(chunk));
    child.on("error", reject);
    child.on("close", (code) =>
      code === 0
        ? resolve()
        : reject(
            new Error(
              `${executable} exited ${code}: ${Buffer.concat(errorChunks)}`
            )
          )
    );
  });
}

function toolEnvironment(redacted = false): Readonly<Record<string, string>> {
  return {
    HOME: redacted ? "<ISOLATED_TOOL_HOME>" : neutralB2Paths.toolHome,
    OMP_NUM_THREADS: "1",
    GMIC_THREADS: "1",
    LC_ALL: "C"
  };
}

function normalizedCommand(command: readonly string[]): readonly string[] {
  return command.map((value) =>
    path.isAbsolute(value) ? relative(value) : value
  );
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
