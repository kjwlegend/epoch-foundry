import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import { readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  neutralB4Config,
  neutralB4Paths
} from "./world-surface-neutral-b4-config";
import { encodeSrgbRgbPng } from "./world-surface-tile-b-png";

export async function writeNeutralB4Rgb(
  filename: string,
  width: number,
  height: number,
  pixels: Uint8Array
): Promise<void> {
  await writeFile(
    path.join(neutralB4Paths.qaRoot, filename),
    encodeSrgbRgbPng(width, height, pixels)
  );
}

export async function writeNeutralB4Spectrum(
  input: string,
  output: string
): Promise<{
  readonly method: string;
  readonly command: readonly string[];
  readonly path: string;
}> {
  const command = [
    "gmic",
    input,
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
    output
  ] as const;
  await run(command);
  return {
    method: "G'MIC luminance FFT magnitude, log normalized and centered",
    command: command.map((value) =>
      path.isAbsolute(value) ? relative(value) : value
    ),
    path: relative(output)
  };
}

export async function writeNeutralB4Hashes(): Promise<void> {
  const files = (
    await readdir(neutralB4Config.candidateRoot, {
      recursive: true,
      withFileTypes: true
    })
  )
    .filter((entry) => entry.isFile() && entry.name !== "hashes.json")
    .map((entry) => path.join(entry.parentPath, entry.name))
    .sort();
  const entries = await Promise.all(
    files.map(async (filePath) => ({
      path: path.relative(neutralB4Config.candidateRoot, filePath),
      sha256: sha256(await readFile(filePath))
    }))
  );
  await writeFile(
    path.join(neutralB4Config.candidateRoot, "hashes.json"),
    stableJson({
      schemaVersion: 1,
      candidateId: neutralB4Config.candidateId,
      runtimeApproved: false,
      promotionApproved: false,
      files: entries
    })
  );
}

export async function neutralB4PngIsOpaqueRgb(
  filePath: string
): Promise<boolean> {
  const png = await readFile(filePath);
  return (
    png[24] === 8 &&
    png[25] === 2 &&
    png.toString("latin1").includes("sRGB") &&
    !png.toString("latin1").includes("tRNS")
  );
}

async function run(command: readonly string[]): Promise<void> {
  const executable = command[0];
  if (!executable) throw new Error("Missing executable");
  await new Promise<void>((resolve, reject) => {
    const child = spawn(executable, command.slice(1), {
      env: {
        ...process.env,
        HOME: neutralB4Paths.toolHome,
        OMP_NUM_THREADS: "1",
        GMIC_THREADS: "1",
        LC_ALL: "C"
      },
      stdio: ["ignore", "ignore", "pipe"]
    });
    const errors: Buffer[] = [];
    child.stderr.on("data", (chunk: Buffer) => errors.push(chunk));
    child.on("error", reject);
    child.on("close", (code) =>
      code === 0
        ? resolve()
        : reject(new Error(`${executable} exited ${code}: ${Buffer.concat(errors)}`))
    );
  });
}

function relative(filePath: string): string {
  return path.relative(process.cwd(), filePath);
}

function sha256(value: Uint8Array): string {
  return createHash("sha256").update(value).digest("hex");
}

function stableJson(value: unknown): string {
  return `${JSON.stringify(value, null, 2)}\n`;
}
