import { useEffect, useState } from "preact/hooks";

export const V5_ASSET_MODULE_MANIFEST_URL =
  "/assets/manifests/v5-civilization-chronicle-asset-module-v1.json";
export const V5_ASSET_MODULE_MANIFEST_SHA256 =
  "8c4997a752babd14062f81907aa3abaffafd00746dbad58e7c5ebcbd83fadd0d";
export const V5_ASSET_MODULE_FRAME_DATA_SHA256 =
  "cca9aed40d5e99ebb5e3e81f8f070a89e2252b252fc13e3b884fb4f23a856a29";

type AssetDensity = 1 | 2;
type AssetComposition = "fixed" | "nine-slice" | "tintable-nine-slice" |
  "tintable-mask" | "tile-x" | "tile-y" | "tile-xy";

interface AssetDensityFrame {
  readonly path: string;
  readonly sha256: string;
  readonly pixelSize: readonly [number, number];
  readonly atlasRect: readonly [number, number, number, number];
}
interface AssetFrame {
  readonly id: string;
  readonly composition: AssetComposition;
  readonly logicalSize: readonly [number, number];
  readonly sliceInsets: readonly [number, number, number, number] | null;
  readonly tintable: boolean;
  readonly densities: Readonly<Record<AssetDensity, AssetDensityFrame>>;
}

export interface V5AssetModuleAssets {
  readonly density: AssetDensity;
  readonly cssVariables: Readonly<Record<string, string>>;
  readonly frameIds: ReadonlySet<string>;
}

export type V5AssetModuleManifestState =
  | { readonly status: "loading" }
  | { readonly status: "ready"; readonly assets: V5AssetModuleAssets }
  | { readonly status: "error"; readonly error: string };

export function useV5AssetModuleManifest(open: boolean): V5AssetModuleManifestState {
  const [state, setState] = useState<V5AssetModuleManifestState>({ status: "loading" });
  useEffect(() => {
    if (!open) return;
    let active = true;
    loadV5AssetModuleAssets()
      .then((assets) => active && setState({ status: "ready", assets }))
      .catch((error: unknown) => active && setState({
        status: "error",
        error: error instanceof Error ? error.message : "Asset module manifest failed"
      }));
    return () => { active = false; };
  }, [open]);
  return state;
}

export async function loadV5AssetModuleAssets(
  density: AssetDensity = typeof window !== "undefined" && window.devicePixelRatio >= 1.5 ? 2 : 1,
  fetchImpl: typeof fetch = fetch
): Promise<V5AssetModuleAssets> {
  const manifestBytes = await fetchBytes(V5_ASSET_MODULE_MANIFEST_URL, fetchImpl);
  await verifyHash(manifestBytes, V5_ASSET_MODULE_MANIFEST_SHA256, "Asset manifest");
  const manifest = parseManifest(parseJson(manifestBytes));
  const frameBytes = await fetchBytes(publicUrl(manifest.frameDataPath), fetchImpl);
  await verifyHash(frameBytes, V5_ASSET_MODULE_FRAME_DATA_SHA256, "Asset frame data");
  const frames = parseFrames(parseJson(frameBytes));
  const atlas = manifest.atlases[density];
  const atlasBytes = await fetchBytes(publicUrl(atlas.path), fetchImpl);
  await verifyHash(atlasBytes, atlas.sha256, `Asset ${density}x atlas`);
  assertPngSize(atlasBytes, atlas.size, `Asset ${density}x atlas`);

  const frameAssets = await Promise.all(frames.map(async (frame) => {
    const selected = frame.densities[density];
    const bytes = await fetchBytes(publicUrl(selected.path), fetchImpl);
    await verifyHash(bytes, selected.sha256, frame.id);
    assertPngSize(bytes, selected.pixelSize, frame.id);
    return { frame, bytes };
  }));
  const cssVariables: Record<string, string> = {
    "--asset-density": String(density)
  };
  for (const { frame, bytes } of frameAssets) {
    const token = frameToken(frame.id);
    cssVariables[`--asset-${token}-image`] =
      `url("${URL.createObjectURL(new Blob([bytes], { type: "image/png" }))}")`;
    cssVariables[`--asset-${token}-width`] = `${frame.logicalSize[0]}px`;
    cssVariables[`--asset-${token}-height`] = `${frame.logicalSize[1]}px`;
    cssVariables[`--asset-${token}-composition`] = frame.composition;
    if (frame.sliceInsets) {
      const [top, right, bottom, left] = frame.sliceInsets;
      cssVariables[`--asset-${token}-slice`] = [top, right, bottom, left]
        .map((value) => value * density).join(" ");
      cssVariables[`--asset-${token}-border`] =
        `${top}px ${right}px ${bottom}px ${left}px`;
    }
  }
  return { density, cssVariables, frameIds: new Set(frames.map((frame) => frame.id)) };
}

function parseManifest(value: unknown) {
  if (!record(value) || value.schemaVersion !== 1 ||
    value.manifestId !== "v5-civilization-chronicle-asset-module-v1" ||
    value.familyId !== "v5-civilization-chronicle-asset-module-v1" ||
    value.status !== "ag05-runtime-integration-authorized" ||
    value.ag05AssetConsumable !== true ||
    value.ag05RuntimeIntegrationAuthorized !== true ||
    value.runtimeIntegrationBlocker !== null || value.failClosed !== true ||
    !record(value.frameData) || !record(value.atlas)) {
    throw new Error("Asset manifest is not authorized");
  }
  if (typeof value.frameData.path !== "string" ||
    value.frameData.sha256 !== V5_ASSET_MODULE_FRAME_DATA_SHA256) {
    throw new Error("Asset frame data reference is invalid");
  }
  return {
    frameDataPath: value.frameData.path,
    atlases: { 1: parseAtlas(value.atlas["1x"], 1),
      2: parseAtlas(value.atlas["2x"], 2) }
  };
}

