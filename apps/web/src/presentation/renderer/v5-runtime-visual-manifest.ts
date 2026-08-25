import { Assets, Cache, Rectangle, Texture } from "pixi.js";

export const V5_RUNTIME_MANIFEST_URL =
  "/assets/manifests/v5-imagegen-asset-library-v1.json";
export const V5_RUNTIME_ATLAS_ROOT =
  "assets/generated/atlases/atlas.sprite.v5-imagegen-asset-library-v1";

export type V5RuntimeVisualPass =
  | "surface"
  | "body"
  | "contact-shadow";
export type V5RuntimeVisualDensity = 1 | 2;

export interface V5RuntimeVisualFrame {
  readonly atlasGroup: string;
  readonly frame: V5Rect;
  readonly logicalSize: readonly [number, number];
  readonly anchor: readonly [number, number];
  /** Visible alpha bounds in logical (not packed atlas) pixels. */
  readonly visibleBounds?: V5Rect;
}

export interface V5RuntimeVisualEntry {
  readonly assetId: string;
  readonly variant: string;
  readonly pass: V5RuntimeVisualPass;
  readonly topology: string | null;
  readonly attachmentVariant: string | null;
  readonly densityFrames: Readonly<Record<"1x" | "2x", V5RuntimeVisualFrame>>;
}

export interface V5RuntimeVisualManifest {
  readonly schemaVersion: 1;
  readonly manifestId: string;
  readonly runtimeApproved: true;
  readonly atlasSetId: string;
  readonly atlases: readonly V5RuntimeVisualAtlas[];
  readonly entries: readonly V5RuntimeVisualEntry[];
}

export interface V5RuntimeVisualAtlas {
  readonly atlasGroup: string;
  readonly density: V5RuntimeVisualDensity;
  readonly file: string;
  readonly sha256: string;
  readonly size: { readonly width: number; readonly height: number };
}

export interface V5RuntimeVisualAsset {
  readonly assetId: string;
  readonly variant: string;
  readonly pass: V5RuntimeVisualPass;
  readonly topology: string | null;
  readonly attachmentVariant: string | null;
  readonly texture: Texture;
  readonly logicalSize: readonly [number, number];
  readonly anchor: readonly [number, number];
  /** Visible alpha bounds in logical (not packed atlas) pixels. */
  readonly visibleBounds?: V5Rect;
}

export interface V5RuntimeVisualAssetSet {
  readonly density: V5RuntimeVisualDensity;
  readonly manifest: V5RuntimeVisualManifest;
  readonly assets: ReadonlyMap<string, V5RuntimeVisualAsset>;
}

interface V5Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

interface V5ManifestOptions {
  readonly manifestUrl?: string;
  readonly fetchImpl?: typeof fetch;
  readonly density?: V5RuntimeVisualDensity;
}

interface RawManifestEntry {
  readonly stableAssetId?: unknown;
  readonly contentAssetSetId?: unknown;
  readonly category?: unknown;
  readonly role?: unknown;
  readonly kind?: unknown;
  readonly frameRect?: unknown;
  readonly contactShadowFrameRect?: unknown;
  readonly assetId?: unknown;
  readonly id?: unknown;
  readonly assetSetId?: unknown;
  readonly visualAssetId?: unknown;
  readonly variant?: unknown;
  readonly visualVariant?: unknown;
  readonly pass?: unknown;
  readonly atlasGroup?: unknown;
  readonly group?: unknown;
  readonly topology?: unknown;
  readonly attachmentVariant?: unknown;
  readonly logicalSize?: unknown;
  readonly anchor?: unknown;
  readonly densityFrames?: unknown;
  readonly frames?: unknown;
  readonly passes?: unknown;
}

interface RawManifestAtlas {
  readonly atlasGroup?: unknown;
  readonly density?: unknown;
  readonly file?: unknown;
  readonly path?: unknown;
  readonly sha256?: unknown;
  readonly size?: unknown;
}

interface ImagegenRuntimeManifest {
  readonly assetLibraryId: string;
  readonly categoricalAtlases: readonly ImagegenCategoricalAtlas[];
  readonly entries: readonly ImagegenFrameEntry[];
}

interface ImagegenCategoricalAtlas {
  readonly category: string;
  readonly body: string;
  readonly hashLedger: string;
  readonly body2x?: string;
  readonly frameData2x?: string;
  readonly hashLedger2x?: string;
  readonly runtimeFrameSizeByDensity?: unknown;
}

interface ImagegenFrameEntry {
  readonly stableAssetId: string;
  readonly contentAssetSetId: string | null;
  readonly category: string;
  readonly variant: string;
  readonly frameRect: ImagegenRect;
  readonly contactShadowFrameRect: ImagegenRect | null;
  readonly pivot?: unknown;
}

interface ImagegenDensityFrame {
  readonly stableAssetId: string;
  readonly frameRect: ImagegenRect;
  readonly pivot?: unknown;
}

interface ImagegenDensityFrameData {
  readonly density?: unknown;
  readonly densityScale?: unknown;
  readonly body?: unknown;
  readonly runtimeFrameSize?: unknown;
  readonly frames?: readonly ImagegenDensityFrame[];
}

interface ImagegenRect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

function isImagegenRect(value: unknown): value is ImagegenRect {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const rect = value as Record<string, unknown>;
  return (
    typeof rect.x === "number" && Number.isFinite(rect.x) && rect.x >= 0 &&
    typeof rect.y === "number" && Number.isFinite(rect.y) && rect.y >= 0 &&
    typeof rect.w === "number" && Number.isFinite(rect.w) && rect.w > 0 &&
    typeof rect.h === "number" && Number.isFinite(rect.h) && rect.h > 0
  );
}

