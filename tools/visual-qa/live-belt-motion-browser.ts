import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Locator, Page } from "@playwright/test";
import {
  readBrowserDatasetSnapshot,
  type BeltMotionPhase,
  type BrowserDatasetSnapshot
} from "./capture-belt-motion-evidence-browser";
import { sha256 } from "./capture-belt-motion-evidence-model";
import { installVisualFixture, readInstalledVisualFixture } from "./browser-fixture-storage";
import { worldCellCenter, type ScreenTransform } from "./live-belt-motion-geometry";
import type { LiveBeltMotionFixture } from "./live-belt-motion-fixture";
import type { PixelRect } from "./live-belt-motion-pixels";

export type LiveMotionEvidencePhase =
  | BeltMotionPhase
  | "dense-continuity";

export interface LiveMotionCaptureGeometry {
  readonly transform: ScreenTransform;
  readonly crop: PixelRect;
  readonly emptyTrackRoi: PixelRect;
}

export interface LiveMotionFrame {
  readonly phase: LiveMotionEvidencePhase;
  readonly index: number;
  readonly targetElapsedMs: number;
  readonly actualElapsedMs: number;
  readonly file: string;
  readonly sha256: string;
  readonly bytes: number;
  readonly timingSource:
    | "browser-performance-before-pixel-read"
    | "decoded-video-pts";
  readonly state: BrowserDatasetSnapshot;
}

export interface ContinuousCanvasRecording {
  readonly base64: string;
  readonly mimeType: "video/webm;codecs=vp9";
  readonly targetFps: 60;
  readonly observedDurationMs: number;
}

export async function startContinuousCanvasRecording(
  page: Page
): Promise<void> {
  const result = await page.locator('canvas[data-world-ready="true"]').evaluate(
    (source) => {
      try {
        if (!(source instanceof HTMLCanvasElement)) {
          throw new Error("World renderer target is not a canvas");
        }
        const mimeType = "video/webm;codecs=vp9" as const;
        if (!MediaRecorder.isTypeSupported(mimeType)) {
          throw new Error(`MediaRecorder does not support ${mimeType}`);
        }
        const evidence = source as HTMLCanvasElement & {
          __fluxloomContinuousMotion?: {
            readonly recorder: MediaRecorder;
            readonly stream: MediaStream;
            readonly chunks: Blob[];
            readonly startedAt: number;
            readonly stopped: Promise<void>;
          };
        };
        if (evidence.__fluxloomContinuousMotion) {
          throw new Error("Continuous motion recording is already active");
        }
        const stream = source.captureStream(60);
        const chunks: Blob[] = [];
        const recorder = new MediaRecorder(stream, {
          mimeType,
          videoBitsPerSecond: 8_000_000
        });
        const stopped = new Promise<void>((resolve, reject) => {
          recorder.ondataavailable = (event) => {
            if (event.data.size > 0) chunks.push(event.data);
          };
          recorder.onerror = () => reject(
            new Error("Canvas MediaRecorder emitted an error")
          );
          recorder.onstop = () => resolve();
        });
        evidence.__fluxloomContinuousMotion = {
          recorder,
          stream,
          chunks,
          startedAt: performance.now(),
          stopped
        };
        recorder.start(250);
        return { ok: true as const };
      } catch (error) {
        return {
          ok: false as const,
          error: error instanceof Error
            ? `${error.name}: ${error.message}`
            : String(error)
        };
      }
    }
  );
  if (!result.ok) {
    throw new Error(`Continuous canvas recording setup failed: ${result.error}`);
  }
}

export async function stopContinuousCanvasRecording(
  page: Page
): Promise<ContinuousCanvasRecording> {
  const result = await page.locator('canvas[data-world-ready="true"]').evaluate(
    async (source) => {
      try {
        const evidence = source as HTMLCanvasElement & {
          __fluxloomContinuousMotion?: {
            readonly recorder: MediaRecorder;
            readonly stream: MediaStream;
            readonly chunks: Blob[];
            readonly startedAt: number;
            readonly stopped: Promise<void>;
          };
        };
        const recording = evidence.__fluxloomContinuousMotion;
        if (!recording) throw new Error("Continuous motion recording was not started");
        recording.recorder.stop();
        await recording.stopped;
        const observedDurationMs = performance.now() - recording.startedAt;
        for (const track of recording.stream.getTracks()) track.stop();
        const mimeType = "video/webm;codecs=vp9" as const;
        const blob = new Blob(recording.chunks, { type: mimeType });
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onerror = () => reject(
            reader.error ?? new Error("Continuous WebM read failed")
          );
          reader.onload = () => {
            if (typeof reader.result !== "string") {
              reject(new Error("Continuous WebM data URL was not a string"));
              return;
            }
            resolve(reader.result);
          };
          reader.readAsDataURL(blob);
        });
        delete evidence.__fluxloomContinuousMotion;
        return {
          ok: true as const,
          base64: dataUrl.split(",")[1] ?? "",
          mimeType,
          targetFps: 60 as const,
          observedDurationMs
        };
      } catch (error) {
        return {
          ok: false as const,
          error: error instanceof Error
            ? `${error.name}: ${error.message}`
            : String(error)
        };
      }
    }
  );
  if (!result.ok) {
    throw new Error(`Continuous canvas recording stop failed: ${result.error}`);
  }
  if (!result.base64) throw new Error("Continuous canvas WebM was empty");
  return result;
}

