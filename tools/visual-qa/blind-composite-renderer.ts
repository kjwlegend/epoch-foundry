import { chromium, type Browser, type Page } from "@playwright/test";

const IMAGE_WIDTH = 896;
const IMAGE_HEIGHT = 504;
const PAGE_WIDTH = 1_872;
const PAGE_HEIGHT = 592;

export interface BlindCompositeRenderer {
  render(
    leftBytes: Buffer,
    rightBytes: Buffer,
    outputPath: string
  ): Promise<void>;
  close(): Promise<void>;
}

export async function createBlindCompositeRenderer(): Promise<
  BlindCompositeRenderer
> {
  const browser = await chromium.launch({
    args: [
      "--disable-font-subpixel-positioning",
      "--disable-gpu-compositing",
      "--disable-skia-runtime-opts",
      "--force-color-profile=srgb",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader"
    ]
  });
  const context = await browser.newContext({
    viewport: { width: PAGE_WIDTH, height: PAGE_HEIGHT },
    deviceScaleFactor: 1,
    colorScheme: "dark",
    reducedMotion: "reduce"
  });
  const page = await context.newPage();
  await installCompositeDocument(page);
  return {
    render: async (leftBytes, rightBytes, outputPath) => {
      await renderPair(page, leftBytes, rightBytes, outputPath);
    },
    close: async () => {
      await context.close();
      await browser.close();
    }
  };
}

async function installCompositeDocument(page: Page): Promise<void> {
  await page.setContent(`<!doctype html>
    <meta charset="utf-8">
    <style>
      * { box-sizing: border-box; }
      html, body {
        width: ${PAGE_WIDTH}px;
        height: ${PAGE_HEIGHT}px;
        margin: 0;
        overflow: hidden;
        background: #0d1116;
      }
      body {
        display: grid;
        place-items: center;
        padding: 24px;
      }
      main {
        display: grid;
        grid-template-columns: ${IMAGE_WIDTH}px ${IMAGE_WIDTH}px;
        gap: 32px;
      }
      section {
        display: grid;
        grid-template-rows: 28px ${IMAGE_HEIGHT}px;
        gap: 12px;
      }
      .label {
        display: grid;
        width: 42px;
        height: 28px;
        place-items: center;
        border: 1px solid #59616b;
        border-radius: 2px;
        background: #171c22;
        color: #f3f5f7;
        font: 700 16px/1 ui-monospace, monospace;
        letter-spacing: 0.08em;
      }
      .image-frame {
        display: grid;
        width: ${IMAGE_WIDTH}px;
        height: ${IMAGE_HEIGHT}px;
        place-items: center;
        overflow: hidden;
        border: 1px solid #3d454f;
        background: #070a0d;
      }
      img {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: contain;
      }
    </style>
    <main aria-label="Anonymous side-by-side comparison">
      <section>
        <span class="label">A</span>
        <div class="image-frame"><img id="left" alt="Option A"></div>
      </section>
      <section>
        <span class="label">B</span>
        <div class="image-frame"><img id="right" alt="Option B"></div>
      </section>
    </main>`);
}

async function renderPair(
  page: Page,
  leftBytes: Buffer,
  rightBytes: Buffer,
  outputPath: string
): Promise<void> {
  await page.evaluate(
    async ({ left, right }) => {
      const leftImage = document.querySelector<HTMLImageElement>("#left");
      const rightImage = document.querySelector<HTMLImageElement>("#right");
      if (!leftImage || !rightImage) throw new Error("pair images missing");
      leftImage.src = left;
      rightImage.src = right;
      await Promise.all([leftImage.decode(), rightImage.decode()]);
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      );
    },
    {
      left: `data:image/png;base64,${leftBytes.toString("base64")}`,
      right: `data:image/png;base64,${rightBytes.toString("base64")}`
    }
  );
  await page.screenshot({
    path: outputPath,
    animations: "disabled",
    caret: "hide",
    scale: "device"
  });
}