interface ImagegenHashLedger {
  readonly bodyAtlas: string;
}

const COVERAGE: readonly V5CoverageRule[] = [
  { assetId: "asset.world.ground.warm-season", variants: ["base-01", "base-02", "wear-01", "wear-02"] },
  { assetId: "asset.world.resource-node.forest", variants: ["baseline"] },
  { assetId: "asset.world.resource-node.iron-surface", variants: ["baseline"] },
  { assetId: "asset.world.resource-node.copper-vein", variants: ["baseline"] },
  { assetId: "asset.world.resource-node.coal-layer", variants: ["baseline"] },
  { assetId: "asset.world.resource-node.gold-surface", variants: ["baseline"] },
  { assetId: "asset.building.transport-belt", topology: ["straight", "corner", "merge", "opposed"] },
  { assetId: "asset.world.path.warm-dirt", topology: ["straight", "corner", "tee", "cross", "end"] },
  { assetId: "asset.building.extractor.basic", attachmentVariant: ["forest", "iron-surface", "copper-vein", "coal-layer", "gold-surface"] },
  { assetId: "asset.building.extractor.forestry", variants: ["baseline"] },
  { assetId: "asset.building.extractor.surface-mine", variants: ["baseline"] },
  { assetId: "asset.building.facility.research-core", variants: ["A", "B"] },
  { assetId: "asset.building.processor.material-converter", variants: ["A", "B"] },
  { assetId: "asset.settlement.mvp.outpost-01", variants: ["baseline"] }
];

interface V5CoverageRule {
  readonly assetId: string;
  readonly variants?: readonly string[];
  readonly topology?: readonly string[];
  readonly attachmentVariant?: readonly string[];
}

export function validateV5RuntimeVisualManifest(
  value: unknown
): V5RuntimeVisualManifest {
  const root = asRecord(value, "manifest");
  if (
    root.schemaVersion !== 1 ||
    root.manifestId !== "v5-mvp-runtime-visuals-v1" ||
    root.runtimeApproved !== true &&
    root.status !== "runtime"
  ) {
    throw manifestError("manifest identity or approval is invalid");
  }

  const atlases = parseAtlases(root.atlases).filter(
    (atlas) => atlas.atlasGroup !== "contact-shadow"
  );
  const atlasKeys = new Set<string>();
  for (const atlas of atlases) {
    const key = `${atlas.atlasGroup}@${atlas.density}x`;
    if (atlasKeys.has(key)) throw manifestError(`duplicate atlas ${key}`);
    atlasKeys.add(key);
  }
  for (const group of ["surface", "body"] as const) {
    for (const density of [1, 2] as const) {
      if (!atlasKeys.has(`${group}@${density}x`)) {
        throw manifestError(`missing atlas ${group}@${density}x`);
      }
    }
  }

  const rawEntries = root.entries ?? root.assets;
  if (!Array.isArray(rawEntries) || rawEntries.length === 0) {
    throw manifestError("entries are missing");
  }
  const entries = rawEntries
    .flatMap((entry, index) => parseEntry(entry, index))
    .filter((entry) => entry.pass !== "contact-shadow");
  const entryKeys = new Set<string>();
  for (const entry of entries) {
    const key = entryKey(entry);
    if (entryKeys.has(key)) throw manifestError(`duplicate entry ${key}`);
    entryKeys.add(key);
  }
  for (const rule of COVERAGE) {
    assertCoverage(entries, rule);
  }
  assertVisibleBodies(entries);

  return {
    schemaVersion: 1,
    manifestId: "v5-mvp-runtime-visuals-v1",
    runtimeApproved: true,
    atlasSetId: stringValue(
      root.atlasSetId ?? "atlas.sprite.v5-mvp-first-screen-runtime-v1",
      "atlasSetId"
    ),
    atlases,
    entries
  };
}

