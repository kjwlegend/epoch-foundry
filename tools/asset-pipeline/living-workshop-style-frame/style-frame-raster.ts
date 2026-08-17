import type { Browser } from "@playwright/test";

export async function renderSvgToPng(
  browser: Browser,
  svg: string,
  width: number,
  height: number
): Promise<Buffer> {
  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: 1,
    colorScheme: "light",
    reducedMotion: "reduce"
  });
  try {
    await page.setContent(
      `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;width:${width}px;height:${height}px;overflow:hidden;background:#000}svg{display:block;width:${width}px;height:${height}px}</style></head><body>${svg}</body></html>`,
      { waitUntil: "load" }
    );
    await page.evaluate(async () => {
      await document.fonts.ready;
    });
    const geometry = await page.evaluate(() => ({
      width: document.documentElement.scrollWidth,
      height: document.documentElement.scrollHeight,
      svgCount: document.querySelectorAll("body > svg").length
    }));
    if (geometry.width !== width || geometry.height !== height || geometry.svgCount !== 1) {
      throw new Error(`Unexpected raster geometry ${JSON.stringify(geometry)}`);
    }
    return await page.screenshot({
      type: "png",
      animations: "disabled",
      caret: "hide",
      clip: { x: 0, y: 0, width, height }
    });
  } finally {
    await page.close();
  }
}

export function readPngDimensions(bytes: Buffer): {
  readonly width: number;
  readonly height: number;
} {
  if (
    bytes.byteLength < 24 ||
    bytes.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a"
  ) {
    throw new Error("Expected PNG signature");
  }
  return {
    width: bytes.readUInt32BE(16),
    height: bytes.readUInt32BE(20)
  };
}
