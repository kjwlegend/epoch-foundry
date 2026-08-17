import { WORLD_SURFACE_R7, type R7RgbImage } from "./world-surface-r7-corner-model";

export function downsampleR7FourToOne(source: R7RgbImage): R7RgbImage {
  const scale = WORLD_SURFACE_R7.sourceScale;
  if (source.width % scale !== 0 || source.height % scale !== 0) {
    throw new Error("R7 @4x source dimensions must be divisible by four");
  }
  const width = source.width / scale;
  const height = source.height / scale;
  const rgb = new Uint8Array(width * height * 3);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const sums = [0, 0, 0];
      for (let sy = 0; sy < scale; sy += 1) {
        for (let sx = 0; sx < scale; sx += 1) {
          const sourceOffset = ((y * scale + sy) * source.width + x * scale + sx) * 3;
          for (let channel = 0; channel < 3; channel += 1) {
            sums[channel] = (sums[channel] ?? 0) + (source.rgb[sourceOffset + channel] ?? 0);
          }
        }
      }
      const targetOffset = (y * width + x) * 3;
      for (let channel = 0; channel < 3; channel += 1) {
        rgb[targetOffset + channel] = Math.round((sums[channel] ?? 0) / 16);
      }
    }
  }
  return { width, height, rgb };
}

export function splitR7LogicalFrames(logicalSheet: R7RgbImage): readonly R7RgbImage[] {
  const frameSize = WORLD_SURFACE_R7.logicalCellSize;
  if (logicalSheet.width !== frameSize * 4 || logicalSheet.height !== frameSize * 4) {
    throw new Error("R7 logical microtile sheet must be 224 x 224");
  }
  return Array.from({ length: WORLD_SURFACE_R7.caseCount }, (_, caseId) => {
    const rgb = new Uint8Array(frameSize * frameSize * 3);
    for (let y = 0; y < frameSize; y += 1) {
      const sourceY = Math.floor(caseId / 4) * frameSize + y;
      const sourceX = (caseId % 4) * frameSize;
      const sourceStart = (sourceY * logicalSheet.width + sourceX) * 3;
      rgb.set(
        logicalSheet.rgb.subarray(sourceStart, sourceStart + frameSize * 3),
        y * frameSize * 3
      );
    }
    return { width: frameSize, height: frameSize, rgb };
  });
}
