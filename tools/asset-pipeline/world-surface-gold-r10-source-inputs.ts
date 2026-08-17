import { readFile } from "node:fs/promises";
import path from "node:path";
import { PNG } from "pngjs";
import { GOLD_R10_INPUTS } from "./world-surface-gold-r10-config";
import { sha256R7 } from "./world-surface-r7-output-files";
import type {
  NeutralR9SourceAnalysis,
  NeutralR9SourceDescriptor
} from "./world-surface-neutral-r9-source-inputs";

export type GoldR10SourceDescriptor = NeutralR9SourceDescriptor;
export type GoldR10SourceAnalysis = NeutralR9SourceAnalysis;

export const GOLD_R10_INPUT_ROOT = path.resolve(
  "assets/source/sprites/world/world-surface-v1/materials/qa-source/r10-inputs/gold-gravel-r10"
);

export async function loadGoldR10SourceAnalysis(): Promise<GoldR10SourceAnalysis> {
  const descriptors: GoldR10SourceDescriptor[] = [];
  for (const input of GOLD_R10_INPUTS) {
    const bytes = await readFile(path.join(GOLD_R10_INPUT_ROOT, input.relative));
    const actualHash = sha256R7(bytes);
    if (actualHash !== input.sha256) {
      throw new Error(`Gold R10 source hash mismatch for ${input.id}: ${actualHash}`);
    }
    assertRgbPngHeader(bytes, input.id);
    const decoded = PNG.sync.read(bytes, { checkCRC: true });
    if (decoded.width !== 1254 || decoded.height !== 1254 || decoded.data.length !== 1254 * 1254 * 4) {
      throw new Error(`Gold R10 source dimensions changed for ${input.id}`);
    }
    descriptors.push(analyzeSource(input.id, input.relative, actualHash, decoded));
  }
  return {
    descriptors,
    reconstructionProfile: createReconstructionProfile(descriptors),
    extractionContract: {
      rasterReuse: "none",
      coordinateMapping: "none",
      samplingStridePixels: 3,
      directionalLightingRemoval: "least-squares normalized XY plane",
      frequencyMethod: "de-lit symmetric ring differences at 1, 4, 12, and 28 px",
      reconstruction: "scalar descriptors drive seeded analytic shapes; no source patch survives"
    }
  };
}

function analyzeSource(
  id: string,
  relative: string,
  sha256: string,
  decoded: PNG
): GoldR10SourceDescriptor {
  const { width, height, data } = decoded;
  const stride = 3;
  let sumLuma = 0;
  let sumX = 0;
  let sumY = 0;
  let sumXX = 0;
  let sumYY = 0;
  let sumLX = 0;
  let sumLY = 0;
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let count = 0;
  for (let y = 0; y < height; y += stride) {
    const ny = normalizedCoordinate(y, height);
    for (let x = 0; x < width; x += stride) {
      const nx = normalizedCoordinate(x, width);
      const offset = (y * width + x) * 4;
      const luma = pixelLuma(data, offset);
      sumLuma += luma;
      sumX += nx;
      sumY += ny;
      sumXX += nx * nx;
      sumYY += ny * ny;
      sumLX += luma * nx;
      sumLY += luma * ny;
      sumR += data[offset] ?? 0;
      sumG += data[offset + 1] ?? 0;
      sumB += data[offset + 2] ?? 0;
      count += 1;
    }
  }
  const mean = sumLuma / count;
  const slopeX = (sumLX - mean * sumX) / Math.max(1, sumXX - (sumX * sumX) / count);
  const slopeY = (sumLY - mean * sumY) / Math.max(1, sumYY - (sumY * sumY) / count);
  const residuals: number[] = [];
  const gradients: number[] = [];
  let high = 0;
  let meso = 0;
  let coarse = 0;
  let samples = 0;
  for (let y = 28; y < height - 28; y += stride) {
    for (let x = 28; x < width - 28; x += stride) {
      const center = deLit(data, width, height, x, y, mean, slopeX, slopeY);
      const ring1 = ringMean(data, width, height, x, y, 1, mean, slopeX, slopeY);
      const ring4 = ringMean(data, width, height, x, y, 4, mean, slopeX, slopeY);
      const ring12 = ringMean(data, width, height, x, y, 12, mean, slopeX, slopeY);
      const ring28 = ringMean(data, width, height, x, y, 28, mean, slopeX, slopeY);
      const dx = deLit(data, width, height, x + 1, y, mean, slopeX, slopeY) - center;
      const dy = deLit(data, width, height, x, y + 1, mean, slopeX, slopeY) - center;
      residuals.push(Math.abs(center));
      gradients.push(Math.hypot(dx, dy));
      high += Math.abs(center - ring1);
      meso += Math.abs(ring4 - ring12);
      coarse += Math.abs(ring12 - ring28);
      samples += 1;
    }
  }
  return {
    id,
    relative,
    sha256,
    width,
    height,
    png: { bitDepth: 8, colorType: 2, channels: "RGB" },
    fittedLightingPlane: {
      formula: "L(x,y)=mean+slopeX*xNormalized+slopeY*yNormalized",
      mean: round6(mean),
      slopeX: round6(slopeX),
      slopeY: round6(slopeY)
    },
    deLitFrequencyEnergy: {
      high1px: round6(high / samples),
      meso4To12px: round6(meso / samples),
      coarse12To28px: round6(coarse / samples)
    },
    morphology: {
      localGradientP50: round6(percentile(gradients, 0.5)),
      localGradientP75: round6(percentile(gradients, 0.75)),
      localGradientP90: round6(percentile(gradients, 0.9)),
      deLitAbsoluteP75: round6(percentile(residuals, 0.75)),
      deLitAbsoluteP90: round6(percentile(residuals, 0.9))
    },
    sampledMeanRgb: [round6(sumR / count), round6(sumG / count), round6(sumB / count)]
  };
}

