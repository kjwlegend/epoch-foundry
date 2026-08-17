import { useEffect, useState } from "preact/hooks";

export const V5_CHRONICLE_HUD_MANIFEST_URL =
  "/assets/manifests/v5-civilization-chronicle-hud-v1.json";
export const V5_CHRONICLE_HUD_MANIFEST_SHA256 =
  "bef1444c4122e644070b923cf84ce322576377ddc70bd39d12b2ea6ea7dc1d29";
export const V5_CHRONICLE_HUD_FRAME_DATA_SHA256 =
  "955b797d6b9191a41abb9dd1185b2de363e319f1ba210a81ff756d989feb0fcc";

type ChronicleDensity = 1 | 2;
type ChronicleComposition =
  | "fixed"
  | "fixed-left-cap"
  | "fixed-right-cap"
  | "nine-slice"
  | "overlay"
  | "tile-x"
  | "tile-y"
  | "tintable-mask";

interface ChronicleAtlas {
  readonly path: string;
  readonly sha256: string;
  readonly size: readonly [number, number];
}

interface ChronicleManifest {
  readonly defaultTint: string;
  readonly frameDataPath: string;
  readonly recipes: Readonly<Record<string, readonly string[]>>;
  readonly atlases: Readonly<Record<ChronicleDensity, ChronicleAtlas>>;
}

interface ChronicleFrame {
  readonly id: string;
  readonly composition: ChronicleComposition;
  readonly logicalSize: readonly [number, number];
  readonly sliceInsets: readonly [number, number, number, number] | null;
  readonly tintable: boolean;
  readonly rectByDensity: Readonly<Record<ChronicleDensity, readonly [number, number, number, number]>>;
}

export interface V5ChronicleHudAssets {
  readonly density: ChronicleDensity;
  readonly cssVariables: Readonly<Record<string, string>>;
  readonly frameIds: ReadonlySet<string>;
}

export type V5ChronicleHudState =
  | { readonly status: "loading" }
  | { readonly status: "ready"; readonly assets: V5ChronicleHudAssets }
  | { readonly status: "error" };

let chroniclePromise: Promise<V5ChronicleHudAssets> | null = null;

export function useV5ChronicleHud(): V5ChronicleHudState {
  const [state, setState] = useState<V5ChronicleHudState>({ status: "loading" });
  useEffect(() => {
    let mounted = true;
    loadV5ChronicleHud()
      .then((assets) => {
        if (mounted) setState({ status: "ready", assets });
      })
      .catch(() => {
        if (mounted) setState({ status: "error" });
      });
    return () => {
      mounted = false;
    };
  }, []);
  return state;
}

export function loadV5ChronicleHud(): Promise<V5ChronicleHudAssets> {
  if (!chroniclePromise) chroniclePromise = loadChronicleAssets();
  return chroniclePromise;
}

async function loadChronicleAssets(): Promise<V5ChronicleHudAssets> {
  const manifestBytes = await fetchBytes(V5_CHRONICLE_HUD_MANIFEST_URL);
  await verifyHash(
    manifestBytes,
    V5_CHRONICLE_HUD_MANIFEST_SHA256,
    "chronicle HUD manifest"
  );
  const manifest = parseManifest(parseJson(manifestBytes, "chronicle HUD manifest"));
  const frameDataBytes = await fetchBytes(publicUrl(manifest.frameDataPath));
  await verifyHash(
    frameDataBytes,
    V5_CHRONICLE_HUD_FRAME_DATA_SHA256,
    "chronicle HUD frame data"
  );
  const frames = parseFrameData(
    parseJson(frameDataBytes, "chronicle HUD frame data"),
    manifest
  );
  const density: ChronicleDensity = window.devicePixelRatio >= 1.5 ? 2 : 1;
  const atlas = manifest.atlases[density];
  const atlasBytes = await fetchBytes(publicUrl(atlas.path));
  await verifyHash(atlasBytes, atlas.sha256, `chronicle HUD ${density}x atlas`);
  const atlasBlob = new Blob([atlasBytes], { type: "image/png" });
  const atlasBitmap = await createImageBitmap(atlasBlob);
  if (atlasBitmap.width !== atlas.size[0] || atlasBitmap.height !== atlas.size[1]) {
    atlasBitmap.close();
    throw new Error(`chronicle HUD ${density}x atlas dimensions are invalid`);
  }

  const cssVariables: Record<string, string> = {
    "--hud-era-accent": manifest.defaultTint,
    "--chronicle-density": String(density)
  };
  try {
    for (const frame of frames) {
      const rect = frame.rectByDensity[density];
      const [x, y, width, height] = rect;
      if (
        x + width > atlasBitmap.width ||
        y + height > atlasBitmap.height
      ) {
        throw new Error(`chronicle HUD frame escapes atlas: ${frame.id}`);
      }
      const frameUrl = await cropFrame(atlasBitmap, rect);
      const token = frameToken(frame.id);
      cssVariables[`--chronicle-${token}-image`] = `url("${frameUrl}")`;
      cssVariables[`--chronicle-${token}-width`] = `${frame.logicalSize[0]}px`;
      cssVariables[`--chronicle-${token}-height`] = `${frame.logicalSize[1]}px`;
      if (frame.sliceInsets) {
        const [top, right, bottom, left] = frame.sliceInsets;
        cssVariables[`--chronicle-${token}-slice`] = [
          top * density,
          right * density,
          bottom * density,
          left * density
        ].join(" ");
        cssVariables[`--chronicle-${token}-border`] = [
          `${top}px`,
          `${right}px`,
          `${bottom}px`,
          `${left}px`
        ].join(" ");
      }
    }
  } finally {
    atlasBitmap.close();
  }
  return {
    density,
    cssVariables,
    frameIds: new Set(frames.map((frame) => frame.id))
  };
}

