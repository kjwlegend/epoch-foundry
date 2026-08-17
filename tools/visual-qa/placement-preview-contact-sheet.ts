import type { Browser } from "@playwright/test";
import { createHash } from "node:crypto";
import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";

export interface ContactSheetCapture {
  readonly stateId: string;
  readonly stateLabel: string;
  readonly zoomId: string;
  readonly profileId: string;
  readonly profileLabel: string;
  readonly absolutePath: string;
}

export interface PlacementPreviewContactSheetRecord {
  readonly stateId: string;
  readonly file: string;
  readonly sha256: string;
  readonly captures: readonly string[];
}

const SHEET_VIEWPORT = { width: 1800, height: 960 };

export async function createPlacementPreviewContactSheets(
  browser: Browser,
  outputRoot: string,
  captures: readonly ContactSheetCapture[]
): Promise<readonly PlacementPreviewContactSheetRecord[]> {
  const contactSheetRoot = path.join(outputRoot, "contact-sheets");
  await mkdir(contactSheetRoot, { recursive: true });
  const records: PlacementPreviewContactSheetRecord[] = [];
  const stateIds = [
    ...new Set(captures.map(({ stateId }) => stateId))
  ];

  for (const stateId of stateIds) {
    const group = captures.filter(
      (capture) => capture.stateId === stateId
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
      await page.setContent(renderContactSheet(cards));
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
        `${stateId}.png`
      );
      await page.screenshot({
        path: absolutePath,
        animations: "disabled",
        caret: "hide",
        fullPage: true,
        scale: "css"
      });
      const bytes = await readFile(absolutePath);
      records.push({
        stateId,
        file: path.relative(outputRoot, absolutePath),
        sha256: createHash("sha256").update(bytes).digest("hex"),
        captures: group.map(
          ({ zoomId, profileId }) => `${zoomId}--${profileId}`
        )
      });
    } finally {
      await context.close();
    }
  }

  return records;
}

function renderContactSheet(
  cards: readonly {
    readonly stateId: string;
    readonly stateLabel: string;
    readonly zoomId: string;
    readonly profileId: string;
    readonly profileLabel: string;
    readonly dataUrl: string;
  }[]
): string {
  const first = cards[0];
  if (!first) throw new Error("Contact sheet needs captures");
  return `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="utf-8">
    <title>${escapeHtml(first.stateId)} placement preview matrix</title>
    <style>
      * { box-sizing: border-box; }
      html, body { margin: 0; background: #101714; color: #f3eddd; }
      body { padding: 18px; font: 16px/1.25 system-ui, sans-serif; }
      h1 { margin: 0 0 12px; font-size: 23px; }
      main { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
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
        padding: 7px 9px;
        border-top: 1px solid #a8b5ad;
        font-weight: 700;
      }
      code { color: #ffda78; }
    </style>
  </head>
  <body>
    <h1>${escapeHtml(first.stateLabel)} · ${escapeHtml(
      first.stateId
    )}</h1>
    <main>
      ${cards
        .map(
          ({ zoomId, profileId, profileLabel, dataUrl }) => `<figure>
        <img src="${dataUrl}" alt="${escapeHtml(
          `${zoomId} ${profileLabel}`
        )}">
        <figcaption>
          <span>${escapeHtml(profileLabel)}</span>
          <code>${escapeHtml(`${zoomId} · ${profileId}`)}</code>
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