export async function loadV5RuntimeVisualAssets(
  options: V5ManifestOptions = {}
): Promise<V5RuntimeVisualAssetSet> {
  const manifestUrl = options.manifestUrl ?? V5_RUNTIME_MANIFEST_URL;
  const fetchImpl = options.fetchImpl ?? fetch;
  const density = options.density ?? preferredDensity();
  let manifestResponse: Response;
  try {
    manifestResponse = await fetchImpl(manifestUrl, { cache: "default" });
  } catch (error) {
    throw manifestError("manifest request failed", error);
  }
  if (!manifestResponse.ok) {
    throw manifestError(`manifest request returned ${manifestResponse.status}`);
  }

  let manifestValue: unknown;
  try {
    manifestValue = await manifestResponse.json();
  } catch (error) {
    throw manifestError("manifest JSON is unreadable", error);
  }
  if (isImagegenRuntimeManifest(manifestValue)) {
    return loadImagegenRuntimeVisualAssets(
      manifestValue,
      manifestUrl,
      fetchImpl,
      density
    );
  }
  const manifest = validateV5RuntimeVisualManifest(manifestValue);
  const atlasEntries = manifest.atlases.filter(
    (atlas) => atlas.density === density
  );
  const atlasSources = new Map<string, TextureSourceBytes>();
  await Promise.all(
    atlasEntries.map(async (atlas) => {
      const url = resolveV5RuntimeAssetUrl(atlas.file, manifestUrl);
      let response: Response;
      try {
        response = await fetchImpl(url, { cache: "default" });
      } catch (error) {
        throw manifestError(`atlas request failed for ${atlas.atlasGroup}@${density}x`, error);
      }
      if (!response.ok) {
        throw manifestError(`atlas request returned ${response.status} for ${atlas.atlasGroup}@${density}x`);
      }
      const bytes = new Uint8Array(await response.arrayBuffer());
      const actualHash = await sha256(bytes);
      if (actualHash !== atlas.sha256.toLowerCase()) {
        throw manifestError(`atlas hash mismatch for ${atlas.atlasGroup}@${density}x`);
      }
      const blobUrl = URL.createObjectURL(new Blob([bytes], { type: "image/png" }));
      try {
        const texture = await Assets.load<Texture>({
          src: blobUrl,
          parser: "texture"
        });
        texture.source.label = blobUrl;
        if (texture.width !== atlas.size.width || texture.height !== atlas.size.height) {
          Cache.remove(blobUrl);
          texture.destroy(true);
          URL.revokeObjectURL(blobUrl);
          throw manifestError(`atlas dimensions are invalid for ${atlas.atlasGroup}@${density}x`);
        }
        atlasSources.set(atlas.atlasGroup, { texture, blobUrl });
      } catch (error) {
        URL.revokeObjectURL(blobUrl);
        throw manifestError(`atlas load failed for ${atlas.atlasGroup}@${density}x`, error);
      }
    })
  );

  const assets = new Map<string, V5RuntimeVisualAsset>();
  for (const entry of manifest.entries) {
    const packed = entry.densityFrames[`${density}x`];
    const source = atlasSources.get(packed.atlasGroup);
    if (!source) throw manifestError(`atlas source missing for ${packed.atlasGroup}`);
    const key = entryKey(entry);
    assets.set(key, {
      assetId: entry.assetId,
      variant: entry.variant,
      pass: entry.pass,
      topology: entry.topology,
      attachmentVariant: entry.attachmentVariant,
      texture: new Texture({
        source: source.texture.source,
        frame: new Rectangle(
          packed.frame.x,
          packed.frame.y,
          packed.frame.width,
          packed.frame.height
        )
      }),
      logicalSize: packed.logicalSize,
      anchor: packed.anchor,
      ...(packed.visibleBounds
        ? { visibleBounds: packed.visibleBounds }
        : {})
    });
  }
  return { density, manifest, assets };
}

async function loadImagegenRuntimeVisualAssets(
  rawManifest: ImagegenRuntimeManifest,
  manifestUrl: string,
  fetchImpl: typeof fetch,
  density: V5RuntimeVisualDensity
): Promise<V5RuntimeVisualAssetSet> {
  const categories = rawManifest.categoricalAtlases;
  const loadedCategories = await Promise.all(
    categories.map(async (category) => {
      const ledger = await fetchImagegenJson<ImagegenHashLedger>(
        category.hashLedger,
        manifestUrl,
        fetchImpl
      );
      const bodyHash = requiredImagegenHash(ledger.bodyAtlas, category.category);
      const body = await loadImagegenAtlas(
        category.body,
        bodyHash,
        category.category,
        "body",
        manifestUrl,
        fetchImpl
      );
      const twoX = density === 2
        ? await loadImagegenTwoXCategory(
            category,
            manifestUrl,
            fetchImpl
          )
        : null;
      if (density === 2 && !twoX) {
        throw manifestError(
          `frozen ${category.category} density-2 publication is incomplete`
        );
      }
      return { category: category.category, body, twoX };
    })
  );

  const sources = new Map<string, TextureSourceBytes>();
  const atlases: V5RuntimeVisualAtlas[] = [];
  for (const category of loadedCategories) {
    const bodyGroup = imagegenAtlasGroup(category.category);
    sources.set(bodyGroup, category.body.source);
    atlases.push(imagegenAtlasRecord(bodyGroup, category.body));
    if (category.twoX) {
      sources.set(`${bodyGroup}@2x`, category.twoX.body.source);
      atlases.push(
        imagegenAtlasRecord(
          `${bodyGroup}@2x`,
          category.twoX.body,
          2,
          category.twoX.file
        )
      );
    }
  }

  const sourceByCategory = new Map(
    loadedCategories.map(({ category, body, twoX }) => [
      category,
      { oneX: body.source, twoX: twoX?.body.source ?? null, twoXFile: twoX?.file ?? null }
    ] as const)
  );
  const entries = rawManifest.entries.flatMap((entry) =>
    normalizeImagegenFrameEntry(
      entry,
      sourceByCategory.get(entry.category),
      typeof entry.stableAssetId === "string"
        ? loadedCategories.find(({ category }) => category === entry.category)?.twoX?.frames.get(entry.stableAssetId)
        : undefined
    )
  );
  if (entries.length === 0) {
    throw manifestError("frozen ImageGen manifest has no current entries");
  }
  const keys = new Set<string>();
  for (const entry of entries) {
    const key = entryKey(entry);
    if (keys.has(key)) throw manifestError(`duplicate frozen entry ${key}`);
    keys.add(key);
  }
  assertImagegenCoverage(entries);

  const assets = new Map<string, V5RuntimeVisualAsset>();
  for (const entry of entries) {
    const packed = entry.densityFrames[`${density}x`];
    const source = sources.get(
      density === 2 && packed.atlasGroup.endsWith("@2x")
        ? packed.atlasGroup
        : packed.atlasGroup
    );
    if (!source) {
      throw manifestError(`frozen atlas source missing for ${packed.atlasGroup}`);
    }
    assets.set(entryKey(entry), {
      assetId: entry.assetId,
      variant: entry.variant,
      pass: entry.pass,
      topology: entry.topology,
      attachmentVariant: entry.attachmentVariant,
      texture: new Texture({
        source: source.texture.source,
        frame: new Rectangle(
          packed.frame.x,
          packed.frame.y,
          packed.frame.width,
          packed.frame.height
        )
      }),
      logicalSize: packed.logicalSize,
      anchor: packed.anchor,
      ...(packed.visibleBounds
        ? { visibleBounds: packed.visibleBounds }
        : {})
    });
  }

  return {
    density,
    manifest: {
      schemaVersion: 1,
      manifestId: rawManifest.assetLibraryId,
      runtimeApproved: true,
      atlasSetId: rawManifest.assetLibraryId,
      atlases,
      entries
    },
    assets
  };
}

