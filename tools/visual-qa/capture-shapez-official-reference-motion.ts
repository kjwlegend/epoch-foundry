import { createHash } from "node:crypto";
import type { Page } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  exportOfficialCanvas,
  waitOfficialBrowserTime
} from "./capture-shapez-official-reference-canvas";
import {
  comparePng,
  describePng,
  type PixelCrop,
  type PngArtifact
} from "./capture-shapez-official-reference-metrics";
import type {
  MotionFrameArtifact,
  MotionSeriesMetrics,
  MotionVideoArtifact
} from "./capture-shapez-official-reference-types";

const FRAME_COUNT = 13;
const FRAME_INTERVAL_MS = 750;
const VIDEO_DURATION_MS = 10_000;
const VIDEO_TARGET_FPS = 30;
const VIDEO_MIME_TYPE = "video/webm;codecs=vp8";

export interface OfficialMotionCapture {
  readonly staticMedia: PngArtifact & {
    readonly representativeFrameIndex: number;
  };
  readonly motionVideo: MotionVideoArtifact;
  readonly motionFrames: readonly MotionFrameArtifact[];
  readonly motionPixelMetrics: MotionSeriesMetrics;
  readonly routeMotionPixelMetrics: MotionSeriesMetrics;
}

export async function captureOfficialMotion(
  page: Page,
  mainCanvasIndex: number,
  stagingRoot: string,
  motionRegion: PixelCrop
): Promise<OfficialMotionCapture> {
  const captureRoot = path.join(stagingRoot, "private", "source-captures");
  await mkdir(path.join(captureRoot, "motion"), { recursive: true });
  await waitOfficialBrowserTime(page, 2_000);

  const videoFile = "private/source-captures/cr-01-extraction-motion.webm";
  const video = await recordPublicCanvasStream(
    page,
    mainCanvasIndex,
    VIDEO_DURATION_MS,
    VIDEO_TARGET_FPS
  );
  const videoBytes = Buffer.from(video.base64, "base64");
  if (videoBytes.length < 10_000) {
    throw new Error(`Canvas motion WebM is unexpectedly small (${videoBytes.length})`);
  }
  if (video.observedDurationMs < 9_500 || video.observedDurationMs > 11_500) {
    throw new Error(
      `Canvas motion duration ${video.observedDurationMs}ms is outside 9.5-11.5s`
    );
  }
  await writeFile(path.join(stagingRoot, videoFile), videoBytes);
  const motionVideo: MotionVideoArtifact = {
    file: videoFile,
    sha256: createHash("sha256").update(videoBytes).digest("hex"),
    bytes: videoBytes.length,
    mimeType: video.mimeType,
    requestedDurationMs: VIDEO_DURATION_MS,
    observedDurationMs: video.observedDurationMs,
    targetFps: VIDEO_TARGET_FPS,
    canvasCaptureStreamUsed: true,
    browserMediaRecorderUsed: true
  };

  const rawFrames = await captureFrameSeries(page, mainCanvasIndex);
  const motionFrames = await writeFrameSeries(rawFrames, stagingRoot);
  const motionPixelMetrics = summarizeMotionSeries(
    rawFrames.map((frame) => frame.bytes),
    rawFrames.map((frame) => frame.observedOffsetMs),
    FRAME_INTERVAL_MS,
    null
  );
  const routeMotionPixelMetrics = summarizeMotionSeries(
    rawFrames.map((frame) => frame.bytes),
    rawFrames.map((frame) => frame.observedOffsetMs),
    FRAME_INTERVAL_MS,
    motionRegion
  );
  if (routeMotionPixelMetrics.changedTransitionCount < 6) {
    throw new Error(
      "Route-local motion evidence changed in only " +
        `${routeMotionPixelMetrics.changedTransitionCount}/` +
        `${routeMotionPixelMetrics.transitionCount} transitions`
    );
  }

  const representativeFrameIndex = Math.floor(FRAME_COUNT / 2);
  const representativeFrame = rawFrames[representativeFrameIndex];
  if (!representativeFrame) throw new Error("Representative frame is missing");
  const staticFile = "private/source-captures/cr-01-extraction-static.png";
  await writeFile(path.join(stagingRoot, staticFile), representativeFrame.bytes);

  return {
    staticMedia: {
      ...describePng(staticFile, representativeFrame.bytes),
      representativeFrameIndex
    },
    motionVideo,
    motionFrames,
    motionPixelMetrics,
    routeMotionPixelMetrics
  };
}

