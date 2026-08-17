import { WORLD_SURFACE_R7, type R7RgbImage } from "./world-surface-r7-corner-model";

export function downsampleNeutralR7FourToOne(source: R7RgbImage): R7RgbImage {
  const scale = WORLD_SURFACE_R7.sourceScale;
  if (source.width % scale !== 0 || source.height % scale !== 0) {
    throw new Error("Neutral R7 @4x source dimensions must be divisible by four");
  }
  const width = source.width / scale;
  const height = source.height / scale;
  const rgb = new Uint8Array(width * height * 3);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const sums = [0, 0, 0];
      for (let sy = 0; sy < scale; sy += 1) {
        for (let sx = 0; sx < scale; sx += 1) {
          const offset = ((y * scale + sy) * source.width + x * scale + sx) * 3;
          for (let channel = 0; channel < 3; channel += 1) {
            sums[channel] = (sums[channel] ?? 0) + (source.rgb[offset + channel] ?? 0);
          }
        }
      }
      const target = (y * width + x) * 3;
      for (let channel = 0; channel < 3; channel += 1) {
        rgb[target + channel] = Math.round((sums[channel] ?? 0) / 16);
      }
    }
  }
  return { width, height, rgb };
}

export function splitNeutralR7LogicalFrames(sheet: R7RgbImage): readonly R7RgbImage[] {
  const frame = WORLD_SURFACE_R7.logicalCellSize;
  if (sheet.width !== frame * 4 || sheet.height !== frame * 4) {
    throw new Error("Neutral R7 logical microtile sheet must be 224 x 224");
  }
  return Array.from({ length: WORLD_SURFACE_R7.caseCount }, (_, caseId) => {
    const rgb = new Uint8Array(frame * frame * 3);
    const sourceX = (caseId % 4) * frame;
    for (let y = 0; y < frame; y += 1) {
      const sourceY = Math.floor(caseId / 4) * frame + y;
      const start = (sourceY * sheet.width + sourceX) * 3;
      rgb.set(sheet.rgb.subarray(start, start + frame * 3), y * frame * 3);
    }
    return { width: frame, height: frame, rgb };
  });
}

export function blitNeutralR7(
  source: R7RgbImage,
  target: Uint8Array,
  targetWidth: number,
  x: number,
  y: number
): void {
  for (let row = 0; row < source.height; row += 1) {
    const sourceStart = row * source.width * 3;
    const targetStart = ((y + row) * targetWidth + x) * 3;
    target.set(source.rgb.subarray(sourceStart, sourceStart + source.width * 3), targetStart);
  }
}