async function loadImagegenAtlas(
  file: string,
  expectedHash: string,
  category: string,
  pass: "body",
  manifestUrl: string,
  fetchImpl: typeof fetch
): Promise<{ readonly source: TextureSourceBytes; readonly hash: string }> {
  const url = resolveV5RuntimeAssetUrl(file, manifestUrl);
  let response: Response;
  try {
    response = await fetchImpl(url, { cache: "default" });
  } catch (error) {
    throw manifestError(`frozen atlas request failed for ${category}/${pass}`, error);
  }
  if (!response.ok) {
    throw manifestError(
      `frozen atlas request returned ${response.status} for ${category}/${pass}`
    );
  }
  const bytes = new Uint8Array(await response.arrayBuffer());
  const actualHash = await sha256(bytes);
  if (actualHash !== expectedHash.toLowerCase()) {
    throw manifestError(`frozen atlas hash mismatch for ${category}/${pass}`);
  }
  const blobUrl = URL.createObjectURL(new Blob([bytes], { type: "image/png" }));
  try {
    const texture = await Assets.load<Texture>({
      src: blobUrl,
      parser: "texture"
    });
    texture.source.label = blobUrl;
    if (texture.width !== 1024 || texture.height !== 1024) {
      Cache.remove(blobUrl);
      texture.destroy(true);
      URL.revokeObjectURL(blobUrl);
      throw manifestError(`frozen atlas dimensions are invalid for ${category}/${pass}`);
    }
    return {
      source: { texture, blobUrl },
      hash: actualHash
    };
  } catch (error) {
    URL.revokeObjectURL(blobUrl);
    throw manifestError(`frozen atlas load failed for ${category}/${pass}`, error);
  }
}

interface LoadedImagegenTwoXCategory {
  readonly body: { readonly source: TextureSourceBytes; readonly hash: string };
  readonly frames: ReadonlyMap<string, ImagegenDensityFrame>;
  readonly file: string;
}

async function loadImagegenTwoXCategory(
  category: ImagegenCategoricalAtlas,
  manifestUrl: string,
  fetchImpl: typeof fetch
): Promise<LoadedImagegenTwoXCategory | null> {
  if (
    typeof category.body2x !== "string" ||
    typeof category.frameData2x !== "string" ||
    typeof category.hashLedger2x !== "string"
  ) return null;
  const ledger = await fetchImagegenJson<ImagegenHashLedger>(
    category.hashLedger2x,
    manifestUrl,
    fetchImpl
  );
  const bodyHash = requiredImagegenHash(
    ledger.bodyAtlas,
    `${category.category}@2x`
  );
  const body = await loadImagegenAtlas(
    category.body2x,
    bodyHash,
    `${category.category}@2x`,
    "body",
    manifestUrl,
    fetchImpl
  );
  const frameData = await fetchImagegenJson<ImagegenDensityFrameData>(
    category.frameData2x,
    manifestUrl,
    fetchImpl
  );
  if (
    frameData.density !== "2x" ||
    frameData.densityScale !== 2 ||
    frameData.body !== category.body2x ||
    !Array.isArray(frameData.frames)
  ) return null;
  const frames = new Map<string, ImagegenDensityFrame>();
  for (const frame of frameData.frames) {
    if (
      typeof frame.stableAssetId !== "string" ||
      !isImagegenRect(frame.frameRect)
    ) continue;
    frames.set(frame.stableAssetId, frame);
  }
  if (frames.size === 0) return null;
  return { body, frames, file: category.body2x };
}

function imagegenAtlasRecord(
  atlasGroup: string,
  loaded: { readonly source: TextureSourceBytes; readonly hash: string },
  density: V5RuntimeVisualDensity = 1,
  file?: string
): V5RuntimeVisualAtlas {
  return {
    atlasGroup,
    density,
    file: file ?? atlasGroupToFile(atlasGroup),
    sha256: loaded.hash,
    size: { width: 1024, height: 1024 }
  };
}

function atlasGroupToFile(atlasGroup: string): string {
  const [category = ""] = atlasGroup.split("/");
  return `${V5_RUNTIME_ATLAS_ROOT}/${category}/body@1x.png`;
}

function imagegenAtlasGroup(
  category: string
): string {
  return `${category}/body`;
}

function normalizeImagegenFrameEntry(
  value: ImagegenFrameEntry,
  source?: {
    readonly oneX: TextureSourceBytes;
    readonly twoX: TextureSourceBytes | null;
  },
  twoXFrame?: ImagegenDensityFrame
): readonly V5RuntimeVisualEntry[] {
  const assetId = value.contentAssetSetId ?? value.stableAssetId;
  const aliases = imagegenAliases(value, assetId);
  const result: V5RuntimeVisualEntry[] = [];
  for (const alias of aliases) {
    const body = imagegenEntry(
      value,
      alias,
      imagegenPass(value.category),
      value.frameRect,
      source?.oneX,
      twoXFrame && source?.twoX
        ? { rect: twoXFrame.frameRect, source: source.twoX }
        : undefined
    );
    result.push(body);
  }
  return result;
}

