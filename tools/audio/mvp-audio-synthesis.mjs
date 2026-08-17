const SAMPLE_RATE = 48_000;
const BIT_DEPTH = 24;
const TWO_PI = Math.PI * 2;

function stableSeed(text) {
  let value = 0x811c9dc5;
  for (const character of text) {
    value ^= character.codePointAt(0);
    value = Math.imul(value, 0x01000193);
  }
  return value >>> 0;
}

function deterministicNoise(seed, index) {
  let value = (seed + Math.imul(index + 1, 0x9e3779b1)) >>> 0;
  value ^= value >>> 16;
  value = Math.imul(value, 0x7feb352d) >>> 0;
  value ^= value >>> 15;
  value = Math.imul(value, 0x846ca68b) >>> 0;
  value ^= value >>> 16;
  return ((value >>> 0) / 0x80000000) - 1;
}

function envelope(localSample, durationSamples, attackSamples, releaseSamples) {
  const attack = attackSamples > 0 ? Math.min(1, localSample / attackSamples) : 1;
  const remaining = durationSamples - 1 - localSample;
  const release = releaseSamples > 0 ? Math.min(1, Math.max(0, remaining / releaseSamples)) : 1;
  return Math.min(attack, release);
}

function waveform(phase, type) {
  if (type === "triangle") return 2 * Math.abs(2 * ((phase / TWO_PI) % 1) - 1) - 1;
  if (type === "soft-square") return Math.tanh(Math.sin(phase) * 1.8);
  return Math.sin(phase);
}

function addTone(buffer, {
  channel = 0, channels = 1, startSeconds = 0, durationSeconds, frequency,
  amplitude, type = "sine", phase = 0, harmonics = [],
  attackSeconds = 0.003, releaseSeconds = 0.012,
}) {
  const start = Math.max(0, Math.round(startSeconds * SAMPLE_RATE));
  const duration = Math.max(1, Math.round(durationSeconds * SAMPLE_RATE));
  const attack = Math.max(0, Math.round(attackSeconds * SAMPLE_RATE));
  const release = Math.max(0, Math.round(releaseSeconds * SAMPLE_RATE));
  const end = Math.min(buffer.length / channels, start + duration);
  for (let frame = start; frame < end; frame += 1) {
    const local = frame - start;
    const gain = envelope(local, duration, attack, release);
    const time = local / SAMPLE_RATE;
    let value = waveform(TWO_PI * frequency * time + phase, type);
    for (const harmonic of harmonics) {
      value += harmonic.level * waveform(TWO_PI * frequency * harmonic.multiplier * time + phase, harmonic.type ?? type);
    }
    buffer[frame * channels + channel] += value * amplitude * gain;
  }
}

function addNoise(buffer, {
  channel = 0, channels = 1, startSeconds = 0, durationSeconds, amplitude,
  seed, attackSeconds = 0.001, releaseSeconds = 0.012, toneFrequency = 0,
}) {
  const start = Math.max(0, Math.round(startSeconds * SAMPLE_RATE));
  const duration = Math.max(1, Math.round(durationSeconds * SAMPLE_RATE));
  const attack = Math.max(0, Math.round(attackSeconds * SAMPLE_RATE));
  const release = Math.max(0, Math.round(releaseSeconds * SAMPLE_RATE));
  const end = Math.min(buffer.length / channels, start + duration);
  let filtered = 0;
  for (let frame = start; frame < end; frame += 1) {
    const local = frame - start;
    const gain = envelope(local, duration, attack, release);
    const raw = deterministicNoise(seed, local);
    filtered += (raw - filtered) * 0.25;
    const tone = toneFrequency === 0 ? 1 : Math.sin(TWO_PI * toneFrequency * (local / SAMPLE_RATE));
    buffer[frame * channels + channel] += filtered * tone * amplitude * gain;
  }
}

function removeDc(buffer, channels) {
  for (let channel = 0; channel < channels; channel += 1) {
    let sum = 0;
    for (let frame = 0; frame < buffer.length / channels; frame += 1) sum += buffer[frame * channels + channel];
    const mean = sum / (buffer.length / channels);
    for (let frame = 0; frame < buffer.length / channels; frame += 1) buffer[frame * channels + channel] -= mean;
  }
}

