import type {
  TileBBlendSettings,
  TileBEdgeMetric,
  TileBGenerationMetrics,
  TileBImageData
} from "./world-surface-tile-b-types";

export function defaultTileBBlendSettings(
  width: number,
  height: number
): TileBBlendSettings {
  const minimumSide = Math.min(width, height);
  return {
    edgeLockPixels: Math.max(2, Math.round(minimumSide / 16)),
    fullSynthesisInsetPixels: Math.max(4, Math.round(minimumSide / 4))
  };
}

export function validateTileBBlendSettings(
  width: number,
  height: number,
  settings: TileBBlendSettings
): void {
  const maximumInset = Math.floor((Math.min(width, height) - 1) / 2);
  if (!Number.isInteger(settings.edgeLockPixels) || settings.edgeLockPixels < 1) {
    throw new Error("Tile-B edgeLockPixels must be a positive integer");
  }
  if (
    !Number.isInteger(settings.fullSynthesisInsetPixels) ||
    settings.fullSynthesisInsetPixels <= settings.edgeLockPixels ||
    settings.fullSynthesisInsetPixels > maximumInset
  ) {
    throw new Error(
      `Tile-B fullSynthesisInsetPixels must be in ${settings.edgeLockPixels + 1}..${maximumInset}`
    );
  }
  if (
    settings.frequencyCompensation !== undefined &&
    (!Number.isFinite(settings.frequencyCompensation) ||
      settings.frequencyCompensation < 0 ||
      settings.frequencyCompensation > 1)
  ) {
    throw new Error("Tile-B frequencyCompensation must be in 0..1");
  }
}

export function tileBBlendWeight(
  x: number,
  y: number,
  width: number,
  height: number,
  settings: TileBBlendSettings
): number {
  const edgeDistance = Math.min(x, y, width - 1 - x, height - 1 - y);
  if (edgeDistance <= settings.edgeLockPixels) return 0;
  if (edgeDistance >= settings.fullSynthesisInsetPixels) return 1;
  const normalized =
    (edgeDistance - settings.edgeLockPixels) /
    (settings.fullSynthesisInsetPixels - settings.edgeLockPixels);
  return normalized * normalized * (3 - 2 * normalized);
}

export function blendTileBCenterIntoSource(
  source: TileBImageData,
  synthesized: TileBImageData,
  settings: TileBBlendSettings
): {
  readonly rgb: Uint8Array;
  readonly metrics: TileBGenerationMetrics;
} {
  if (source.width !== synthesized.width || source.height !== synthesized.height) {
    throw new Error("Tile-B synthesized dimensions must match source dimensions");
  }
  validateOpaque(source, "source");
  validateOpaque(synthesized, "synthesized");
  validateTileBBlendSettings(source.width, source.height, settings);

  const rgb = new Uint8Array(source.width * source.height * 3);
  let globalDelta = 0;
  let centerDelta = 0;
  let centerChannels = 0;
  let centerChangedPixels = 0;
  let centerPixels = 0;
  const sourceTotals = [0, 0, 0];
  const outputTotals = [0, 0, 0];
  const sourceMeans = imageMeanRgb(source);
  const synthesizedMeans = imageMeanRgb(synthesized);

  for (let y = 0; y < source.height; y += 1) {
    for (let x = 0; x < source.width; x += 1) {
      const weight = tileBBlendWeight(
        x,
        y,
        source.width,
        source.height,
        settings
      );
      const rgbaOffset = (y * source.width + x) * 4;
      const rgbOffset = (y * source.width + x) * 3;
      let changed = false;
      for (let channel = 0; channel < 3; channel += 1) {
        const sourceValue = source.rgba[rgbaOffset + channel] ?? 0;
        const synthesizedValue = synthesized.rgba[rgbaOffset + channel] ?? 0;
        const outputValue = blendChannel(
          sourceValue,
          synthesizedValue,
          sourceMeans[channel] ?? 0,
          synthesizedMeans[channel] ?? 0,
          weight,
          settings.frequencyCompensation ?? 0
        );
        rgb[rgbOffset + channel] = outputValue;
        const delta = Math.abs(outputValue - sourceValue);
        globalDelta += delta;
        sourceTotals[channel] = (sourceTotals[channel] ?? 0) + sourceValue;
        outputTotals[channel] = (outputTotals[channel] ?? 0) + outputValue;
        if (weight === 1) {
          centerDelta += delta;
          centerChannels += 1;
          if (delta !== 0) changed = true;
        }
      }
      if (weight === 1) {
        centerPixels += 1;
        if (changed) centerChangedPixels += 1;
      }
    }
  }

  const pixelCount = source.width * source.height;
  return {
    rgb,
    metrics: {
      globalMeanAbsoluteDelta: roundMetric(globalDelta / (pixelCount * 3)),
      centerMeanAbsoluteDelta: roundMetric(centerDelta / centerChannels),
      centerChangedPixelRatio: roundMetric(centerChangedPixels / centerPixels),
      outputMeanRgb: meanTuple(outputTotals, pixelCount),
      sourceMeanRgb: meanTuple(sourceTotals, pixelCount),
      matchingSourceEdges: compareSourceEdges(source, rgb)
    }
  };
}

