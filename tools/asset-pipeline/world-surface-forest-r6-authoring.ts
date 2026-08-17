import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { encodeSrgbRgbPng } from "./world-surface-tile-b-png";
import { readTileBImage } from "./world-surface-tile-b-process";

export const FOREST_R6_SETTINGS = {
  width: 896,
  height: 896,
  logicalPeriod: 224,
  gmicSeed: 620131,
  gmicMatchPatch: [896, 896, 2, 1, 1, 1] as const,
  seamlessFrame: [16, 7, 8, 0] as const,
  maximumRetainedPatchLogicalPixels: 0.25,
  broadEnvelopeRadiusMasterPixels: 40,
  retainedBroadEnvelopeWeight: 0
} as const;

interface ForestR6AuthoringRequest {
  readonly sourceR5Path: string;
  readonly synthesizedPath: string;
  readonly masterPath: string;
  readonly toolHome: string;
}

export interface ForestR6AuthoringResult {
  readonly gmicCommand: readonly string[];
  readonly toolEnvironment: Readonly<Record<string, string>>;
  readonly generator: "gmic-same-material-microfelt-v1";
}

export async function authorForestR6(
  request: ForestR6AuthoringRequest
): Promise<ForestR6AuthoringResult> {
  await Promise.all([
    mkdir(path.dirname(request.synthesizedPath), { recursive: true }),
    mkdir(path.dirname(request.masterPath), { recursive: true }),
    mkdir(path.join(request.toolHome, ".config", "gmic"), { recursive: true })
  ]);
  const gmicArguments = buildForestR6GmicArguments(request);
  const toolEnvironment = {
    OMP_NUM_THREADS: "1",
    GMIC_THREADS: "1",
    LC_ALL: "C",
    HOME: request.toolHome
  } as const;
  await runProcess("gmic", gmicArguments, toolEnvironment, 300_000);

  const synthesized = await readTileBImage(request.synthesizedPath);
  if (
    synthesized.width !== FOREST_R6_SETTINGS.width ||
    synthesized.height !== FOREST_R6_SETTINGS.height
  ) {
    throw new Error("Forest R6 synthesis returned an unexpected size");
  }
  const synthesizedRgb = new Uint8Array(
    synthesized.width * synthesized.height * 3
  );
  for (let pixel = 0; pixel < synthesized.width * synthesized.height; pixel += 1) {
    synthesizedRgb[pixel * 3] = synthesized.rgba[pixel * 4] ?? 0;
    synthesizedRgb[pixel * 3 + 1] = synthesized.rgba[pixel * 4 + 1] ?? 0;
    synthesizedRgb[pixel * 3 + 2] = synthesized.rgba[pixel * 4 + 2] ?? 0;
  }
  const rgb = removeBroadDensityEnvelope(
    synthesizedRgb,
    synthesized.width,
    synthesized.height
  );
  await writeFile(
    request.masterPath,
    encodeSrgbRgbPng(synthesized.width, synthesized.height, rgb)
  );
  return {
    gmicCommand: ["gmic", ...gmicArguments],
    toolEnvironment,
    generator: "gmic-same-material-microfelt-v1"
  };
}

export function removeBroadDensityEnvelope(
  rgb: Uint8Array,
  width: number,
  height: number
): Uint8Array {
  if (rgb.length !== width * height * 3) {
    throw new Error("Forest R6 RGB dimensions do not match bytes");
  }
  const output = new Uint8Array(rgb.length);
  const radius = FOREST_R6_SETTINGS.broadEnvelopeRadiusMasterPixels;
  for (let channel = 0; channel < 3; channel += 1) {
    const values = new Float64Array(width * height);
    for (let pixel = 0; pixel < values.length; pixel += 1) {
      values[pixel] = rgb[pixel * 3 + channel] ?? 0;
    }
    const broad = wrappedBoxBlur(values, width, height, radius);
    const average =
      values.reduce((sum, value) => sum + value, 0) / values.length;
    for (let pixel = 0; pixel < values.length; pixel += 1) {
      const retainedBroad =
        ((broad[pixel] ?? average) - average) *
        FOREST_R6_SETTINGS.retainedBroadEnvelopeWeight;
      output[pixel * 3 + channel] = clampByte(
        (values[pixel] ?? 0) - (broad[pixel] ?? average) + average + retainedBroad
      );
    }
  }
  return output;
}

export function buildForestR6GmicArguments(
  request: Pick<
    ForestR6AuthoringRequest,
    "sourceR5Path" | "synthesizedPath"
  >
): readonly string[] {
  const settings = FOREST_R6_SETTINGS;
  return [
    request.sourceR5Path,
    "-srand",
    String(settings.gmicSeed),
    "-syntexturize_matchpatch",
    settings.gmicMatchPatch.join(","),
    "-periodize",
    "-crop",
    `0,0,${settings.width - 1},${settings.height - 1}`,
    "-frame_seamless",
    settings.seamlessFrame.join(","),
    "-periodize_poisson",
    "-output",
    request.synthesizedPath
  ];
}

async function runProcess(
  executable: string,
  argumentsValue: readonly string[],
  environment: Readonly<Record<string, string>>,
  timeoutMilliseconds: number
): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const child = spawn(executable, argumentsValue, {
      env: { ...process.env, ...environment },
      stdio: ["ignore", "ignore", "pipe"]
    });
    const errors: Buffer[] = [];
    child.stderr.on("data", (chunk: Buffer) => errors.push(chunk));
    const timeout = setTimeout(() => child.kill("SIGKILL"), timeoutMilliseconds);
    child.on("error", reject);
    child.on("close", (code) => {
      clearTimeout(timeout);
      if (code === 0) resolve();
      else reject(
        new Error(`${executable} exited ${code}: ${Buffer.concat(errors)}`)
      );
    });
  });
}

function wrappedBoxBlur(
  values: Float64Array,
  width: number,
  height: number,
  radius: number
): Float64Array {
  const horizontal = new Float64Array(values.length);
  const size = radius * 2 + 1;
  for (let y = 0; y < height; y += 1) {
    let sum = 0;
    for (let offset = -radius; offset <= radius; offset += 1) {
      sum += values[y * width + modulo(offset, width)] ?? 0;
    }
    for (let x = 0; x < width; x += 1) {
      horizontal[y * width + x] = sum / size;
      sum -= values[y * width + modulo(x - radius, width)] ?? 0;
      sum += values[y * width + modulo(x + radius + 1, width)] ?? 0;
    }
  }
  const output = new Float64Array(values.length);
  for (let x = 0; x < width; x += 1) {
    let sum = 0;
    for (let offset = -radius; offset <= radius; offset += 1) {
      sum += horizontal[modulo(offset, height) * width + x] ?? 0;
    }
    for (let y = 0; y < height; y += 1) {
      output[y * width + x] = sum / size;
      sum -= horizontal[modulo(y - radius, height) * width + x] ?? 0;
      sum += horizontal[modulo(y + radius + 1, height) * width + x] ?? 0;
    }
  }
  return output;
}

function modulo(value: number, period: number): number {
  return ((value % period) + period) % period;
}

function clampByte(value: number): number {
  return Math.max(0, Math.min(255, Math.round(value)));
}
