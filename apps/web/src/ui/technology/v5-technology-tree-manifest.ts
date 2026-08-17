import { useEffect, useState } from "preact/hooks";

export const V5_TECHNOLOGY_TREE_MANIFEST_URL =
  "/assets/manifests/v5-civilization-chronicle-tech-tree-v1.json";
export const V5_TECHNOLOGY_TREE_MANIFEST_SHA256 =
  "16f341df6680be12e3f935306347db0ecd35b865572b91bec64c3afb3451db08";
export const V5_TECHNOLOGY_TREE_FRAME_DATA_SHA256 =
  "efa38e3afd5e937ab7d3e60dd3c040fafd2768bafe9eef21e65f0dd201f61fec";

type TechnologyDensity = 1 | 2;
type TechnologyComposition = "fixed" | "nine-slice" | "tile-x";

interface DensityFrame {
  readonly path: string;
  readonly sha256: string;
  readonly pixelSize: readonly [number, number];
  readonly atlasRect: readonly [number, number, number, number];
}

interface TechnologyFrame {
  readonly id: string;
  readonly composition: TechnologyComposition;
  readonly logicalSize: readonly [number, number];
  readonly sliceInsets: readonly [number, number, number, number] | null;
  readonly densities: Readonly<Record<TechnologyDensity, DensityFrame>>;
}

export interface V5TechnologyTreeAssets {
  readonly density: TechnologyDensity;
  readonly cssVariables: Readonly<Record<string, string>>;
  readonly frameIds: ReadonlySet<string>;
}

export type V5TechnologyTreeManifestState =
  | { readonly status: "loading" }
  | { readonly status: "ready"; readonly assets: V5TechnologyTreeAssets }
  | { readonly status: "error"; readonly error: string };

export function useV5TechnologyTreeManifest(
  open: boolean
): V5TechnologyTreeManifestState {
  const [state, setState] = useState<V5TechnologyTreeManifestState>({
    status: "loading"
  });
  useEffect(() => {
    if (!open) return;
    let active = true;
    setState({ status: "loading" });
    loadV5TechnologyTreeAssets()
      .then((assets) => active && setState({ status: "ready", assets }))
      .catch((error: unknown) => active && setState({
        status: "error",
        error: error instanceof Error
          ? error.message
          : "Technology tree manifest failed"
      }));
    return () => { active = false; };
  }, [open]);
  return state;
}

export async function loadV5TechnologyTreeAssets(
  density: TechnologyDensity =
    typeof window !== "undefined" && window.devicePixelRatio >= 1.5 ? 2 : 1,
  fetchImpl: typeof fetch = fetch
): Promise<V5TechnologyTreeAssets> {
  const manifestBytes = await fetchBytes(V5_TECHNOLOGY_TREE_MANIFEST_URL, fetchImpl);
  await verifyHash(
    manifestBytes,
    V5_TECHNOLOGY_TREE_MANIFEST_SHA256,
    "Technology tree manifest"
  );
  const manifest = parseManifest(parseJson(manifestBytes));
  const frameBytes = await fetchBytes(publicUrl(manifest.frameDataPath), fetchImpl);
  await verifyHash(
    frameBytes,
    V5_TECHNOLOGY_TREE_FRAME_DATA_SHA256,
    "Technology tree frame data"
  );
  const frames = parseFrames(parseJson(frameBytes), manifest.frameIds);
  const atlas = manifest.atlases[density];
  const atlasBytes = await fetchBytes(publicUrl(atlas.path), fetchImpl);
  await verifyHash(atlasBytes, atlas.sha256, `Technology tree ${density}x atlas`);
  assertPngSize(atlasBytes, atlas.size, `Technology tree ${density}x atlas`);

  const frameAssets = await Promise.all(frames.map(async (frame) => {
    const selected = frame.densities[density];
    const bytes = await fetchBytes(publicUrl(selected.path), fetchImpl);
    await verifyHash(bytes, selected.sha256, frame.id);
    assertPngSize(bytes, selected.pixelSize, frame.id);
    return { frame, bytes };
  }));
  const cssVariables: Record<string, string> = {
    "--technology-density": String(density)
  };
  for (const { frame, bytes } of frameAssets) {
    const token = frameToken(frame.id);
    cssVariables[`--technology-${token}-image`] =
      `url("${URL.createObjectURL(new Blob([
        bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer
      ], { type: "image/png" }))}")`;
    cssVariables[`--technology-${token}-width`] = `${frame.logicalSize[0]}px`;
    cssVariables[`--technology-${token}-height`] = `${frame.logicalSize[1]}px`;
    if (frame.sliceInsets) {
      const [top, right, bottom, left] = frame.sliceInsets;
      cssVariables[`--technology-${token}-slice`] =
        [top, right, bottom, left].map((value) => value * density).join(" ");
      cssVariables[`--technology-${token}-border`] =
        `${top}px ${right}px ${bottom}px ${left}px`;
    }
  }
  return Object.freeze({
    density,
    cssVariables: Object.freeze(cssVariables),
    frameIds: new Set(frames.map((frame) => frame.id))
  });
}