export async function prepareLiveCanvasPresentationCapture(
  page: Page
): Promise<void> {
  const canvas = page.locator('canvas[data-world-ready="true"]');
  const result = await canvas.evaluate(async (source) => {
    try {
      if (!(source instanceof HTMLCanvasElement) || !("ImageCapture" in globalThis)) {
        throw new Error("Presented canvas capture is unsupported");
      }
      const evidence = source as HTMLCanvasElement & {
        __fluxloomEvidenceTrack?: CanvasCaptureMediaStreamTrack;
        __fluxloomEvidenceCapture?: ImageCapture;
      };
      evidence.__fluxloomEvidenceTrack?.stop();
      const warmup = document.createElement("canvas");
      warmup.width = source.width;
      warmup.height = source.height;
      warmup.getContext("2d")?.drawImage(source, 0, 0);
      const bitmap = await createImageBitmap(source);
      bitmap.close();
      const track = source.captureStream(0).getVideoTracks()[0] as
        | CanvasCaptureMediaStreamTrack
        | undefined;
      if (!track) throw new Error("Canvas capture stream has no video track");
      const capture = new ImageCapture(track);
      evidence.__fluxloomEvidenceTrack = track;
      evidence.__fluxloomEvidenceCapture = capture;
      track.requestFrame();
      const frame = await capture.grabFrame();
      frame.close();
      return { ok: true as const };
    } catch (error) {
      return {
        ok: false as const,
        error: error instanceof Error
          ? `${error.name}: ${error.message}`
          : `non-Error rejection: ${String(error)}`
      };
    }
  });
  if (!result.ok) throw new Error(`Canvas capture setup failed: ${result.error}`);
}

export async function stopLiveCanvasPresentationCapture(
  page: Page
): Promise<void> {
  await page.locator('canvas[data-world-ready="true"]').evaluate((source) => {
    const evidence = source as HTMLCanvasElement & {
      __fluxloomEvidenceTrack?: MediaStreamTrack;
      __fluxloomEvidenceCapture?: ImageCapture;
    };
    evidence.__fluxloomEvidenceTrack?.stop();
    delete evidence.__fluxloomEvidenceTrack;
    delete evidence.__fluxloomEvidenceCapture;
  });
}

export async function installLiveFixtureAndOpenDefaultRoute(
  page: Page,
  origin: string,
  fixture: LiveBeltMotionFixture
): Promise<void> {
  await page.goto(`${origin}/fixture`);
  await installVisualFixture(page, fixture.serialized, fixture.id);
  if ((await readInstalledVisualFixture(page)) !== fixture.serialized) {
    throw new Error("Live belt fixture failed canonical read-back");
  }
  await page.goto(`${origin}/`, { waitUntil: "networkidle" });
  const canvas = page.locator('canvas[data-world-ready="true"]');
  await canvas.waitFor({ state: "visible" });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
    });
  });
  const state = await readBrowserDatasetSnapshot(page);
  if (
    state.locationSearch !== "" ||
    state.root.visualQaReady !== undefined ||
    state.root.beltRenderMode !== "continuous-v1" ||
    state.speedText !== "1×" ||
    state.primaryControl.ariaPressed !== "false" ||
    state.viewport.width !== 1440 ||
    state.viewport.height !== 900 ||
    state.viewport.devicePixelRatio !== 1 ||
    state.reducedMotion
  ) {
    throw new Error(`Live belt runtime contract mismatch: ${JSON.stringify(state)}`);
  }
}

export function liveMotionCaptureGeometry(
  state: BrowserDatasetSnapshot,
  fixture: LiveBeltMotionFixture
): LiveMotionCaptureGeometry {
  const transform = transformFromState(state);
  const points = [
    ...fixture.route.map((cell) => worldCellCenter(cell, transform)),
    worldCellCenter(fixture.emptyTrackProbe, transform)
  ];
  const margin = 42;
  const minimumX = Math.min(...points.map(({ x }) => x));
  const maximumX = Math.max(...points.map(({ x }) => x));
  const minimumY = Math.min(...points.map(({ y }) => y));
  const maximumY = Math.max(...points.map(({ y }) => y));
  const crop: PixelRect = {
    x: Math.max(0, Math.floor(minimumX - margin)),
    y: Math.max(0, Math.floor(minimumY - margin)),
    width: Math.min(1440, Math.ceil(maximumX + margin)) -
      Math.max(0, Math.floor(minimumX - margin)),
    height: Math.min(900, Math.ceil(maximumY + margin)) -
      Math.max(0, Math.floor(minimumY - margin))
  };
  const probe = worldCellCenter(fixture.emptyTrackProbe, transform);
  return {
    transform,
    crop,
    emptyTrackRoi: {
      x: Math.round(probe.x - crop.x - 22),
      y: Math.round(probe.y - crop.y - 12),
      width: 44,
      height: 24
    }
  };
}

