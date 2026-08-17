import type { Page } from "@playwright/test";
import type { MachineExportSpec } from "./machine-candidate-types";

export async function prepareKeyedMachineSource(
  page: Page,
  sourceDataUrl: string,
  exportSpec: MachineExportSpec
): Promise<string> {
  return page.evaluate(
    async ({ sourceUrl, specValue }) => {
      const image = await loadImage(sourceUrl);
      const canvas = document.createElement("canvas");
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const context = requiredContext(canvas);
      context.drawImage(image, 0, 0);
      const pixels = context.getImageData(
        0,
        0,
        canvas.width,
        canvas.height
      );
      removeMagentaKey(pixels.data);
      const quadrantWidth = Math.floor(
        canvas.width / specValue.sourceGrid.columns
      );
      const quadrantHeight = Math.floor(
        canvas.height / specValue.sourceGrid.rows
      );
      for (const asset of specValue.assets) {
        if (!asset.retainLargestComponent) continue;
        const column =
          asset.quadrant % specValue.sourceGrid.columns;
        const row = Math.floor(
          asset.quadrant / specValue.sourceGrid.columns
        );
        retainLargestOpaqueComponent(
          pixels,
          canvas.width,
          {
            x: column * quadrantWidth,
            y: row * quadrantHeight,
            width: quadrantWidth,
            height: quadrantHeight
          }
        );
      }
      context.putImageData(pixels, 0, 0);
      return canvas.toDataURL("image/png");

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
        target: HTMLCanvasElement
      ): CanvasRenderingContext2D {
        const candidate = target.getContext("2d");
        if (!candidate) {
          throw new Error("Canvas 2D is unavailable");
        }
        return candidate;
      }

      function removeMagentaKey(data: Uint8ClampedArray): void {
        for (let index = 0; index < data.length; index += 4) {
          const red = data[index] ?? 0;
          const green = data[index + 1] ?? 0;
          const blue = data[index + 2] ?? 0;
          const originalAlpha = data[index + 3] ?? 0;
          const keyStrength = Math.min(red, blue) - green;
          const magenta =
            red > 72 &&
            blue > 72 &&
            keyStrength > 10 &&
            Math.abs(red - blue) < 128;
          if (!magenta) continue;
          const reconstructionAlpha = Math.max(
            0,
            Math.min(1, 1 - keyStrength / 255)
          );
          const visibleAlpha = Math.max(
            0,
            Math.min(1, (118 - keyStrength) / 108)
          );
          if (
            reconstructionAlpha <= 0.02 ||
            visibleAlpha <= 0.02
          ) {
            data[index] = 0;
            data[index + 1] = 0;
            data[index + 2] = 0;
            data[index + 3] = 0;
            continue;
          }
          const backgroundContribution =
            255 * (1 - reconstructionAlpha);
          data[index] = unmixChannel(
            red,
            backgroundContribution,
            reconstructionAlpha
          );
          data[index + 1] = unmixChannel(
            green,
            0,
            reconstructionAlpha
          );
          data[index + 2] = unmixChannel(
            blue,
            backgroundContribution,
            reconstructionAlpha
          );
          data[index + 3] = Math.round(
            originalAlpha * visibleAlpha
          );
        }
      }

      function unmixChannel(
        observed: number,
        background: number,
        foregroundAlpha: number
      ): number {
        return Math.max(
          0,
          Math.min(
            255,
            Math.round(
              (observed - background) / foregroundAlpha
            )
          )
        );
      }

      function retainLargestOpaqueComponent(
        imageData: ImageData,
        imageWidth: number,
        quadrant: {
          readonly x: number;
          readonly y: number;
          readonly width: number;
          readonly height: number;
        }
      ): void {
        const visited = new Uint8Array(
          quadrant.width * quadrant.height
        );
        const components: number[][] = [];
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
            const firstLocal =
              (y - quadrant.y) * quadrant.width +
              (x - quadrant.x);
            const alpha =
              imageData.data[(y * imageWidth + x) * 4 + 3] ?? 0;
            if (visited[firstLocal] || alpha < 24) continue;
            const component: number[] = [];
            const stack = [y * imageWidth + x];
            visited[firstLocal] = 1;
            while (stack.length > 0) {
              const pixel = stack.pop();
              if (pixel === undefined) break;
              component.push(pixel);
              const pixelX = pixel % imageWidth;
              const pixelY = Math.floor(pixel / imageWidth);
              for (const [nextX, nextY] of [
                [pixelX - 1, pixelY],
                [pixelX + 1, pixelY],
                [pixelX, pixelY - 1],
                [pixelX, pixelY + 1]
              ] as const) {
                if (
                  nextX < quadrant.x ||
                  nextX >= quadrant.x + quadrant.width ||
                  nextY < quadrant.y ||
                  nextY >= quadrant.y + quadrant.height
                ) {
                  continue;
                }
                const nextLocal =
                  (nextY - quadrant.y) * quadrant.width +
                  (nextX - quadrant.x);
                const nextAlpha =
                  imageData.data[
                    (nextY * imageWidth + nextX) * 4 + 3
                  ] ?? 0;
                if (visited[nextLocal] || nextAlpha < 24) {
                  continue;
                }
                visited[nextLocal] = 1;
                stack.push(nextY * imageWidth + nextX);
              }
            }
            components.push(component);
          }
        }
        const retained = components.sort(
          (first, second) => second.length - first.length
        )[0];
        if (!retained) {
          throw new Error("No connected machine component found");
        }
        for (const component of components) {
          if (component === retained) continue;
          for (const pixel of component) {
            imageData.data[pixel * 4 + 3] = 0;
          }
        }
      }
    },
    { sourceUrl: sourceDataUrl, specValue: exportSpec }
  );
}
