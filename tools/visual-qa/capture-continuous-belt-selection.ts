import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium, type Page } from "@playwright/test";
import {
  installVisualFixture,
  readInstalledVisualFixture,
} from "./browser-fixture-storage";
import { applyExactCaptureZoom } from "./capture-browser-state";
import { createContinuousBeltFixture } from "./continuous-belt-fixture";

const origin = process.env.FLUXLOOM_ORIGIN ?? "http://127.0.0.1:5173";
const outputRoot = path.resolve(
  process.cwd(),
  process.env.FLUXLOOM_BELT_CAPTURE_ROOT ??
    "artifacts/visual-qa/r-belt-continuity-v1-20260731",
);
const renderModes = ["cell-v0", "continuous-v1"] as const;
const selectedPosition = { x: -1, y: 5 } as const;
const fixture = createContinuousBeltFixture();
const browser = await chromium.launch({ headless: true });

try {
  const captures = [];
  for (const renderMode of renderModes) {
    const context = await browser.newContext({
      viewport: { width: 1920, height: 1080 },
      deviceScaleFactor: 1,
      locale: "zh-CN",
      colorScheme: "dark",
      reducedMotion: "no-preference",
    });
    try {
      const page = await context.newPage();
      const pageErrors: string[] = [];
      page.on("pageerror", (error) => pageErrors.push(error.message));
      await page.goto(`${origin}/@vite/client`);
      await ensureFixtureInstalled(page, renderMode);
      const focus = encodeURIComponent(
        `${selectedPosition.x},${selectedPosition.y}`,
      );
      await page.goto(
        `${origin}/?visual-qa=1&blind=1&belt-art=${renderMode}&focus=${focus}`,
      );
      await page.locator("canvas").waitFor({ state: "visible" });
      await page.waitForFunction(
        ({ tick, mode, selected }) => {
          const root = document.documentElement;
          const shell = document.querySelector(".game-shell");
          const canvas = document.querySelector("canvas");
          return (
            root.dataset.visualQaReady === "true" &&
            Number(root.dataset.visualQaTick) === tick &&
            root.dataset.beltRenderMode === mode &&
            canvas?.dataset.worldReady === "true" &&
            shell?.getAttribute("data-selected-position") === selected
          );
        },
        {
          tick: fixture.tick,
          mode: renderMode,
          selected: `${selectedPosition.x},${selectedPosition.y}`,
        },
        { timeout: 30_000 },
      );
      if (pageErrors.length > 0) {
        throw new Error(
          `${renderMode} selected page errors: ${pageErrors.join(" | ")}`,
        );
      }

      await applyExactCaptureZoom(page, 1);
      const directory = path.join(outputRoot, "sources", renderMode);
      await mkdir(directory, { recursive: true });
      const screenshotPath = path.join(
        directory,
        "belt-selected--desktop-zoom-100.png",
      );
      await page.screenshot({
        path: screenshotPath,
        animations: "disabled",
        caret: "hide",
        scale: "css",
      });
      const bytes = await readFile(screenshotPath);
      captures.push({
        renderMode,
        variant: "desktop-zoom-100",
        state: "selected-cell",
        selectedPosition,
        file: path.relative(outputRoot, screenshotPath),
        sha256: createHash("sha256").update(bytes).digest("hex"),
      });
    } finally {
      await context.close();
    }
  }

  await writeFile(
    path.join(outputRoot, "selection-manifest.json"),
    `${JSON.stringify(
      {
        schemaVersion: 1,
        status: "captured-selected-cell-pair",
        fixture: {
          id: fixture.id,
          tick: fixture.tick,
        },
        capture: {
          viewport: { width: 1920, height: 1080 },
          browser: browser.version(),
          captures,
        },
        caveat:
          "Identity-bearing private source pair. Anonymous pairing is required before comparative claims.",
      },
      null,
      2,
    )}\n`,
  );
  console.log(JSON.stringify({ captures }, null, 2));
} finally {
  await browser.close();
}

async function ensureFixtureInstalled(
  page: Page,
  renderMode: (typeof renderModes)[number],
): Promise<void> {
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    await installVisualFixture(page, fixture.serialized, fixture.id);
    if ((await readInstalledVisualFixture(page)) === fixture.serialized) {
      return;
    }
  }
  throw new Error(
    `${renderMode} selected fixture read-back is not canonical after 3 attempts`,
  );
}
