import { mkdir } from "node:fs/promises";
import { spawn } from "node:child_process";
import path from "node:path";
import type {
  TileBImageData,
  TileBSynthesisSettings,
  TileBToolVersions
} from "./world-surface-tile-b-types";

interface ProcessResult {
  readonly stdout: Buffer;
  readonly stderr: Buffer;
}

interface GmicSynthesisRequest {
  readonly sourcePath: string;
  readonly outputPath: string;
  readonly width: number;
  readonly height: number;
  readonly seed: number;
  readonly settings: TileBSynthesisSettings;
  readonly toolHome: string;
}

export async function readTileBImage(
  filePath: string
): Promise<TileBImageData> {
  const identifyArguments = [
    "identify",
    "-format",
    "%w|%h|%z|%[colorspace]|%[channels]",
    filePath
  ];
  const identified = await runProcess("magick", identifyArguments);
  const [widthText, heightText, depthText, colorSpace, channels] = identified.stdout
    .toString("utf8")
    .trim()
    .split("|");
  const width = Number(widthText);
  const height = Number(heightText);
  const depth = Number(depthText);
  if (!Number.isInteger(width) || width <= 0 || !Number.isInteger(height) || height <= 0) {
    throw new Error(`ImageMagick returned invalid dimensions for ${filePath}`);
  }
  if (depth !== 8) {
    throw new Error(`Tile-B source depth must be 8-bit; received ${depthText}`);
  }
  if (colorSpace !== "sRGB" || !channels?.toLowerCase().startsWith("srgb")) {
    throw new Error(
      `Tile-B source must be sRGB RGB/RGBA; received ${colorSpace}/${channels}`
    );
  }

  const decodeArguments = [
    filePath,
    "-alpha",
    "on",
    "-colorspace",
    "sRGB",
    "-depth",
    "8",
    "rgba:-"
  ];
  const decoded = await runProcess("magick", decodeArguments);
  const expectedBytes = width * height * 4;
  if (decoded.stdout.length !== expectedBytes) {
    throw new Error(
      `Expected ${expectedBytes} decoded bytes; received ${decoded.stdout.length}`
    );
  }
  return {
    width,
    height,
    rgba: new Uint8Array(decoded.stdout),
    colorSpace: "sRGB",
    sourceChannels: channels,
    sourceDepth: 8
  };
}

export function tileBDecodeCommand(filePath: string): readonly string[] {
  return [
    "magick",
    filePath,
    "-alpha",
    "on",
    "-colorspace",
    "sRGB",
    "-depth",
    "8",
    "rgba:-"
  ];
}

export async function runGmicTileBSynthesis(
  request: GmicSynthesisRequest
): Promise<readonly string[]> {
  await mkdir(path.join(request.toolHome, ".config", "gmic"), {
    recursive: true
  });
  const argumentsValue = gmicTileBArguments(request);
  await runProcess("gmic", argumentsValue, {
    HOME: request.toolHome,
    OMP_NUM_THREADS: "1",
    GMIC_THREADS: "1",
    LC_ALL: "C"
  }, 300_000);
  return ["gmic", ...argumentsValue];
}

export async function readTileBToolVersions(
  toolHome: string
): Promise<TileBToolVersions> {
  await mkdir(path.join(toolHome, ".config", "gmic"), {
    recursive: true
  });
  const gmic = await runProcess(
    "gmic",
    ["-version"],
    { HOME: toolHome, LC_ALL: "C" }
  );
  const imageMagick = await runProcess("magick", ["-version"]);
  return {
    gmic: firstVersionLine(Buffer.concat([gmic.stdout, gmic.stderr]), /Version\s+\d/),
    imageMagick: firstVersionLine(imageMagick.stdout, /^Version:/)
  };
}

function gmicTileBArguments(
  request: GmicSynthesisRequest
): readonly string[] {
  const synthesis = [
    request.width,
    request.height,
    request.settings.scales,
    request.settings.patchSize,
    request.settings.blendingSize,
    request.settings.precision
  ].join(",");
  const cropLeft = Math.floor(request.width / 2);
  const cropTop = Math.floor(request.height / 2);
  const crop = [
    cropLeft,
    cropTop,
    cropLeft + request.width - 1,
    cropTop + request.height - 1
  ].join(",");
  return [
    "-verbose",
    "-1",
    request.sourcePath,
    "-srand",
    String(request.seed),
    "-syntexturize_matchpatch",
    synthesis,
    "-periodize",
    "-crop",
    crop,
    "-output",
    request.outputPath
  ];
}

async function runProcess(
  executable: string,
  argumentsValue: readonly string[],
  environmentOverrides: Readonly<Record<string, string>> = {},
  timeoutMilliseconds = 60_000
): Promise<ProcessResult> {
  return new Promise((resolve, reject) => {
    const child = spawn(executable, argumentsValue, {
      env: { ...process.env, ...environmentOverrides },
      stdio: ["ignore", "pipe", "pipe"]
    });
    const stdout: Buffer[] = [];
    const stderr: Buffer[] = [];
    child.stdout.on("data", (chunk: Buffer) => stdout.push(chunk));
    child.stderr.on("data", (chunk: Buffer) => stderr.push(chunk));
    const timeout = setTimeout(() => {
      child.kill("SIGKILL");
      reject(
        new Error(
          `${executable} exceeded ${timeoutMilliseconds}ms for ${argumentsValue.join(" ")}`
        )
      );
    }, timeoutMilliseconds);
    child.on("error", (error) => {
      clearTimeout(timeout);
      reject(error);
    });
    child.on("close", (code) => {
      clearTimeout(timeout);
      const standardOutput = Buffer.concat(stdout);
      const standardError = Buffer.concat(stderr);
      if (code !== 0) {
        reject(
          new Error(
            `${executable} exited ${code}: ${standardError.toString("utf8")}`
          )
        );
        return;
      }
      resolve({ stdout: standardOutput, stderr: standardError });
    });
  });
}

function firstVersionLine(value: Buffer, pattern: RegExp): string {
  const line = value
    .toString("utf8")
    .split(/\r?\n/)
    .map((candidate) => candidate.trim())
    .find((candidate) => pattern.test(candidate));
  if (!line) throw new Error("Unable to read required tool version");
  return line;
}
