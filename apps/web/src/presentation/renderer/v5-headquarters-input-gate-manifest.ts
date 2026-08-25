import { Assets, Rectangle, Texture } from "pixi.js";
import type { Direction } from "@fluxloom/sim";
import {
  resolveV5RuntimeAssetUrl,
  sha256
} from "./v5-runtime-visual-manifest";

export const V5_HEADQUARTERS_INPUT_GATE_MANIFEST_URL =
  "/assets/manifests/v5-hq-material-input-gate-v1.json";
export const V5_HEADQUARTERS_INPUT_GATE_MANIFEST_SHA256 =
  "60f5f957e9f4875673a09ab3a3cbca036fe3a31bdc216a0fdfe2f9e0426bb3b6";
export const V5_HEADQUARTERS_INPUT_GATE_FRAME_DATA_SHA256 =
  "ec622930ec6902729ffe3b1e8e1f7957b0e23fa8e7f09f15245b3075d79c3d93";
export const V5_HEADQUARTERS_INPUT_GATE_STABLE_ASSET_ID =
  "asset.building.hub.material-input-gate.v5.base";

export type V5HeadquartersInputGateDensity = 1 | 2;

export interface V5HeadquartersInputGateAsset {
  readonly density: V5HeadquartersInputGateDensity;
  readonly stableAssetId: typeof V5_HEADQUARTERS_INPUT_GATE_STABLE_ASSET_ID;
  readonly texture: Texture;
  readonly logicalSize: readonly [56, 56];
  readonly anchor: readonly [0.5, 0.5];
}

interface LoadOptions {
  readonly manifestUrl?: string;
  readonly fetchImpl?: typeof fetch;
  readonly density?: V5HeadquartersInputGateDensity;
}

interface ParsedGateManifest {
  readonly atlasPath: string;
  readonly atlasHash: string;
  readonly frameRect: readonly [number, number, number, number];
  readonly frameDataPath: string;
}

export async function loadV5HeadquartersInputGateAsset(
  options: LoadOptions = {}
): Promise<V5HeadquartersInputGateAsset> {
  const manifestUrl = options.manifestUrl ??
    V5_HEADQUARTERS_INPUT_GATE_MANIFEST_URL;
  const fetchImpl = options.fetchImpl ?? fetch;
  const density = options.density ?? preferredDensity();
  const manifestBytes = await fetchBytes(manifestUrl, fetchImpl, "manifest");
  await verifyHash(
    manifestBytes,
    V5_HEADQUARTERS_INPUT_GATE_MANIFEST_SHA256,
    "manifest"
  );
  const manifest = parseGateManifest(manifestBytes, density);

  const frameDataUrl = resolveV5RuntimeAssetUrl(
    manifest.frameDataPath,
    manifestUrl
  );
  const frameDataBytes = await fetchBytes(
    frameDataUrl,
    fetchImpl,
    "frame data"
  );
  await verifyHash(
    frameDataBytes,
    V5_HEADQUARTERS_INPUT_GATE_FRAME_DATA_SHA256,
    "frame data"
  );
  parseFrameData(frameDataBytes, density, manifest.frameRect);

  const atlasUrl = resolveV5RuntimeAssetUrl(manifest.atlasPath, manifestUrl);
  const atlasBytes = await fetchBytes(atlasUrl, fetchImpl, "body atlas");
  await verifyHash(atlasBytes, manifest.atlasHash, "body atlas");
  const atlasBlobBytes = new Uint8Array(atlasBytes.byteLength);
  atlasBlobBytes.set(atlasBytes);
  const blobUrl = URL.createObjectURL(
    new Blob([atlasBlobBytes], { type: "image/png" })
  );
  let atlas: Texture;
  try {
    atlas = await Assets.load<Texture>({ src: blobUrl, parser: "texture" });
  } catch (error) {
    URL.revokeObjectURL(blobUrl);
    throw new Error("HQ material input gate atlas load failed", { cause: error });
  }
  atlas.source.label = blobUrl;
  const [x, y, width, height] = manifest.frameRect;
  const texture = new Texture({
    source: atlas.source,
    frame: new Rectangle(x, y, width, height)
  });
  texture.source.scaleMode = "nearest";
  return {
    density,
    stableAssetId: V5_HEADQUARTERS_INPUT_GATE_STABLE_ASSET_ID,
    texture,
    logicalSize: [56, 56],
    anchor: [0.5, 0.5]
  };
}

export function headquartersInputGateRotationDegrees(
  facing: Direction
): 0 | 90 | 180 | 270 {
  return ([0, 90, 180, 270] as const)[facing];
}

