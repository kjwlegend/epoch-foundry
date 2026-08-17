import { execFileSync } from "node:child_process";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { sha256 } from "./capture-belt-motion-evidence-model";
import type {
  BrowserDatasetSnapshot
} from "./capture-belt-motion-evidence-browser";
import type {
  LiveMotionCaptureGeometry,
  LiveMotionFrame,
  ContinuousCanvasRecording
} from "./live-belt-motion-browser";

export interface ContinuousBeltMotionVideo {
  readonly file: string;
  readonly sha256: string;
  readonly bytes: number;
  readonly durationMs: number;
  readonly observedRecorderDurationMs: number;
  readonly codec: "vp9";
  readonly width: number;
  readonly height: number;
  readonly decodedFrameCount: number;
  readonly effectiveDecodedFps: number;
  readonly targetCaptureFps: 60;
  readonly minimumAcceptedFps: 20;
  readonly browserMediaRecorderUsed: true;
  readonly sampledFrameReconstruction: false;
  readonly integrityPassed: boolean;
}

export async function writeContinuousBeltMotionVideo(
  root: string,
  recording: ContinuousCanvasRecording
): Promise<ContinuousBeltMotionVideo> {
  const outputPath = path.join(root, "video", "live-belt-motion-continuous.webm");
  const bytes = Buffer.from(recording.base64, "base64");
  if (bytes.byteLength === 0) throw new Error("Continuous belt WebM is empty");
  await writeFile(outputPath, bytes);
  const probe = probeVideo(outputPath);
  const effectiveDecodedFps = probe.decodedFrameCount / (probe.durationMs / 1_000);
  const minimumAcceptedFps = 20 as const;
  const integrityPassed =
    probe.codec === "vp9" &&
    probe.width === 1440 &&
    probe.height === 900 &&
    probe.decodedFrameCount > 0 &&
    effectiveDecodedFps >= minimumAcceptedFps &&
    Math.abs(probe.durationMs - recording.observedDurationMs) <= 1_500;
  return {
    file: path.relative(root, outputPath),
    sha256: sha256(bytes),
    bytes: bytes.byteLength,
    durationMs: Math.round(probe.durationMs),
    observedRecorderDurationMs: Math.round(recording.observedDurationMs),
    codec: "vp9",
    width: probe.width,
    height: probe.height,
    decodedFrameCount: probe.decodedFrameCount,
    effectiveDecodedFps: round(effectiveDecodedFps, 3),
    targetCaptureFps: recording.targetFps,
    minimumAcceptedFps,
    browserMediaRecorderUsed: true,
    sampledFrameReconstruction: false,
    integrityPassed
  };
}

export async function extractDenseContinuityFrames(
  root: string,
  video: ContinuousBeltMotionVideo,
  geometry: LiveMotionCaptureGeometry,
  referenceState: BrowserDatasetSnapshot,
  durationMs = 5_000,
  framesPerSecond = 10
): Promise<readonly LiveMotionFrame[]> {
  const frameRoot = path.join(root, "frames", "dense-continuity");
  await mkdir(frameRoot, { recursive: true });
  const inputPath = path.join(root, video.file);
  const outputPattern = path.join(frameRoot, "frame-%03d.png");
  execFileSync("ffmpeg", [
    "-hide_banner",
    "-loglevel", "error",
    "-i", inputPath,
    "-t", String(durationMs / 1_000),
    "-vf",
    `crop=${geometry.crop.width}:${geometry.crop.height}:${geometry.crop.x}:${geometry.crop.y},fps=${framesPerSecond}`,
    "-start_number", "0",
    "-y",
    outputPattern
  ], { stdio: "ignore" });
  const files = (await readdir(frameRoot))
    .filter((file) => /^frame-\d{3}\.png$/.test(file))
    .sort();
  if (files.length < Math.floor(durationMs / 1_000 * framesPerSecond) - 1) {
    throw new Error(
      `Dense decoded window produced ${files.length} frames; expected at least ${
        Math.floor(durationMs / 1_000 * framesPerSecond) - 1
      }`
    );
  }
  return Promise.all(files.map(async (filename, index): Promise<LiveMotionFrame> => {
    const filePath = path.join(frameRoot, filename);
    const bytes = await readFile(filePath);
    const elapsedMs = index * 1_000 / framesPerSecond;
    return {
      phase: "dense-continuity",
      index,
      targetElapsedMs: elapsedMs,
      actualElapsedMs: elapsedMs,
      file: path.relative(root, filePath),
      sha256: sha256(bytes),
      bytes: bytes.byteLength,
      timingSource: "decoded-video-pts",
      state: {
        ...referenceState,
        browserEpochMs: elapsedMs,
        pagePerformanceMs: elapsedMs
      }
    };
  }));
}

function probeVideo(file: string): {
  readonly codec: string;
  readonly width: number;
  readonly height: number;
  readonly decodedFrameCount: number;
  readonly durationMs: number;
} {
  const raw = execFileSync("ffprobe", [
    "-v", "error",
    "-count_frames",
    "-select_streams", "v:0",
    "-show_entries", "stream=codec_name,width,height,nb_read_frames:format=duration",
    "-of", "json",
    file
  ], { encoding: "utf8" });
  const parsed = JSON.parse(raw) as {
    readonly streams?: readonly {
      readonly codec_name?: string;
      readonly width?: number;
      readonly height?: number;
      readonly nb_read_frames?: string;
    }[];
    readonly format?: { readonly duration?: string };
  };
  const stream = parsed.streams?.[0];
  const width = stream?.width ?? Number.NaN;
  const height = stream?.height ?? Number.NaN;
  const decodedFrameCount = Number.parseInt(stream?.nb_read_frames ?? "", 10);
  let durationSeconds = Number(parsed.format?.duration);
  if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) {
    durationSeconds = probePacketDurationSeconds(file);
  }
  if (
    !stream?.codec_name ||
    !Number.isSafeInteger(width) ||
    !Number.isSafeInteger(height) ||
    !Number.isSafeInteger(decodedFrameCount) ||
    decodedFrameCount <= 0 ||
    !Number.isFinite(durationSeconds) ||
    durationSeconds <= 0
  ) {
    throw new Error(`Invalid continuous WebM probe: ${raw}`);
  }
  return {
    codec: stream.codec_name,
    width,
    height,
    decodedFrameCount,
    durationMs: durationSeconds * 1_000
  };
}

function probePacketDurationSeconds(file: string): number {
  const raw = execFileSync("ffprobe", [
    "-v", "error",
    "-select_streams", "v:0",
    "-show_entries", "packet=pts_time,duration_time",
    "-of", "csv=p=0",
    file
  ], { encoding: "utf8", maxBuffer: 8 * 1024 * 1024 });
  let maximum = 0;
  for (const line of raw.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const [ptsText, durationText] = line.split(",");
    const pts = Number(ptsText);
    const duration = Number(durationText);
    if (!Number.isFinite(pts)) continue;
    maximum = Math.max(maximum, pts + (Number.isFinite(duration) ? duration : 0));
  }
  if (maximum <= 0) {
    throw new Error("Continuous WebM packets did not expose a positive timeline");
  }
  return maximum;
}

function round(value: number, digits: number): number {
  const scale = 10 ** digits;
  return Math.round(value * scale) / scale;
}