function parseManifest(value: unknown): ChronicleManifest {
  if (!isRecord(value)) throw new Error("chronicle HUD manifest must be an object");
  if (
    value.schemaVersion !== 1 ||
    value.manifestId !== "v5-civilization-chronicle-hud-v1" ||
    value.familyId !== "v5-civilization-chronicle-hud-v1" ||
    value.status !== "ag05-consumable" ||
    value.ag05Consumable !== true ||
    value.failClosed !== true
  ) {
    throw new Error("chronicle HUD manifest identity is invalid");
  }
  const runtimeContract = isRecord(value.runtimeContract)
    ? value.runtimeContract
    : null;
  if (
    runtimeContract?.tintToken !== "--hud-era-accent" ||
    typeof runtimeContract.defaultTint !== "string" ||
    !/^#[0-9a-f]{6}$/i.test(runtimeContract.defaultTint)
  ) {
    throw new Error("chronicle HUD tint contract is invalid");
  }
  const frameData = isRecord(value.frameData) ? value.frameData : null;
  if (
    typeof frameData?.path !== "string" ||
    frameData.sha256 !== V5_CHRONICLE_HUD_FRAME_DATA_SHA256
  ) {
    throw new Error("chronicle HUD frame-data reference is invalid");
  }
  const atlasRecord = isRecord(value.atlas) ? value.atlas : null;
  const oneX = parseAtlas(atlasRecord?.["1x"], 1);
  const twoX = parseAtlas(atlasRecord?.["2x"], 2);
  const recipes = parseRecipes(value.recipes);
  return {
    defaultTint: runtimeContract.defaultTint,
    frameDataPath: frameData.path,
    recipes,
    atlases: { 1: oneX, 2: twoX }
  };
}

function parseAtlas(value: unknown, density: ChronicleDensity): ChronicleAtlas {
  if (!isRecord(value) || typeof value.path !== "string" ||
      !approvedGeneratedPath(value.path) || !isSha256(value.sha256) ||
      !isSize(value.size)) {
    throw new Error(`chronicle HUD ${density}x atlas metadata is invalid`);
  }
  const expected = density === 1 ? [512, 192] : [1024, 384];
  if (value.size[0] !== expected[0] || value.size[1] !== expected[1]) {
    throw new Error(`chronicle HUD ${density}x atlas size is invalid`);
  }
  return {
    path: value.path,
    sha256: value.sha256.toLowerCase(),
    size: [value.size[0], value.size[1]]
  };
}

function parseRecipes(value: unknown): Readonly<Record<string, readonly string[]>> {
  if (!isRecord(value)) throw new Error("chronicle HUD recipes are missing");
  const required = [
    "topStatus",
    "objective",
    "topControls",
    "civilizationPanel",
    "actionDock"
  ] as const;
  const recipes: Record<string, readonly string[]> = {};
  for (const name of required) {
    const ids = value[name];
    if (!Array.isArray(ids) || ids.length === 0 ||
        ids.some((id) => typeof id !== "string")) {
      throw new Error(`chronicle HUD recipe is invalid: ${name}`);
    }
    recipes[name] = ids as string[];
  }
  return recipes;
}

function parseFrameData(
  value: unknown,
  manifest: ChronicleManifest
): readonly ChronicleFrame[] {
  if (!isRecord(value) || value.schemaVersion !== 1 ||
      value.familyId !== "v5-civilization-chronicle-hud-v1" ||
      !Array.isArray(value.stableFrameOrder) || value.stableFrameOrder.length !== 23 ||
      !Array.isArray(value.frames) || value.frames.length !== 23) {
    throw new Error("chronicle HUD frame data identity is invalid");
  }
  const frames = value.frames.map(parseFrame);
  const ids = frames.map((frame) => frame.id);
  if (new Set(ids).size !== 23 ||
      value.stableFrameOrder.some((id, index) => id !== ids[index])) {
    throw new Error("chronicle HUD stable frame order is invalid");
  }
  const frameIds = new Set(ids);
  for (const recipe of Object.values(manifest.recipes)) {
    for (const id of recipe) {
      if (!frameIds.has(id)) {
        throw new Error(`chronicle HUD recipe frame is missing: ${id}`);
      }
    }
  }
  return frames;
}