export function summarizeMotionSeries(
  frameBytes: readonly Buffer[],
  observedOffsetsMs: readonly number[],
  requestedIntervalMs: number,
  region: PixelCrop | null
): MotionSeriesMetrics {
  if (frameBytes.length < 2 || frameBytes.length !== observedOffsetsMs.length) {
    throw new Error("Motion series requires matching arrays with at least 2 frames");
  }
  const transitions = frameBytes.slice(1).map((frame, index) => ({
    ...comparePng(frameBytes[index] ?? frame, frame, region ?? undefined),
    fromFrame: index,
    toFrame: index + 1,
    elapsedMs:
      (observedOffsetsMs[index + 1] ?? 0) -
      (observedOffsetsMs[index] ?? 0)
  }));
  const changedTransitions = transitions.filter(
    (transition) => transition.mismatchPixelCount > 0
  );
  const observedDurationMs =
    (observedOffsetsMs.at(-1) ?? 0) - (observedOffsetsMs[0] ?? 0);
  return {
    requestedDurationMs: (frameBytes.length - 1) * requestedIntervalMs,
    observedDurationMs,
    requestedIntervalMs,
    transitionCount: transitions.length,
    changedTransitionCount: changedTransitions.length,
    maximumMismatchRatio: Math.max(
      ...transitions.map((transition) => transition.mismatchRatio)
    ),
    meanMismatchRatio:
      transitions.reduce(
        (total, transition) => total + transition.mismatchRatio,
        0
      ) / transitions.length,
    transitions,
    region
  };
}

async function captureFrameSeries(page: Page, mainCanvasIndex: number) {
  const motionStart = await page.evaluate(() => performance.now());
  const frames: Array<{
    readonly bytes: Buffer;
    readonly observedOffsetMs: number;
    readonly capturedAt: string;
  }> = [];
  for (let frameIndex = 0; frameIndex < FRAME_COUNT; frameIndex += 1) {
    const target = motionStart + frameIndex * FRAME_INTERVAL_MS;
    await page.waitForFunction(
      (targetTime) => performance.now() >= targetTime,
      target,
      { polling: "raf", timeout: 3_000 }
    );
    const observed = await page.evaluate(() => performance.now());
    frames.push({
      bytes: await exportOfficialCanvas(page, mainCanvasIndex),
      observedOffsetMs: observed - motionStart,
      capturedAt: new Date().toISOString()
    });
  }
  return frames;
}

async function writeFrameSeries(
  frames: Awaited<ReturnType<typeof captureFrameSeries>>,
  stagingRoot: string
): Promise<MotionFrameArtifact[]> {
  const artifacts: MotionFrameArtifact[] = [];
  for (let frameIndex = 0; frameIndex < frames.length; frameIndex += 1) {
    const frame = frames[frameIndex];
    if (!frame) throw new Error(`Missing captured frame ${frameIndex}`);
    const file =
      `private/source-captures/motion/frame-${String(frameIndex).padStart(3, "0")}.png`;
    await writeFile(path.join(stagingRoot, file), frame.bytes);
    artifacts.push({
      ...describePng(file, frame.bytes),
      frameIndex,
      targetOffsetMs: frameIndex * FRAME_INTERVAL_MS,
      observedOffsetMs: frame.observedOffsetMs,
      capturedAt: frame.capturedAt
    });
  }
  return artifacts;
}

async function recordPublicCanvasStream(
  page: Page,
  mainCanvasIndex: number,
  durationMs: number,
  targetFps: number
): Promise<{ readonly base64: string; readonly mimeType: string; readonly observedDurationMs: number }> {
  return page.evaluate(async ({ index, duration, fps, mimeType }) => {
    const canvas = document.querySelectorAll("canvas")[index];
    if (!(canvas instanceof HTMLCanvasElement)) {
      throw new Error("Selected public canvas is not an HTMLCanvasElement");
    }
    if (typeof canvas.captureStream !== "function") {
      throw new Error("HTMLCanvasElement.captureStream is unavailable");
    }
    if (!MediaRecorder.isTypeSupported(mimeType)) {
      throw new Error(`MediaRecorder does not support ${mimeType}`);
    }
    const stream = canvas.captureStream(fps);
    const chunks: Blob[] = [];
    const startedAt = performance.now();
    const recorder = new MediaRecorder(stream, {
      mimeType,
      videoBitsPerSecond: 6_000_000
    });
    const stopped = new Promise<void>((resolve, reject) => {
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.push(event.data);
      };
      recorder.onerror = (event) => reject(
        new Error(`Canvas MediaRecorder failed: ${event.type}`)
      );
      recorder.onstop = () => resolve();
    });
    recorder.start(250);
    await new Promise<void>((resolve) => setTimeout(resolve, duration));
    recorder.stop();
    await stopped;
    for (const track of stream.getTracks()) track.stop();
    const observedDurationMs = performance.now() - startedAt;
    const blob = new Blob(chunks, { type: mimeType });
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(reader.error ?? new Error("WebM read failed"));
      reader.onload = () => {
        if (typeof reader.result !== "string") {
          reject(new Error("WebM data URL was not a string"));
          return;
        }
        resolve(reader.result);
      };
      reader.readAsDataURL(blob);
    });
    return {
      base64: dataUrl.split(",")[1] ?? "",
      mimeType: blob.type,
      observedDurationMs
    };
  }, {
    index: mainCanvasIndex,
    duration: durationMs,
    fps: targetFps,
    mimeType: VIDEO_MIME_TYPE
  });
}
