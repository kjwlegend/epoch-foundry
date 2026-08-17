import type { Page } from "@playwright/test";

export const OFFICIAL_VIEWPORT = { width: 1440, height: 900 } as const;

export async function findOfficialMainCanvasIndex(page: Page): Promise<number> {
  return page.locator("canvas").evaluateAll((canvases, viewport) => {
    const matches: number[] = [];
    for (let index = 0; index < canvases.length; index += 1) {
      const canvas = canvases[index];
      if (!(canvas instanceof HTMLCanvasElement)) continue;
      const rect = canvas.getBoundingClientRect();
      if (
        canvas.width === viewport.width && canvas.height === viewport.height &&
        rect.width === viewport.width && rect.height === viewport.height
      ) matches.push(index);
    }
    if (matches.length !== 1 || matches[0] === undefined) {
      throw new Error(`Expected one viewport canvas, found ${matches.length}`);
    }
    return matches[0];
  }, OFFICIAL_VIEWPORT);
}

export async function inspectOfficialCanvases(page: Page): Promise<unknown[]> {
  return page.locator("canvas").evaluateAll((canvases) => {
    const inventory = [];
    for (let index = 0; index < canvases.length; index += 1) {
      const canvas = canvases[index];
      if (!(canvas instanceof HTMLCanvasElement)) continue;
      const rect = canvas.getBoundingClientRect();
      const style = getComputedStyle(canvas);
      inventory.push({
        index,
        backingWidth: canvas.width,
        backingHeight: canvas.height,
        rect: {
          x: rect.x,
          y: rect.y,
          width: rect.width,
          height: rect.height
        },
        visible:
          rect.width > 0 && rect.height > 0 && style.display !== "none" &&
          style.visibility !== "hidden" && Number(style.opacity) > 0
      });
    }
    return inventory;
  });
}

export async function exportOfficialCanvas(
  page: Page,
  index: number
): Promise<Buffer> {
  const base64 = await page.locator("canvas").nth(index).evaluate((element) => {
    if (!(element instanceof HTMLCanvasElement)) {
      throw new Error("Selected public canvas is not an HTMLCanvasElement");
    }
    return element.toDataURL("image/png").split(",")[1] ?? "";
  });
  if (!base64) throw new Error("Public canvas PNG export was empty");
  return Buffer.from(base64, "base64");
}

export async function waitOfficialBrowserTime(
  page: Page,
  durationMs: number
): Promise<void> {
  const target = (await page.evaluate(() => performance.now())) + durationMs;
  await page.waitForFunction(
    (targetTime) => performance.now() >= targetTime,
    target,
    { polling: "raf", timeout: durationMs + 3_000 }
  );
}
