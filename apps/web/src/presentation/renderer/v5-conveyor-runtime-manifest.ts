import { Assets, Texture } from "pixi.js";
import type { Direction } from "@fluxloom/sim";
import {
  resolveV5RuntimeAssetUrl,
  sha256
} from "./v5-runtime-visual-manifest";
import type { BeltTopologySegment } from "./belt-topology";

export const V5_CONVEYOR_RUNTIME_MANIFEST_URL =
  "/assets/manifests/v5-fireseed-conveyor-svg-v1.json";
export const V5_CONVEYOR_RUNTIME_MANIFEST_SHA256 =
  "c6c696f1f0f0a3b0d513e90d24af57ccb1d8ef8ecebab60bdfa2c5d5be634e8e";

export type V5ConveyorRuntimeDensity = 1 | 2;

export interface V5ConveyorRuntimeAsset {
  readonly stableAssetId: string;
  readonly topology: BeltTopologySegment["pathKind"];
  readonly texture: Texture;
  readonly logicalSize: readonly [number, number];
  readonly anchor: readonly [number, number];
  readonly edgeSet: string | null;
  readonly outputDirections: readonly Direction[];
}

export interface V5ConveyorRuntimeAssetSet {
  readonly density: V5ConveyorRuntimeDensity;
  readonly assetsByStableId: ReadonlyMap<string, V5ConveyorRuntimeAsset>;
  readonly resolve: (
    segment: BeltTopologySegment
  ) => V5ConveyorRuntimeAsset | null;
}

interface ConveyorManifestOptions {
  readonly manifestUrl?: string;
  readonly fetchImpl?: typeof fetch;
  readonly density?: V5ConveyorRuntimeDensity;
}

interface ConveyorSvgRecord {
  readonly stableAssetId: string;
  readonly topology: BeltTopologySegment["pathKind"];
  readonly edgeMask: string;
  readonly outputDirections: readonly string[];
  readonly file: string;
  readonly sha256: string;
  readonly logicalSize: readonly [number, number];
  readonly anchor: readonly [number, number];
}

interface ConveyorIdentity {
  readonly stableAssetId: string;
  readonly topology: BeltTopologySegment["pathKind"];
  readonly outputDirections: readonly string[];
}

const EXPECTED_EDGE_MASKS = new Set([
  "n", "e", "s", "w",
  "ns", "ew",
  "ne", "es", "sw", "wn",
  "new", "nes", "esw", "nsw", "nesw"
]);

export async function loadV5ConveyorRuntimeAssets(
  options: ConveyorManifestOptions = {}
): Promise<V5ConveyorRuntimeAssetSet> {
  const manifestUrl = options.manifestUrl ?? V5_CONVEYOR_RUNTIME_MANIFEST_URL;
  const fetchImpl = options.fetchImpl ?? fetch;
  const density = options.density ?? preferredDensity();
  const response = await fetchImpl(manifestUrl, { cache: "default" });
  if (!response.ok) {
    throw new Error(`conveyor manifest request returned ${response.status}`);
  }
  const bytes = new Uint8Array(await response.arrayBuffer());
  const actualHash = await sha256(bytes);
  if (actualHash !== V5_CONVEYOR_RUNTIME_MANIFEST_SHA256) {
    throw new Error(`conveyor manifest hash mismatch: ${actualHash}`);
  }
  const records = parseConveyorManifest(bytes);
  const identityByEdgeMask = new Map<string, ConveyorIdentity>();
  const assetsByStableId = new Map<string, V5ConveyorRuntimeAsset>();

  for (const record of records) {
    const texture = await loadSvgTexture(
      record.file,
      record.sha256,
      manifestUrl,
      fetchImpl
    );
    assetsByStableId.set(record.stableAssetId, {
      stableAssetId: record.stableAssetId,
      topology: record.topology,
      texture,
      logicalSize: record.logicalSize,
      anchor: record.anchor,
      edgeSet: record.edgeMask,
      outputDirections: record.outputDirections.flatMap(parseDirection)
    });
    identityByEdgeMask.set(record.edgeMask, {
      stableAssetId: record.stableAssetId,
      topology: record.topology,
      outputDirections: record.outputDirections
    });
  }

  return {
    density,
    assetsByStableId,
    resolve: (segment) => {
      const stableAssetId = resolveConveyorStableAssetId(
        segment,
        identityByEdgeMask
      );
      return stableAssetId ? assetsByStableId.get(stableAssetId) ?? null : null;
    }
  };
}

export function resolveConveyorStableAssetId(
  segment: Pick<
    BeltTopologySegment,
    "pathKind" | "incomingSides" | "outputDirection"
  >,
  identityByEdgeMask: ReadonlyMap<string, ConveyorIdentity>
): string | null {
  const output = directionLetter(segment.outputDirection);
  const edgeMask = edgeMaskFor(segment.incomingSides, output);
  return identityByEdgeMask.get(edgeMask)?.stableAssetId ?? null;
}

export async function verifyV5ConveyorSvgHash(
  bytes: Uint8Array,
  expectedHash: string,
  file = "conveyor SVG"
): Promise<void> {
  const actualHash = await sha256(bytes);
  if (actualHash !== expectedHash.toLowerCase()) {
    throw new Error(`conveyor SVG hash mismatch: ${file}`);
  }
}