function blendChannel(
  sourceValue: number,
  synthesizedValue: number,
  sourceMean: number,
  synthesizedMean: number,
  weight: number,
  frequencyCompensation: number
): number {
  if (frequencyCompensation === 0 || weight === 0 || weight === 1) {
    return Math.round(sourceValue + (synthesizedValue - sourceValue) * weight);
  }
  const sourceWeight = 1 - weight;
  const energy = Math.sqrt(
    sourceWeight * sourceWeight + weight * weight
  );
  const interpolatedMean = sourceMean * sourceWeight + synthesizedMean * weight;
  const mixedDeviation =
    sourceWeight * (sourceValue - sourceMean) +
    weight * (synthesizedValue - synthesizedMean);
  const value =
    interpolatedMean +
    mixedDeviation / Math.pow(energy, frequencyCompensation);
  return Math.max(0, Math.min(255, Math.round(value)));
}

function imageMeanRgb(
  image: TileBImageData
): readonly [number, number, number] {
  const totals = [0, 0, 0];
  const pixelCount = image.width * image.height;
  for (let pixel = 0; pixel < pixelCount; pixel += 1) {
    const offset = pixel * 4;
    for (let channel = 0; channel < 3; channel += 1) {
      totals[channel] =
        (totals[channel] ?? 0) + (image.rgba[offset + channel] ?? 0);
    }
  }
  return [
    (totals[0] ?? 0) / pixelCount,
    (totals[1] ?? 0) / pixelCount,
    (totals[2] ?? 0) / pixelCount
  ];
}

function compareSourceEdges(
  source: TileBImageData,
  outputRgb: Uint8Array
): TileBGenerationMetrics["matchingSourceEdges"] {
  return {
    north: compareEdge(source, outputRgb, "north"),
    east: compareEdge(source, outputRgb, "east"),
    south: compareEdge(source, outputRgb, "south"),
    west: compareEdge(source, outputRgb, "west")
  };
}

function compareEdge(
  source: TileBImageData,
  outputRgb: Uint8Array,
  edge: "north" | "east" | "south" | "west"
): TileBEdgeMetric {
  const length = edge === "north" || edge === "south" ? source.width : source.height;
  let mismatchChannels = 0;
  let maximumAbsoluteDelta = 0;
  for (let index = 0; index < length; index += 1) {
    const x = edge === "west" ? 0 : edge === "east" ? source.width - 1 : index;
    const y = edge === "north" ? 0 : edge === "south" ? source.height - 1 : index;
    const rgbaOffset = (y * source.width + x) * 4;
    const rgbOffset = (y * source.width + x) * 3;
    for (let channel = 0; channel < 3; channel += 1) {
      const delta = Math.abs(
        (source.rgba[rgbaOffset + channel] ?? 0) -
          (outputRgb[rgbOffset + channel] ?? 0)
      );
      if (delta !== 0) mismatchChannels += 1;
      maximumAbsoluteDelta = Math.max(maximumAbsoluteDelta, delta);
    }
  }
  return { mismatchChannels, maximumAbsoluteDelta };
}

function validateOpaque(image: TileBImageData, label: string): void {
  for (let offset = 3; offset < image.rgba.length; offset += 4) {
    if (image.rgba[offset] !== 255) {
      throw new Error(`Tile-B ${label} image must be fully opaque`);
    }
  }
}

function meanTuple(
  totals: readonly number[],
  pixelCount: number
): readonly [number, number, number] {
  return [
    roundMetric((totals[0] ?? 0) / pixelCount),
    roundMetric((totals[1] ?? 0) / pixelCount),
    roundMetric((totals[2] ?? 0) / pixelCount)
  ];
}

function roundMetric(value: number): number {
  return Number(value.toFixed(6));
}
