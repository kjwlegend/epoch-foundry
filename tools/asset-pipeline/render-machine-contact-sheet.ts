import type { Page } from "@playwright/test";
import type { RenderedMachineAsset } from "./machine-candidate-types";

export async function renderMachineContactSheet(
  page: Page,
  assets: readonly RenderedMachineAsset[]
): Promise<string> {
  return page.evaluate(async (renderedAssets) => {
    const sheet = document.createElement("canvas");
    sheet.width = 1280;
    sheet.height = 760;
    const context = requiredContext(sheet);
    context.fillStyle = "#17241e";
    context.fillRect(0, 0, sheet.width, sheet.height);
    context.font =
      '600 18px "Azeret Mono", ui-monospace, monospace';
    context.fillStyle = "#f3eddd";
    context.fillText(
      "Fluxloom machine candidate / runtime scales",
      36,
      38
    );
    const scales = [0.5, 1, 1.8] as const;
    for (let row = 0; row < renderedAssets.length; row += 1) {
      const asset = renderedAssets[row];
      if (!asset) continue;
      const sprite = await loadImage(
        `data:image/png;base64,${asset.pngBase64}`
      );
      const centerY = 130 + row * 154;
      context.fillStyle = "#a8b5ad";
      context.font =
        '500 13px "Azeret Mono", ui-monospace, monospace';
      context.fillText(asset.id, 36, centerY - 52);
      for (
        let column = 0;
        column < scales.length;
        column += 1
      ) {
        const scale = scales[column] ?? 1;
        const centerX = 360 + column * 300;
        drawGrid(context, centerX, centerY);
        const drawWidth = asset.logicalSize[0] * scale;
        const drawHeight = asset.logicalSize[1] * scale;
        context.drawImage(
          sprite,
          centerX - drawWidth * asset.anchor[0],
          centerY - drawHeight * asset.anchor[1],
          drawWidth,
          drawHeight
        );
        context.fillStyle = "#e7b856";
        context.fillText(
          `${scale}x`,
          centerX - 12,
          centerY + 66
        );
      }
    }
    return sheet
      .toDataURL("image/png")
      .replace(/^data:image\/png;base64,/, "");

    function loadImage(url: string): Promise<HTMLImageElement> {
      return new Promise((resolve, reject) => {
        const candidate = new Image();
        candidate.onload = () => resolve(candidate);
        candidate.onerror = () =>
          reject(new Error("Machine candidate failed to load"));
        candidate.src = url;
      });
    }

    function requiredContext(
      canvas: HTMLCanvasElement
    ): CanvasRenderingContext2D {
      const candidate = canvas.getContext("2d");
      if (!candidate) throw new Error("Canvas 2D is unavailable");
      return candidate;
    }

    function drawGrid(
      target: CanvasRenderingContext2D,
      centerX: number,
      centerY: number
    ): void {
      target.save();
      target.strokeStyle = "rgba(169,182,174,0.2)";
      target.lineWidth = 1;
      for (const offset of [-56, 0, 56]) {
        target.beginPath();
        target.moveTo(centerX - 84, centerY + offset);
        target.lineTo(centerX + 84, centerY + offset);
        target.stroke();
        target.beginPath();
        target.moveTo(centerX + offset, centerY - 70);
        target.lineTo(centerX + offset, centerY + 70);
        target.stroke();
      }
      target.restore();
    }
  }, assets);
}
