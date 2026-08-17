import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { encodeSrgbRgbPng } from "./world-surface-tile-b-png";
import { readTileBImage } from "./world-surface-tile-b-process";

export const FOREST_R5_SETTINGS = {
  width: 896,
  height: 896,
  gmicSeed: 521937,
  gmicMatchPatch: [896, 896, 1, 1, 1, 1] as const,
  seamlessFrame: [24, 7, 12, 0] as const,
  bandRecomposition: {
    microBlurRadius: 8,
    broadBlurRadius: 72,
    microWeight: 0.78,
    mesoWeight: 0.2
  },
  fiberField: {
    seed: 0x5f2305,
    columns: 20,
    rows: 20,
    count: 400,
    lengthLogicalPixels: [3.2, 4.2] as const,
    radiusMasterPixels: [2.1, 2.5] as const,
    strength: [0.48, 0.52] as const,
    colorLift: [50, 34, 19] as const
  }
} as const;

interface ForestR5AuthoringRequest {
  readonly sourceR4Path: string;
  readonly synthesizedPath: string;
  readonly masterPath: string;
  readonly toolHome: string;
}

export interface ForestR5AuthoringResult {
  readonly gmicCommand: readonly string[];
  readonly fiberMaskCoverage: number;
  readonly toolEnvironment: Readonly<Record<string, string>>;
}

export async function authorForestR5(
  request: ForestR5AuthoringRequest
): Promise<ForestR5AuthoringResult> {
  await Promise.all([
    mkdir(path.dirname(request.synthesizedPath), { recursive: true }),
    mkdir(path.dirname(request.masterPath), { recursive: true }),
    mkdir(path.join(request.toolHome, ".config", "gmic"), { recursive: true })
  ]);
  const gmicArguments = buildGmicArguments(request);
  const toolEnvironment = {
    OMP_NUM_THREADS: "1",
    GMIC_THREADS: "1",
    LC_ALL: "C",
    HOME: request.toolHome
  } as const;
  await runProcess("gmic", gmicArguments, toolEnvironment, 300_000);

  const synthesized = await readTileBImage(request.synthesizedPath);
  if (
    synthesized.width !== FOREST_R5_SETTINGS.width ||
    synthesized.height !== FOREST_R5_SETTINGS.height
  ) {
    throw new Error("Forest R5 synthesis returned an unexpected size");
  }
  const pixels = recomposeStationaryBands(synthesized.rgba);
  const fiberMaskCoverage = overlayShortFiberField(pixels);
  await writeFile(
    request.masterPath,
    encodeSrgbRgbPng(
      FOREST_R5_SETTINGS.width,
      FOREST_R5_SETTINGS.height,
      pixels
    )
  );
  return {
    gmicCommand: ["gmic", ...gmicArguments],
    fiberMaskCoverage,
    toolEnvironment
  };
}

