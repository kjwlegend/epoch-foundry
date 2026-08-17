import {
  mkdir,
  readFile,
  rm,
  writeFile
} from "node:fs/promises";
import path from "node:path";
import {
  chromium,
  type Browser,
  type BrowserContext,
  type Video
} from "@playwright/test";
import {
  captureTimedFrames,
  installFixtureAndOpenDefaultRoute,
  pauseThroughPublicControl,
  readBrowserDatasetSnapshot,
  resumeThroughPublicControl
} from "./capture-belt-motion-evidence-browser";
import {
  createBeltMotionStagingRoot,
  publishBeltMotionStaging,
  sha256,
  tickWindowEvidence
} from "./capture-belt-motion-evidence-model";
import {
  addPixelDifferences,
  buildBeltMotionReport,
  compareFirstAndLast
} from "./capture-belt-motion-evidence-report";
import {
  readSavedTick,
  waitForSavedTickAfter
} from "./capture-belt-motion-evidence-storage";
import {
  closeStaticBuildServer,
  startStaticBuildServer
} from "../runtime-benchmark/static-build-server";
import { createVisualSceneFixture } from "./visual-scenarios";

const ROUND_ID = evidenceRoundId(
  "FLUXLOOM_BELT_MOTION_ROUND",
  "r-belt-motion-baseline-20260803"
);
const OUTPUT_ROOT = path.resolve("artifacts", "visual-qa", ROUND_ID);
const VIEWPORT = { width: 1440, height: 900 } as const;
const NORMAL_DURATION_MS = 8_000;
const NORMAL_FRAME_COUNT = 13;
const PAUSED_DURATION_MS = 4_000;
const PAUSED_FRAME_COUNT = 3;
const RESUMED_DURATION_MS = 4_000;
const RESUMED_FRAME_COUNT = 5;

const fixture = createVisualSceneFixture("belt-topology-evidence");
const stagingRoot = await createBeltMotionStagingRoot(OUTPUT_ROOT);
const rawVideoRoot = path.join(stagingRoot, ".video-raw");
const videoPath = path.join(
  stagingRoot,
  "video/belt-motion-runtime-internal.webm"
);
let browser: Browser | null = null;
let context: BrowserContext | null = null;
let server: Awaited<ReturnType<typeof startStaticBuildServer>> | null = null;
let video: Video | null = null;
let published = false;