function parseFrame(value: unknown): ChronicleFrame {
  if (!isRecord(value) || typeof value.id !== "string" ||
      !value.id.startsWith("ui.chronicle.") || !isSize(value.logicalSize) ||
      !isComposition(value.composition) || typeof value.tintable !== "boolean" ||
      !isRecord(value.densities)) {
    throw new Error("chronicle HUD frame metadata is invalid");
  }
  const isMask = value.id.startsWith("ui.chronicle.mask.");
  if (value.tintable !== isMask ||
      (isMask && value.composition !== "tintable-mask")) {
    throw new Error(`chronicle HUD tint boundary is invalid: ${value.id}`);
  }
  const sliceInsets = value.sliceInsets === null
    ? null
    : isInsets(value.sliceInsets)
      ? value.sliceInsets
      : null;
  if (value.composition === "nine-slice" && !sliceInsets) {
    throw new Error(`chronicle HUD nine-slice insets are missing: ${value.id}`);
  }
  const oneX = parseDensityFrame(value.densities["1x"], value.logicalSize, 1);
  const twoX = parseDensityFrame(value.densities["2x"], value.logicalSize, 2);
  return {
    id: value.id,
    composition: value.composition,
    logicalSize: [value.logicalSize[0], value.logicalSize[1]],
    sliceInsets,
    tintable: value.tintable,
    rectByDensity: { 1: oneX, 2: twoX }
  };
}

function parseDensityFrame(
  value: unknown,
  logicalSize: readonly [number, number],
  density: ChronicleDensity
): readonly [number, number, number, number] {
  if (!isRecord(value) || typeof value.path !== "string" ||
      !approvedGeneratedPath(value.path) || !isSha256(value.sha256) ||
      !isSize(value.pixelSize) || !isRect(value.atlasRect) ||
      value.pixelSize[0] !== logicalSize[0] * density ||
      value.pixelSize[1] !== logicalSize[1] * density ||
      value.atlasRect[2] !== value.pixelSize[0] ||
      value.atlasRect[3] !== value.pixelSize[1]) {
    throw new Error(`chronicle HUD ${density}x frame is invalid`);
  }
  return [
    value.atlasRect[0],
    value.atlasRect[1],
    value.atlasRect[2],
    value.atlasRect[3]
  ];
}

async function cropFrame(
  atlas: ImageBitmap,
  rect: readonly [number, number, number, number]
): Promise<string> {
  const [, , width, height] = rect;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("chronicle HUD frame canvas is unavailable");
  context.imageSmoothingEnabled = false;
  context.drawImage(atlas, rect[0], rect[1], width, height, 0, 0, width, height);
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((value) => {
      if (value) resolve(value);
      else reject(new Error("chronicle HUD frame encoding failed"));
    }, "image/png");
  });
  return URL.createObjectURL(blob);
}

async function fetchBytes(url: string): Promise<Uint8Array<ArrayBuffer>> {
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) throw new Error(`chronicle HUD request returned ${response.status}`);
  return new Uint8Array(await response.arrayBuffer());
}

function parseJson(bytes: Uint8Array, label: string): unknown {
  try {
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch (error) {
    throw new Error(`${label} is not valid JSON`, { cause: error });
  }
}

async function verifyHash(
  bytes: Uint8Array<ArrayBuffer>,
  expected: string,
  label: string
): Promise<void> {
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  const actual = [...new Uint8Array(digest)]
    .map((value) => value.toString(16).padStart(2, "0"))
    .join("");
  if (actual !== expected) throw new Error(`${label} hash mismatch: ${actual}`);
}

function frameToken(id: string): string {
  return id.replace(/^ui\.chronicle\./, "").replaceAll(".", "-");
}

function publicUrl(path: string): string {
  return `/${path.replace(/^\/+/, "")}`;
}

function approvedGeneratedPath(path: string): boolean {
  return path.startsWith(
    "assets/generated/atlases/atlas.ui.v5-civilization-chronicle-hud-v1/"
  ) && !path.includes("..");
}

function isComposition(value: unknown): value is ChronicleComposition {
  return typeof value === "string" && [
    "fixed",
    "fixed-left-cap",
    "fixed-right-cap",
    "nine-slice",
    "overlay",
    "tile-x",
    "tile-y",
    "tintable-mask"
  ].includes(value);
}

function isRecord(value: unknown): value is Record<string, any> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isSha256(value: unknown): value is string {
  return typeof value === "string" && /^[a-f0-9]{64}$/i.test(value);
}

function isSize(value: unknown): value is readonly [number, number] {
  return Array.isArray(value) && value.length === 2 &&
    value.every((entry) => Number.isInteger(entry) && entry > 0);
}

function isRect(value: unknown): value is readonly [number, number, number, number] {
  return Array.isArray(value) && value.length === 4 &&
    value.every((entry, index) => Number.isInteger(entry) && entry >= (index < 2 ? 0 : 1));
}

function isInsets(value: unknown): value is readonly [number, number, number, number] {
  return Array.isArray(value) && value.length === 4 &&
    value.every((entry) => Number.isInteger(entry) && entry >= 0);
}