function buildGmicArguments(
  request: ForestR5AuthoringRequest
): readonly string[] {
  const settings = FOREST_R5_SETTINGS;
  return [
    request.sourceR4Path,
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

function recomposeStationaryBands(rgba: Uint8Array): Uint8Array {
  const { width, height, bandRecomposition } = FOREST_R5_SETTINGS;
  const channels = Array.from({ length: 3 }, (_, channel) => {
    const values = new Float64Array(width * height);
    for (let pixel = 0; pixel < values.length; pixel += 1) {
      values[pixel] = rgba[pixel * 4 + channel] ?? 0;
    }
    return values;
  });
  const microBlurs = channels.map((values) =>
    wrappedBoxBlur(values, width, height, bandRecomposition.microBlurRadius)
  );
  const broadBlurs = channels.map((values) =>
    wrappedBoxBlur(values, width, height, bandRecomposition.broadBlurRadius)
  );
  const means = channels.map(
    (values) => values.reduce((sum, value) => sum + value, 0) / values.length
  );
  const output = new Uint8Array(width * height * 3);
  for (let pixel = 0; pixel < width * height; pixel += 1) {
    for (let channel = 0; channel < 3; channel += 1) {
      const source = channels[channel]?.[pixel] ?? 0;
      const microBlur = microBlurs[channel]?.[pixel] ?? 0;
      const broadBlur = broadBlurs[channel]?.[pixel] ?? 0;
      const micro = source - microBlur;
      const meso = microBlur - broadBlur;
      output[pixel * 3 + channel] = clampByte(
        (means[channel] ?? 0) +
          micro * bandRecomposition.microWeight +
          meso * bandRecomposition.mesoWeight
      );
    }
  }
  return output;
}

function overlayShortFiberField(pixels: Uint8Array): number {
  const { width, height, fiberField } = FOREST_R5_SETTINGS;
  const mask = new Float64Array(width * height);
  const random = createRandom(fiberField.seed + fiberField.count);
  for (let index = 0; index < fiberField.count; index += 1) {
    const cellX = index % fiberField.columns;
    const cellY = Math.floor(index / fiberField.columns);
    const centerX =
      ((cellX + 0.15 + random() * 0.7) / fiberField.columns) * width;
    const centerY =
      ((cellY + 0.15 + random() * 0.7) / fiberField.rows) * height;
    const angleBin = (index * 5) % 12;
    const angle = ((angleBin + (random() - 0.5) * 0.7) / 12) * Math.PI;
    const length =
      interpolate(fiberField.lengthLogicalPixels, random()) * 4;
    const radius = interpolate(fiberField.radiusMasterPixels, random());
    const strength = interpolate(fiberField.strength, random());
    const curvature = (random() - 0.5) * length * 0.18;
    const x0 = centerX - Math.cos(angle) * length * 0.5;
    const y0 = centerY - Math.sin(angle) * length * 0.5;
    const x1 = centerX + Math.cos(angle) * length * 0.5;
    const y1 = centerY + Math.sin(angle) * length * 0.5;
    const controlX = centerX - Math.sin(angle) * curvature;
    const controlY = centerY + Math.cos(angle) * curvature;
    const steps = Math.max(8, Math.ceil(length * 0.85));
    for (let step = 0; step <= steps; step += 1) {
      const t = step / steps;
      const inverse = 1 - t;
      paintMaskDisk(
        mask,
        inverse * inverse * x0 + 2 * inverse * t * controlX + t * t * x1,
        inverse * inverse * y0 + 2 * inverse * t * controlY + t * t * y1,
        radius,
        strength
      );
    }
  }
  let covered = 0;
  for (let pixel = 0; pixel < mask.length; pixel += 1) {
    const alpha = mask[pixel] ?? 0;
    if (alpha > 0.05) covered += 1;
    const offset = pixel * 3;
    for (let channel = 0; channel < 3; channel += 1) {
      pixels[offset + channel] = clampByte(
        (pixels[offset + channel] ?? 0) +
          (fiberField.colorLift[channel] ?? 0) * alpha
      );
    }
  }
  return Number((covered / mask.length).toFixed(6));
}

function paintMaskDisk(
  mask: Float64Array,
  centerX: number,
  centerY: number,
  radius: number,
  strength: number
): void {
  const { width, height } = FOREST_R5_SETTINGS;
  const reach = Math.ceil(radius + 1);
  for (let dy = -reach; dy <= reach; dy += 1) {
    for (let dx = -reach; dx <= reach; dx += 1) {
      const distance = Math.hypot(dx, dy);
      if (distance > radius + 0.7) continue;
      const alpha = Math.min(1, radius + 0.7 - distance) * strength;
      const x = modulo(Math.round(centerX) + dx, width);
      const y = modulo(Math.round(centerY) + dy, height);
      const offset = y * width + x;
      mask[offset] = Math.max(mask[offset] ?? 0, alpha);
    }
  }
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
      else reject(new Error(`${executable} exited ${code}: ${Buffer.concat(errors)}`));
    });
  });
}

function interpolate(range: readonly [number, number], amount: number): number {
  return range[0] + (range[1] - range[0]) * amount;
}

function createRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 0x1_0000_0000;
  };
}

function modulo(value: number, period: number): number {
  return ((value % period) + period) % period;
}

function clampByte(value: number): number {
  return Math.max(0, Math.min(255, Math.round(value)));
}
