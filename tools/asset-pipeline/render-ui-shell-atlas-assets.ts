import type { Page } from "@playwright/test";
import { cleanTransparentRgb } from "./ui-shell-atlas-png";
import { compareUiShellAssetIds } from "./ui-shell-atlas-order";
import type {
  UiShellDensity,
  UiShellRaster,
  ValidatedUiShellSourceAsset
} from "./ui-shell-atlas-types";

export async function renderUiShellAtlasRasters(
  page: Page,
  assets: readonly ValidatedUiShellSourceAsset[]
): Promise<readonly UiShellRaster[]> {
  const rasters: UiShellRaster[] = [];
  for (const asset of assets) {
    for (const density of [1, 2] as const) {
      rasters.push(await renderRaster(page, asset, density));
    }
  }
  return rasters.sort(
    (left, right) =>
      left.density - right.density ||
      compareUiShellAssetIds(left.assetId, right.assetId)
  );
}

async function renderRaster(
  page: Page,
  asset: ValidatedUiShellSourceAsset,
  density: UiShellDensity
): Promise<UiShellRaster> {
  const sourceUrl = `data:image/svg+xml;base64,${asset.bytes.toString("base64")}`;
  const sourceWidth = asset.source.sourceWidth;
  const sourceHeight = asset.source.sourceHeight;
  const width = asset.definition.logicalWidth * density;
  const height = asset.definition.logicalHeight * density;
  const result = await page.evaluate(
    async ({ sourceUrlValue, sourceWidthValue, sourceHeightValue, widthValue, heightValue }) => {
      const image = await loadImage(sourceUrlValue);
      if (
        image.naturalWidth !== sourceWidthValue ||
        image.naturalHeight !== sourceHeightValue
      ) {
        throw new Error("Chromium SVG intrinsic dimensions differ from the export spec");
      }
      const sourceCanvas = document.createElement("canvas");
      sourceCanvas.width = sourceWidthValue;
      sourceCanvas.height = sourceHeightValue;
      const sourceContext = requiredContext(sourceCanvas);
      sourceContext.imageSmoothingEnabled = true;
      sourceContext.imageSmoothingQuality = "high";
      sourceContext.drawImage(image, 0, 0, sourceWidthValue, sourceHeightValue);

      const target = document.createElement("canvas");
      target.width = widthValue;
      target.height = heightValue;
      const targetContext = requiredContext(target);
      targetContext.imageSmoothingEnabled = true;
      targetContext.imageSmoothingQuality = "high";
      targetContext.drawImage(
        sourceCanvas,
        0,
        0,
        sourceWidthValue,
        sourceHeightValue,
        0,
        0,
        widthValue,
        heightValue
      );
      const pixels = targetContext.getImageData(0, 0, widthValue, heightValue);
      return {
        rgbaBase64: bytesToBase64(pixels.data),
        colorSpace: pixels.colorSpace,
        sourceColorSpace: sourceContext.getContextAttributes().colorSpace,
        targetColorSpace: targetContext.getContextAttributes().colorSpace
      };

      function requiredContext(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
        const context = canvas.getContext("2d", {
          alpha: true,
          colorSpace: "srgb",
          willReadFrequently: true
        });
        if (!context) throw new Error("Canvas 2D sRGB context is unavailable");
        return context;
      }

      function loadImage(url: string): Promise<HTMLImageElement> {
        return new Promise((resolve, reject) => {
          const candidate = new Image();
          candidate.onload = () => resolve(candidate);
          candidate.onerror = () => reject(new Error("UI shell SVG failed to load"));
          candidate.src = url;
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
      sourceWidthValue: sourceWidth,
      sourceHeightValue: sourceHeight,
      widthValue: width,
      heightValue: height
    }
  );
  if (
    result.colorSpace !== "srgb" ||
    result.sourceColorSpace !== "srgb" ||
    result.targetColorSpace !== "srgb"
  ) {
    throw new Error(`Chromium did not rasterize ${asset.definition.assetId} in sRGB`);
  }
  const cleaned = cleanTransparentRgb(Buffer.from(result.rgbaBase64, "base64"));
  return {
    assetId: asset.definition.assetId,
    density,
    width,
    height,
    rgba: cleaned.rgba,
    alphaZeroPixelsCleaned: cleaned.cleanedPixels
  };
}