try {
  await Promise.all([
    mkdir(path.join(stagingRoot, "frames/normal"), { recursive: true }),
    mkdir(path.join(stagingRoot, "frames/paused"), { recursive: true }),
    mkdir(path.join(stagingRoot, "frames/resumed"), { recursive: true }),
    mkdir(path.dirname(videoPath), { recursive: true }),
    mkdir(rawVideoRoot, { recursive: true })
  ]);
  const entrypointBytes = await readFile(path.resolve("dist/index.html"));
  server = await startStaticBuildServer();
  browser = await chromium.launch({
    headless: true,
    args: [
      "--disable-background-timer-throttling",
      "--disable-backgrounding-occluded-windows",
      "--disable-renderer-backgrounding"
    ]
  });
  const browserVersion = browser.version();
  context = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: 1,
    locale: "zh-CN",
    colorScheme: "dark",
    reducedMotion: "no-preference",
    recordVideo: {
      dir: rawVideoRoot,
      size: VIEWPORT
    }
  });
  const page = await context.newPage();
  video = page.video();
  if (!video) throw new Error("Playwright did not create an evidence video");

  const pageErrors: Array<{ readonly atIso: string; readonly message: string }> = [];
  const consoleErrors: Array<{
    readonly atIso: string;
    readonly message: string;
    readonly location: {
      readonly url: string;
      readonly lineNumber: number;
      readonly columnNumber: number;
    };
  }> = [];
  const requestFailures: Array<{
    readonly atIso: string;
    readonly url: string;
    readonly errorText: string | null;
  }> = [];
  page.on("pageerror", (error) => {
    pageErrors.push({ atIso: new Date().toISOString(), message: error.message });
  });
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    consoleErrors.push({
      atIso: new Date().toISOString(),
      message: message.text(),
      location: message.location()
    });
  });
  page.on("requestfailed", (request) => {
    requestFailures.push({
      atIso: new Date().toISOString(),
      url: request.url(),
      errorText: request.failure()?.errorText ?? null
    });
  });

  await page.addInitScript({
    content: "globalThis.__name = globalThis.__name || function(value) { return value; };"
  });
  await installFixtureAndOpenDefaultRoute(page, server.origin, fixture);
  await page.mouse.move(VIEWPORT.width - 2, VIEWPORT.height - 2);
  const readyState = await readBrowserDatasetSnapshot(page);

  // Establish an exact tick boundary without a private runtime hook. The
  // public pause control freezes the real default loop and the normal
  // autosave writes that authoritative tick to the installed fixture slot.
  const calibrationPause = await pauseThroughPublicControl(page);
  const normalStartTick = await waitForSavedTickAfter(
    page,
    calibrationPause.afterEpochMs
  );
  const normalResume = await resumeThroughPublicControl(page);
  const normalFrames = await captureTimedFrames(
    page,
    stagingRoot,
    "normal",
    NORMAL_DURATION_MS,
    NORMAL_FRAME_COUNT
  );
  const normalPause = await pauseThroughPublicControl(page);
  const normalEndTick = await waitForSavedTickAfter(
    page,
    normalPause.afterEpochMs
  );

  const pausedFrames = await captureTimedFrames(
    page,
    stagingRoot,
    "paused",
    PAUSED_DURATION_MS,
    PAUSED_FRAME_COUNT
  );
  const pauseHoldEndTick = await readSavedTick(page);

  const resumedAction = await resumeThroughPublicControl(page);
  const resumedFrames = await captureTimedFrames(
    page,
    stagingRoot,
    "resumed",
    RESUMED_DURATION_MS,
    RESUMED_FRAME_COUNT
  );
  const resumedPause = await pauseThroughPublicControl(page);
  const resumedEndTick = await waitForSavedTickAfter(
    page,
    resumedPause.afterEpochMs
  );
  const finalState = await readBrowserDatasetSnapshot(page);

  await context.close();
  context = null;
  await video.saveAs(videoPath);
  await rm(rawVideoRoot, { recursive: true, force: true });

  const enrichedNormal = await addPixelDifferences(stagingRoot, normalFrames);
  const enrichedPaused = await addPixelDifferences(stagingRoot, pausedFrames);
  const enrichedResumed = await addPixelDifferences(stagingRoot, resumedFrames);
  const pausedHoldDifference = await compareFirstAndLast(
    stagingRoot,
    pausedFrames
  );
  const normalTickWindow = tickWindowEvidence(
    normalStartTick.tick,
    normalEndTick.tick,
    normalPause.midpointEpochMs - normalResume.midpointEpochMs
  );
  const resumedTickWindow = tickWindowEvidence(
    normalEndTick.tick,
    resumedEndTick.tick,
    resumedPause.midpointEpochMs - resumedAction.midpointEpochMs
  );
  const pausedTickStable = pauseHoldEndTick.tick === normalEndTick.tick;
  const videoBytes = await readFile(videoPath);
  const videoSha256 = sha256(videoBytes);
  const report = buildBeltMotionReport({
    outputRoot: OUTPUT_ROOT,
    entrypointSha256: sha256(entrypointBytes),
    browserVersion,
    fixture,
    captureContract: {
      viewport: VIEWPORT,
      normalDurationMs: NORMAL_DURATION_MS,
      normalFrameCount: NORMAL_FRAME_COUNT,
      pausedDurationMs: PAUSED_DURATION_MS,
      pausedFrameCount: PAUSED_FRAME_COUNT,
      resumedDurationMs: RESUMED_DURATION_MS,
      resumedFrameCount: RESUMED_FRAME_COUNT
    },
    checkpoints: {
      readyState,
      calibrationPause,
      normalStartTick,
      normalResume,
      normalPause,
      normalEndTick,
      pauseHoldEndTick,
      resumedAction,
      resumedPause,
      resumedEndTick,
      finalState
    },
    simulation: {
      normal: normalTickWindow,
      resumed: resumedTickWindow,
      pausedTickStable
    },
    frames: {
      normal: enrichedNormal,
      paused: enrichedPaused,
      resumed: enrichedResumed,
      pausedHoldDifference
    },
    video: {
      file: path.relative(stagingRoot, videoPath),
      sha256: videoSha256,
      bytes: videoBytes.byteLength
    },
    browserIssues: { pageErrors, consoleErrors, requestFailures }
  });
  await writeFile(
    path.join(stagingRoot, "manifest.json"),
    `${JSON.stringify(report.manifest, null, 2)}\n`,
    "utf8"
  );
  await publishBeltMotionStaging(stagingRoot, OUTPUT_ROOT);
  published = true;
  console.log(
    JSON.stringify(
      {
        status: report.integrityPassed
          ? "complete"
          : "complete-with-integrity-failures",
        output: OUTPUT_ROOT,
        frames: report.frameCount,
        videoSha256,
        normal: normalTickWindow,
        pausedTickStable,
        resumed: resumedTickWindow,
        changedNormalPairs: report.changedNormalPairs,
        pageErrors: pageErrors.length,
        consoleErrors: consoleErrors.length
      },
      null,
      2
    )
  );
  if (!report.integrityPassed) process.exitCode = 1;
} catch (error) {
  if (!published) await rm(stagingRoot, { recursive: true, force: true });
  throw error;
} finally {
  if (context) await context.close();
  if (browser) await browser.close();
  if (server) await closeStaticBuildServer(server.server);
}

function evidenceRoundId(environmentName: string, fallback: string): string {
  const value = process.env[environmentName] ?? fallback;
  if (!/^r-[a-z0-9-]+$/.test(value)) {
    throw new Error(`${environmentName} must use lowercase r-<kebab-case>`);
  }
  return value;
}
