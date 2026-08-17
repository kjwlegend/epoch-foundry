import { chromium, type Page } from "@playwright/test";
import { createHash } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  closeStaticBuildServer,
  startStaticBuildServer
} from "../runtime-benchmark/static-build-server";
import { installVisualFixture } from "./browser-fixture-storage";
import {
  createVisualSceneFixture,
  type VisualSceneId
} from "./visual-scenarios";

const ROUND_ID = "asset-completion-world-visible-20260802";
const OUTPUT_ROOT = path.resolve("artifacts", "visual-qa", ROUND_ID);
const CAPTURE_ROOT = path.join(OUTPUT_ROOT, "captures");

await rm(OUTPUT_ROOT, { recursive: true, force: true });
await mkdir(CAPTURE_ROOT, { recursive: true });

const { server, origin } = await startStaticBuildServer();
const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1920, height: 1080 },
  deviceScaleFactor: 1,
  locale: "zh-CN",
  colorScheme: "dark",
  reducedMotion: "reduce"
});
const page = await context.newPage();
const errors: string[] = [];
page.on("pageerror", (error) => errors.push(error.message));
page.on("console", (message) => {
  if (message.type() === "error") errors.push(message.text());
});

const captures: Array<{
  id: string;
  file: string;
  sha256: string;
  fixture: VisualSceneId;
  dataset: Record<string, string | undefined>;
}> = [];

try {
  await loadFixture(page, origin, "factory", "world-capture");
  await capture(page, "01-full-workshop", "factory");

  await loadFixture(page, origin, "factory", "world-capture", 1.25);
  await capture(page, "02-world-near", "factory");

  await loadFixture(page, origin, "factory", "world-capture");
  await page.locator("#build-catalog-toggle").click();
  await page.locator("#build-catalog-panel").waitFor({ state: "visible" });
  await page.locator('[id="build-catalog-category-build-category.gathering"]').click();
  await capture(page, "03-build-catalog", "factory");

  await loadFixture(page, origin, "fault", "world-capture", undefined, true);
  await page.locator(".building-inspector").waitFor({ state: "visible" });
  await capture(page, "04-building-inspector", "fault");

  if (errors.length > 0) {
    throw new Error(`Browser errors: ${errors.join(" | ")}`);
  }
  await writeFile(
    path.join(OUTPUT_ROOT, "capture-manifest.json"),
    `${JSON.stringify({
      schemaVersion: 1,
      roundId: ROUND_ID,
      evidenceStatus: "world-visible-candidate",
      viewport: { width: 1920, height: 1080, deviceScaleFactor: 1 },
      runtimeApproved: false,
      aaaCertified: false,
      captures
    }, null, 2)}\n`
  );
  await writeFile(
    path.join(OUTPUT_ROOT, "hashes.sha256"),
    `${captures.map(({ sha256, file }) => `${sha256}  ${file}`).join("\n")}\n`
  );
  console.log(JSON.stringify({ output: OUTPUT_ROOT, captures: captures.length }, null, 2));
} finally {
  await context.close();
  await browser.close();
  await closeStaticBuildServer(server);
}

async function loadFixture(
  target: Page,
  targetOrigin: string,
  sceneId: VisualSceneId,
  presentation: "full-ui" | "world-capture",
  zoom?: number,
  focusInspector = false
): Promise<void> {
  const fixture = createVisualSceneFixture(sceneId);
  await target.goto(`${targetOrigin}/fixture`);
  await installVisualFixture(target, fixture.serialized, fixture.id);
  const focus = fixture.focusPosition ?? { x: 0, y: 0 };
  const query = new URLSearchParams({
    "visual-qa": "1",
    "completion-assets": "completion-v1",
    "ui-shell": "atlas-v2",
    "ui-shell-r7": "safe-frame",
    "specialist-art": "volumetric-v1",
    "visual-presentation": presentation
  });
  if (focusInspector) query.set("focus", `${focus.x},${focus.y}`);
  if (zoom !== undefined) {
    query.set("camera", `${focus.x},${focus.y}`);
    query.set("world-zoom", String(zoom));
  }
  await target.goto(`${targetOrigin}/?${query.toString()}`);
  await target.locator('canvas[data-world-ready="true"]').waitFor({
    state: "visible"
  });
  await target.waitForFunction(() => {
    const data = document.documentElement.dataset;
    return data.machineCompletionArt === "ready" &&
      data.worldSurfaceArt === "ready" &&
      data.materialItemArt === "ready" &&
      data.uiShellAtlas === "ready";
  });
  await target.evaluate(() => document.fonts.ready);
}

async function capture(
  target: Page,
  id: string,
  fixture: VisualSceneId
): Promise<void> {
  const file = `captures/${id}.png`;
  const absolutePath = path.join(OUTPUT_ROOT, file);
  await target.screenshot({
    path: absolutePath,
    animations: "disabled",
    caret: "hide"
  });
  const dataset = await target.locator("html").evaluate((element) => ({
    machineCompletionArt: (element as HTMLElement).dataset.machineCompletionArt,
    worldSurfaceArt: (element as HTMLElement).dataset.worldSurfaceArt,
    materialItemArt: (element as HTMLElement).dataset.materialItemArt,
    uiShellAtlas: (element as HTMLElement).dataset.uiShellAtlas,
    worldSurfaceTransition: (element as HTMLElement).dataset.worldSurfaceTransition,
    worldSurfaceBlend: (element as HTMLElement).dataset.worldSurfaceBlend
  }));
  captures.push({
    id,
    file,
    sha256: createHash("sha256").update(await readFile(absolutePath)).digest("hex"),
    fixture,
    dataset
  });
}
