import type { Page } from "@playwright/test";

export interface RasterInspection {
  readonly width: number;
  readonly height: number;
  readonly rgbaSha256: string;
  readonly uniqueColorCountCapped: number;
  readonly uniqueColorCountCapReached: boolean;
  readonly opaquePixelCount: number;
  readonly alphaMinimum: number;
  readonly alphaMaximum: number;
  readonly lumaMinimum: number;
  readonly lumaMaximum: number;
  readonly lumaStandardDeviation: number;
  readonly informative: boolean;
}

export interface RasterDifferenceBounds {
  readonly minX: number;
  readonly minY: number;
  readonly maxX: number;
  readonly maxY: number;
}

export interface RasterComparison {
  readonly dimensionsMatch: boolean;
  readonly exactRgbaMatch: boolean;
  readonly mismatchPixelCount: number;
  readonly mismatchRatio: number;
  readonly maximumChannelDelta: number;
  readonly meanAbsoluteChannelDelta: number;
  readonly differenceBounds: RasterDifferenceBounds | null;
  readonly left: RasterInspection;
  readonly right: RasterInspection;
  readonly diffPngBase64: string | null;
}

const PNG_DATA_URL_PREFIX = "data:image/png;base64,";

/**
 * Decodes both production screenshots in Chromium and compares their RGBA
 * buffers. This deliberately has no fuzzy threshold: a single differing
 * channel fails the raster seam oracle. The generated magenta diff is only a
 * diagnostic and never participates in the verdict.
 */
