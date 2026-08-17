import type { SpriteDensity } from "./sprite-authoring-model";

export interface SpriteRgbaImage {
  readonly width: number;
  readonly height: number;
  readonly rgba: Uint8Array;
}

const SRGB_TO_LINEAR_16 = Uint16Array.from({ length: 256 }, (_, value) => {
  const srgb = value / 255;
  const linear = srgb <= 0.04045
    ? srgb / 12.92
    : ((srgb + 0.055) / 1.055) ** 2.4;
  return Math.round(linear * 65535);
});

const LINEAR_16_TO_SRGB_8 = Uint8Array.from({ length: 65536 }, (_, value) => {
  const linear = value / 65535;
  const srgb = linear <= 0.0031308
    ? linear * 12.92
    : 1.055 * linear ** (1 / 2.4) - 0.055;
  return Math.round(Math.max(0, Math.min(1, srgb)) * 255);
});

/**
 * Deterministic box downsample in linear-light premultiplied-alpha space.
 * RGB is returned as clean straight-alpha sRGB; fully transparent pixels are 0/0/0/0.
 */
export function downsampleSpriteMaster(
  source: SpriteRgbaImage,
  logicalSize: readonly [number, number],
  sourceScale: number,
  density: SpriteDensity
): SpriteRgbaImage {
  validateSource(source, logicalSize, sourceScale, density);
  const sampleEdge = sourceScale / density;
  const width = logicalSize[0] * density;
  const height = logicalSize[1] * density;
  const rgba = new Uint8Array(width * height * 4);
  const sampleCount = sampleEdge * sampleEdge;

  for (let targetY = 0; targetY < height; targetY += 1) {
    for (let targetX = 0; targetX < width; targetX += 1) {
      let alphaSum = 0;
      const premultipliedSums = [0, 0, 0];
      for (let sampleY = 0; sampleY < sampleEdge; sampleY += 1) {
        const sourceY = targetY * sampleEdge + sampleY;
        for (let sampleX = 0; sampleX < sampleEdge; sampleX += 1) {
          const sourceX = targetX * sampleEdge + sampleX;
          const sourceOffset = (sourceY * source.width + sourceX) * 4;
          const alpha = source.rgba[sourceOffset + 3] ?? 0;
          alphaSum += alpha;
          for (let channel = 0; channel < 3; channel += 1) {
            const srgb = source.rgba[sourceOffset + channel] ?? 0;
            premultipliedSums[channel] =
              (premultipliedSums[channel] ?? 0) +
              (SRGB_TO_LINEAR_16[srgb] ?? 0) * alpha;
          }
        }
      }
      const targetOffset = (targetY * width + targetX) * 4;
      const outputAlpha = Math.round(alphaSum / sampleCount);
      rgba[targetOffset + 3] = outputAlpha;
      if (alphaSum === 0 || outputAlpha === 0) continue;
      for (let channel = 0; channel < 3; channel += 1) {
        const linear = Math.max(
          0,
          Math.min(65535, Math.round((premultipliedSums[channel] ?? 0) / alphaSum))
        );
        rgba[targetOffset + channel] = LINEAR_16_TO_SRGB_8[linear] ?? 0;
      }
    }
  }
  return { width, height, rgba };
}

function validateSource(
  source: SpriteRgbaImage,
  logicalSize: readonly [number, number],
  sourceScale: number,
  density: SpriteDensity
): void {
  if (!Number.isSafeInteger(sourceScale) || sourceScale < 4) {
    throw new Error("Sprite sourceScale must be an integer >= 4");
  }
  if (sourceScale % density !== 0) {
    throw new Error("Sprite sourceScale must be divisible by output density");
  }
  if (
    source.width !== logicalSize[0] * sourceScale ||
    source.height !== logicalSize[1] * sourceScale
  ) {
    throw new Error("Sprite master dimensions do not match logicalSize × sourceScale");
  }
  if (source.rgba.length !== source.width * source.height * 4) {
    throw new Error("Sprite master RGBA byte length is invalid");
  }
}