interface ImagegenAlias {
  readonly assetId: string;
  readonly variant: string;
  readonly topology: string | null;
  readonly attachmentVariant: string | null;
}

function imagegenAliases(
  value: ImagegenFrameEntry,
  assetId: string
): readonly ImagegenAlias[] {
  if (value.category === "resource-nodes") {
    return [{ assetId, variant: "baseline", topology: null, attachmentVariant: null }];
  }
  if (value.category === "material-items-raw") {
    return [{ assetId, variant: value.variant, topology: null, attachmentVariant: null }];
  }
  if (value.category === "extraction-buildings") {
    return [{ assetId, variant: "baseline", topology: null, attachmentVariant: null }];
  }
  if (value.category === "logistics") {
    const topology = value.stableAssetId.split(".").at(-1) ?? null;
    return [{ assetId, variant: "baseline", topology, attachmentVariant: null }];
  }
  if (value.category === "facilities") {
    const variants = assetId === "asset.building.facility.research-core" ||
      assetId === "asset.building.processor.material-converter"
      ? ["baseline", "A", "B"]
      : ["baseline"];
    return variants.map((variant) => ({
      assetId,
      variant,
      topology: null,
      attachmentVariant: null
    }));
  }
  if (value.category === "surface-world") {
    if (value.stableAssetId === "asset.surface.warm-ground-base") {
      return ["base-01", "base-02"].map((variant) => ({
        assetId: "asset.world.ground.warm-season",
        variant,
        topology: null,
        attachmentVariant: null
      }));
    }
    if (value.stableAssetId === "asset.surface.warm-ground-wear") {
      return ["wear-01", "wear-02"].map((variant) => ({
        assetId: "asset.world.ground.warm-season",
        variant,
        topology: null,
        attachmentVariant: null
      }));
    }
    const pathMatch = /^asset\.surface\.dirt-path-(.+)$/.exec(value.stableAssetId);
    if (pathMatch) {
      return [{
        assetId: "asset.world.path.warm-dirt",
        variant: "baseline",
        topology: pathMatch[1] ?? null,
        attachmentVariant: null
      }];
    }
  }
  return [{ assetId, variant: "baseline", topology: null, attachmentVariant: null }];
}

function imagegenPass(category: string): V5RuntimeVisualPass {
  return category === "surface-world" ? "surface" : "body";
}

function imagegenEntry(
  value: ImagegenFrameEntry,
  alias: ImagegenAlias,
  pass: V5RuntimeVisualPass,
  rect: ImagegenRect,
  source?: TextureSourceBytes,
  twoX?: { readonly rect: ImagegenRect; readonly source: TextureSourceBytes }
): V5RuntimeVisualEntry {
  const logicalSize: readonly [number, number] =
    value.category === "material-items-raw" && value.variant === "icon"
      ? [56, 56]
      : [112, 112];
  const atlasGroup = imagegenAtlasGroup(value.category);
  const visibleBounds = imagegenVisibleBounds(source, rect, logicalSize);
  const frame = {
    atlasGroup,
    frame: { x: rect.x, y: rect.y, width: rect.w, height: rect.h },
    logicalSize,
    anchor: imagegenAnchor(value.pivot),
    ...(visibleBounds ? { visibleBounds } : {})
  };
  const twoXVisibleBounds = twoX
    ? imagegenVisibleBounds(twoX.source, twoX.rect, logicalSize)
    : null;
  const frame2x: V5RuntimeVisualFrame = twoX
    ? {
        atlasGroup: `${atlasGroup}@2x`,
        frame: {
          x: twoX.rect.x,
          y: twoX.rect.y,
          width: twoX.rect.w,
          height: twoX.rect.h
        },
        logicalSize,
        anchor: imagegenAnchor(value.pivot),
        ...(twoXVisibleBounds ? { visibleBounds: twoXVisibleBounds } : {})
      }
    : frame;
  return {
    assetId: alias.assetId,
    variant: alias.variant,
    pass,
    topology: alias.topology,
    attachmentVariant: alias.attachmentVariant,
    densityFrames: { "1x": frame, "2x": frame2x }
  };
}

function imagegenAnchor(pivot: unknown): readonly [number, number] {
  if (typeof pivot !== "string") return [0.5, 0.5];
  const normalized = pivot.toLowerCase();
  if (normalized === "bottom center") return [0.5, 1];
  // A combined pivot such as "footprint center / bottom center" keeps the
  // world/grid anchor at the declared footprint center.
  if (normalized.includes("footprint center")) return [0.5, 0.5];
  if (normalized.includes("center")) return [0.5, 0.5];
  return [0.5, 0.5];
}

/**
 * Measures the actual visible body pixels after the atlas has passed the
 * runtime hash gate. This deliberately uses the packed frame, never the
 * whole PNG canvas, and falls back to the declared frame when a test/SSR
 * environment has no canvas implementation.
 */
