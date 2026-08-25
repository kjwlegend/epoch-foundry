import { Assets, Texture } from "pixi.js";
import {
  resolveV5RuntimeAssetUrl,
  sha256
} from "./v5-runtime-visual-manifest";
import type { PalisadeFenceConnectionMask } from "./palisade-fence-topology";

export const V5_PALISADE_FENCE_RUNTIME_MANIFEST_URL =
  "/assets/manifests/v5-fireseed-palisade-fence-svg-v1.json";
export const V5_PALISADE_FENCE_RUNTIME_MANIFEST_SHA256 =
  "6dd569f62ca1dec96efa942ae2843e5baaf7ba539f54e10a274eddd7ae8f35ab";

export interface V5PalisadeFenceRuntimeAsset {
  readonly stableAssetId: string;
  readonly edgeMask: string;
  readonly connectionMask: PalisadeFenceConnectionMask;
  readonly texture: Texture;
  readonly logicalSize: readonly [number, number];
  readonly renderSize: readonly [number, number];
  readonly anchor: readonly [number, number];
}

export interface V5PalisadeFenceRuntimeAssetSet {
  readonly assetsByConnectionMask: ReadonlyMap<
    PalisadeFenceConnectionMask,
    V5PalisadeFenceRuntimeAsset
  >;
  readonly assetsByStableId: ReadonlyMap<
    string,
    V5PalisadeFenceRuntimeAsset
  >;
  readonly resolve: (
    connectionMask: PalisadeFenceConnectionMask
  ) => V5PalisadeFenceRuntimeAsset | null;
}

interface PalisadeFenceManifestOptions {
  readonly manifestUrl?: string;
  readonly fetchImpl?: typeof fetch;
}

interface PalisadeFenceSvgRecord {
  readonly stableAssetId: string;
  readonly edgeMask: string;
  readonly connectionMask: PalisadeFenceConnectionMask;
  readonly file: string;
  readonly sha256: string;
  readonly logicalSize: readonly [number, number];
  readonly renderSize: readonly [number, number];
  readonly anchor: readonly [number, number];
}

const EXPECTED_MASKS = new Map<number, string>([
  [0, "none"],
  [1, "n"],
  [2, "e"],
  [3, "ne"],
  [4, "s"],
  [5, "ns"],
  [6, "es"],
  [7, "nes"],
  [8, "w"],
  [9, "wn"],
  [10, "ew"],
  [11, "new"],
  [12, "sw"],
  [13, "nsw"],
  [14, "esw"],
  [15, "nesw"]
]);

export async function loadV5PalisadeFenceRuntimeAssets(
  options: PalisadeFenceManifestOptions = {}
): Promise<V5PalisadeFenceRuntimeAssetSet> {
  const manifestUrl = options.manifestUrl ??
    V5_PALISADE_FENCE_RUNTIME_MANIFEST_URL;
  const fetchImpl = options.fetchImpl ?? fetch;
  const response = await fetchImpl(manifestUrl, { cache: "default" });
  if (!response.ok) {
    throw new Error(`palisade fence manifest request returned ${response.status}`);
  }
  const bytes = new Uint8Array(await response.arrayBuffer());
  const actualHash = await sha256(bytes);
  if (actualHash !== V5_PALISADE_FENCE_RUNTIME_MANIFEST_SHA256) {
    throw new Error(`palisade fence manifest hash mismatch: ${actualHash}`);
  }
  const records = parsePalisadeFenceManifest(bytes);
  const assetsByConnectionMask = new Map<
    PalisadeFenceConnectionMask,
    V5PalisadeFenceRuntimeAsset
  >();
  const assetsByStableId = new Map<string, V5PalisadeFenceRuntimeAsset>();

  for (const record of records) {
    const texture = await loadSvgTexture(
      record.file,
      record.sha256,
      manifestUrl,
      fetchImpl
    );
    const asset = {
      stableAssetId: record.stableAssetId,
      edgeMask: record.edgeMask,
      connectionMask: record.connectionMask,
      texture,
      logicalSize: record.logicalSize,
      renderSize: record.renderSize,
      anchor: record.anchor
    } satisfies V5PalisadeFenceRuntimeAsset;
    assetsByConnectionMask.set(record.connectionMask, asset);
    assetsByStableId.set(record.stableAssetId, asset);
  }

  return {
    assetsByConnectionMask,
    assetsByStableId,
    resolve: (connectionMask) =>
      assetsByConnectionMask.get(connectionMask) ?? null
  };
}

export async function verifyV5PalisadeFenceSvgHash(
  bytes: Uint8Array,
  expectedHash: string,
  file = "palisade fence SVG"
): Promise<void> {
  const actualHash = await sha256(bytes);
  if (actualHash !== expectedHash.toLowerCase()) {
    throw new Error(`palisade fence SVG hash mismatch: ${file}`);
  }
}

