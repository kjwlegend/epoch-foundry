import { chromium } from "@playwright/test";
import { createHash } from "node:crypto";
import {
  mkdir,
  readFile,
  readdir,
  writeFile
} from "node:fs/promises";
import path from "node:path";
import {
  applyExactCaptureZoom,
  assertRequestedSpecialistArtLoaded
} from "../visual-qa/capture-browser-state";
import { createF4OverviewFixture } from "../visual-qa/specialist-f4-fixtures";
import {
  beginRuntimeSampling,
  installRuntimeSampling,
  measurePauseInput,
  readRuntimeSamples
} from "./browser-runtime-sampling";
import { installRuntimeFixture } from "./runtime-fixture-storage";
import {
  round,
  runtimeStatistics
} from "./runtime-statistics";
import {
  closeStaticBuildServer,
  startStaticBuildServer
} from "./static-build-server";

const art = process.env.FLUXLOOM_SPECIALIST_ART ?? "rotated-v0";
if (art !== "rotated-v0" && art !== "volumetric-v1") {
  throw new Error("Unsupported specialist art mode");
}
const output = process.env.FLUXLOOM_RUNTIME_OUTPUT;
if (!output) {
  throw new Error("FLUXLOOM_RUNTIME_OUTPUT is required");
}
const fixture = createF4OverviewFixture();
const entrypointSha256 = sha256(
  await readFile(path.resolve("dist", "index.html"))
);
const specialistChunk = (
  await readdir(path.resolve("dist", "assets"))
).find((file) =>
  file.startsWith("specialist-extractor-volumetric-v1-")
);
const specialistChunkSha256 = specialistChunk
  ? sha256(
      await readFile(
        path.resolve("dist", "assets", specialistChunk)
      )
    )
  : null;
const { server, origin } = await startStaticBuildServer();
const browser = await chromium.launch({
  args: [
    "--disable-background-timer-throttling",
    "--disable-backgrounding-occluded-windows",
    "--disable-renderer-backgrounding"
  ]
});
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    locale: "zh-CN",
    reducedMotion: "reduce"
  });
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") {
      consoleErrors.push(message.text());
    }
  });
  await page.goto(`${origin}/fixture`);
  await installRuntimeFixture(page, fixture.serialized);
  await installRuntimeSampling(page);
  const startedAt = performance.now();
  await page.goto(
    `${origin}/?runtime-benchmark=1&specialist-art=${art}`
  );
  await page
    .locator("canvas")
    .waitFor({ state: "visible" });
  await page
    .locator("canvas")
    .waitFor({ state: "attached" });
  await page.waitForFunction(
    () =>
      document
        .querySelector("canvas")
        ?.getAttribute("data-world-ready") === "true"
  );
  const artStatus =
    await assertRequestedSpecialistArtLoaded(page);
  await applyExactCaptureZoom(page, 0.5);
  const loadMs = performance.now() - startedAt;
  await beginRuntimeSampling(page);
  for (let index = 0; index < 6; index += 1) {
    await measurePauseInput(
      page,
      index % 2 === 0 ? "暂停" : "继续"
    );
    await page.waitForTimeout(120);
  }
  await page.waitForTimeout(7_000);
  const samples = await readRuntimeSamples(page);
  const frame = runtimeStatistics(samples.frameIntervals);
  const input = runtimeStatistics(samples.inputLatencies);
  const longTask = samples.longTasks.length
    ? runtimeStatistics(samples.longTasks)
    : null;
  const passed =
    artStatus.actualSpecialistArt === art &&
    artStatus.fallback === null &&
    frame.p95Ms <= 25 &&
    input.p95Ms <= 100 &&
    input.maxMs <= 150 &&
    (longTask?.maxMs ?? 0) <= 100 &&
    pageErrors.length === 0 &&
    consoleErrors.length === 0;
  const report = {
    measuredAt: new Date().toISOString(),
    productionBuild: {
      production: true,
      entrypointSha256,
      specialistChunk: specialistChunk ?? null,
      specialistChunkSha256
    },
    fixture: {
      id: fixture.id,
      sha256: fixture.sha256,
      tick: fixture.tick,
      buildings: fixture.buildingCount,
      specialistBuildings: 3,
      visibleWorldZoom: 0.5
    },
    specialistArt: art,
    artStatus,
    runDurationMs: 7_000,
    loadMs: round(loadMs),
    frame,
    input,
    longTask,
    phaseRender: samples.phaseDurations.render.length
      ? runtimeStatistics(samples.phaseDurations.render)
      : null,
    heapUsedMiB:
      samples.heapUsedMiB === null
        ? null
        : round(samples.heapUsedMiB),
    pageErrors,
    consoleErrors,
    budgets: {
      frameP95Ms: 25,
      inputP95Ms: 100,
      inputMaxMs: 150,
      longTaskMaxMs: 100
    },
    passed
  };
  const outputPath = path.resolve(output);
  await mkdir(path.dirname(outputPath), { recursive: true });
  await writeFile(
    outputPath,
    `${JSON.stringify(report, null, 2)}\n`
  );
  console.log(JSON.stringify(report, null, 2));
  if (!passed) process.exitCode = 1;
} finally {
  await browser.close();
  await closeStaticBuildServer(server);
}

function sha256(value: Buffer): string {
  return createHash("sha256").update(value).digest("hex");
}
