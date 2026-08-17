import type { Page } from "@playwright/test";
import { PNG } from "pngjs";
import type {
  SpriteAssetSetDefinition,
  SpriteDensity,
  ValidatedSpriteSourceFrame,
  ValidatedSpriteSourceSet
} from "./sprite-authoring-model";
import type { SpriteRaster } from "./sprite-atlas-model";
import { compareCodePoint } from "./sprite-manifest-value-guards";
import { cleanTransparentRgb } from "./sprite-png-codec";
import {
  downsampleSpriteMaster,
  type SpriteRgbaImage
} from "./sprite-raster-resample";
import {
  trimSpriteRaster,
  type TrimmedSpriteRaster
} from "./sprite-raster-trim";
import { inspectSpritePng } from "./sprite-png-structure";
import { assertSecureSpriteSvgDocument } from "./sprite-svg-security";

const SVG_RENDER_TIMEOUT_MS = 5_000;
const isolatedSvgPages = new WeakSet<Page>();

export interface SpriteRasterizationRecord {
  readonly frameId: string;
  readonly sourceFile: string;
  readonly sourceSha256: string;
  readonly renderer: "pngjs-rgba8-srgb" | "chromium-svg-srgb";
  readonly sourceWidth: number;
  readonly sourceHeight: number;
  readonly transparentRgbPixelsCleaned: number;
}

export interface SpriteRasterizationResult {
  readonly rasters: readonly TrimmedSpriteRaster[];
  readonly records: readonly SpriteRasterizationRecord[];
}

/**
 * Rasterizes every validated frame from the authoritative master, then creates
 * both output densities directly from that master. SVG rendering requires a
 * caller-owned Chromium page so the build can record and pin its browser
 * version at the orchestration layer.
 */
export async function rasterizeValidatedSpriteSourceSet(
  sourceSet: ValidatedSpriteSourceSet,
  page?: Page
): Promise<SpriteRasterizationResult> {
  const assetSets = new Map(
    sourceSet.manifest.assetSets.map((assetSet) => [assetSet.assetSetId, assetSet])
  );
  const rasters: TrimmedSpriteRaster[] = [];
  const records: SpriteRasterizationRecord[] = [];

  if (page && sourceSet.frames.some(({ definition }) => definition.source.file.endsWith(".svg"))) {
    await prepareIsolatedSvgPage(page);
  }

  for (const frame of sourceSet.frames) {
    const assetSet = assetSets.get(frame.definition.assetSetId);
    if (!assetSet) {
      throw new Error(`Frame ${frame.definition.frameId} references a missing asset set`);
    }
    const expectedSize = masterSize(assetSet, sourceSet.manifest.sourceScale);
    const decoded = await decodeSourceMaster(frame, expectedSize, page);
    records.push(decoded.record);
    for (const density of sourceSet.manifest.rendering.outputDensities) {
      const image = downsampleSpriteMaster(
        decoded.image,
        assetSet.logicalSize,
        sourceSet.manifest.sourceScale,
        density
      );
      const raster: SpriteRaster = {
        frameId: frame.definition.frameId,
        atlasGroup: assetSet.atlasGroup,
        density,
        width: image.width,
        height: image.height,
        edgeMode: assetSet.edgeMode,
        rgba: image.rgba
      };
      rasters.push(trimSpriteRaster(raster, assetSet));
    }
  }

  return {
    rasters: rasters.sort(
      (left, right) =>
        left.density - right.density || compareCodePoint(left.frameId, right.frameId)
    ),
    records: records.sort((left, right) => compareCodePoint(left.frameId, right.frameId))
  };
}

export function decodeSpritePngMaster(
  bytes: Buffer,
  expectedSize: readonly [number, number]
): {
  readonly image: SpriteRgbaImage;
  readonly transparentRgbPixelsCleaned: number;
} {
  inspectSpritePng(bytes, { expectedSize });
  const decoded = PNG.sync.read(bytes, { checkCRC: true, skipRescale: false });
  if (
    decoded.depth !== 8 ||
    decoded.colorType !== 6 ||
    !decoded.alpha ||
    decoded.interlace
  ) {
    throw new Error("Sprite PNG masters must be non-interlaced 8-bit RGBA");
  }
  if (decoded.width !== expectedSize[0] || decoded.height !== expectedSize[1]) {
    throw new Error(
      `Sprite PNG master must be ${expectedSize[0]}x${expectedSize[1]}; got ${decoded.width}x${decoded.height}`
    );
  }
  const cleaned = cleanTransparentRgb(decoded.data);
  return {
    image: { width: decoded.width, height: decoded.height, rgba: cleaned.rgba },
    transparentRgbPixelsCleaned: cleaned.cleanedPixels
  };
}

export function assertSecureSpriteSvg(svg: string): void {
  assertSecureSpriteSvgDocument(svg);
}

