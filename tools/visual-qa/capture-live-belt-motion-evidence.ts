import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium, type Browser, type BrowserContext } from "@playwright/test";
import {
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
  readSavedTick,
  waitForSavedTickAfter
} from "./capture-belt-motion-evidence-storage";
import { analyzeLiveBeltMotion } from "./live-belt-motion-analysis";
import { writeLiveMotionHashLedger } from "./live-belt-motion-artifacts";
import {
  captureLiveMotionFrames,
  installLiveFixtureAndOpenDefaultRoute,
  liveMotionCaptureGeometry,
  prepareLiveCanvasPresentationCapture,
  startContinuousCanvasRecording,
  stopContinuousCanvasRecording,
  stopLiveCanvasPresentationCapture
} from "./live-belt-motion-browser";
import { createLiveBeltMotionFixture } from "./live-belt-motion-fixture";
import {
  extractDenseContinuityFrames,
  writeContinuousBeltMotionVideo
} from "./live-belt-motion-video";
import {
  buildLiveBeltMotionReport,
  type LiveMotionBrowserIssues
} from "./live-belt-motion-report";
import {
  closeStaticBuildServer,
  startStaticBuildServer
} from "../runtime-benchmark/static-build-server";

const ROUND_ID = evidenceRoundId(
  process.env.FLUXLOOM_LIVE_BELT_MOTION_ROUND ??
    "r-live-belt-motion-20260803"
);
const OUTPUT_ROOT = path.resolve("artifacts", "visual-qa", ROUND_ID);
const VIEWPORT = { width: 1440, height: 900 } as const;
const CAPTURE_PLAN = {
  denseRunningMs: 46_000,
  continuousPausedMs: 1_000,
  continuousResumedMs: 2_000,
  denseDecodeFps: 6,
  continuousFixtureReset: true
} as const;
const fixture = createLiveBeltMotionFixture();
const stagingRoot = await createBeltMotionStagingRoot(OUTPUT_ROOT);
let browser: Browser | null = null;
let context: BrowserContext | null = null;
let server: Awaited<ReturnType<typeof startStaticBuildServer>> | null = null;
let published = false;

