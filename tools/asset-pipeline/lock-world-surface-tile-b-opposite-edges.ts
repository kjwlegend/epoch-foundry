import { createHash } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { encodeSrgbRgbPng } from "./world-surface-tile-b-png";
import { compareTileBOppositeEdges } from "./world-surface-tile-b-prototype-qa";
import { readTileBImage } from "./world-surface-tile-b-process";

export async function lockWorldSurfaceTileBOppositeEdges(request: {
  readonly authoredTileBPath: string;
  readonly outputPath: string;
}): Promise<{
  readonly schemaVersion: 1;
  readonly authoredTileBPath: string;
  readonly outputPath: string;
  readonly authoredSha256: string;
  readonly outputSha256: string;
  readonly width: number;
  readonly height: number;
  readonly lockedOuterPixels: 1;
  readonly exactOppositeEdges: object;
  readonly runtimeApproved: false;
}> {
  const authoredTileBPath = path.resolve(request.authoredTileBPath);
  const outputPath = path.resolve(request.outputPath);
  if (authoredTileBPath === outputPath) {
    throw new Error("Exact-edge output must use a new path");
  }
  const image = await readTileBImage(authoredTileBPath);
  const rgb = new Uint8Array(image.width * image.height * 3);
  for (let pixel = 0; pixel < image.width * image.height; pixel += 1) {
    rgb[pixel * 3] = image.rgba[pixel * 4] ?? 0;
    rgb[pixel * 3 + 1] = image.rgba[pixel * 4 + 1] ?? 0;
    rgb[pixel * 3 + 2] = image.rgba[pixel * 4 + 2] ?? 0;
  }
  for (let y = 1; y + 1 < image.height; y += 1) {
    for (let channel = 0; channel < 3; channel += 1) {
      const west = (image.rgba[(y * image.width) * 4 + channel] ?? 0);
      const east =
        image.rgba[(y * image.width + image.width - 1) * 4 + channel] ?? 0;
      const value = Math.round((west + east) / 2);
      rgb[(y * image.width) * 3 + channel] = value;
      rgb[(y * image.width + image.width - 1) * 3 + channel] = value;
    }
  }
  for (let x = 1; x + 1 < image.width; x += 1) {
    for (let channel = 0; channel < 3; channel += 1) {
      const north = image.rgba[x * 4 + channel] ?? 0;
      const south =
        image.rgba[((image.height - 1) * image.width + x) * 4 + channel] ?? 0;
      const value = Math.round((north + south) / 2);
      rgb[x * 3 + channel] = value;
      rgb[((image.height - 1) * image.width + x) * 3 + channel] = value;
    }
  }
  for (let channel = 0; channel < 3; channel += 1) {
    const cornerValue = Math.round(
      ((image.rgba[channel] ?? 0) +
        (image.rgba[(image.width - 1) * 4 + channel] ?? 0) +
        (image.rgba[((image.height - 1) * image.width) * 4 + channel] ?? 0) +
        (image.rgba[(image.width * image.height - 1) * 4 + channel] ?? 0)) /
        4
    );
    for (const pixel of [
      0,
      image.width - 1,
      (image.height - 1) * image.width,
      image.width * image.height - 1
    ]) {
      rgb[pixel * 3 + channel] = cornerValue;
    }
  }
  const encoded = encodeSrgbRgbPng(image.width, image.height, rgb);
  await writeAtomic(outputPath, encoded);
  const finalImage = await readTileBImage(outputPath);
  const exactOppositeEdges = compareTileBOppositeEdges(finalImage);
  assertExact(exactOppositeEdges);
  return {
    schemaVersion: 1,
    authoredTileBPath,
    outputPath,
    authoredSha256: sha256(await readFile(authoredTileBPath)),
    outputSha256: sha256(encoded),
    width: image.width,
    height: image.height,
    lockedOuterPixels: 1,
    exactOppositeEdges,
    runtimeApproved: false
  };
}

function assertExact(value: object): void {
  for (const [axis, metric] of Object.entries(value)) {
    const edge = metric as {
      readonly mismatchChannels: number;
      readonly maximumAbsoluteDelta: number;
    };
    if (edge.mismatchChannels !== 0 || edge.maximumAbsoluteDelta !== 0) {
      throw new Error(`Tile-B ${axis} opposite edges are not exact`);
    }
  }
}

async function writeAtomic(outputPath: string, value: Buffer): Promise<void> {
  await mkdir(path.dirname(outputPath), { recursive: true });
  const temporaryPath = `${outputPath}.tmp-${process.pid}`;
  await writeFile(temporaryPath, value);
  await rename(temporaryPath, outputPath);
}

function sha256(value: Buffer): string {
  return createHash("sha256").update(value).digest("hex");
}
