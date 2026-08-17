import { createHash } from "node:crypto";
import type {
  EdgeWarpFieldDefinition,
  EdgeWarpFrame
} from "./world-surface-edge-warp-types";

const TAU = Math.PI * 2;

export function sampleEdgeWarp(
  definition: EdgeWarpFieldDefinition,
  u: number,
  v: number
): number {
  const amplitudeSum = definition.modes.reduce(
    (sum, mode) => sum + mode.amplitude,
    0
  );
  const raw = definition.modes.reduce((sum, mode) => {
    const phase = TAU * (mode.kx * u + mode.ky * v) + mode.phaseRadians;
    return sum + mode.amplitude * Math.cos(phase);
  }, 0);
  const shaped = Math.tanh((raw / amplitudeSum) * definition.gain);
  return clamp01(0.5 + shaped * definition.outputHalfRange);
}

export function sampleEdgeWarpDerivative(
  definition: EdgeWarpFieldDefinition,
  u: number,
  v: number,
  axis: "u" | "v"
): number {
  const amplitudeSum = definition.modes.reduce(
    (sum, mode) => sum + mode.amplitude,
    0
  );
  let raw = 0;
  let rawDerivative = 0;
  for (const mode of definition.modes) {
    const phase = TAU * (mode.kx * u + mode.ky * v) + mode.phaseRadians;
    raw += mode.amplitude * Math.cos(phase);
    const frequency = axis === "u" ? mode.kx : mode.ky;
    rawDerivative -= mode.amplitude * Math.sin(phase) * TAU * frequency;
  }
  const argument = (raw / amplitudeSum) * definition.gain;
  const response = Math.tanh(argument);
  return definition.outputHalfRange * (1 - response * response) *
    definition.gain * rawDerivative / amplitudeSum;
}

export function renderEdgeWarpFrame(
  definition: EdgeWarpFieldDefinition,
  size: number
): EdgeWarpFrame {
  if (!Number.isInteger(size) || size < 2) {
    throw new Error(`Edge-warp size must be an integer >= 2; received ${size}`);
  }
  const pixels = new Uint8Array(size * size);
  const denominator = size - 1;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      pixels[y * size + x] = Math.round(
        sampleEdgeWarp(definition, x / denominator, y / denominator) * 255
      );
    }
  }
  return { definition, size, pixels };
}

export function edgeWarpPixelHash(frames: readonly EdgeWarpFrame[]): string {
  const hash = createHash("sha256");
  for (const frame of [...frames].sort((a, b) =>
    a.definition.assetId.localeCompare(b.definition.assetId))) {
    hash.update(frame.definition.assetId);
    hash.update("\0");
    hash.update(Buffer.from(frame.pixels));
  }
  return hash.digest("hex");
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}
