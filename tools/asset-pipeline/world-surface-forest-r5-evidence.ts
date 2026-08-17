import { spawn } from "node:child_process";
import type { TileBImageData } from "./world-surface-tile-b-types";

export function renderWrappedEdgeDiagnostic(
  image: TileBImageData
): Uint8Array {
  const gradients = new Float64Array(image.width * image.height);
  const sorted: number[] = [];
  for (let y = 0; y < image.height; y += 1) {
    for (let x = 0; x < image.width; x += 1) {
      const left = luminanceAt(image, x - 1, y);
      const right = luminanceAt(image, x + 1, y);
      const top = luminanceAt(image, x, y - 1);
      const bottom = luminanceAt(image, x, y + 1);
      const value = Math.hypot((right - left) / 2, (bottom - top) / 2);
      gradients[y * image.width + x] = value;
      sorted.push(value);
    }
  }
  sorted.sort((first, second) => first - second);
  const p99 = sorted[Math.max(0, Math.ceil(sorted.length * 0.99) - 1)] ?? 1;
  const output = new Uint8Array(image.width * image.height * 3);
  for (let pixel = 0; pixel < gradients.length; pixel += 1) {
    const value = Math.min(255, Math.round(((gradients[pixel] ?? 0) / p99) * 220));
    output[pixel * 3] = value;
    output[pixel * 3 + 1] = value;
    output[pixel * 3 + 2] = value;
  }
  return output;
}

export async function writeSpectrumEvidence(
  inputPath: string,
  outputPath: string,
  toolHome: string
): Promise<readonly string[]> {
  const command = [
    "gmic",
    inputPath,
    "resize",
    "256,256,1,3,5",
    "luminance",
    "+fft",
    "append[-2,-1]",
    "c",
    "norm[-1]",
    "log[-1]",
    "shift[-1]",
    "50%,50%,0,0,2",
    "normalize[-1]",
    "0,255",
    "output[-1]",
    outputPath
  ] as const;
  await run(command[0], command.slice(1), toolHome);
  return command;
}

function luminanceAt(
  image: TileBImageData,
  xValue: number,
  yValue: number
): number {
  const x = modulo(xValue, image.width);
  const y = modulo(yValue, image.height);
  const offset = (y * image.width + x) * 4;
  return (
    (image.rgba[offset] ?? 0) * 0.2126 +
    (image.rgba[offset + 1] ?? 0) * 0.7152 +
    (image.rgba[offset + 2] ?? 0) * 0.0722
  );
}

async function run(
  executable: string,
  argumentsValue: readonly string[],
  toolHome: string
): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const child = spawn(executable, argumentsValue, {
      env: {
        ...process.env,
        HOME: toolHome,
        OMP_NUM_THREADS: "1",
        GMIC_THREADS: "1",
        LC_ALL: "C"
      },
      stdio: ["ignore", "ignore", "pipe"]
    });
    const errors: Buffer[] = [];
    child.stderr.on("data", (chunk: Buffer) => errors.push(chunk));
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${executable} exited ${code}: ${Buffer.concat(errors)}`));
    });
  });
}

function modulo(value: number, period: number): number {
  return ((value % period) + period) % period;
}