export async function captureLiveMotionFrames(
  page: Page,
  outputRoot: string,
  phase: LiveMotionEvidencePhase,
  durationMs: number,
  frameCount: number,
  geometry: LiveMotionCaptureGeometry
): Promise<readonly LiveMotionFrame[]> {
  if (durationMs <= 0 || frameCount < 2) {
    throw new Error("Live motion capture needs positive time and two frames");
  }
  const phaseRoot = path.join(outputRoot, "frames", phase);
  await mkdir(phaseRoot, { recursive: true });
  const startedAt = Date.now();
  const frames: LiveMotionFrame[] = [];
  const canvas = page.locator('canvas[data-world-ready="true"]');
  for (let index = 0; index < frameCount; index += 1) {
    const targetElapsedMs = Math.round(durationMs * index / (frameCount - 1));
    const waitMs = startedAt + targetElapsedMs - Date.now();
    if (waitMs > 0) await page.waitForTimeout(waitMs);
    const state = await readBrowserDatasetSnapshot(page);
    assertStableTransform(state, geometry.transform);
    let canvasBytes: Buffer;
    try {
      canvasBytes = await readCanvasPixels(
        canvas,
        phase !== "paused",
        geometry.crop
      );
    } catch (error) {
      throw new Error(
        `Raw canvas capture failed for ${phase} frame ${index}: ${
          error instanceof Error ? error.message : String(error)
        }`
      );
    }
    const cropped = canvasBytes;
    const filename = `frame-${String(index).padStart(3, "0")}--${String(
      targetElapsedMs
    ).padStart(5, "0")}ms.png`;
    const filePath = path.join(phaseRoot, filename);
    await writeFile(filePath, cropped);
    frames.push({
      phase,
      index,
      targetElapsedMs,
      actualElapsedMs: Date.now() - startedAt,
      file: path.relative(outputRoot, filePath),
      sha256: sha256(cropped),
      bytes: cropped.byteLength,
      timingSource: "browser-performance-before-pixel-read",
      state
    });
  }
  return frames;
}

async function readCanvasPixels(
  canvas: Locator,
  requestFreshFrame: boolean,
  crop: PixelRect
): Promise<Buffer> {
  const result = await canvas.evaluate(async (source, options) => {
    try {
      if (!(source instanceof HTMLCanvasElement)) {
        throw new Error("World renderer target is not a canvas");
      }
      const evidence = source as HTMLCanvasElement & {
        __fluxloomEvidenceTrack?: CanvasCaptureMediaStreamTrack;
        __fluxloomEvidenceCapture?: ImageCapture;
      };
      const track = evidence.__fluxloomEvidenceTrack;
      const capture = evidence.__fluxloomEvidenceCapture;
      if (!track || !capture) throw new Error("Canvas capture was not prepared");
      for (let attempt = 0; attempt < 3; attempt += 1) {
        try {
          if (options.fresh) track.requestFrame();
          const frame = await capture.grabFrame();
          const copy = document.createElement("canvas");
          copy.width = options.crop.width;
          copy.height = options.crop.height;
          const context = copy.getContext("2d", { alpha: false });
          if (!context) throw new Error("Could not create canvas evidence context");
          context.drawImage(
            frame,
            options.crop.x,
            options.crop.y,
            options.crop.width,
            options.crop.height,
            0,
            0,
            options.crop.width,
            options.crop.height
          );
          frame.close();
          return { ok: true as const, dataUrl: copy.toDataURL("image/png") };
        } catch {
          await new Promise<void>((resolve) => setTimeout(resolve, 20));
        }
      }
      throw new Error("ImageCapture rejected three presented-frame attempts");
    } catch (error) {
      return {
        ok: false as const,
        error: error instanceof Error
          ? `${error.name}: ${error.message}`
          : `non-Error rejection: ${String(error)}`
      };
    }
  }, { fresh: requestFreshFrame, crop });
  if (!result.ok) throw new Error(`Canvas presentation capture failed: ${result.error}`);
  const match = /^data:image\/png;base64,(.+)$/.exec(result.dataUrl);
  if (!match?.[1]) throw new Error("Canvas evidence did not return PNG bytes");
  return Buffer.from(match[1], "base64");
}

function transformFromState(state: BrowserDatasetSnapshot): ScreenTransform {
  const zoom = Number(state.canvas.worldZoom);
  const worldX = Number(state.canvas.worldX);
  const worldY = Number(state.canvas.worldY);
  if (zoom !== 1 || !Number.isFinite(worldX) || !Number.isFinite(worldY)) {
    throw new Error(`Unexpected live belt camera transform ${zoom}/${worldX}/${worldY}`);
  }
  return { zoom, worldX, worldY };
}

function assertStableTransform(
  state: BrowserDatasetSnapshot,
  expected: ScreenTransform
): void {
  const actual = transformFromState(state);
  if (
    actual.zoom !== expected.zoom ||
    actual.worldX !== expected.worldX ||
    actual.worldY !== expected.worldY
  ) {
    throw new Error(`Camera moved during live belt capture: ${JSON.stringify(actual)}`);
  }
}