function createReconstructionProfile(
  descriptors: readonly GoldR10SourceDescriptor[]
): GoldR10SourceAnalysis["reconstructionProfile"] {
  const gravel = requiredDescriptor(descriptors, "rounded-gravel");
  const trough = requiredDescriptor(descriptors, "sparkle-trough");
  const striation = requiredDescriptor(descriptors, "alluvial-striation");
  const weighted = [
    gravel.sampledMeanRgb.map((value) => value * 0.45),
    trough.sampledMeanRgb.map((value) => value * 0.25),
    striation.sampledMeanRgb.map((value) => value * 0.3)
  ];
  const sourceRgb = [0, 1, 2].map((channel) =>
    weighted.reduce((sum, entry) => sum + (entry[channel] ?? 0), 0)
  );
  const sourceLuma = sourceRgb[0]! * 0.2126 + sourceRgb[1]! * 0.7152 + sourceRgb[2]! * 0.0722;
  const targetLuma = 94;
  const baseRgb = sourceRgb.map((value) =>
    Math.round(targetLuma + (value - sourceLuma) * 0.72)
  ) as [number, number, number];
  return {
    baseRgb,
    aggregateScale: round6(clamp(0.82 + gravel.deLitFrequencyEnergy.meso4To12px / 22, 0.92, 1.34)),
    facetScale: round6(clamp(0.82 + striation.deLitFrequencyEnergy.coarse12To28px / 11, 0.9, 1.3)),
    particleDensity: round6(clamp(0.76 + trough.morphology.localGradientP75 / 17, 0.9, 1.36)),
    contrastScale: round6(clamp(
      0.82 + (gravel.morphology.deLitAbsoluteP75 + striation.morphology.deLitAbsoluteP75) / 34,
      1.08,
      1.52
    ))
  };
}

function deLit(
  data: Buffer,
  width: number,
  height: number,
  x: number,
  y: number,
  mean: number,
  slopeX: number,
  slopeY: number
): number {
  return pixelLuma(data, (y * width + x) * 4) - mean -
    slopeX * normalizedCoordinate(x, width) - slopeY * normalizedCoordinate(y, height);
}

function ringMean(
  data: Buffer,
  width: number,
  height: number,
  x: number,
  y: number,
  distance: number,
  mean: number,
  slopeX: number,
  slopeY: number
): number {
  return (
    deLit(data, width, height, x - distance, y, mean, slopeX, slopeY) +
    deLit(data, width, height, x + distance, y, mean, slopeX, slopeY) +
    deLit(data, width, height, x, y - distance, mean, slopeX, slopeY) +
    deLit(data, width, height, x, y + distance, mean, slopeX, slopeY)
  ) / 4;
}

function assertRgbPngHeader(bytes: Buffer, id: string): void {
  if (
    bytes.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a" ||
    bytes.subarray(12, 16).toString("ascii") !== "IHDR"
  ) {
    throw new Error(`Gold R10 ${id} is not a canonical PNG`);
  }
  if (bytes[24] !== 8 || bytes[25] !== 2) {
    throw new Error(`Gold R10 ${id} must remain 8-bit RGB without alpha`);
  }
}

function pixelLuma(data: Buffer, offset: number): number {
  return (data[offset] ?? 0) * 0.2126 +
    (data[offset + 1] ?? 0) * 0.7152 +
    (data[offset + 2] ?? 0) * 0.0722;
}

function normalizedCoordinate(value: number, size: number): number {
  return (value - (size - 1) / 2) / ((size - 1) / 2);
}

function requiredDescriptor(descriptors: readonly GoldR10SourceDescriptor[], id: string) {
  const descriptor = descriptors.find((entry) => entry.id === id);
  if (!descriptor) throw new Error(`Missing Gold R10 descriptor ${id}`);
  return descriptor;
}

function percentile(values: readonly number[], quantile: number): number {
  const sorted = [...values].sort((left, right) => left - right);
  return sorted[Math.floor((sorted.length - 1) * quantile)] ?? 0;
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.max(minimum, Math.min(maximum, value));
}

function round6(value: number): number {
  return Number(value.toFixed(6));
}