function parseManifest(value: unknown): {
  readonly frameDataPath: string;
  readonly frameIds: readonly string[];
  readonly atlases: Readonly<Record<TechnologyDensity, {
    readonly path: string;
    readonly sha256: string;
    readonly size: readonly [number, number];
  }>>;
} {
  if (!record(value) || value.schemaVersion !== 1 ||
    value.familyId !== "v5-civilization-chronicle-tech-tree-v1" ||
    value.status !== "ag05-consumable" || value.ag05Consumable !== true ||
    value.bodyOnly !== true || !record(value.frameData) || !record(value.atlas) ||
    !Array.isArray(value.frames) || value.frames.length !== 21) {
    throw new Error("Technology tree manifest is not consumable");
  }
  if (typeof value.frameData.path !== "string" ||
    value.frameData.sha256 !== V5_TECHNOLOGY_TREE_FRAME_DATA_SHA256) {
    throw new Error("Technology tree frame-data reference is invalid");
  }
  return {
    frameDataPath: value.frameData.path,
    frameIds: value.frames,
    atlases: {
      1: parseAtlas(value.atlas["1x"], 1),
      2: parseAtlas(value.atlas["2x"], 2)
    }
  };
}

function parseAtlas(value: unknown, density: TechnologyDensity) {
  const expected = density === 1 ? [1024, 220] as const : [2048, 440] as const;
  if (!record(value) || typeof value.path !== "string" ||
    !approvedPath(value.path) || !sha(value.sha256)) {
    throw new Error(`Technology tree ${density}x atlas is invalid`);
  }
  return { path: value.path, sha256: value.sha256, size: expected };
}

function parseFrames(
  value: unknown,
  expectedFrameIds: readonly string[]
): readonly TechnologyFrame[] {
  if (!record(value) || value.schemaVersion !== 1 ||
    value.familyId !== "v5-civilization-chronicle-tech-tree-v1" ||
    !Array.isArray(value.frames) || value.frames.length !== 21) {
    throw new Error("Technology tree frame data is invalid");
  }
  const frames = value.frames.map(parseFrame);
  if (new Set(frames.map((frame) => frame.id)).size !== 21 ||
    expectedFrameIds.some((id, index) => id !== frames[index]?.id)) {
    throw new Error("Technology tree stable frame order is invalid");
  }
  return frames;
}

function parseFrame(value: unknown): TechnologyFrame {
  if (!record(value) || typeof value.id !== "string" ||
    !value.id.startsWith("ui.tech-tree.") || !pair(value.logicalSize) ||
    !composition(value.composition) || !record(value.densities)) {
    throw new Error("Technology tree frame is invalid");
  }
  const sliceInsets = value.sliceInsets === null
    ? null
    : rect(value.sliceInsets) ? value.sliceInsets : null;
  return {
    id: value.id,
    composition: value.composition,
    logicalSize: value.logicalSize,
    sliceInsets,
    densities: {
      1: parseDensityFrame(value.densities["1x"], value.logicalSize, 1),
      2: parseDensityFrame(value.densities["2x"], value.logicalSize, 2)
    }
  };
}

function parseDensityFrame(
  value: unknown,
  logicalSize: readonly [number, number],
  density: TechnologyDensity
): DensityFrame {
  if (!record(value) || typeof value.path !== "string" ||
    !approvedPath(value.path) || !sha(value.sha256) ||
    !pair(value.pixelSize) || !rect(value.atlasRect) ||
    value.pixelSize[0] !== logicalSize[0] * density ||
    value.pixelSize[1] !== logicalSize[1] * density ||
    value.atlasRect[2] !== value.pixelSize[0] ||
    value.atlasRect[3] !== value.pixelSize[1]) {
    throw new Error(`Technology tree ${density}x frame is invalid`);
  }
  return {
    path: value.path,
    sha256: value.sha256,
    pixelSize: value.pixelSize,
    atlasRect: value.atlasRect
  };
}

function assertPngSize(
  bytes: Uint8Array,
  expected: readonly [number, number],
  label: string
): void {
  if (bytes.length < 24 || bytes[0] !== 137 || bytes[1] !== 80 ||
    readU32(bytes, 16) !== expected[0] || readU32(bytes, 20) !== expected[1]) {
    throw new Error(`${label} dimensions are invalid`);
  }
}

function readU32(bytes: Uint8Array, offset: number): number {
  return ((bytes[offset] ?? 0) * 0x1000000) +
    ((bytes[offset + 1] ?? 0) << 16) +
    ((bytes[offset + 2] ?? 0) << 8) + (bytes[offset + 3] ?? 0);
}

async function fetchBytes(url: string, fetchImpl: typeof fetch): Promise<Uint8Array> {
  const response = await fetchImpl(url, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Technology tree request returned ${response.status}`);
  }
  return new Uint8Array(await response.arrayBuffer());
}

async function verifyHash(
  bytes: Uint8Array<ArrayBufferLike>,
  expected: string,
  label: string
): Promise<void> {
  const digest = await crypto.subtle.digest("SHA-256", new Uint8Array(bytes));
  const actual = [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, "0")).join("");
  if (actual !== expected) throw new Error(`${label} hash mismatch`);
}

function parseJson(bytes: Uint8Array): unknown {
  return JSON.parse(new TextDecoder().decode(bytes));
}

function record(value: unknown): value is Record<string, any> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function pair(value: unknown): value is readonly [number, number] {
  return Array.isArray(value) && value.length === 2 && value.every(Number.isInteger);
}

function rect(value: unknown): value is readonly [number, number, number, number] {
  return Array.isArray(value) && value.length === 4 && value.every(Number.isInteger);
}

function composition(value: unknown): value is TechnologyComposition {
  return value === "fixed" || value === "nine-slice" || value === "tile-x";
}

function sha(value: unknown): value is string {
  return typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
}

function approvedPath(path: string): boolean {
  return path.startsWith(
    "assets/generated/atlases/atlas.ui.v5-civilization-chronicle-tech-tree-v1/"
  ) && !path.includes("..");
}

function frameToken(id: string): string {
  return id.replace(/^ui\.tech-tree\./, "").replaceAll(".", "-");
}

function publicUrl(path: string): string {
  return `/${path.replace(/^\/+/, "")}`;
}
