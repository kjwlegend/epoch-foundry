import type { Page } from "@playwright/test";
import type { RenderedMachineAsset } from "./machine-candidate-types";

export async function renderMachineEdgeSheet(
  page: Page,
  assets: readonly RenderedMachineAsset[]
): Promise<string> {
  return page.evaluate(async (renderedAssets) => {
    const sheet = document.createElement("canvas");
    sheet.width = 1280;
    sheet.height = 600;
    const context = requiredContext(sheet);
    context.fillStyle = "#27302d";
    context.fillRect(0, 0, sheet.width, sheet.height);
    context.font =
      '600 18px "Azeret Mono", ui-monospace, monospace';
    context.fillStyle = "#f3eddd";
    context.fillText(
      "Fluxloom machine candidate / alpha edge check",
      36,
      36
    );
    const backgrounds = [
      { label: "checker", color: null },
      { label: "light", color: "#f2ead8" },
      { label: "dark", color: "#090d0c" }
    ] as const;
    for (let row = 0; row < renderedAssets.length; row += 1) {
      const asset = renderedAssets[row];
      if (!asset) continue;
      const sprite = await loadImage(
        `data:image/png;base64,${asset.pngBase64}`
      );
      const top = 70 + row * 126;
      context.fillStyle = "#d8ded9";
      context.font =
        '500 12px "Azeret Mono", ui-monospace, monospace';
      context.fillText(asset.id, 36, top + 18);
      for (
        let column = 0;
        column < backgrounds.length;
        column += 1
      ) {
        const background = backgrounds[column];
        if (!background) continue;
        const left = 320 + column * 300;
        if (background.color) {
          context.fillStyle = background.color;
          context.fillRect(left, top, 250, 104);
        } else {
          drawChecker(context, left, top, 250, 104);
        }
        const maxWidth = 118;
        const maxHeight = 92;
        const scale = Math.min(
          maxWidth / asset.logicalSize[0],
          maxHeight / asset.logicalSize[1],
          1
        );
        const width = asset.logicalSize[0] * scale;
        const height = asset.logicalSize[1] * scale;
        context.drawImage(
          sprite,
          left + (250 - width) / 2,
          top + (104 - height) / 2,
          width,
          height
        );
        context.fillStyle =
          background.color === "#090d0c"
            ? "#f3eddd"
            : "#27302d";
        context.fillText(background.label, left + 8, top + 18);
      }
    }
    return sheet
      .toDataURL("image/png")
      .replace(/^data:image\/png;base64,/, "");

    function requiredContext(
      canvas: HTMLCanvasElement
    ): CanvasRenderingContext2D {
      const candidate = canvas.getContext("2d");
      if (!candidate) throw new Error("Canvas 2D is unavailable");
      return candidate;
    }

    function loadImage(url: string): Promise<HTMLImageElement> {
      return new Promise((resolve, reject) => {
        const candidate = new Image();
        candidate.onload = () => resolve(candidate);
        candidate.onerror = () =>
          reject(new Error("Machine candidate failed to load"));
        candidate.src = url;
      });
    }

    function drawChecker(
      target: CanvasRenderingContext2D,
      x: number,
      y: number,
      width: number,
      height: number
    ): void {
      const size = 12;
      for (let row = 0; row < Math.ceil(height / size); row += 1) {
        for (
          let column = 0;
          column < Math.ceil(width / size);
          column += 1
        ) {
          target.fillStyle =
            (row + column) % 2 === 0 ? "#d4d4d4" : "#888888";
          target.fillRect(
            x + column * size,
            y + row * size,
            size,
            size
          );
        }
      }
    }
  }, assets);
}
