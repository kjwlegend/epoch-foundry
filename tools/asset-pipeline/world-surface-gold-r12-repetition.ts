import { createHash } from "node:crypto";
import type { R7RgbImage } from "./world-surface-r7-corner-model";
import { GOLD_R12 } from "./world-surface-gold-r12-config";

interface SceneImage {
  readonly id: string;
  readonly image: R7RgbImage;
}

interface PatchDescriptor {
  readonly sceneId: string;
  readonly size: number;
  readonly x: number;
  readonly y: number;
  readonly gradientMean: number;
  readonly values: readonly number[];
}

export function measureGoldR12ExactBlockDuplicates(scenes: readonly SceneImage[]) {
  const block = GOLD_R12.exactDuplicateBlockSizePixels;
  const firstByDigest = new Map<string, { sceneId: string; x: number; y: number }>();
  const duplicates: Array<{
    digest: string;
    first: { sceneId: string; x: number; y: number };
    repeated: { sceneId: string; x: number; y: number };
  }> = [];
  let blockCount = 0;
  for (const scene of scenes) {
    for (let y = 0; y + block <= scene.image.height; y += block) {
      for (let x = 0; x + block <= scene.image.width; x += block) {
        const digest = hashBlock(scene.image, x, y, block);
        const position = { sceneId: scene.id, x, y };
        const first = firstByDigest.get(digest);
        if (first) duplicates.push({ digest, first, repeated: position });
        else firstByDigest.set(digest, position);
        blockCount += 1;
      }
    }
  }
  return {
    method: "SHA-256 over every cell-aligned decoded RGB 56x56 block across all six mosaics",
    blockSizePixels: block,
    blockCount,
    uniqueBlockCount: firstByDigest.size,
    exactDuplicateCount: duplicates.length,
    duplicates: duplicates.slice(0, 24),
    passed: duplicates.length === 0
  };
}

export function measureGoldR12ConstellationSimilarity(scenes: readonly SceneImage[]) {
  const selected = GOLD_R12.constellationPatchSizesPixels.flatMap((size) =>
    scenes.flatMap((scene, sceneIndex) => selectHighGradient(scene, sceneIndex, size))
  );
  let maximumSimilarity = -1;
  let maximumPair: { first: PatchDescriptor; second: PatchDescriptor } | undefined;
  let comparisonCount = 0;
  for (let firstIndex = 0; firstIndex < selected.length; firstIndex += 1) {
    const first = selected[firstIndex]!;
    for (let secondIndex = firstIndex + 1; secondIndex < selected.length; secondIndex += 1) {
      const second = selected[secondIndex]!;
      if (first.size !== second.size || areAdjacent(first, second)) continue;
      const similarity = normalizedCorrelation(first.values, second.values);
      comparisonCount += 1;
      if (similarity > maximumSimilarity) {
        maximumSimilarity = similarity;
        maximumPair = { first, second };
      }
    }
  }
  const roundedMaximum = round6(maximumSimilarity);
  return {
    method:
      "top-12 high-gradient patches per scene/size; 10x10 mean-centered gradient descriptor; non-adjacent normalized correlation",
    patchSizesPixels: GOLD_R12.constellationPatchSizesPixels,
    highGradientPatchesPerSceneAndSize: 12,
    selectedPatchCount: selected.length,
    comparisonCount,
    adjacencyExclusion: "same scene centers closer than two patch widths",
    similarityLimitExclusive: GOLD_R12.constellationSimilarityLimitExclusive,
    maximumSimilarity: roundedMaximum,
    maximumPair: maximumPair ? {
      first: describePatch(maximumPair.first),
      second: describePatch(maximumPair.second)
    } : null,
    passed: roundedMaximum < GOLD_R12.constellationSimilarityLimitExclusive
  };
}

function selectHighGradient(
  scene: SceneImage,
  sceneIndex: number,
  size: number
): readonly PatchDescriptor[] {
  const candidates: PatchDescriptor[] = [];
  const stride = 224;
  const phaseX = (sceneIndex * 53 + size) % 113;
  const phaseY = (sceneIndex * 79 + size * 2) % 127;
  for (let y = phaseY; y + size < scene.image.height; y += stride) {
    for (let x = phaseX; x + size < scene.image.width; x += stride) {
      candidates.push(describe(scene, size, x, y));
    }
  }
  return candidates
    .sort((left, right) => right.gradientMean - left.gradientMean || left.y - right.y || left.x - right.x)
    .slice(0, 12);
}

function describe(scene: SceneImage, size: number, left: number, top: number): PatchDescriptor {
  const bins = 10;
  const sums = new Float64Array(bins * bins);
  const counts = new Uint16Array(bins * bins);
  let total = 0;
  let samples = 0;
  for (let y = 0; y < size - 1; y += 1) {
    for (let x = 0; x < size - 1; x += 1) {
      const center = luminance(scene.image, left + x, top + y);
      const dx = luminance(scene.image, left + x + 1, top + y) - center;
      const dy = luminance(scene.image, left + x, top + y + 1) - center;
      const gradient = Math.hypot(dx, dy);
      const bx = Math.min(bins - 1, Math.floor(x * bins / size));
      const by = Math.min(bins - 1, Math.floor(y * bins / size));
      const index = by * bins + bx;
      sums[index] = (sums[index] ?? 0) + gradient;
      counts[index] = (counts[index] ?? 0) + 1;
      total += gradient;
      samples += 1;
    }
  }
  const values = Array.from(sums, (sum, index) => sum / Math.max(1, counts[index] ?? 0));
  return {
    sceneId: scene.id,
    size,
    x: left,
    y: top,
    gradientMean: total / Math.max(1, samples),
    values
  };
}

function areAdjacent(first: PatchDescriptor, second: PatchDescriptor): boolean {
  if (first.sceneId !== second.sceneId) return false;
  return Math.hypot(first.x - second.x, first.y - second.y) < first.size * 2;
}

function normalizedCorrelation(first: readonly number[], second: readonly number[]): number {
  const meanA = first.reduce((sum, value) => sum + value, 0) / first.length;
  const meanB = second.reduce((sum, value) => sum + value, 0) / second.length;
  let numerator = 0;
  let denominatorA = 0;
  let denominatorB = 0;
  for (let index = 0; index < first.length; index += 1) {
    const a = (first[index] ?? 0) - meanA;
    const b = (second[index] ?? 0) - meanB;
    numerator += a * b;
    denominatorA += a * a;
    denominatorB += b * b;
  }
  return numerator / Math.sqrt(Math.max(1e-12, denominatorA * denominatorB));
}

function hashBlock(image: R7RgbImage, x: number, y: number, size: number): string {
  const hash = createHash("sha256");
  for (let row = 0; row < size; row += 1) {
    const start = ((y + row) * image.width + x) * 3;
    hash.update(image.rgb.subarray(start, start + size * 3));
  }
  return hash.digest("hex");
}

function luminance(image: R7RgbImage, x: number, y: number): number {
  const offset = (y * image.width + x) * 3;
  return (image.rgb[offset] ?? 0) * 0.2126 +
    (image.rgb[offset + 1] ?? 0) * 0.7152 +
    (image.rgb[offset + 2] ?? 0) * 0.0722;
}

function describePatch(patch: PatchDescriptor) {
  return {
    sceneId: patch.sceneId,
    size: patch.size,
    x: patch.x,
    y: patch.y,
    gradientMean: round6(patch.gradientMean)
  };
}

function round6(value: number): number {
  return Number(value.toFixed(6));
}
