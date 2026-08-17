import { readFile } from "node:fs/promises";
import type {
  EdgeWarpFieldDefinition,
  EdgeWarpMode,
  EdgeWarpParameters
} from "./world-surface-edge-warp-types";

export async function readEdgeWarpParameters(
  filePath: string
): Promise<EdgeWarpParameters> {
  const parsed: unknown = JSON.parse(await readFile(filePath, "utf8"));
  assertObject(parsed, "parameters");
  if (parsed.schemaVersion !== 1) throw new Error("Unsupported edge-warp schema");
  if (parsed.logicalPeriod !== 224 || parsed.sourceScale !== 4) {
    throw new Error("Edge-warp source contract must remain 224@4x");
  }
  if (parsed.colorModel !== "linear-grayscale" || parsed.alpha !== false) {
    throw new Error("Edge-warp sources must be linear grayscale without alpha");
  }
  if (!Array.isArray(parsed.fields) || parsed.fields.length !== 2) {
    throw new Error("Exactly two edge-warp fields are required");
  }
  const fields = parsed.fields.map(parseField);
  if (new Set(fields.map(({ id }) => id)).size !== 2) {
    throw new Error("Edge-warp field ids must be unique");
  }
  return parsed as unknown as EdgeWarpParameters;
}

function parseField(value: unknown): EdgeWarpFieldDefinition {
  assertObject(value, "field");
  if (value.id !== "field-a" && value.id !== "field-b") {
    throw new Error(`Unsupported edge-warp field id: ${String(value.id)}`);
  }
  const fieldId = value.id;
  if (typeof value.assetId !== "string" || typeof value.label !== "string") {
    throw new Error(`Field ${value.id} is missing identity metadata`);
  }
  if (!positiveNumber(value.gain) || !positiveNumber(value.outputHalfRange)) {
    throw new Error(`Field ${value.id} has invalid response settings`);
  }
  if (!Array.isArray(value.modes) || value.modes.length < 5) {
    throw new Error(`Field ${value.id} needs at least five Fourier modes`);
  }
  const modes = value.modes.map((mode) => parseMode(mode, fieldId));
  if (modes.some(({ kx, ky }) => kx === 0 || ky === 0)) {
    throw new Error(`Field ${value.id} cannot contain axis-only modes`);
  }
  return value as unknown as EdgeWarpFieldDefinition;
}

function parseMode(value: unknown, fieldId: string): EdgeWarpMode {
  assertObject(value, `mode in ${fieldId}`);
  if (!Number.isInteger(value.kx) || !Number.isInteger(value.ky)) {
    throw new Error(`Field ${fieldId} mode frequencies must be integers`);
  }
  if (!positiveNumber(value.amplitude) || typeof value.phaseRadians !== "number") {
    throw new Error(`Field ${fieldId} has an invalid Fourier mode`);
  }
  return value as unknown as EdgeWarpMode;
}

function assertObject(
  value: unknown,
  label: string
): asserts value is Record<string, unknown> {
  if (typeof value !== "object" || value === null) {
    throw new Error(`Expected ${label} object`);
  }
}

function positiveNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}