function parsePalisadeFenceManifest(
  bytes: Uint8Array
): readonly PalisadeFenceSvgRecord[] {
  let value: unknown;
  try {
    value = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    throw new Error("palisade fence SVG manifest JSON is unreadable");
  }
  if (
    !isRecord(value) ||
    value.schemaVersion !== 1 ||
    value.manifestId !== "v5-fireseed-palisade-fence-svg-v1" ||
    value.status !== "runtime-approved" ||
    value.runtimeApproved !== true ||
    value.runtimePublication !== true ||
    value.runtimeIntegration !== true ||
    value.runtimeConsumer !== "apps/web" ||
    value.failClosed !== true ||
    value.visualSource !== "original-clean-room-svg" ||
    value.rasterAtlasFallback !== false ||
    value.buildingId !== "building.fireseed.palisade-fence" ||
    value.topology !== "four-neighbour-connection-mask" ||
    !Array.isArray(value.stableAssets) ||
    value.stableAssets.length !== EXPECTED_MASKS.size
  ) {
    throw new Error("palisade fence SVG manifest authority is invalid");
  }

  const connectionMasks = new Set<number>();
  const stableIds = new Set<string>();
  const records = value.stableAssets.map((entry, index) => {
    if (!isRecord(entry)) {
      throw new Error(`palisade fence SVG asset ${index} is invalid`);
    }
    const connectionMask = entry.connectionMask;
    const expectedEdgeMask = typeof connectionMask === "number"
      ? EXPECTED_MASKS.get(connectionMask)
      : undefined;
    if (
      typeof entry.stableAssetId !== "string" ||
      stableIds.has(entry.stableAssetId) ||
      entry.buildingId !== "building.fireseed.palisade-fence" ||
      typeof connectionMask !== "number" ||
      !Number.isSafeInteger(connectionMask) ||
      expectedEdgeMask === undefined ||
      connectionMasks.has(connectionMask) ||
      entry.edgeMask !== expectedEdgeMask ||
      typeof entry.file !== "string" ||
      !entry.file.endsWith(`palisade-fence-${expectedEdgeMask}.svg`) ||
      typeof entry.sha256 !== "string" ||
      !/^[a-f0-9]{64}$/i.test(entry.sha256) ||
      !isNumberPair(entry.logicalSize, 56, 56) ||
      !isNumberPair(entry.renderSize, 60, 60) ||
      !isNumberPair(entry.anchor, 0.5, 0.5) ||
      entry.boundaryOverlapPixels !== 2
    ) {
      throw new Error(`palisade fence SVG asset ${index} metadata is invalid`);
    }
    stableIds.add(entry.stableAssetId);
    connectionMasks.add(connectionMask);
    return {
      stableAssetId: entry.stableAssetId,
      edgeMask: expectedEdgeMask,
      connectionMask,
      file: entry.file,
      sha256: entry.sha256.toLowerCase(),
      logicalSize: [56, 56] as const,
      renderSize: [60, 60] as const,
      anchor: [0.5, 0.5] as const
    };
  });
  if ([...EXPECTED_MASKS].some(([mask]) => !connectionMasks.has(mask))) {
    throw new Error("palisade fence SVG topology coverage is incomplete");
  }
  return records;
}

async function loadSvgTexture(
  file: string,
  expectedHash: string,
  manifestUrl: string,
  fetchImpl: typeof fetch
): Promise<Texture> {
  const assetUrl = resolveV5RuntimeAssetUrl(file, manifestUrl);
  const response = await fetchImpl(assetUrl, { cache: "default" });
  if (!response.ok) {
    throw new Error(`palisade fence SVG request returned ${response.status}: ${file}`);
  }
  const bytes = new Uint8Array(await response.arrayBuffer());
  await verifyV5PalisadeFenceSvgHash(bytes, expectedHash, file);
  const source = new TextDecoder().decode(bytes);
  if (
    !source.includes('viewBox="0 0 56 56"') ||
    /<image\b|<script\b|data:image\//i.test(source)
  ) {
    throw new Error(`palisade fence SVG geometry is unsafe or raster-backed: ${file}`);
  }
  try {
    const texture = await Assets.load<Texture>({ src: assetUrl, parser: "svg" });
    texture.source.label = assetUrl;
    return texture;
  } catch (error) {
    throw new Error(`palisade fence SVG load failed: ${file}`, { cause: error });
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNumberPair(value: unknown, first: number, second: number): boolean {
  return Array.isArray(value) && value.length === 2 &&
    value[0] === first && value[1] === second;
}
