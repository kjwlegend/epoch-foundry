import type { Page } from "@playwright/test";
import type {
  UiShellQaAsset,
  UiShellQaBackground,
  UiShellQaCase
} from "./ui-shell-atlas-contact-sheet-model";

export interface UiShellQaBrowserRender {
  readonly pngBase64: string;
  readonly rgbaBase64: string;
  readonly pixelWidth: number;
  readonly pixelHeight: number;
}

export async function renderUiShellQaCase(
  page: Page,
  input: {
    readonly atlasDataUrl: string;
    readonly asset: UiShellQaAsset;
    readonly target: UiShellQaCase;
    readonly background: UiShellQaBackground;
    readonly density: 1 | 2;
    readonly outputScale?: number;
    readonly worldDataUrl?: string;
  }
): Promise<UiShellQaBrowserRender> {
  if (!input.target.valid) {
    throw new Error(`Cannot render rejected target ${input.target.id}`);
  }
  return page.evaluate(async (request) => {
    const image = await loadImage(request.atlasDataUrl);
    const worldImage = request.background === "world"
      ? await loadImage(requiredWorldUrl())
      : null;
    const densityKey = request.density === 1 ? "1x" : "2x";
    const densityFrame = request.asset.densityFrames[densityKey];
    const [sourceX, sourceY, sourceWidth, sourceHeight] =
      densityFrame.sourceRect;
    const scale = request.outputScale ?? 1;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(request.target.width * scale);
    canvas.height = Math.round(request.target.height * scale);
    const context = requiredContext(canvas);
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    context.scale(scale, scale);
    drawBackground(
      context,
      request.background,
      request.target.width,
      request.target.height
    );
    drawAsset(context);
    context.setTransform(1, 0, 0, 1, 0, 0);
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
    return {
      pngBase64: canvas.toDataURL("image/png").split(",")[1] ?? "",
      rgbaBase64: bytesToBase64(pixels.data),
      pixelWidth: canvas.width,
      pixelHeight: canvas.height
    };

    function drawAsset(targetContext: CanvasRenderingContext2D): void {
      if (request.asset.kind === "frame") {
        const slice = request.asset.policy.slice;
        const mode = request.asset.policy.centerMode;
        if (!slice || !mode) throw new Error("Frame policy is incomplete");
        drawNineSlice(targetContext, slice, mode);
        return;
      }
      const policy = request.asset.policy.scalingPolicy;
      if (policy === "tile") {
        drawPatch(
          targetContext,
          sourceX,
          sourceY,
          sourceWidth,
          sourceHeight,
          0,
          0,
          request.target.width,
          request.target.height,
          true,
          true
        );
        return;
      }
      targetContext.drawImage(
        image,
        sourceX,
        sourceY,
        sourceWidth,
        sourceHeight,
        0,
        0,
        request.target.width,
        request.target.height
      );
    }

    function drawNineSlice(
      targetContext: CanvasRenderingContext2D,
      slice: { top: number; right: number; bottom: number; left: number },
      mode: "tile" | "tile-x-stretch-y" | "stretch"
    ): void {
      const sourceLogicalWidth = sourceWidth / request.density;
      const sourceLogicalHeight = sourceHeight / request.density;
      const columns = [
        { source: 0, size: slice.left, target: 0, targetSize: slice.left },
        {
          source: slice.left,
          size: sourceLogicalWidth - slice.left - slice.right,
          target: slice.left,
          targetSize: request.target.width - slice.left - slice.right
        },
        {
          source: sourceLogicalWidth - slice.right,
          size: slice.right,
          target: request.target.width - slice.right,
          targetSize: slice.right
        }
      ];
      const rows = [
        { source: 0, size: slice.top, target: 0, targetSize: slice.top },
        {
          source: slice.top,
          size: sourceLogicalHeight - slice.top - slice.bottom,
          target: slice.top,
          targetSize: request.target.height - slice.top - slice.bottom
        },
        {
          source: sourceLogicalHeight - slice.bottom,
          size: slice.bottom,
          target: request.target.height - slice.bottom,
          targetSize: slice.bottom
        }
      ];
      for (let row = 0; row < 3; row += 1) {
        for (let column = 0; column < 3; column += 1) {
          const x = columns[column];
          const y = rows[row];
          if (!x || !y || x.targetSize <= 0 || y.targetSize <= 0) continue;
          drawPatch(
            targetContext,
            sourceX + x.source * request.density,
            sourceY + y.source * request.density,
            x.size * request.density,
            y.size * request.density,
            x.target,
            y.target,
            x.targetSize,
            y.targetSize,
            column === 1 && mode !== "stretch",
            row === 1 && mode === "tile"
          );
        }
      }
    }

    function drawPatch(
      targetContext: CanvasRenderingContext2D,
      sx: number,
      sy: number,
      sw: number,
      sh: number,
      dx: number,
      dy: number,
      dw: number,
      dh: number,
      repeatX: boolean,
      repeatY: boolean
    ): void {
      const naturalWidth = sw / request.density;
      const naturalHeight = sh / request.density;
      const drawWidth = repeatX ? naturalWidth : dw;
      const drawHeight = repeatY ? naturalHeight : dh;
      targetContext.save();
      targetContext.beginPath();
      targetContext.rect(dx, dy, dw, dh);
      targetContext.clip();
      for (let y = dy; y < dy + dh; y += repeatY ? naturalHeight : dh + 1) {
        for (let x = dx; x < dx + dw; x += repeatX ? naturalWidth : dw + 1) {
          targetContext.drawImage(
            image,
            sx,
            sy,
            sw,
            sh,
            x,
            y,
            drawWidth,
            drawHeight
          );
        }
      }
      targetContext.restore();
    }

    function drawBackground(
      targetContext: CanvasRenderingContext2D,
      background: string,
      width: number,
      height: number
    ): void {
      if (background === "transparent") return;
      if (background === "deep" || background === "light") {
        targetContext.fillStyle = background === "deep" ? "#101814" : "#e7dfc9";
        targetContext.fillRect(0, 0, width, height);
        return;
      }
      if (background === "world") {
        if (!worldImage) throw new Error("World background image is unavailable");
        const sourceRatio = worldImage.naturalWidth / worldImage.naturalHeight;
        const targetRatio = width / height;
        const sourceWidth = targetRatio > sourceRatio
          ? worldImage.naturalWidth
          : worldImage.naturalHeight * targetRatio;
        const sourceHeight = targetRatio > sourceRatio
          ? worldImage.naturalWidth / targetRatio
          : worldImage.naturalHeight;
        targetContext.drawImage(
          worldImage,
          (worldImage.naturalWidth - sourceWidth) / 2,
          (worldImage.naturalHeight - sourceHeight) / 2,
          sourceWidth,
          sourceHeight,
          0,
          0,
          width,
          height
        );
        return;
      }
      for (let y = 0; y < height; y += 16) {
        for (let x = 0; x < width; x += 16) {
          targetContext.fillStyle = ((x / 16 + y / 16) & 1) === 0
            ? "#17221d"
            : "#d7cfb9";
          targetContext.fillRect(x, y, 16, 16);
        }
      }
    }

    function requiredContext(target: HTMLCanvasElement): CanvasRenderingContext2D {
      const result = target.getContext("2d", {
        alpha: true,
        colorSpace: "srgb",
        willReadFrequently: true
      });
      if (!result) throw new Error("Canvas 2D context is unavailable");
      return result;
    }

    function loadImage(url: string): Promise<HTMLImageElement> {
      return new Promise((resolve, reject) => {
        const candidate = new Image();
        candidate.onload = () => resolve(candidate);
        candidate.onerror = () => reject(new Error("Atlas image failed to load"));
        candidate.src = url;
      });
    }

    function requiredWorldUrl(): string {
      if (!request.worldDataUrl) {
        throw new Error("World background URL is required");
      }
      return request.worldDataUrl;
    }

    function bytesToBase64(bytes: Uint8ClampedArray): string {
      let binary = "";
      const chunkSize = 0x8000;
      for (let offset = 0; offset < bytes.length; offset += chunkSize) {
        binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
      }
      return btoa(binary);
    }
  }, input);
}