function applyFade(buffer, channels, fadeInSamples, fadeOutSamples) {
  const frames = buffer.length / channels;
  for (let frame = 0; frame < frames; frame += 1) {
    const fadeIn = fadeInSamples > 0 ? Math.min(1, frame / fadeInSamples) : 1;
    const remaining = frames - 1 - frame;
    const fadeOut = fadeOutSamples > 0 ? Math.min(1, Math.max(0, remaining / fadeOutSamples)) : 1;
    const gain = Math.min(fadeIn, fadeOut);
    for (let channel = 0; channel < channels; channel += 1) buffer[frame * channels + channel] *= gain;
  }
}

function normalizePeak(buffer, target = 0.82) {
  let peak = 0;
  for (const value of buffer) peak = Math.max(peak, Math.abs(value));
  if (peak === 0 || peak <= target) return peak;
  const gain = target / peak;
  for (let index = 0; index < buffer.length; index += 1) buffer[index] *= gain;
  return target;
}

const CUE_PRESETS = {
  place: { durationMs: 180, render(buffer, spec) {
    addTone(buffer, { durationSeconds: 0.11, frequency: 660, amplitude: 0.19, harmonics: [{ multiplier: 2, level: 0.24 }], type: "triangle", releaseSeconds: 0.035 });
    addTone(buffer, { startSeconds: 0.025, durationSeconds: 0.14, frequency: 990, amplitude: 0.13, harmonics: [{ multiplier: 2, level: 0.18 }], type: "sine", releaseSeconds: 0.06 });
    addNoise(buffer, { startSeconds: 0.005, durationSeconds: 0.035, amplitude: 0.17, seed: spec.seed, releaseSeconds: 0.025, toneFrequency: 240 });
  } },
  invalid: { durationMs: 260, render(buffer, spec) {
    addNoise(buffer, { durationSeconds: 0.06, amplitude: 0.18, seed: spec.seed, releaseSeconds: 0.045, toneFrequency: 180 });
    addTone(buffer, { durationSeconds: 0.12, frequency: 260, amplitude: 0.19, type: "soft-square", releaseSeconds: 0.045 });
    addTone(buffer, { startSeconds: 0.09, durationSeconds: 0.13, frequency: 190, amplitude: 0.17, type: "soft-square", releaseSeconds: 0.06 });
  } },
  woodComplete: { durationMs: 420, render(buffer, spec) {
    addNoise(buffer, { startSeconds: 0.015, durationSeconds: 0.04, amplitude: 0.12, seed: spec.seed, releaseSeconds: 0.03, toneFrequency: 410 });
    addTone(buffer, { startSeconds: 0.02, durationSeconds: 0.19, frequency: 196, amplitude: 0.18, type: "triangle", harmonics: [{ multiplier: 2.01, level: 0.35 }, { multiplier: 3.02, level: 0.12 }], releaseSeconds: 0.1 });
    addTone(buffer, { startSeconds: 0.12, durationSeconds: 0.25, frequency: 392, amplitude: 0.13, type: "triangle", harmonics: [{ multiplier: 2.01, level: 0.25 }], releaseSeconds: 0.17 });
    addTone(buffer, { startSeconds: 0.23, durationSeconds: 0.16, frequency: 587.33, amplitude: 0.10, type: "sine", releaseSeconds: 0.11 });
  } },
  headquartersComplete: { durationMs: 760, render(buffer) {
    addTone(buffer, { startSeconds: 0.02, durationSeconds: 0.34, frequency: 146.83, amplitude: 0.15, type: "triangle", harmonics: [{ multiplier: 2, level: 0.22 }], releaseSeconds: 0.18 });
    addTone(buffer, { startSeconds: 0.15, durationSeconds: 0.45, frequency: 220, amplitude: 0.13, type: "triangle", harmonics: [{ multiplier: 2, level: 0.18 }], releaseSeconds: 0.25 });
    addTone(buffer, { startSeconds: 0.3, durationSeconds: 0.55, frequency: 293.66, amplitude: 0.15, type: "sine", harmonics: [{ multiplier: 2, level: 0.12 }], releaseSeconds: 0.35 });
    addTone(buffer, { startSeconds: 0.45, durationSeconds: 0.27, frequency: 440, amplitude: 0.08, type: "sine", releaseSeconds: 0.2 });
  } },
  outpostComplete: { durationMs: 620, render(buffer) {
    addTone(buffer, { startSeconds: 0.02, durationSeconds: 0.27, frequency: 174.61, amplitude: 0.15, type: "triangle", harmonics: [{ multiplier: 2, level: 0.25 }], releaseSeconds: 0.15 });
    addTone(buffer, { startSeconds: 0.14, durationSeconds: 0.36, frequency: 261.63, amplitude: 0.12, type: "triangle", harmonics: [{ multiplier: 2, level: 0.18 }], releaseSeconds: 0.22 });
    addTone(buffer, { startSeconds: 0.28, durationSeconds: 0.42, frequency: 349.23, amplitude: 0.13, type: "sine", harmonics: [{ multiplier: 2, level: 0.10 }], releaseSeconds: 0.26 });
  } },
  supplyQualified: { durationMs: 390, render(buffer) {
    addTone(buffer, { durationSeconds: 0.17, frequency: 329.63, amplitude: 0.15, type: "triangle", harmonics: [{ multiplier: 2, level: 0.2 }], releaseSeconds: 0.08 });
    addTone(buffer, { startSeconds: 0.12, durationSeconds: 0.25, frequency: 493.88, amplitude: 0.14, type: "triangle", harmonics: [{ multiplier: 2, level: 0.18 }], releaseSeconds: 0.16 });
  } },
  supplyInterrupted: { durationMs: 360, render(buffer, spec) {
    addNoise(buffer, { durationSeconds: 0.08, amplitude: 0.16, seed: spec.seed, releaseSeconds: 0.06, toneFrequency: 160 });
    addTone(buffer, { durationSeconds: 0.16, frequency: 240, amplitude: 0.18, type: "soft-square", releaseSeconds: 0.06 });
    addTone(buffer, { startSeconds: 0.1, durationSeconds: 0.21, frequency: 150, amplitude: 0.16, type: "soft-square", releaseSeconds: 0.11 });
  } },
  eraQualified: { durationMs: 680, render(buffer) {
    addTone(buffer, { startSeconds: 0.02, durationSeconds: 0.18, frequency: 293.66, amplitude: 0.13, type: "triangle", releaseSeconds: 0.08 });
    addTone(buffer, { startSeconds: 0.12, durationSeconds: 0.22, frequency: 369.99, amplitude: 0.12, type: "triangle", releaseSeconds: 0.12 });
    addTone(buffer, { startSeconds: 0.24, durationSeconds: 0.36, frequency: 440, amplitude: 0.15, type: "sine", harmonics: [{ multiplier: 2, level: 0.15 }], releaseSeconds: 0.27 });
    addTone(buffer, { startSeconds: 0.38, durationSeconds: 0.21, frequency: 587.33, amplitude: 0.08, type: "sine", releaseSeconds: 0.16 });
  } },
  eraConfirmed: { durationMs: 270, render(buffer) {
    addTone(buffer, { durationSeconds: 0.11, frequency: 523.25, amplitude: 0.14, type: "triangle", releaseSeconds: 0.06 });
    addTone(buffer, { startSeconds: 0.08, durationSeconds: 0.17, frequency: 783.99, amplitude: 0.13, type: "triangle", releaseSeconds: 0.11 });
  } },
  eraActivated: { durationMs: 920, render(buffer) {
    addTone(buffer, { startSeconds: 0.02, durationSeconds: 0.35, frequency: 146.83, amplitude: 0.11, type: "triangle", harmonics: [{ multiplier: 2, level: 0.22 }], releaseSeconds: 0.18 });
    addTone(buffer, { startSeconds: 0.13, durationSeconds: 0.45, frequency: 220, amplitude: 0.11, type: "triangle", harmonics: [{ multiplier: 2, level: 0.18 }], releaseSeconds: 0.23 });
    addTone(buffer, { startSeconds: 0.28, durationSeconds: 0.62, frequency: 293.66, amplitude: 0.12, type: "sine", harmonics: [{ multiplier: 2, level: 0.16 }], releaseSeconds: 0.34 });
    addTone(buffer, { startSeconds: 0.45, durationSeconds: 0.42, frequency: 440, amplitude: 0.10, type: "sine", harmonics: [{ multiplier: 2, level: 0.12 }], releaseSeconds: 0.3 });
    addTone(buffer, { startSeconds: 0.62, durationSeconds: 0.23, frequency: 587.33, amplitude: 0.07, type: "sine", releaseSeconds: 0.16 });
  } },
  uiConfirm: { durationMs: 150, render(buffer) {
    addTone(buffer, { durationSeconds: 0.07, frequency: 880, amplitude: 0.16, type: "triangle", releaseSeconds: 0.035 });
    addTone(buffer, { startSeconds: 0.035, durationSeconds: 0.10, frequency: 1174.66, amplitude: 0.11, type: "sine", releaseSeconds: 0.06 });
  } },
};