try {
  await Promise.all([
    mkdir(path.join(stagingRoot, "analysis"), { recursive: true }),
    mkdir(path.join(stagingRoot, "video"), { recursive: true })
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
    reducedMotion: "no-preference"
  });
  const page = await context.newPage();
  const browserIssues: {
    pageErrors: Array<{ atIso: string; message: string }>;
    consoleErrors: Array<{
      atIso: string;
      message: string;
      location: { url: string; lineNumber: number; columnNumber: number };
    }>;
    requestFailures: Array<{ atIso: string; url: string; errorText: string | null }>;
  } = { pageErrors: [], consoleErrors: [], requestFailures: [] };
  page.on("pageerror", (error) => {
    browserIssues.pageErrors.push({ atIso: new Date().toISOString(), message: error.message });
  });
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    browserIssues.consoleErrors.push({
      atIso: new Date().toISOString(),
      message: message.text(),
      location: message.location()
    });
  });
  page.on("requestfailed", (request) => {
    browserIssues.requestFailures.push({
      atIso: new Date().toISOString(),
      url: request.url(),
      errorText: request.failure()?.errorText ?? null
    });
  });

  await page.addInitScript({
    content: "globalThis.__name = globalThis.__name || function(value) { return value; };"
  });
  await installLiveFixtureAndOpenDefaultRoute(page, server.origin, fixture);
  await page.mouse.move(VIEWPORT.width - 2, VIEWPORT.height - 2);
  const ready = await readBrowserDatasetSnapshot(page);
  const geometry = liveMotionCaptureGeometry(ready, fixture);

  const calibrationPause = await pauseThroughPublicControl(page);
  const normalStartTick = await waitForSavedTickAfter(page, calibrationPause.afterEpochMs);
  const normalResume = await resumeThroughPublicControl(page);
  await prepareLiveCanvasPresentationCapture(page);
  const normal = await captureLiveMotionFrames(
    page, stagingRoot, "normal", 8_000, 21, geometry
  );
  const normalPause = await pauseThroughPublicControl(page);
  const paused = await captureLiveMotionFrames(
    page, stagingRoot, "paused", 4_000, 5, geometry
  );
  const normalEndTick = await waitForSavedTickAfter(page, normalPause.afterEpochMs);
  const pausedEndTick = await readSavedTick(page);

  const resumedAction = await resumeThroughPublicControl(page);
  const resumed = await captureLiveMotionFrames(
    page, stagingRoot, "resumed", 4_000, 11, geometry
  );
  await stopLiveCanvasPresentationCapture(page);
  const resumedPause = await pauseThroughPublicControl(page);
  const resumedEndTick = await waitForSavedTickAfter(page, resumedPause.afterEpochMs);

  // Reinstall the identical deterministic fixture so the dense native-video
  // window starts at the route origin and can cover every declared turn.
  // PNG encoding is outside this window so it cannot throttle the evidence.
  await installLiveFixtureAndOpenDefaultRoute(page, server.origin, fixture);
  await page.mouse.move(VIEWPORT.width - 2, VIEWPORT.height - 2);
  await startContinuousCanvasRecording(page);
  await page.waitForTimeout(CAPTURE_PLAN.denseRunningMs);
  await pauseThroughPublicControl(page);
  await page.waitForTimeout(CAPTURE_PLAN.continuousPausedMs);
  await resumeThroughPublicControl(page);
  await page.waitForTimeout(CAPTURE_PLAN.continuousResumedMs);
  const continuousRecording = await stopContinuousCanvasRecording(page);
  await pauseThroughPublicControl(page);

  await context.close();
  context = null;

  const video = await writeContinuousBeltMotionVideo(
    stagingRoot,
    continuousRecording
  );
  const denseContinuity = await extractDenseContinuityFrames(
    stagingRoot,
    video,
    geometry,
    ready,
    CAPTURE_PLAN.denseRunningMs,
    CAPTURE_PLAN.denseDecodeFps
  );
  const frames = {
    "dense-continuity": denseContinuity,
    normal,
    paused,
    resumed
  } as const;
  const analysis = await analyzeLiveBeltMotion(
    stagingRoot, fixture, geometry, frames
  );
  await Promise.all([
    writeJson(path.join(stagingRoot, "analysis/empty-track-roi.json"), analysis.emptyTrack),
    writeJson(path.join(stagingRoot, "analysis/tracer-trajectory.json"), analysis.tracer),
    writeJson(
      path.join(stagingRoot, "analysis/cross-cell-turn-continuity.json"),
      analysis.continuity
    ),
    writeJson(
      path.join(stagingRoot, "analysis/pause-resume-continuity.json"),
      analysis.pauseResume
    ),
    writeJson(
      path.join(stagingRoot, "analysis/continuous-video.json"),
      video
    )
  ]);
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
  const simulation = {
    normal: normalTickWindow,
    resumed: resumedTickWindow,
    pausedTickStable: pausedEndTick.tick === normalEndTick.tick
  };
  const report = buildLiveBeltMotionReport({
    outputRoot: OUTPUT_ROOT,
    entrypointSha256: sha256(entrypointBytes),
    browserVersion,
    fixture,
    geometry,
    frames,
    analysis,
    checkpoints: {
      ready,
      calibrationPause,
      normalStartTick,
      normalResume,
      normalPause,
      normalEndTick,
      pausedEndTick,
      resumedAction,
      resumedPause,
      resumedEndTick
    },
    simulation,
    video,
    capturePlan: CAPTURE_PLAN,
    browserIssues: browserIssues as LiveMotionBrowserIssues
  });
  await writeJson(path.join(stagingRoot, "manifest.json"), report.manifest);
  const ledger = await writeLiveMotionHashLedger(stagingRoot);
  await publishBeltMotionStaging(stagingRoot, OUTPUT_ROOT);
  published = true;
  console.log(JSON.stringify({
    status: report.integrityPassed ? "complete" : "complete-with-integrity-failures",
    output: OUTPUT_ROOT,
    frameCount:
      denseContinuity.length + normal.length + paused.length + resumed.length,
    ledger,
    simulation,
    beltSurfaceMotion: analysis.emptyTrack.surfaceMotionObserved,
    tracerMotion: analysis.tracer.motionObserved,
    tracerDetectionRatio: analysis.tracer.detectionRatio,
    visitedTurns: analysis.continuity.visitedTurnCellIndices,
    denseDiscontinuityGate: analysis.continuity.dense.discontinuityGatePassed,
    pauseResumeGate: analysis.pauseResume.runtimeTransitionGatePassed,
    continuousVideo: {
      effectiveDecodedFps: video.effectiveDecodedFps,
      integrityPassed: video.integrityPassed
    }
  }, null, 2));
  if (!report.integrityPassed) process.exitCode = 1;
} catch (error) {
  if (!published) await rm(stagingRoot, { recursive: true, force: true });
  throw error;
} finally {
  if (context) await context.close();
  if (browser) await browser.close();
  if (server) await closeStaticBuildServer(server.server);
}

async function writeJson(file: string, value: unknown): Promise<void> {
  await writeFile(file, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

function evidenceRoundId(value: string): string {
  if (!/^r-[a-z0-9-]+$/.test(value)) {
    throw new Error("FLUXLOOM_LIVE_BELT_MOTION_ROUND must use lowercase r-<kebab-case>");
  }
  return value;
}