function imagegenVisibleBounds(
  source: TextureSourceBytes | undefined,
  rect: ImagegenRect,
  logicalSize: readonly [number, number]
): V5Rect | undefined {
  if (!source) return undefined;
  const canvas = createAlphaCanvas(rect.w, rect.h);
  if (!canvas) return undefined;
  const context = canvas.getContext("2d");
  if (!context) return undefined;
  try {
    context.clearRect(0, 0, rect.w, rect.h);
    context.drawImage(
      source.texture.source.resource as CanvasImageSource,
      rect.x,
      rect.y,
      rect.w,
      rect.h,
      0,
      0,
      rect.w,
      rect.h
    );
    const pixels = context.getImageData(0, 0, rect.w, rect.h).data;
    let minX = rect.w;
    let minY = rect.h;
    let maxX = -1;
    let maxY = -1;
    for (let y = 0; y < rect.h; y += 1) {
      for (let x = 0; x < rect.w; x += 1) {
        if (pixels[(y * rect.w + x) * 4 + 3] === 0) continue;
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
      }
    }
    if (maxX < minX || maxY < minY) return undefined;
    const scaleX = logicalSize[0] / rect.w;
    const scaleY = logicalSize[1] / rect.h;
    return {
      x: minX * scaleX,
      y: minY * scaleY,
      width: (maxX - minX + 1) * scaleX,
      height: (maxY - minY + 1) * scaleY
    };
  } catch {
    return undefined;
  }
}

function createAlphaCanvas(
  width: number,
  height: number
): HTMLCanvasElement | OffscreenCanvas | null {
  if (typeof OffscreenCanvas !== "undefined") {
    return new OffscreenCanvas(width, height);
  }
  if (typeof document !== "undefined") {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }
  return null;
}

function assertImagegenCoverage(
  entries: readonly V5RuntimeVisualEntry[]
): void {
  const required = [
    ["asset.world.resource-node.forest", "baseline"],
    ["asset.world.resource-node.iron-surface", "baseline"],
    ["asset.world.resource-node.copper-vein", "baseline"],
    ["asset.world.resource-node.coal-layer", "baseline"],
    ["asset.world.resource-node.gold-surface", "baseline"],
    ["asset.building.extractor.basic", "baseline"],
    ["asset.building.extractor.forestry", "baseline"],
    ["asset.building.extractor.surface-mine", "baseline"],
    ["asset.building.transport-belt", "baseline"],
    ["asset.building.processor.material-converter", "baseline"],
    ["asset.building.facility.research-core", "A"],
    ["asset.settlement.mvp.outpost-01", "baseline"]
  ] as const;
  for (const [assetId, variant] of required) {
    if (!entries.some((entry) =>
      entry.assetId === assetId && entry.variant === variant &&
      (entry.pass === "body" || entry.pass === "surface")
    )) {
      throw manifestError(`frozen ImageGen coverage is missing ${assetId}/${variant}`);
    }
  }
  for (const topology of ["straight", "corner", "merge", "opposed"] as const) {
    if (!entries.some((entry) =>
      entry.assetId === "asset.building.transport-belt" &&
      entry.topology === topology && entry.pass === "body"
    )) {
      throw manifestError(`frozen ImageGen coverage is missing belt ${topology}`);
    }
  }
  for (const topology of ["straight", "corner", "tee", "cross", "end"] as const) {
    if (!entries.some((entry) =>
      entry.assetId === "asset.world.path.warm-dirt" &&
      entry.topology === topology && entry.pass === "surface"
    )) {
      throw manifestError(`frozen ImageGen coverage is missing path ${topology}`);
    }
  }
  assertVisibleBodies(entries);
}

function isImagegenRuntimeManifest(value: unknown): value is ImagegenRuntimeManifest {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const root = value as Record<string, unknown>;
  return root.assetLibraryId === "atlas.sprite.v5-imagegen-asset-library-v1" &&
    Array.isArray(root.categoricalAtlases) && Array.isArray(root.entries);
}

async function fetchImagegenJson<T>(
  file: string,
  manifestUrl: string,
  fetchImpl: typeof fetch
): Promise<T> {
  const response = await fetchImpl(resolveV5RuntimeAssetUrl(file, manifestUrl), {
    cache: "default"
  });
  if (!response.ok) {
    throw manifestError(`frozen generated report returned ${response.status}`);
  }
  return response.json() as Promise<T>;
}

function requiredImagegenHash(value: unknown, category: string): string {
  if (typeof value !== "string" || !/^[a-f0-9]{64}$/i.test(value)) {
    throw manifestError(`frozen hash ledger body is invalid for ${category}`);
  }
  return value.toLowerCase();
}

export function v5VisualAssetKey(
  assetId: string,
  variant = "baseline",
  pass: V5RuntimeVisualPass = "body",
  topology: string | null = null,
  attachmentVariant: string | null = null
): string {
  return `${assetId}|${variant}|${pass}|${topology ?? "-"}|${attachmentVariant ?? "-"}`;
}

function parseAtlases(value: unknown): readonly V5RuntimeVisualAtlas[] {
  if (!Array.isArray(value)) throw manifestError("atlases are missing");
  return value.map((raw, index) => {
    const atlas = asRecord(raw, `atlases[${index}]`) as RawManifestAtlas;
    const group = passValue(
      atlas.atlasGroup,
      `atlases[${index}].atlasGroup`
    );
    const density = atlas.density === 1 || atlas.density === 2
      ? atlas.density
      : null;
    if (!density) throw manifestError(`invalid atlas density at ${index}`);
    const size = asRecord(atlas.size, `atlases[${index}].size`);
    const width = positiveInteger(size.width, "atlas width");
    const height = positiveInteger(size.height, "atlas height");
    const file = stringValue(
      atlas.file ?? atlas.path,
      `atlases[${index}].file`
    );
    const normalizedFile = file.replace(/^\/+/, "");
    if (
      normalizedFile.includes("/") &&
      !normalizedFile.startsWith(`${V5_RUNTIME_ATLAS_ROOT}/`)
    ) {
      throw manifestError(`atlas file escapes the approved generated root at ${index}`);
    }
    const sha256Value = stringValue(atlas.sha256, `atlases[${index}].sha256`).toLowerCase();
    if (!/^[a-f0-9]{64}$/.test(sha256Value)) {
      throw manifestError(`invalid atlas hash at ${index}`);
    }
    return {
      atlasGroup: group,
      density,
      file,
      sha256: sha256Value,
      size: { width, height }
    };
  });
}