async function decodeSourceMaster(
  frame: ValidatedSpriteSourceFrame,
  expectedSize: readonly [number, number],
  page: Page | undefined
): Promise<{
  readonly image: SpriteRgbaImage;
  readonly record: SpriteRasterizationRecord;
}> {
  const source = frame.definition.source;
  if (source.file.endsWith(".png")) {
    const decoded = decodeSpritePngMaster(frame.bytes, expectedSize);
    return {
      image: decoded.image,
      record: {
        frameId: frame.definition.frameId,
        sourceFile: source.file,
        sourceSha256: source.sha256,
        renderer: "pngjs-rgba8-srgb",
        sourceWidth: decoded.image.width,
        sourceHeight: decoded.image.height,
        transparentRgbPixelsCleaned: decoded.transparentRgbPixelsCleaned
      }
    };
  }
  if (!page) {
    throw new Error(`SVG frame ${frame.definition.frameId} requires a Chromium page`);
  }
  const svg = new TextDecoder("utf-8", { fatal: true }).decode(frame.bytes);
  assertSecureSpriteSvg(svg);
  const rendered = await renderSvgMaster(page, svg, expectedSize);
  return {
    image: rendered.image,
    record: {
      frameId: frame.definition.frameId,
      sourceFile: source.file,
      sourceSha256: source.sha256,
      renderer: "chromium-svg-srgb",
      sourceWidth: rendered.image.width,
      sourceHeight: rendered.image.height,
      transparentRgbPixelsCleaned: rendered.transparentRgbPixelsCleaned
    }
  };
}

async function renderSvgMaster(
  page: Page,
  svg: string,
  expectedSize: readonly [number, number]
): Promise<{
  readonly image: SpriteRgbaImage;
  readonly transparentRgbPixelsCleaned: number;
}> {
  const sourceUrl = `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
  const result = await withTimeout(page.evaluate(
    async ({ sourceUrlValue, expectedWidth, expectedHeight }) => {
      const image = await loadImage(sourceUrlValue);
      if (image.naturalWidth !== expectedWidth || image.naturalHeight !== expectedHeight) {
        throw new Error(
          `Sprite SVG intrinsic size must be ${expectedWidth}x${expectedHeight}; got ${image.naturalWidth}x${image.naturalHeight}`
        );
      }
      const canvas = document.createElement("canvas");
      canvas.width = expectedWidth;
      canvas.height = expectedHeight;
      const context = canvas.getContext("2d", {
        alpha: true,
        colorSpace: "srgb",
        willReadFrequently: true
      });
      if (!context) throw new Error("Canvas 2D sRGB context is unavailable");
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = "high";
      context.clearRect(0, 0, expectedWidth, expectedHeight);
      context.drawImage(image, 0, 0, expectedWidth, expectedHeight);
      const pixels = context.getImageData(0, 0, expectedWidth, expectedHeight);
      return {
        rgbaBase64: bytesToBase64(pixels.data),
        pixelColorSpace: pixels.colorSpace,
        contextColorSpace: context.getContextAttributes().colorSpace
      };

      function loadImage(url: string): Promise<HTMLImageElement> {
        return new Promise((resolve, reject) => {
          const candidate = new Image();
          candidate.onload = () => resolve(candidate);
          candidate.onerror = () => reject(new Error("Sprite SVG failed to load"));
          candidate.src = url;
          setTimeout(() => reject(new Error("Sprite SVG image load timed out")), 3_000);
        });
      }

      function bytesToBase64(bytes: Uint8ClampedArray): string {
        let binary = "";
        const chunkSize = 0x8000;
        for (let offset = 0; offset < bytes.length; offset += chunkSize) {
          binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
        }
        return btoa(binary);
      }
    },
    {
      sourceUrlValue: sourceUrl,
      expectedWidth: expectedSize[0],
      expectedHeight: expectedSize[1]
    }
  ), SVG_RENDER_TIMEOUT_MS, "Sprite SVG rasterization timed out");
  if (result.pixelColorSpace !== "srgb" || result.contextColorSpace !== "srgb") {
    throw new Error("Chromium did not rasterize the sprite SVG in sRGB");
  }
  const cleaned = cleanTransparentRgb(Buffer.from(result.rgbaBase64, "base64"));
  return {
    image: { width: expectedSize[0], height: expectedSize[1], rgba: cleaned.rgba },
    transparentRgbPixelsCleaned: cleaned.cleanedPixels
  };
}

function masterSize(
  assetSet: SpriteAssetSetDefinition,
  sourceScale: number
): readonly [number, number] {
  return [assetSet.logicalSize[0] * sourceScale, assetSet.logicalSize[1] * sourceScale];
}

async function prepareIsolatedSvgPage(page: Page): Promise<void> {
  if (isolatedSvgPages.has(page)) return;
  page.setDefaultTimeout(SVG_RENDER_TIMEOUT_MS);
  await page.route(/^(?:https?|file|ftp|ws|wss):/i, async (route) => {
    await route.abort("blockedbyclient");
  });
  isolatedSvgPages.add(page);
}

async function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  message: string
): Promise<T> {
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_resolve, reject) => {
        timeout = setTimeout(() => reject(new Error(message)), timeoutMs);
      })
    ]);
  } finally {
    if (timeout) clearTimeout(timeout);
  }
}
