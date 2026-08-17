import { chromium } from "@playwright/test";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  applyExactCaptureZoom
} from "../visual-qa/capture-browser-state";
import { installVisualFixture } from "../visual-qa/browser-fixture-storage";
import { createVisualSceneFixture } from "../visual-qa/visual-scenarios";
import {
  beginRuntimeSampling,
  installRuntimeSampling,
  readRuntimeSamples
} from "./browser-runtime-sampling";
import { readBrowserGraphicsEnvironment } from "./browser-graphics-environment";
import {
  FRAME_P95_BUDGET_MS,
  LONG_TASK_HARD_MS,
  parseRuntimeProfile,
  runtimeProfileHeadless
} from "./runtime-profile";
import { round, runtimeStatistics } from "./runtime-statistics";
import {
  closeStaticBuildServer,
  startStaticBuildServer
} from "./static-build-server";

const VIEWPORT = { width: 1920, height: 1080 } as const;
const TARGET_ZOOM = 0.5;
const PAN_STEPS = 300;
const PAN_STEP_DELAY_MS = 16;
const PROFILE = parseRuntimeProfile(
  process.env.FLUXLOOM_RUNTIME_PROFILE
);
const OUTPUT = path.resolve(
  process.env.FLUXLOOM_RUNTIME_OUTPUT ??
    "artifacts/runtime-benchmark/world-surface-pan-r10.json"
);
const fixture = createVisualSceneFixture("factory");
const entrypointSha256 = createHash("sha256")
  .update(await readFile(path.resolve("dist", "index.html")))
  .digest("hex");
const { server, origin } = await startStaticBuildServer();
const browser = await chromium.launch({
  headless: runtimeProfileHeadless(PROFILE),
  args: [
    "--disable-background-timer-throttling",
    "--disable-backgrounding-occluded-windows",
    "--disable-renderer-backgrounding"
  ]
});

try {
  const graphics = await readBrowserGraphicsEnvironment(browser, PROFILE);
  const page = await browser.newPage({
    viewport: VIEWPORT,
    deviceScaleFactor: 1,
    locale: "zh-CN",
    reducedMotion: "reduce"
  });
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });

  await page.goto(`${origin}/fixture`);
  await installVisualFixture(page, fixture.serialized, fixture.id);
  await installRuntimeSampling(page);
  const focus = fixture.focusPosition
    ? `&focus=${encodeURIComponent(
        `${fixture.focusPosition.x},${fixture.focusPosition.y}`
      )}`
    : "";
  await page.goto(
    `${origin}/?visual-qa=1&blind=1&visual-presentation=living-workshop-capture` +
      `&completion-assets=completion-v1&ui-shell=atlas-v2` +
      `&specialist-art=volumetric-v1${focus}`
  );
  await page
    .locator('canvas[data-world-ready="true"]')
    .waitFor({ state: "visible" });
  await page.waitForFunction(
    () => document.documentElement.dataset.visualQaReady === "true"
  );
  await page.waitForFunction(() => {
    const dataset = document.documentElement.dataset;
    return dataset.worldSurfaceArt !== undefined;
  });

  const worldSurfaceStatus = await page.evaluate(() => {
    const dataset = document.documentElement.dataset;
    return {
      requested: dataset.worldSurfaceRequested ?? null,
      actual: dataset.worldSurfaceArt ?? null,
      fallback: dataset.worldSurfaceFallback ?? null,
      transition: dataset.worldSurfaceTransition ?? null,
      blend: dataset.worldSurfaceBlend ?? null
    };
  });
  if (
    worldSurfaceStatus.requested !== "completion-v1" ||
    worldSurfaceStatus.actual !== "ready" ||
    worldSurfaceStatus.fallback !== null
  ) {
    throw new Error(
      `World-surface candidate was not loaded: ${JSON.stringify(
        worldSurfaceStatus
      )}`
    );
  }

  await applyExactCaptureZoom(page, TARGET_ZOOM);
  await page.waitForTimeout(750);
  const before = await readCameraTruth(page);
  const gesture = await beginPanGesture(page);
  await page.waitForTimeout(250);
  await beginRuntimeSampling(page);
  try {
    await continuousPan(page, gesture);
  } finally {
    await page.mouse.up({ button: "right" });
  }
  const samples = await readRuntimeSamples(page);
  const after = await readCameraTruth(page);
  const frame = runtimeStatistics(samples.frameIntervals);
  const longTask = samples.longTasks.length
    ? runtimeStatistics(samples.longTasks)
    : null;
  const panDistanceCells = Math.hypot(
    after.centerCellX - before.centerCellX,
    after.centerCellY - before.centerCellY
  );
  const environmentValid =
    PROFILE === "software-headless-stress"
      ? graphics.softwareRendering
      : !graphics.headless && graphics.hardwareAccelerated;
  const passed =
    environmentValid &&
    frame.p95Ms < FRAME_P95_BUDGET_MS &&
    (longTask?.maxMs ?? 0) <= LONG_TASK_HARD_MS &&
    samples.frameIntervals.length >= 120 &&
    panDistanceCells >= 4 &&
    pageErrors.length === 0 &&
    consoleErrors.length === 0;
  const report = {
    measuredAt: new Date().toISOString(),
    gate: "world-surface-continuous-pan-r10-v1",
    profile: PROFILE,
    passed,
    productionBuild: {
      production: true,
      entrypointSha256
    },
    environment: {
      ...graphics,
      valid: environmentValid
    },
    fixture: {
      id: fixture.id,
      seed: fixture.seed,
      tick: fixture.tick,
      buildings: fixture.buildingCount,
      items: fixture.itemCount
    },
    viewport: VIEWPORT,
    zoom: TARGET_ZOOM,
    pan: {
      steps: PAN_STEPS,
      stepDelayMs: PAN_STEP_DELAY_MS,
      start: before,
      end: after,
      distanceCells: round(panDistanceCells)
    },
    worldSurfaceStatus,
    frame,
    longTask,
    longestAnimationFrames: [...samples.longAnimationFrames]
      .sort((left, right) => right.duration - left.duration)
      .slice(0, 5),
    renderPhase: samples.phaseDurations.render.length
      ? runtimeStatistics(samples.phaseDurations.render)
      : null,
    heapUsedMiB:
      samples.heapUsedMiB === null
        ? null
        : round(samples.heapUsedMiB),
    pageErrors,
    consoleErrors,
    budgets: {
      frameP95MsExclusive: FRAME_P95_BUDGET_MS,
      longTaskMaxMs: LONG_TASK_HARD_MS,
      minimumFrameSamples: 120,
      minimumPanDistanceCells: 4
    }
  };
  await mkdir(path.dirname(OUTPUT), { recursive: true });
  await writeFile(OUTPUT, `${JSON.stringify(report, null, 2)}\n`);
  console.log(JSON.stringify(report, null, 2));
  if (!passed) process.exitCode = 1;
} finally {
  await browser.close();
  await closeStaticBuildServer(server);
}

