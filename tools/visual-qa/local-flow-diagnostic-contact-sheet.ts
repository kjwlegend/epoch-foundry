import type { Browser } from "@playwright/test";
import { createHash } from "node:crypto";
import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";

export interface LocalFlowDiagnosticContactSheetCapture {
  readonly stateId: string;
  readonly stateLabel: string;
  readonly surfaceId: string;
  readonly profileId: string;
  readonly profileLabel: string;
  readonly absolutePath: string;
}

export interface LocalFlowDiagnosticContactSheetRecord {
  readonly stateId: string;
  readonly file: string;
  readonly sha256: string;
  readonly captures: readonly string[];
}

const EXPECTED_CAPTURES_PER_STATE = 16;
const SHEET_VIEWPORT = { width: 2_200, height: 1_600 };

export async function createLocalFlowDiagnosticContactSheets(
  browser: Browser,
  outputRoot: string,
  captures: readonly LocalFlowDiagnosticContactSheetCapture[]
): Promise<
  readonly LocalFlowDiagnosticContactSheetRecord[]
> {
  const contactSheetRoot = path.join(
    outputRoot,
    "contact-sheets"
  );
  await mkdir(contactSheetRoot, { recursive: true });
  const records: LocalFlowDiagnosticContactSheetRecord[] = [];
  const stateIds = [
    ...new Set(captures.map(({ stateId }) => stateId))
  ];

  for (const stateId of stateIds) {
    const group = captures.filter(
      (capture) => capture.stateId === stateId
    );
    if (group.length !== EXPECTED_CAPTURES_PER_STATE) {
      throw new Error(
        `${stateId} contact sheet needs ${EXPECTED_CAPTURES_PER_STATE} captures; found ${group.length}`
      );
    }
    const captureKeys = group.map(
      ({ surfaceId, profileId }) =>
        `${surfaceId}--${profileId}`
    );
    if (
      new Set(captureKeys).size !==
      EXPECTED_CAPTURES_PER_STATE
    ) {
      throw new Error(
        `${stateId} contact sheet has duplicate capture cells`
      );
    }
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
                image.addEventListener(
                  "load",
                  () => resolve(),
                  { once: true }
                );
                image.addEventListener(
                  "error",
                  () =>
                    reject(
                      new Error(
                        "Local-flow contact sheet image failed"
                      )
                    ),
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
      records.push({
        stateId,
        file: path.relative(outputRoot, absolutePath),
        sha256: createHash("sha256")
          .update(await readFile(absolutePath))
          .digest("hex"),
        captures: captureKeys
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
    readonly surfaceId: string;
    readonly profileId: string;
    readonly profileLabel: string;
    readonly dataUrl: string;
  }[]
): string {
  const first = cards[0];
  if (!first) {
    throw new Error("Local-flow contact sheet needs captures");
  }
  return `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="utf-8">
    <title>${escapeHtml(first.stateId)} local flow diagnostic matrix</title>
    <style>
      * { box-sizing: border-box; }
      html, body { margin: 0; background: #0d1512; color: #f3eddd; }
      body { padding: 20px; font: 15px/1.25 system-ui, sans-serif; }
      h1 { margin: 0 0 16px; font-size: 25px; }
      main { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
      figure {
        display: grid;
        grid-template-rows: 330px auto;
        margin: 0;
        overflow: hidden;
        border: 2px solid #9eafa5;
        border-radius: 8px;
        background: #17241e;
      }
      img {
        display: block;
        width: 100%;
        height: 330px;
        padding: 5px;
        object-fit: contain;
        background: #0a100e;
      }
      figcaption {
        display: grid;
        gap: 3px;
        min-height: 57px;
        padding: 7px 9px;
        border-top: 1px solid #9eafa5;
        font-weight: 700;
      }
      code { color: #ffda78; font-size: 12px; }
    </style>
  </head>
  <body>
    <h1>${escapeHtml(first.stateLabel)} · ${escapeHtml(
      first.stateId
    )} · 16-surface matrix</h1>
    <main>
      ${cards
        .map(
          ({
            surfaceId,
            profileId,
            profileLabel,
            dataUrl
          }) => `<figure>
        <img src="${dataUrl}" alt="${escapeHtml(
          `${surfaceId} ${profileLabel}`
        )}">
        <figcaption>
          <span>${escapeHtml(profileLabel)}</span>
          <code>${escapeHtml(
            `${surfaceId} · ${profileId}`
          )}</code>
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
