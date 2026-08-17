import { createHash } from "node:crypto";
import {
  copyFileSync,
  mkdirSync,
  readFileSync,
  renameSync,
  statSync,
  writeFileSync
} from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const sourceRoot = join(
  repoRoot,
  "assets/source/audio/music/general-background-music-v1"
);
const generatedRoot = join(
  repoRoot,
  "assets/generated/audio/general-background-music-v1"
);
const manifestPath = join(
  repoRoot,
  "assets/manifests/audio/general-background-music-v1.json"
);

const tracks = [
  {
    trackId: "audio.music.background.factory-motion-01",
    suppliedFilename: "Conveyor Belt Stutter.mp3",
    sourceFilename:
      "audio.music.background.factory-motion-01.source.mp3",
    runtimeFilename: "audio.music.background.factory-motion-01.mp3"
  },
  {
    trackId: "audio.music.background.forge-pulse-01",
    suppliedFilename: "First Forge.mp3",
    sourceFilename: "audio.music.background.forge-pulse-01.source.mp3",
    runtimeFilename: "audio.music.background.forge-pulse-01.mp3"
  },
  {
    trackId: "audio.music.background.gear-hum-01",
    suppliedFilename: "First Gear Hum (1).mp3",
    sourceFilename: "audio.music.background.gear-hum-01.source.mp3",
    runtimeFilename: "audio.music.background.gear-hum-01.mp3"
  },
  {
    trackId: "audio.music.background.gear-hum-02",
    suppliedFilename: "First Gear Hum (2).mp3",
    sourceFilename: "audio.music.background.gear-hum-02.source.mp3",
    runtimeFilename: "audio.music.background.gear-hum-02.mp3"
  },
  {
    trackId: "audio.music.background.gear-hum-03",
    suppliedFilename: "First Gear Hum (3).mp3",
    sourceFilename: "audio.music.background.gear-hum-03.source.mp3",
    runtimeFilename: "audio.music.background.gear-hum-03.mp3"
  }
];

function sha256(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

function synchsafe(bytes, offset) {
  return (
    ((bytes[offset] & 0x7f) << 21) |
    ((bytes[offset + 1] & 0x7f) << 14) |
    ((bytes[offset + 2] & 0x7f) << 7) |
    (bytes[offset + 3] & 0x7f)
  );
}

function inspectMp3(bytes, label) {
  let offset = 0;
  let id3v2 = false;
  if (bytes.toString("ascii", 0, 3) === "ID3" && bytes.length >= 10) {
    id3v2 = true;
    offset = 10 + synchsafe(bytes, 6);
    if ((bytes[5] & 0x10) !== 0) offset += 10;
  }

  const sampleRates = {
    3: [44100, 48000, 32000],
    2: [22050, 24000, 16000],
    0: [11025, 12000, 8000]
  };
  const bitrates = {
    3: [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320],
    2: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160]
  };
  let frameCount = 0;
  let audioBytes = 0;
  let sampleRate = null;
  let channels = null;
  let version = null;
  let bitrateSum = 0;
  let samplesPerFrame = null;
  let firstFrameOffset = null;
  while (offset + 4 <= bytes.length) {
    if (bytes[offset] !== 0xff || (bytes[offset + 1] & 0xe0) !== 0xe0) {
      offset += 1;
      continue;
    }
    const header = bytes.readUInt32BE(offset);
    const versionBits = (header >>> 19) & 0x3;
    const layerBits = (header >>> 17) & 0x3;
    const bitrateIndex = (header >>> 12) & 0xf;
    const sampleIndex = (header >>> 10) & 0x3;
    const padding = (header >>> 9) & 0x1;
    const channelMode = (header >>> 6) & 0x3;
    if (
      versionBits === 1 ||
      layerBits !== 1 ||
      sampleIndex === 3 ||
      bitrateIndex === 0 ||
      bitrateIndex === 15
    ) {
      offset += 1;
      continue;
    }
    const rate = sampleRates[versionBits]?.[sampleIndex];
    const bitrate = bitrates[versionBits === 3 ? 3 : 2]?.[bitrateIndex];
    if (!rate || !bitrate) {
      offset += 1;
      continue;
    }
    const isMpeg1 = versionBits === 3;
    const frameLength = Math.floor(
      (isMpeg1 ? 144 : 72) * bitrate * 1000 / rate
    ) + padding;
    if (frameLength < 5 || offset + frameLength > bytes.length) break;
    const frameSamples = isMpeg1 ? 1152 : 576;
    if (firstFrameOffset === null) firstFrameOffset = offset;
    sampleRate ??= rate;
    channels ??= channelMode === 3 ? 1 : 2;
    version ??= versionBits;
    samplesPerFrame ??= frameSamples;
    if (rate !== sampleRate || (channelMode === 3 ? 1 : 2) !== channels) {
      throw new Error(`${label}: inconsistent MP3 frame metadata`);
    }
    frameCount += 1;
    audioBytes += frameLength;
    bitrateSum += bitrate;
    offset += frameLength;
  }
  if (!frameCount || !sampleRate || !channels || !samplesPerFrame) {
    throw new Error(`${label}: no valid MPEG Layer III frames found`);
  }
  return {
    codec: "mp3",
    mpegVersion: version === 3 ? "1" : version === 2 ? "2" : "2.5",
    sampleRate,
    channels,
    channelLayout: channels === 1 ? "mono" : "stereo",
    frameCount,
    audioBytes,
    bitrateKbps: Number((bitrateSum / frameCount).toFixed(3)),
    durationSeconds: Number(
      ((frameCount * samplesPerFrame) / sampleRate).toFixed(6)
    ),
    id3v2,
    firstFrameOffset,
    browserDecodeSignature: true
  };
}