export async function comparePngRasters(
  analysisPage: Page,
  left: Buffer,
  right: Buffer
): Promise<RasterComparison> {
  return analysisPage.evaluate(
    async ({ leftUrl, rightUrl }) => {
      const loadImage = (source: string) =>
        new Promise<HTMLImageElement>((resolve, reject) => {
          const image = new Image();
          image.addEventListener("load", () => resolve(image), {
            once: true
          });
          image.addEventListener(
            "error",
            () => reject(new Error("Raster oracle could not decode PNG")),
            { once: true }
          );
          image.src = source;
        });
      const imageData = (
        image: HTMLImageElement
      ): ImageData => {
        const canvas = document.createElement("canvas");
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        const context = canvas.getContext("2d", {
          willReadFrequently: true
        });
        if (!context) {
          throw new Error("Raster oracle has no 2D context");
        }
        context.drawImage(image, 0, 0);
        return context.getImageData(
          0,
          0,
          canvas.width,
          canvas.height
        );
      };
      const digest = async (
        bytes: Uint8ClampedArray
      ): Promise<string> => {
        const copy = new Uint8Array(bytes.length);
        copy.set(bytes);
        const hash = await crypto.subtle.digest("SHA-256", copy);
        return [...new Uint8Array(hash)]
          .map((value) => value.toString(16).padStart(2, "0"))
          .join("");
      };
      const inspect = async (
        data: ImageData
      ): Promise<{
        width: number;
        height: number;
        rgbaSha256: string;
        uniqueColorCountCapped: number;
        uniqueColorCountCapReached: boolean;
        opaquePixelCount: number;
        alphaMinimum: number;
        alphaMaximum: number;
        lumaMinimum: number;
        lumaMaximum: number;
        lumaStandardDeviation: number;
        informative: boolean;
      }> => {
        const uniqueColorCap = 512;
        const colors = new Set<number>();
        let capReached = false;
        let opaquePixelCount = 0;
        let alphaMinimum = 255;
        let alphaMaximum = 0;
        let lumaMinimum = Number.POSITIVE_INFINITY;
        let lumaMaximum = Number.NEGATIVE_INFINITY;
        let lumaSum = 0;
        let lumaSquareSum = 0;
        const pixelCount = data.width * data.height;
        for (let offset = 0; offset < data.data.length; offset += 4) {
          const red = data.data[offset] ?? 0;
          const green = data.data[offset + 1] ?? 0;
          const blue = data.data[offset + 2] ?? 0;
          const alpha = data.data[offset + 3] ?? 0;
          if (colors.size < uniqueColorCap) {
            colors.add(
              (((red << 24) >>> 0) |
                (green << 16) |
                (blue << 8) |
                alpha) >>>
                0
            );
          } else {
            capReached = true;
          }
          if (alpha === 255) opaquePixelCount += 1;
          alphaMinimum = Math.min(alphaMinimum, alpha);
          alphaMaximum = Math.max(alphaMaximum, alpha);
          const luma =
            red * 0.2126 + green * 0.7152 + blue * 0.0722;
          lumaMinimum = Math.min(lumaMinimum, luma);
          lumaMaximum = Math.max(lumaMaximum, luma);
          lumaSum += luma;
          lumaSquareSum += luma * luma;
        }
        const mean = pixelCount > 0 ? lumaSum / pixelCount : 0;
        const variance =
          pixelCount > 0
            ? Math.max(
                0,
                lumaSquareSum / pixelCount - mean * mean
              )
            : 0;
        const lumaStandardDeviation = Math.sqrt(variance);
        const informative =
          pixelCount > 0 &&
          opaquePixelCount === pixelCount &&
          colors.size >= 4 &&
          lumaMaximum - lumaMinimum >= 2;
        return {
          width: data.width,
          height: data.height,
          rgbaSha256: await digest(data.data),
          uniqueColorCountCapped: colors.size,
          uniqueColorCountCapReached: capReached,
          opaquePixelCount,
          alphaMinimum,
          alphaMaximum,
          lumaMinimum: Math.round(lumaMinimum * 1_000) / 1_000,
          lumaMaximum: Math.round(lumaMaximum * 1_000) / 1_000,
          lumaStandardDeviation:
            Math.round(lumaStandardDeviation * 1_000) / 1_000,
          informative
        };
      };

      const [leftImage, rightImage] = await Promise.all([
        loadImage(leftUrl),
        loadImage(rightUrl)
      ]);
      const leftData = imageData(leftImage);
      const rightData = imageData(rightImage);
      const [leftInspection, rightInspection] = await Promise.all([
        inspect(leftData),
        inspect(rightData)
      ]);
      const dimensionsMatch =
        leftData.width === rightData.width &&
        leftData.height === rightData.height;
      let mismatchPixelCount = 0;
      let maximumChannelDelta = 0;
      let absoluteChannelDelta = 0;
      let minX = Number.POSITIVE_INFINITY;
      let minY = Number.POSITIVE_INFINITY;
      let maxX = Number.NEGATIVE_INFINITY;
      let maxY = Number.NEGATIVE_INFINITY;
      let diffPngBase64: string | null = null;

      if (dimensionsMatch) {
        const diff = new Uint8ClampedArray(leftData.data.length);
        for (
          let offset = 0;
          offset < leftData.data.length;
          offset += 4
        ) {
          let pixelDelta = 0;
          for (let channel = 0; channel < 4; channel += 1) {
            const delta = Math.abs(
              (leftData.data[offset + channel] ?? 0) -
                (rightData.data[offset + channel] ?? 0)
            );
            pixelDelta = Math.max(pixelDelta, delta);
            maximumChannelDelta = Math.max(
              maximumChannelDelta,
              delta
            );
            absoluteChannelDelta += delta;
          }
          if (pixelDelta === 0) continue;
          mismatchPixelCount += 1;
          const pixelIndex = offset / 4;
          const x = pixelIndex % leftData.width;
          const y = Math.floor(pixelIndex / leftData.width);
          minX = Math.min(minX, x);
          minY = Math.min(minY, y);
          maxX = Math.max(maxX, x);
          maxY = Math.max(maxY, y);
          diff[offset] = 255;
          diff[offset + 1] = Math.min(255, pixelDelta * 4);
          diff[offset + 2] = 255;
          diff[offset + 3] = 255;
        }
        if (mismatchPixelCount > 0) {
          const canvas = document.createElement("canvas");
          canvas.width = leftData.width;
          canvas.height = leftData.height;
          const context = canvas.getContext("2d");
          if (!context) {
            throw new Error("Raster oracle has no diff context");
          }
          context.putImageData(
            new ImageData(diff, leftData.width, leftData.height),
            0,
            0
          );
          diffPngBase64 = canvas
            .toDataURL("image/png")
            .slice("data:image/png;base64,".length);
        }
      } else {
        mismatchPixelCount = Math.max(
          leftData.width * leftData.height,
          rightData.width * rightData.height
        );
      }

      const comparedPixels = Math.max(
        leftData.width * leftData.height,
        rightData.width * rightData.height
      );
      return {
        dimensionsMatch,
        exactRgbaMatch:
          dimensionsMatch && mismatchPixelCount === 0,
        mismatchPixelCount,
        mismatchRatio:
          comparedPixels > 0
            ? mismatchPixelCount / comparedPixels
            : 1,
        maximumChannelDelta,
        meanAbsoluteChannelDelta:
          dimensionsMatch && leftData.data.length > 0
            ? absoluteChannelDelta / leftData.data.length
            : Number.POSITIVE_INFINITY,
        differenceBounds:
          mismatchPixelCount > 0 && dimensionsMatch
            ? { minX, minY, maxX, maxY }
            : null,
        left: leftInspection,
        right: rightInspection,
        diffPngBase64
      };
    },
    {
      leftUrl: `${PNG_DATA_URL_PREFIX}${left.toString("base64")}`,
      rightUrl: `${PNG_DATA_URL_PREFIX}${right.toString("base64")}`
    }
  );
}