function parseAtlas(value: unknown, density: AssetDensity) {
  const expected = density === 1 ? [1024, 448] as const : [2048, 896] as const;
  if (!record(value) || typeof value.path !== "string" ||
    !approvedPath(value.path) || !sha(value.sha256) || !pair(value.size) ||
    value.size[0] !== expected[0] || value.size[1] !== expected[1]) {
    throw new Error(`Asset ${density}x atlas is invalid`);
  }
  return { path: value.path, sha256: value.sha256, size: expected };
}

function parseFrames(value: unknown): readonly AssetFrame[] {
  if (!record(value) || value.schemaVersion !== 1 ||
    value.familyId !== "v5-civilization-chronicle-asset-module-v1" ||
    !Array.isArray(value.stableFrameOrder) || value.stableFrameOrder.length !== 50 ||
    !Array.isArray(value.frames) || value.frames.length !== 50) {
    throw new Error("Asset frame data is invalid");
  }
  const frames = value.frames.map(parseFrame);
  if (new Set(frames.map((frame) => frame.id)).size !== 50 ||
    value.stableFrameOrder.some((id, index) => id !== frames[index]?.id)) {
    throw new Error("Asset stable frame order is invalid");
  }
  return frames;
}

function parseFrame(value: unknown): AssetFrame {
  if (!record(value) || typeof value.id !== "string" ||
    !value.id.startsWith("ui.asset.") || !pair(value.logicalSize) ||
    !composition(value.composition) || typeof value.tintable !== "boolean" ||
    !record(value.densities)) throw new Error("Asset frame is invalid");
  const sliceInsets = value.sliceInsets === null ? null :
    rect(value.sliceInsets) ? value.sliceInsets : null;
  if ((value.composition === "nine-slice" ||
    value.composition === "tintable-nine-slice") && !sliceInsets) {
    throw new Error(`Asset frame slice is invalid: ${value.id}`);
  }
  return {
    id: value.id,
    composition: value.composition,
    logicalSize: value.logicalSize,
    sliceInsets,
    tintable: value.tintable,
    densities: {
      1: parseDensityFrame(value.densities["1x"], value.logicalSize, 1),
      2: parseDensityFrame(value.densities["2x"], value.logicalSize, 2)
    }
  };
}

function parseDensityFrame(
  value: unknown,
  logicalSize: readonly [number, number],
  density: AssetDensity
): AssetDensityFrame {
  if (!record(value) || typeof value.path !== "string" ||
    !approvedPath(value.path) || !sha(value.sha256) ||
    !pair(value.pixelSize) || !rect(value.atlasRect) ||
    value.pixelSize[0] !== logicalSize[0] * density ||
    value.pixelSize[1] !== logicalSize[1] * density ||
    value.atlasRect[2] !== value.pixelSize[0] ||
    value.atlasRect[3] !== value.pixelSize[1]) {
    throw new Error(`Asset ${density}x frame is invalid`);
  }
  return { path: value.path, sha256: value.sha256,
    pixelSize: value.pixelSize, atlasRect: value.atlasRect };
}

function assertPngSize(
  bytes: Uint8Array,
  expected: readonly [number, number],
  label: string
) {
  if (bytes.length < 24 || bytes[0] !== 137 || bytes[1] !== 80 ||
    readU32(bytes, 16) !== expected[0] || readU32(bytes, 20) !== expected[1]) {
    throw new Error(`${label} dimensions are invalid`);
  }
}
function readU32(bytes: Uint8Array, offset: number) {
  return ((bytes[offset] ?? 0) * 0x1000000) + ((bytes[offset + 1] ?? 0) << 16) +
    ((bytes[offset + 2] ?? 0) << 8) + (bytes[offset + 3] ?? 0);
}
async function fetchBytes(url: string, fetchImpl: typeof fetch) {
  const response = await fetchImpl(url, { cache: "no-store" });
  if (!response.ok) throw new Error(`Asset request returned ${response.status}`);
  return new Uint8Array(await response.arrayBuffer());
}
async function verifyHash(bytes: Uint8Array<ArrayBufferLike>, expected: string, label: string) {
  const digest = await crypto.subtle.digest("SHA-256", new Uint8Array(bytes));
  const actual = [...new Uint8Array(digest)].map((byte) =>
    byte.toString(16).padStart(2, "0")).join("");
  if (actual !== expected) throw new Error(`${label} hash mismatch`);
}
function parseJson(bytes: Uint8Array) { return JSON.parse(new TextDecoder().decode(bytes)); }
function record(value: unknown): value is Record<string, any> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function pair(value: unknown): value is readonly [number, number] {
  return Array.isArray(value) && value.length === 2 && value.every(Number.isInteger);
}
function rect(value: unknown): value is readonly [number, number, number, number] {
  return Array.isArray(value) && value.length === 4 && value.every(Number.isInteger);
}
function composition(value: unknown): value is AssetComposition {
  return value === "fixed" || value === "nine-slice" ||
    value === "tintable-nine-slice" || value === "tintable-mask" ||
    value === "tile-x" || value === "tile-y" || value === "tile-xy";
}
function sha(value: unknown): value is string {
  return typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
}
function approvedPath(path: string) {
  return path.startsWith("assets/generated/atlases/atlas.ui.v5-civilization-chronicle-asset-module-v1/") &&
    !path.includes("..");
}
function frameToken(id: string) { return id.replace(/^ui\.asset\./, "").replaceAll(".", "-"); }
function publicUrl(path: string) { return `/${path.replace(/^\/+/, "")}`; }
