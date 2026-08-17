import type { Page } from "@playwright/test";
import type {
  RenderedMachineAsset,
  RenderedMachineAtlas
} from "./machine-candidate-types";

const ATLAS_SIZE = 512;
const FRAME_PADDING = 4;
const TRANSPARENT_GUARD_PIXELS = 4;

export async function renderMachineAtlas(
  page: Page,
  assets: readonly RenderedMachineAsset[]
): Promise<RenderedMachineAtlas> {
  return page.evaluate(
    async ({
      values,
      atlasSize,
      padding,
      transparentGuardPixels
    }) => {
      const canvas = document.createElement("canvas");
      canvas.width = atlasSize;
      canvas.height = atlasSize;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Canvas 2D is unavailable");
      context.imageSmoothingEnabled = false;

      const frames: Array<{
        id: string;
        x: number;
        y: number;
        width: number;
        height: number;
      }> = [];
      let x = padding;
      let y = padding;
      let rowHeight = 0;
      for (const asset of values) {
        const [width, height] = asset.outputPixels;
        if (x + width + padding > atlasSize) {
          x = padding;
          y += rowHeight + padding;
          rowHeight = 0;
        }
        if (y + height + padding > atlasSize) {
          throw new Error("Machine candidate atlas overflow");
        }
        const image = await loadImage(
          `data:image/png;base64,${asset.pngBase64}`
        );
        context.drawImage(image, x, y);
        frames.push({
          id: asset.id,
          x,
          y,
          width,
          height
        });
        x += width + padding;
        rowHeight = Math.max(rowHeight, height);
      }
      return {
        outputPixels: [atlasSize, atlasSize] as const,
        padding,
        edgeSafety: {
          strategy:
            "untrimmed-transparent-guard" as const,
          transparentGuardPixels,
          extrusionPixels: 0 as const,
          mipmaps: false as const
        },
        frames,
        pngBase64: canvas
          .toDataURL("image/png")
          .replace(/^data:image\/png;base64,/, "")
      };

      function loadImage(url: string): Promise<HTMLImageElement> {
        return new Promise((resolve, reject) => {
          const candidate = new Image();
          candidate.onload = () => resolve(candidate);
          candidate.onerror = () =>
            reject(new Error("Machine atlas frame failed to load"));
          candidate.src = url;
        });
      }
    },
    {
      values: assets,
      atlasSize: ATLAS_SIZE,
      padding: FRAME_PADDING,
      transparentGuardPixels: TRANSPARENT_GUARD_PIXELS
    }
  );
}