export function renderOneShot(spec, defaults) {
  const preset = CUE_PRESETS[spec.preset];
  if (!preset) throw new Error(`Unknown audio preset: ${spec.preset}`);
  const channels = 1;
  const frames = Math.max(1, Math.round(((spec.durationMs ?? preset.durationMs) / 1000) * SAMPLE_RATE));
  const buffer = new Float64Array(frames * channels);
  preset.render(buffer, { ...spec, seed: stableSeed(spec.cueId) });
  const fadeIn = Math.round((defaults.fadeInMs / 1000) * SAMPLE_RATE);
  const fadeOut = Math.round((defaults.fadeOutMs / 1000) * SAMPLE_RATE);
  removeDc(buffer, channels);
  applyFade(buffer, channels, fadeIn, fadeOut);
  removeDc(buffer, channels);
  applyFade(buffer, channels, fadeIn, fadeOut);
  normalizePeak(buffer, defaults.targetPeak);
  return { sampleRate: SAMPLE_RATE, bitDepth: BIT_DEPTH, channels, frames, samples: buffer };
}

function noteCycles(frequency, frames) {
  return Math.max(1, Math.round(frequency * frames / SAMPLE_RATE));
}

function addLoopVoice(buffer, frames, { startFraction, durationFraction, frequency, amplitude, pan = 0, type = "sine" }) {
  const start = Math.round(startFraction * frames);
  const duration = Math.max(1, Math.round(durationFraction * frames));
  const cycles = noteCycles(frequency, frames);
  const attack = Math.round(duration * 0.06);
  const release = Math.round(duration * 0.22);
  const end = Math.min(frames, start + duration);
  const leftGain = (1 - pan) * 0.5;
  const rightGain = (1 + pan) * 0.5;
  for (let frame = start; frame < end; frame += 1) {
    const local = frame - start;
    const gain = envelope(local, duration, attack, release);
    const value = waveform(TWO_PI * cycles * (frame / frames), type) * amplitude * gain;
    buffer[frame * 2] += value * leftGain;
    buffer[frame * 2 + 1] += value * rightGain;
  }
}