function parseConveyorManifest(bytes: Uint8Array): readonly ConveyorSvgRecord[] {
  let value: unknown;
  try {
    value = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    throw new Error("conveyor SVG manifest JSON is unreadable");
  }
  if (
    !isRecord(value) ||
    value.schemaVersion !== 1 ||
    value.manifestId !== "v5-fireseed-conveyor-svg-v1" ||
    value.status !== "runtime-approved" ||
    value.runtimeApproved !== true ||
    value.runtimeConsumer !== "apps/web" ||
    value.failClosed !== true ||
    value.visualSource !== "original-clean-room-svg" ||
    value.rasterAtlasFallback !== false ||
    !Array.isArray(value.stableAssets) ||
    value.stableAssets.length !== EXPECTED_EDGE_MASKS.size
  ) {
    throw new Error("conveyor SVG manifest authority is invalid");
  }

  const edgeMasks = new Set<string>();
  const stableIds = new Set<string>();
  const records = value.stableAssets.map((entry, index) => {
    if (!isRecord(entry)) {
      throw new Error(`conveyor SVG asset ${index} is invalid`);
    }
    const topology = entry.topology;
    const logicalSize = entry.logicalSize;
    const anchor = entry.anchor;
    const edgeMask = entry.edgeMask;
    const outputDirections = entry.outputDirections;
    if (
      typeof entry.stableAssetId !== "string" ||
      stableIds.has(entry.stableAssetId) ||
      (topology !== "straight" && topology !== "corner" && topology !== "merge") ||
      typeof edgeMask !== "string" ||
      !EXPECTED_EDGE_MASKS.has(edgeMask) ||
      edgeMasks.has(edgeMask) ||
      !Array.isArray(outputDirections) ||
      outputDirections.length !== edgeMask.length ||
      outputDirections.some((direction) => typeof direction !== "string") ||
      typeof entry.file !== "string" ||
      !entry.file.endsWith(`conveyor-${edgeMask}.svg`) ||
      typeof entry.sha256 !== "string" ||
      !/^[a-f0-9]{64}$/i.test(entry.sha256) ||
      !isNumberPair(logicalSize, 56, 56) ||
      !isNumberPair(anchor, 0.5, 0.5)
    ) {
      throw new Error(`conveyor SVG asset ${index} metadata is invalid`);
    }
    stableIds.add(entry.stableAssetId);
    edgeMasks.add(edgeMask);
    return {
      stableAssetId: entry.stableAssetId,
      topology: topology as ConveyorSvgRecord["topology"],
      edgeMask,
      outputDirections: outputDirections as string[],
      file: entry.file,
      sha256: entry.sha256.toLowerCase(),
      logicalSize: [56, 56] as const,
      anchor: [0.5, 0.5] as const
    };
  });
  if ([...EXPECTED_EDGE_MASKS].some((mask) => !edgeMasks.has(mask))) {
    throw new Error("conveyor SVG manifest topology coverage is incomplete");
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
  const response = await fetchImpl(assetUrl, {
    cache: "default"
  });
  if (!response.ok) {
    throw new Error(`conveyor SVG request returned ${response.status}: ${file}`);
  }
  const bytes = new Uint8Array(await response.arrayBuffer());
  await verifyV5ConveyorSvgHash(bytes, expectedHash, file);
  const source = new TextDecoder().decode(bytes);
  if (
    !source.includes('viewBox="0 0 56 56"') ||
    /<image\b|<script\b|data:image\//i.test(source)
  ) {
    throw new Error(`conveyor SVG geometry is unsafe or raster-backed: ${file}`);
  }
  try {
    // The public .svg suffix is intentional: Pixi chooses its SVG texture
    // decoder from the real URL. A hash-verified Blob URL has no extension and
    // would incorrectly bypass that decoder.
    const texture = await Assets.load<Texture>({ src: assetUrl, parser: "svg" });
    texture.source.label = assetUrl;
    return texture;
  } catch (error) {
    throw new Error(`conveyor SVG load failed: ${file}`, { cause: error });
  }
}

function edgeMaskFor(
  incomingSides: readonly Direction[],
  output: string
): string {
  const edges = new Set<string>([output]);
  for (const side of incomingSides) edges.add(directionLetter(side));
  const mask = ["n", "e", "s", "w"].filter((edge) => edges.has(edge)).join("");
  return mask === "nw" ? "wn" : mask;
}

function directionLetter(direction: Direction): "n" | "e" | "s" | "w" {
  return (["n", "e", "s", "w"] as const)[direction] ?? "n";
}

function parseDirection(value: string): Direction[] {
  const direction = ({ n: 0, e: 1, s: 2, w: 3 } as const)[
    value as "n" | "e" | "s" | "w"
  ];
  return direction === undefined ? [] : [direction];
}

function preferredDensity(): V5ConveyorRuntimeDensity {
  return typeof window !== "undefined" && window.devicePixelRatio >= 1.5 ? 2 : 1;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNumberPair(
  value: unknown,
  first: number,
  second: number
): boolean {
  return Array.isArray(value) && value.length === 2 &&
    value[0] === first && value[1] === second;
}
