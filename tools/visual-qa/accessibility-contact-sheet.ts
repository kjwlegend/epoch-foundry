import type { Browser } from "@playwright/test";
import { createHash } from "node:crypto";
import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";

export interface ContactSheetCapture {
  readonly sceneVariantId: string;
  readonly profileId: string;
  readonly profileLabel: string;
  readonly absolutePath: string;
}

export interface ContactSheetRecord {
  readonly sceneVariantId: string;
  readonly file: string;
  readonly sha256: string;
  readonly profiles: readonly string[];
}

const SHEET_VIEWPORT = { width: 1800, height: 910 };

export async function createAccessibilityContactSheets(
  browser: Browser,
  outputRoot: string,
  captures: readonly ContactSheetCapture[]
): Promise<readonly ContactSheetRecord[]> {
  const contactSheetRoot = path.join(outputRoot, "contact-sheets");
  await mkdir(contactSheetRoot, { recursive: true });
  const records: ContactSheetRecord[] = [];
  const sceneVariantIds = [
    ...new Set(captures.map(({ sceneVariantId }) => sceneVariantId))
  ];

  for (const sceneVariantId of sceneVariantIds) {
    const group = captures.filter(
      (capture) => capture.sceneVariantId === sceneVariantId
    );
    const cards = await Promise.all(
      group.map(async (capture) => ({
        ...capture,
        dataUrl: `data:image/png;base64,${(
          await readFile(capture.absolutePath)
        ).toString("base64")}`
      }))
    );
    const context = await browser.newContext({
      viewport: SHEET_VIEWPORT,
      deviceScaleFactor: 1,
      colorScheme: "dark",
      reducedMotion: "reduce"
    });
    try {
      const page = await context.newPage();
      await page.setContent(renderContactSheet(sceneVariantId, cards));
      await page.locator("img").evaluateAll(async (nodes) => {
        const images = nodes.filter(
          (node): node is HTMLImageElement =>
            node instanceof HTMLImageElement
        );
        await Promise.all(
          images.map(
            (image) =>
              image.complete ||
              new Promise<void>((resolve, reject) => {
                image.addEventListener("load", () => resolve(), {
                  once: true
                });
                image.addEventListener(
                  "error",
                  () => reject(new Error("Contact sheet image failed")),
                  { once: true }
                );
              })
          )
        );
      });
      const absolutePath = path.join(
        contactSheetRoot,
        `${sceneVariantId}.png`
      );
      await page.screenshot({
        path: absolutePath,
        animations: "disabled",
        caret: "hide",
        scale: "css"
      });
      const bytes = await readFile(absolutePath);
      records.push({
        sceneVariantId,
        file: path.relative(outputRoot, absolutePath),
        sha256: createHash("sha256").update(bytes).digest("hex"),
        profiles: group.map(({ profileId }) => profileId)
      });
    } finally {
      await context.close();
    }
  }

  return records;
}

function renderContactSheet(
  sceneVariantId: string,
  cards: readonly {
    readonly profileId: string;
    readonly profileLabel: string;
    readonly dataUrl: string;
  }[]
): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <title>${escapeHtml(sceneVariantId)} accessibility matrix</title>
    <style>
      * { box-sizing: border-box; }
      html, body { margin: 0; background: #101714; color: #f3eddd; }
      body { padding: 20px; font: 18px/1.3 system-ui, sans-serif; }
      h1 { margin: 0 0 14px; font-size: 24px; }
      main { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; }
      figure {
        margin: 0;
        overflow: hidden;
        border: 2px solid #a8b5ad;
        border-radius: 8px;
        background: #17241e;
      }
      img { display: block; width: 100%; aspect-ratio: 8 / 5; object-fit: contain; }
      figcaption {
        display: flex;
        justify-content: space-between;
        padding: 8px 10px;
        border-top: 1px solid #a8b5ad;
        font-weight: 700;
      }
      code { color: #ffda78; }
    </style>
  </head>
  <body>
    <h1>${escapeHtml(sceneVariantId)} — browser-emulated matrix</h1>
    <main>
      ${cards
        .map(
          ({ profileId, profileLabel, dataUrl }) => `<figure>
        <img src="${dataUrl}" alt="${escapeHtml(profileLabel)}">
        <figcaption>
          <span>${escapeHtml(profileLabel)}</span>
          <code>${escapeHtml(profileId)}</code>
        </figcaption>
      </figure>`
        )
        .join("\n")}
    </main>
  </body>
</html>`;
}

function escapeHtml(value: string): string {
  return value.replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      })[character] ?? character
  );
}
