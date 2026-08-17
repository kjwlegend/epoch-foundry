import type { Page } from "@playwright/test";
import type {
  MachineExportSpec,
  RenderedMachineAsset
} from "./machine-candidate-types";
import {
  prepareKeyedMachineSource
} from "./prepare-keyed-machine-source";

export async function renderMachineAssets(
  page: Page,
  sourceDataUrl: string,
  exportSpec: MachineExportSpec
): Promise<readonly RenderedMachineAsset[]> {
  const keyedSourceUrl = await prepareKeyedMachineSource(
    page,
    sourceDataUrl,
    exportSpec
  );
  return page.evaluate(
    async ({ sourceUrl, specValue }) => {
      const image = await loadImage(sourceUrl);
      const quadrantWidth = Math.floor(
        image.naturalWidth / specValue.sourceGrid.columns
      );
      const quadrantHeight = Math.floor(
        image.naturalHeight / specValue.sourceGrid.rows
      );
      const keyed = document.createElement("canvas");
      keyed.width = image.naturalWidth;
      keyed.height = image.naturalHeight;
      const keyedContext = requiredContext(keyed);
      keyedContext.drawImage(image, 0, 0);
      const pixels = keyedContext.getImageData(
        0,
        0,
        keyed.width,
        keyed.height
      );

      return specValue.assets.map((asset) => {
        const column =
          asset.quadrant % specValue.sourceGrid.columns;
        const row = Math.floor(
          asset.quadrant / specValue.sourceGrid.columns
        );
        const sourceBounds = findOpaqueBounds(
          pixels,
          keyed.width,
          {
            x: column * quadrantWidth,
            y: row * quadrantHeight,
            width: quadrantWidth,
            height: quadrantHeight
          }
        );
        const output = document.createElement("canvas");
        const [outputWidth, outputHeight] = asset.outputPixels;
        const [contentWidth, contentHeight] = asset.contentPixels;
        output.width = outputWidth;
        output.height = outputHeight;
        const context = requiredContext(output);
        context.imageSmoothingEnabled = true;
        context.imageSmoothingQuality = "high";
        const scale = Math.min(
          contentWidth / sourceBounds.width,
          contentHeight / sourceBounds.height
        );
        const drawWidth = sourceBounds.width * scale;
        const drawHeight = sourceBounds.height * scale;
        const drawX = (output.width - drawWidth) / 2;
        const anchorY = output.height * asset.anchor[1];
        const drawY =
          anchorY - drawHeight * asset.anchor[1];
        context.drawImage(
          keyed,
          sourceBounds.x,
          sourceBounds.y,
          sourceBounds.width,
          sourceBounds.height,
          drawX,
          drawY,
          drawWidth,
          drawHeight
        );
        return {
          id: asset.id,
          logicalSize: asset.logicalSize,
          outputPixels: asset.outputPixels,
          anchor: asset.anchor,
          sourceBounds,
          pngBase64: output
            .toDataURL("image/png")
            .replace(/^data:image\/png;base64,/, "")
        };
      });

      function loadImage(url: string): Promise<HTMLImageElement> {
        return new Promise((resolve, reject) => {
          const candidate = new Image();
          candidate.onload = () => resolve(candidate);
          candidate.onerror = () =>
            reject(new Error("Machine source image failed to load"));
          candidate.src = url;
        });
      }

      function requiredContext(
        canvas: HTMLCanvasElement
      ): CanvasRenderingContext2D {
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Canvas 2D is unavailable");
        return context;
      }

      function findOpaqueBounds(
        imageData: ImageData,
        imageWidth: number,
        quadrant: {
          readonly x: number;
          readonly y: number;
          readonly width: number;
          readonly height: number;
        }
      ) {
        let minX = quadrant.x + quadrant.width;
        let minY = quadrant.y + quadrant.height;
        let maxX = quadrant.x;
        let maxY = quadrant.y;
        for (
          let y = quadrant.y;
          y < quadrant.y + quadrant.height;
          y += 1
        ) {
          for (
            let x = quadrant.x;
            x < quadrant.x + quadrant.width;
            x += 1
          ) {
            const alpha =
              imageData.data[(y * imageWidth + x) * 4 + 3] ?? 0;
            if (alpha < 24) continue;
            minX = Math.min(minX, x);
            minY = Math.min(minY, y);
            maxX = Math.max(maxX, x);
            maxY = Math.max(maxY, y);
          }
        }
        if (maxX <= minX || maxY <= minY) {
          throw new Error("No keyed foreground found in quadrant");
        }
        return {
          x: minX,
          y: minY,
          width: maxX - minX + 1,
          height: maxY - minY + 1
        };
      }

    },
    { sourceUrl: keyedSourceUrl, specValue: exportSpec }
  );
}