interface PanGesture {
  readonly left: number;
  readonly right: number;
  readonly centerY: number;
}

async function beginPanGesture(
  page: import("@playwright/test").Page
): Promise<PanGesture> {
  const canvas = page.locator('canvas[data-world-ready="true"]');
  const bounds = await canvas.boundingBox();
  if (!bounds) throw new Error("World canvas has no pan bounds");
  const left = bounds.x + bounds.width * 0.3;
  const right = bounds.x + bounds.width * 0.7;
  const centerY = bounds.y + bounds.height * 0.55;
  await page.mouse.move(left, centerY);
  await page.mouse.down({ button: "right" });
  return { left, right, centerY };
}

async function continuousPan(
  page: import("@playwright/test").Page,
  gesture: PanGesture
): Promise<void> {
  for (let step = 0; step < PAN_STEPS; step += 1) {
    const sweep = step % 120;
    const progress = sweep <= 60 ? sweep / 60 : (120 - sweep) / 60;
    const x = gesture.left + (gesture.right - gesture.left) * progress;
    const y = gesture.centerY + Math.sin(step * 0.17) * 42;
    await page.mouse.move(x, y);
    await page.waitForTimeout(PAN_STEP_DELAY_MS);
  }
}

async function readCameraTruth(
  page: import("@playwright/test").Page
): Promise<{
  readonly zoom: number;
  readonly worldX: number;
  readonly worldY: number;
  readonly centerCellX: number;
  readonly centerCellY: number;
}> {
  return page.locator('canvas[data-world-ready="true"]').evaluate((canvas) => {
    const dataset = (canvas as HTMLCanvasElement).dataset;
    return {
      zoom: Number(dataset.worldZoom),
      worldX: Number(dataset.worldX),
      worldY: Number(dataset.worldY),
      centerCellX: Number(dataset.cameraCellX),
      centerCellY: Number(dataset.cameraCellY)
    };
  });
}