function parseGateManifest(
  bytes: Uint8Array,
  density: V5HeadquartersInputGateDensity
): ParsedGateManifest {
  const value = parseJsonObject(bytes, "manifest");
  if (
    value.schemaVersion !== 1 ||
    value.manifestId !== "v5-hq-material-input-gate-v1" ||
    value.familyId !== "v5-hq-material-input-gate-v1" ||
    value.status !== "ag05-consumable" ||
    value.productionConsumable !== true ||
    value.failClosed !== true ||
    value.visualSource !== "original-clean-room-svg" ||
    value.stableAssetId !== V5_HEADQUARTERS_INPUT_GATE_STABLE_ASSET_ID ||
    value.canonicalId !== "building.hub" ||
    value.role !== "identity.material-input-gate" ||
    !sameNumberTuple(value.logicalCellSize, [56, 56]) ||
    !isRecord(value.atlas) ||
    !isRecord(value.frameData) ||
    !isRecord(value.rotationContract)
  ) {
    throw new Error("HQ material input gate manifest contract is invalid");
  }
  const rotation = value.rotationContract;
  if (
    rotation.baseFacing !== "n" ||
    !sameNumberTuple(rotation.centerLogical, [28, 28]) ||
    !sameNumberTuple(rotation.anchor, [0.5, 0.5]) ||
    !isRecord(rotation.clockwiseDegrees) ||
    rotation.clockwiseDegrees.n !== 0 ||
    rotation.clockwiseDegrees.e !== 90 ||
    rotation.clockwiseDegrees.s !== 180 ||
    rotation.clockwiseDegrees.w !== 270
  ) {
    throw new Error("HQ material input gate rotation contract is invalid");
  }
  if (
    typeof value.frameData.path !== "string" ||
    value.frameData.sha256 !== V5_HEADQUARTERS_INPUT_GATE_FRAME_DATA_SHA256
  ) {
    throw new Error("HQ material input gate frame-data contract is invalid");
  }
  const atlas = value.atlas[`${density}x`];
  const expectedSize: readonly [number, number] = density === 1
    ? [64, 64]
    : [128, 128];
  const expectedRect: readonly [number, number, number, number] = density === 1
    ? [4, 4, 56, 56]
    : [8, 8, 112, 112];
  if (
    !isRecord(atlas) ||
    typeof atlas.path !== "string" ||
    !isSha256(atlas.sha256) ||
    !sameNumberTuple(atlas.size, expectedSize) ||
    !sameNumberTuple(atlas.frameRect, expectedRect)
  ) {
    throw new Error(`HQ material input gate ${density}x atlas is invalid`);
  }
  return {
    atlasPath: atlas.path,
    atlasHash: atlas.sha256,
    frameRect: expectedRect,
    frameDataPath: value.frameData.path
  };
}

function parseFrameData(
  bytes: Uint8Array,
  density: V5HeadquartersInputGateDensity,
  expectedRect: readonly [number, number, number, number]
): void {
  const value = parseJsonObject(bytes, "frame data");
  if (
    value.schemaVersion !== 1 ||
    value.atlasId !== "atlas.sprite.v5-hq-material-input-gate-v1" ||
    value.familyId !== "v5-hq-material-input-gate-v1" ||
    value.status !== "production-consumable" ||
    value.sourceMasterToDensity !== true ||
    value.upscaleFrom1x !== false ||
    !sameNumberTuple(value.logicalCell, [56, 56]) ||
    !Array.isArray(value.stableFrameOrder) ||
    value.stableFrameOrder.length !== 1 ||
    value.stableFrameOrder[0] !== V5_HEADQUARTERS_INPUT_GATE_STABLE_ASSET_ID ||
    !isRecord(value.frame)
  ) {
    throw new Error("HQ material input gate frame data is invalid");
  }
  const frame = value.frame;
  if (
    frame.stableAssetId !== V5_HEADQUARTERS_INPUT_GATE_STABLE_ASSET_ID ||
    !sameNumberTuple(frame.logicalSize, [56, 56]) ||
    !sameNumberTuple(frame.anchor, [0.5, 0.5]) ||
    !isRecord(frame.atlasRectByDensity) ||
    !sameRectObject(frame.atlasRectByDensity[`${density}x`], expectedRect)
  ) {
    throw new Error("HQ material input gate frame is invalid");
  }
}

async function fetchBytes(
  url: string,
  fetchImpl: typeof fetch,
  label: string
): Promise<Uint8Array> {
  const response = await fetchImpl(url, { cache: "default" });
  if (!response.ok) {
    throw new Error(`HQ material input gate ${label} request returned ${response.status}`);
  }
  return new Uint8Array(await response.arrayBuffer());
}

async function verifyHash(
  bytes: Uint8Array,
  expected: string,
  label: string
): Promise<void> {
  const actual = await sha256(bytes);
  if (actual !== expected) {
    throw new Error(`HQ material input gate ${label} hash mismatch: ${actual}`);
  }
}

function parseJsonObject(
  bytes: Uint8Array,
  label: string
): Record<string, any> {
  try {
    const value: unknown = JSON.parse(new TextDecoder().decode(bytes));
    if (isRecord(value)) return value;
  } catch (error) {
    throw new Error(`HQ material input gate ${label} is not valid JSON`, {
      cause: error
    });
  }
  throw new Error(`HQ material input gate ${label} must be an object`);
}

function sameNumberTuple(value: unknown, expected: readonly number[]): boolean {
  return Array.isArray(value) && value.length === expected.length &&
    value.every((entry, index) => entry === expected[index]);
}

function sameRectObject(value: unknown, expected: readonly number[]): boolean {
  if (!isRecord(value) || Object.keys(value).length !== 4) return false;
  return [value.x, value.y, value.w, value.h].every(
    (entry, index) => entry === expected[index]
  );
}

function isRecord(value: unknown): value is Record<string, any> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isSha256(value: unknown): value is string {
  return typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
}

function preferredDensity(): V5HeadquartersInputGateDensity {
  return typeof window !== "undefined" && window.devicePixelRatio >= 1.5 ? 2 : 1;
}