function parseEntry(
  value: unknown,
  index: number
): readonly V5RuntimeVisualEntry[] {
  const raw = asRecord(value, `entries[${index}]`) as RawManifestEntry;
  const assetId = stringValue(
    raw.assetId ?? raw.assetSetId ?? raw.id ?? raw.visualAssetId,
    `entries[${index}].assetId`
  );
  const variant = stringValue(
    raw.variant ?? raw.visualVariant ?? "baseline",
    `entries[${index}].variant`
  );
  const rawTopology = nullableString(raw.topology);
  const topology = assetId === "asset.world.ground.warm-season" &&
    rawTopology === "base"
    ? null
    : rawTopology;
  const attachmentVariant = nullableString(raw.attachmentVariant);
  if (
    raw.passes &&
    typeof raw.passes === "object" &&
    !Array.isArray(raw.passes)
  ) {
    return Object.entries(raw.passes).map(([passName, rawPass]) => {
      const passRecord = asRecord(
        rawPass,
        `entries[${index}].passes.${passName}`
      );
      const pass = passValue(
        passRecord.atlasGroup ?? passName,
        `entries[${index}].passes.${passName}.atlasGroup`
      );
      return {
        assetId,
        variant,
        pass,
        topology,
        attachmentVariant,
        densityFrames: parseDensityFrames(
          passRecord.densityFrames ?? passRecord.frames,
          `${index}.${passName}`,
          pass,
          raw.logicalSize,
          raw.anchor
        )
      };
    });
  }
  const pass = passValue(
    raw.pass ?? raw.atlasGroup ?? raw.group,
    `entries[${index}].pass`
  );
  const densityFrames = raw.densityFrames ?? raw.frames;
  return [{
    assetId,
    variant,
    pass,
    topology,
    attachmentVariant,
    densityFrames: parseDensityFrames(
      densityFrames,
      String(index),
      pass,
      raw.logicalSize,
      raw.anchor
    )
  }];
}

function parseDensityFrames(
  value: unknown,
  label: string,
  pass: V5RuntimeVisualPass,
  fallbackLogicalSize?: unknown,
  fallbackAnchor?: unknown
): Readonly<Record<"1x" | "2x", V5RuntimeVisualFrame>> {
  const frames = asRecord(value, `entries.${label}.densityFrames`);
  return {
    "1x": parseFrame(
      frames["1x"],
      `${label}.1x`,
      pass,
      fallbackLogicalSize,
      fallbackAnchor
    ),
    "2x": parseFrame(
      frames["2x"],
      `${label}.2x`,
      pass,
      fallbackLogicalSize,
      fallbackAnchor
    )
  };
}

function parseFrame(
  value: unknown,
  label: string,
  fallbackGroup: V5RuntimeVisualPass,
  fallbackLogicalSize?: unknown,
  fallbackAnchor?: unknown
): V5RuntimeVisualFrame {
  const frameRecord = asRecord(value, `frames.${label}`);
  const frame = asRecord(
    frameRecord.frame ?? frameRecord.sourceRect ?? frameRecord.sourceFrameRect,
    `frames.${label}.frame`
  );
  const x = nonNegativeNumber(frame.x, "frame x");
  const y = nonNegativeNumber(frame.y, "frame y");
  const width = positiveNumber(frame.width, "frame width");
  const height = positiveNumber(frame.height, "frame height");
  const logical = frameRecord.logicalSize ??
    fallbackLogicalSize ??
    frameRecord.sourceSize ??
    [width, height];
  const logicalSize = tuple2OrSize(logical, `frames.${label}.logicalSize`);
  const anchor = tuple2(
    frameRecord.anchor ?? fallbackAnchor ?? [0.5, 0.5],
    `frames.${label}.anchor`
  );
  const visibleBounds = frameRecord.visibleBounds === undefined
    ? undefined
    : parseRect(frameRecord.visibleBounds, `${label}.visibleBounds`);
  const atlasGroup = frameRecord.atlasGroup === undefined
    ? fallbackGroup
    : passValue(frameRecord.atlasGroup, `frames.${label}.atlasGroup`);
  return {
    atlasGroup,
    frame: { x, y, width, height },
    logicalSize,
    anchor,
    ...(visibleBounds ? { visibleBounds } : {})
  };
}

function parseRect(value: unknown, label: string): V5Rect {
  const rect = asRecord(value, label);
  return {
    x: nonNegativeNumber(rect.x, `${label}.x`),
    y: nonNegativeNumber(rect.y, `${label}.y`),
    width: positiveNumber(rect.width, `${label}.width`),
    height: positiveNumber(rect.height, `${label}.height`)
  };
}