export function renderLoop(spec, defaults) {
  const beatsPerBar = spec.beatsPerBar ?? 4;
  const totalBeats = spec.bars * beatsPerBar;
  const frames = Math.round((totalBeats * 60 / spec.bpm) * SAMPLE_RATE);
  const buffer = new Float64Array(frames * 2);
  const [root, third, fifth, sixth] = [146.83, 174.61, 220, 261.63].map((frequency) => noteCycles(frequency, frames));
  for (let frame = 0; frame < frames; frame += 1) {
    const bed = Math.sin(TWO_PI * root * frame / frames) * 0.075
      + Math.sin(TWO_PI * third * frame / frames + 0.7) * 0.045
      + Math.sin(TWO_PI * fifth * frame / frames + 1.4) * 0.055
      + Math.sin(TWO_PI * sixth * frame / frames + 2.1) * 0.035;
    buffer[frame * 2] += bed * 0.82;
    buffer[frame * 2 + 1] += bed;
  }
  const motif = [293.66, 329.63, 392, 440, 392];
  const motifStart = 0.18 / spec.bars;
  const motifStep = 0.22 / spec.bars;
  for (let repeat = 0; repeat < 2; repeat += 1) {
    for (let note = 0; note < motif.length; note += 1) {
      addLoopVoice(buffer, frames, {
        startFraction: repeat * 0.5 + motifStart + note * motifStep,
        durationFraction: 0.16 / spec.bars,
        frequency: motif[note], amplitude: 0.12,
        pan: note % 2 === 0 ? -0.18 : 0.18,
        type: note === 2 ? "triangle" : "sine",
      });
    }
  }
  const beatFraction = 1 / totalBeats;
  for (let beat = 0; beat < totalBeats; beat += 1) {
    addLoopVoice(buffer, frames, {
      startFraction: (beat + 0.16) * beatFraction,
      durationFraction: 0.09 * beatFraction,
      frequency: beat % 4 === 0 ? 110 : 165,
      amplitude: beat % 4 === 0 ? 0.065 : 0.038,
      pan: beat % 2 === 0 ? -0.25 : 0.25,
      type: "triangle",
    });
  }
  removeDc(buffer, 2);
  normalizePeak(buffer, defaults.loopTargetPeak);
  return { sampleRate: SAMPLE_RATE, bitDepth: BIT_DEPTH, channels: 2, frames, samples: buffer };
}