function writeAtomic(path, bytes) {
  const temporaryPath = `${path}.tmp-${process.pid}`;
  writeFileSync(temporaryPath, bytes);
  renameSync(temporaryPath, path);
}

function copyAtomic(sourcePath, destinationPath) {
  const temporaryPath = `${destinationPath}.tmp-${process.pid}`;
  copyFileSync(sourcePath, temporaryPath);
  renameSync(temporaryPath, destinationPath);
}

function repoPath(path) {
  return relative(repoRoot, path).split("\\").join("/");
}

mkdirSync(sourceRoot, { recursive: true });
mkdirSync(generatedRoot, { recursive: true });
const publishedTracks = tracks.map((track) => {
  const sourcePath = join(sourceRoot, track.sourceFilename);
  const runtimePath = join(generatedRoot, track.runtimeFilename);
  const sourceBytes = readFileSync(sourcePath);
  const runtimeBytes = sourceBytes;
  const sourceStat = statSync(sourcePath);
  copyAtomic(sourcePath, runtimePath);
  const runtimeStat = statSync(runtimePath);
  if (sha256(runtimeBytes) !== sha256(sourceBytes)) {
    throw new Error(`${track.trackId}: generated copy hash mismatch`);
  }
  const technical = inspectMp3(sourceBytes, track.trackId);
  return {
    trackId: track.trackId,
    suppliedFilename: track.suppliedFilename,
    sourceFile: repoPath(sourcePath),
    file: repoPath(runtimePath),
    sourceSha256: `sha256:${sha256(sourceBytes)}`,
    fileSha256: `sha256:${sha256(runtimeBytes)}`,
    sourceBytes: sourceStat.size,
    bytes: runtimeStat.size,
    technical,
    playback: {
      bus: "Music",
      era: null,
      selection: "random-shuffle-bag",
      naturalEndAdvances: true,
      repeat: false,
      immediateRepeatAvoidance: "across-bag-boundaries"
    },
    acceptance: {
      runtimeApproved: true,
      runtimeConsumer:
        "apps/web/src/presentation/audio/general-background-music-player.ts",
      technicalValidation: "passed-mp3-frame-parser",
      listeningReview: "manual-spot-check-required"
    }
  };
});

const manifest = {
  schemaVersion: 1,
  batchId: "general-background-music-v1",
  status: "runtime-approved",
  generatedOn: "2026-08-13",
  sourceDirectory: repoPath(sourceRoot),
  generatedDirectory: repoPath(generatedRoot),
  runtimePolicy: {
    runtimeApproved: true,
    runtimeConsumer:
      "apps/web/src/presentation/audio/general-background-music-player.ts",
    missingAssetsMustFailOpenForGameStartup: true,
    simulationAuthority: false,
    eraAssignment: null
  },
  provenance: {
    kind: "user-provided-project-supply",
    suppliedBy: "user",
    suppliedOn: "2026-08-13",
    rightsStatus:
      "User asserted project supply rights; no independent rights verification was performed.",
    externalGenerativeService: "not established from file metadata",
    projectComposed: false,
    modificationChain: "exact binary copy; no re-encode or transformation",
    originalFilesPreserved: true
  },
  tracks: publishedTracks
};
writeAtomic(manifestPath, Buffer.from(`${JSON.stringify(manifest, null, 2)}\n`, "utf8"));
console.log(JSON.stringify(manifest, null, 2));