function assertCoverage(
  entries: readonly V5RuntimeVisualEntry[],
  rule: V5CoverageRule
): void {
  const matching = entries.filter((entry) => entry.assetId === rule.assetId);
  if (matching.length === 0) throw manifestError(`missing covered asset ${rule.assetId}`);
  for (const variant of rule.variants ?? []) {
    if (!matching.some((entry) => entry.variant === variant)) {
      throw manifestError(`missing covered variant ${rule.assetId}/${variant}`);
    }
  }
  for (const topology of rule.topology ?? []) {
    if (!matching.some((entry) => entry.topology === topology || entry.variant === topology)) {
      throw manifestError(`missing covered topology ${rule.assetId}/${topology}`);
    }
  }
  for (const attachmentVariant of rule.attachmentVariant ?? []) {
    if (!matching.some((entry) => entry.attachmentVariant === attachmentVariant)) {
      throw manifestError(`missing covered attachment ${rule.assetId}/${attachmentVariant}`);
    }
  }
}

function assertVisibleBodies(entries: readonly V5RuntimeVisualEntry[]): void {
  const keys = new Set(entries.map(entryKey));
  const pairPasses = new Map<string, Set<V5RuntimeVisualPass>>();
  for (const entry of entries) {
    if (
      entry.pass !== "surface" &&
      entry.pass !== "body" &&
      entry.pass !== "contact-shadow"
    ) continue;
    const identity = `${entry.assetId}|${entry.variant}|${entry.topology ?? "-"}|${entry.attachmentVariant ?? "-"}`;
    const passes = pairPasses.get(identity) ?? new Set<V5RuntimeVisualPass>();
    passes.add(entry.pass);
    pairPasses.set(identity, passes);
  }
  for (const [identity, passes] of pairPasses) {
    const [assetId = "", variant = "", topology = "-", attachmentVariant = "-"] = identity.split("|");
    const visiblePass = passes.has("surface") ? "surface" : "body";
    const body = v5VisualAssetKey(assetId, variant, visiblePass, topology === "-" ? null : topology, attachmentVariant === "-" ? null : attachmentVariant);
    if (!keys.has(body)) {
      throw manifestError(`missing visible body for ${identity}`);
    }
  }
}

function entryKey(entry: Pick<V5RuntimeVisualEntry, "assetId" | "variant" | "pass" | "topology" | "attachmentVariant">): string {
  return v5VisualAssetKey(
    entry.assetId,
    entry.variant,
    entry.pass,
    entry.topology,
    entry.attachmentVariant
  );
}

function passValue(value: unknown, label: string): V5RuntimeVisualPass {
  if (value === "surface" || value === "body" || value === "contact-shadow" || value === "contactShadow") {
    return value === "contactShadow" ? "contact-shadow" : value;
  }
  throw manifestError(`invalid pass at ${label}`);
}

function asRecord(value: unknown, label: string): Record<string, any> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw manifestError(`${label} must be an object`);
  }
  return value as Record<string, any>;
}

function stringValue(value: unknown, label: string): string {
  if (typeof value !== "string" || value.length === 0) {
    throw manifestError(`${label} must be a non-empty string`);
  }
  return value;
}

function nullableString(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function tuple2(value: unknown, label: string): readonly [number, number] {
  if (!Array.isArray(value) || value.length !== 2) {
    throw manifestError(`${label} must contain two numbers`);
  }
  return [finiteNumber(value[0], label), finiteNumber(value[1], label)];
}

function tuple2OrSize(value: unknown, label: string): readonly [number, number] {
  if (Array.isArray(value)) return tuple2(value, label);
  const size = asRecord(value, label);
  return [
    finiteNumber(size.width, `${label}.width`),
    finiteNumber(size.height, `${label}.height`)
  ];
}

function positiveInteger(value: unknown, label: string): number {
  if (!Number.isSafeInteger(value) || (value as number) <= 0) {
    throw manifestError(`${label} must be a positive integer`);
  }
  return value as number;
}

function positiveNumber(value: unknown, label: string): number {
  const number = finiteNumber(value, label);
  if (number <= 0) throw manifestError(`${label} must be positive`);
  return number;
}

function nonNegativeNumber(value: unknown, label: string): number {
  const number = finiteNumber(value, label);
  if (number < 0) throw manifestError(`${label} must not be negative`);
  return number;
}

function finiteNumber(value: unknown, label: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw manifestError(`${label} must be finite`);
  }
  return value;
}

function preferredDensity(): V5RuntimeVisualDensity {
  return typeof window !== "undefined" && window.devicePixelRatio >= 1.5 ? 2 : 1;
}

export function resolveV5RuntimeAssetUrl(file: string, manifestUrl: string): string {
  if (file.startsWith("/")) return file;
  if (file.startsWith("assets/")) return `/${file}`;
  if (!file.includes("/")) return `/${V5_RUNTIME_ATLAS_ROOT}/${file}`;
  return new URL(file, new URL(manifestUrl, window.location.origin)).toString();
}

export async function sha256(bytes: Uint8Array): Promise<string> {
  if (typeof crypto === "undefined" || !crypto.subtle) {
    throw manifestError("Web Crypto is unavailable for atlas hash validation");
  }
  const copy = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(copy).set(bytes);
  const digest = await crypto.subtle.digest("SHA-256", copy);
  return [...new Uint8Array(digest)]
    .map((value) => value.toString(16).padStart(2, "0"))
    .join("");
}

interface TextureSourceBytes {
  readonly texture: Texture;
  readonly blobUrl: string;
}

function manifestError(message: string, cause?: unknown): Error {
  return new Error(
    `V5 visual manifest initialization failed: ${message}`,
    cause === undefined ? undefined : { cause }
  );
}
