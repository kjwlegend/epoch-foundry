import fs from "node:fs";
import { createHash } from "node:crypto";

const SAMPLE_RATE = 48_000;
const BIT_DEPTH = 24;
const PCM24_SCALE = 8_388_608;
const PCM24_MAX = 8_388_607;

export function sha256Bytes(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

export function sha256File(filePath) {
  return sha256Bytes(fs.readFileSync(filePath));
}

function clamp(value, min = -1, max = 1) {
  return Math.min(max, Math.max(min, value));
}

export function writeWav(filePath, wav) {
  const bytesPerSample = 3;
  const blockAlign = wav.channels * bytesPerSample;
  const dataSize = wav.frames * blockAlign;
  const output = Buffer.alloc(44 + dataSize);
  output.write("RIFF", 0, "ascii");
  output.writeUInt32LE(36 + dataSize, 4);
  output.write("WAVE", 8, "ascii");
  output.write("fmt ", 12, "ascii");
  output.writeUInt32LE(16, 16);
  output.writeUInt16LE(1, 20);
  output.writeUInt16LE(wav.channels, 22);
  output.writeUInt32LE(wav.sampleRate, 24);
  output.writeUInt32LE(wav.sampleRate * blockAlign, 28);
  output.writeUInt16LE(blockAlign, 32);
  output.writeUInt16LE(wav.bitDepth, 34);
  output.write("data", 36, "ascii");
  output.writeUInt32LE(dataSize, 40);
  for (let index = 0; index < wav.samples.length; index += 1) {
    const integer = Math.round(clamp(wav.samples[index], -1, 1) * PCM24_MAX);
    output.writeIntLE(integer, 44 + index * bytesPerSample, bytesPerSample);
  }
  fs.writeFileSync(filePath, output);
}

function readSigned24(buffer, offset) {
  let value = buffer[offset] | (buffer[offset + 1] << 8) | (buffer[offset + 2] << 16);
  if (value & 0x800000) value |= 0xff000000;
  return value / PCM24_SCALE;
}

export function readWav(filePath) {
  const bytes = fs.readFileSync(filePath);
  if (bytes.toString("ascii", 0, 4) !== "RIFF" || bytes.toString("ascii", 8, 12) !== "WAVE") {
    throw new Error(`${filePath}: not a RIFF/WAVE file`);
  }
  let offset = 12;
  let format;
  let data;
  while (offset + 8 <= bytes.length) {
    const id = bytes.toString("ascii", offset, offset + 4);
    const size = bytes.readUInt32LE(offset + 4);
    const start = offset + 8;
    if (id === "fmt ") {
      format = {
        audioFormat: bytes.readUInt16LE(start),
        channels: bytes.readUInt16LE(start + 2),
        sampleRate: bytes.readUInt32LE(start + 4),
        blockAlign: bytes.readUInt16LE(start + 12),
        bitDepth: bytes.readUInt16LE(start + 14),
      };
    } else if (id === "data") {
      data = bytes.subarray(start, start + size);
    }
    offset = start + size + (size % 2);
  }
  if (!format || !data) throw new Error(`${filePath}: missing fmt or data chunk`);
  if (format.audioFormat !== 1 || format.bitDepth !== 24) throw new Error(`${filePath}: expected PCM 24-bit WAV`);
  const frames = Math.floor(data.length / format.blockAlign);
  const samples = new Float64Array(frames * format.channels);
  for (let frame = 0; frame < frames; frame += 1) {
    for (let channel = 0; channel < format.channels; channel += 1) {
      samples[frame * format.channels + channel] = readSigned24(data, frame * format.blockAlign + channel * 3);
    }
  }
  return { ...format, frames, samples, dataBytes: data.length };
}

function dbfs(value) {
  return value <= 0 ? -Infinity : 20 * Math.log10(value);
}

function frameAbs(wav, frame) {
  if (frame < 0 || frame >= wav.frames) return 0;
  let value = 0;
  for (let channel = 0; channel < wav.channels; channel += 1) {
    value = Math.max(value, Math.abs(wav.samples[frame * wav.channels + channel]));
  }
  return value;
}

function loopSeamDiff(wav) {
  let result = 0;
  for (let channel = 0; channel < wav.channels; channel += 1) {
    result = Math.max(result, Math.abs(wav.samples[channel] - wav.samples[(wav.frames - 1) * wav.channels + channel]));
  }
  return result;
}

function loopSeamSlopeJump(wav) {
  if (wav.frames < 3) return Infinity;
  let result = 0;
  for (let channel = 0; channel < wav.channels; channel += 1) {
    const startSlope = wav.samples[wav.channels + channel] - wav.samples[channel];
    const endSlope = wav.samples[channel] - wav.samples[(wav.frames - 1) * wav.channels + channel];
    result = Math.max(result, Math.abs(startSlope - endSlope));
  }
  return result;
}

export function measureWav(wav, kind) {
  let peak = 0;
  let sumSquares = 0;
  let finite = true;
  let clippedSamples = 0;
  const means = new Array(wav.channels).fill(0);
  for (let index = 0; index < wav.samples.length; index += 1) {
    const value = wav.samples[index];
    if (!Number.isFinite(value)) finite = false;
    peak = Math.max(peak, Math.abs(value));
    if (Math.abs(value) >= 1) clippedSamples += 1;
    sumSquares += value * value;
    means[index % wav.channels] += value;
  }
  for (let channel = 0; channel < wav.channels; channel += 1) means[channel] /= wav.frames;
  const threshold = 0.001;
  let leading = 0;
  while (leading < wav.frames && frameAbs(wav, leading) <= threshold) leading += 1;
  let trailing = 0;
  while (trailing < wav.frames && frameAbs(wav, wav.frames - 1 - trailing) <= threshold) trailing += 1;
  const metrics = {
    sampleRate: wav.sampleRate,
    bitDepth: wav.bitDepth,
    channels: wav.channels,
    frames: wav.frames,
    durationMs: Number((wav.frames / wav.sampleRate * 1000).toFixed(3)),
    finite,
    clippedSamples,
    peak: Number(peak.toFixed(9)),
    peakDbfs: Number(dbfs(peak).toFixed(3)),
    rms: Number(Math.sqrt(sumSquares / wav.samples.length).toFixed(9)),
    dcOffsetByChannel: means.map((value) => Number(value.toFixed(9))),
    dcOffsetMax: Number(Math.max(...means.map(Math.abs)).toFixed(9)),
    leadingNearSilenceMs: Number((leading / wav.sampleRate * 1000).toFixed(3)),
    trailingNearSilenceMs: Number((trailing / wav.sampleRate * 1000).toFixed(3)),
    firstSampleAbs: Number(frameAbs(wav, 0).toFixed(9)),
    lastSampleAbs: Number(frameAbs(wav, wav.frames - 1).toFixed(9)),
  };
  if (kind === "one-shot") {
    metrics.fadePass = metrics.firstSampleAbs <= 0.00001 && metrics.lastSampleAbs <= 0.00001;
    metrics.oneShotPass = metrics.fadePass && metrics.leadingNearSilenceMs >= 0.05 && metrics.trailingNearSilenceMs >= 0.05;
  } else {
    metrics.loopStartSample = 0;
    metrics.loopEndSample = wav.frames;
    metrics.loopSeamMaxAbsDiff = Number(loopSeamDiff(wav).toFixed(9));
    metrics.loopSeamSlopeJump = Number(loopSeamSlopeJump(wav).toFixed(9));
    metrics.loopSeamPass = metrics.loopSeamMaxAbsDiff <= 0.03 && metrics.loopSeamSlopeJump <= 0.03;
  }
  return metrics;
}

export function validateMetrics(metrics, kind) {
  const common = metrics.sampleRate === SAMPLE_RATE
    && metrics.bitDepth === BIT_DEPTH
    && metrics.finite
    && metrics.clippedSamples === 0
    && metrics.peak < 1
    && metrics.dcOffsetMax < 0.001;
  if (kind === "one-shot") return common && metrics.channels === 1 && metrics.oneShotPass;
  return common && metrics.channels === 2 && metrics.loopSeamPass;
}
