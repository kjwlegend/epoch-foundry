import { Assets, Rectangle, Texture } from "pixi.js";
import type { LightingProfileId } from "@fluxloom/content";
import {
  resolveV5RuntimeAssetUrl,
  sha256
} from "./v5-runtime-visual-manifest";

export const V5_FIRESEED_LIGHTING_EFFECTS_MANIFEST_URL =
  "/assets/manifests/v5-fireseed-lighting-effects-v1.json";
export const V5_FIRESEED_LIGHTING_EFFECTS_MANIFEST_SHA256 =
  "0d4c7ee6acc5f4dc533a9ab44648f556cbaab2af04c73b83e3eb863a99b78047";
export const V5_FIRESEED_LIGHTING_EFFECTS_FRAME_DATA_SHA256 =
  "96bfd703b2d4565b57d8ee09c807031c6002c21428151e42f86debda6d8fe230";
const STANDALONE_LIGHTING_MANIFEST_URL =
  "/assets/manifests/v5-fireseed-standalone-lighting-buildings-v1.json";
const STANDALONE_LIGHTING_MANIFEST_SHA256 =
  "de00017467212dd033ca3ed0a8c14d50e39a8277e9c69531b12a315b4e3ee79e";
const STANDALONE_LIGHTING_FRAME_DATA_SHA256 =
  "f676f446f32dc6b14210028fe0fbd7436a6d25eff5dd991bf8a61fec8d6e27c4";
export type V5FireseedLightingDensity = 1 | 2;

export interface V5FireseedLightingRoleGeometry {
  readonly logicalSize: readonly [number, number];
  readonly anchor: readonly [number, number];
}

export interface V5FireseedLightingProfileAsset {
  readonly profileId: LightingProfileId;
  readonly identity: Texture | null;
  readonly contactShadow: Texture | null;
  readonly emissiveMask: Texture;
  readonly localLightMask: Texture;
  readonly flameFrames: readonly Texture[];
  readonly emissiveMaskGeometry: V5FireseedLightingRoleGeometry;
  readonly localLightMaskGeometry: V5FireseedLightingRoleGeometry;
  readonly flameGeometry: V5FireseedLightingRoleGeometry;
  readonly frameDurationMs: 100;
  readonly reducedMotionFrame: 2;
  readonly visualRadiusCells: number;
  readonly strength: number;
  readonly colorTemperatureKelvin: number;
}

export interface V5FireseedLightingEffectsAssetSet {
  readonly density: V5FireseedLightingDensity;
  readonly profiles: ReadonlyMap<LightingProfileId, V5FireseedLightingProfileAsset>;
}

interface ParsedManifest {
  readonly frameDataPath: string;
  readonly atlasPath: string;
  readonly atlasHash: string;
  readonly atlasSize: readonly [number, number];
}

interface LoadOptions {
  readonly manifestUrl?: string;
  readonly fetchImpl?: typeof fetch;
  readonly density?: V5FireseedLightingDensity;
}

const PROFILE_CONTRACTS = [
  {
    profileId: "lighting-profile.civilization-hq-hearth",
    baseId: "asset.effect.lighting.civilization-hq-hearth",
    logicalSize: [72, 72],
    visualRadiusCells: 5.5,
    strength: 0.72,
    colorTemperatureKelvin: 2_100
  },
  {
    profileId: "lighting-profile.civilization-outpost-campfire",
    baseId: "asset.effect.lighting.civilization-outpost-campfire",
    logicalSize: [64, 64],
    visualRadiusCells: 4.5,
    strength: 0.68,
    colorTemperatureKelvin: 2_000
  }
] as const;

export async function loadV5FireseedLightingEffects(
  options: LoadOptions = {}
): Promise<V5FireseedLightingEffectsAssetSet> {
  const manifestUrl = options.manifestUrl ??
    V5_FIRESEED_LIGHTING_EFFECTS_MANIFEST_URL;
  const fetchImpl = options.fetchImpl ?? fetch;
  const density = options.density ?? preferredDensity();
  const manifestBytes = await fetchBytes(manifestUrl, fetchImpl, "manifest");
  await verifyHash(
    manifestBytes,
    V5_FIRESEED_LIGHTING_EFFECTS_MANIFEST_SHA256,
    "manifest"
  );
  const manifest = parseManifest(manifestBytes, density);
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
    V5_FIRESEED_LIGHTING_EFFECTS_FRAME_DATA_SHA256,
    "frame data"
  );
  const frames = parseFrameData(frameDataBytes, density);

  const atlasUrl = resolveV5RuntimeAssetUrl(manifest.atlasPath, manifestUrl);
  const atlasBytes = await fetchBytes(atlasUrl, fetchImpl, "body atlas");
  await verifyHash(atlasBytes, manifest.atlasHash, "body atlas");
  const blobBytes = new Uint8Array(atlasBytes.byteLength);
  blobBytes.set(atlasBytes);
  const blobUrl = URL.createObjectURL(new Blob([blobBytes], { type: "image/png" }));
  let atlas: Texture;
  try {
    atlas = await Assets.load<Texture>({ src: blobUrl, parser: "texture" });
  } catch (error) {
    URL.revokeObjectURL(blobUrl);
    throw new Error("Fireseed lighting effects atlas load failed", { cause: error });
  }
  atlas.source.label = blobUrl;
  if (atlas.width !== manifest.atlasSize[0] ||
      atlas.height !== manifest.atlasSize[1]) {
    throw new Error("Fireseed lighting effects atlas dimensions are invalid");
  }
  atlas.source.scaleMode = "linear";

  const textures = new Map<string, Texture>();
  for (const [stableFrameId, rect] of frames) {
    textures.set(stableFrameId, new Texture({
      source: atlas.source,
      frame: new Rectangle(rect[0], rect[1], rect[2], rect[3])
    }));
  }
  const profiles = new Map<LightingProfileId, V5FireseedLightingProfileAsset>();
  for (const contract of PROFILE_CONTRACTS) {
    const texture = (suffix: string): Texture => {
      const stableId = `${contract.baseId}.${suffix}`;
      const result = textures.get(stableId);
      if (!result) throw new Error(`Fireseed lighting frame is missing: ${stableId}`);
      return result;
    };
    profiles.set(contract.profileId, Object.freeze({
      profileId: contract.profileId,
      identity: texture("identity"),
      contactShadow: texture("contact-shadow"),
      emissiveMask: texture("emissive-mask"),
      localLightMask: texture("local-light-mask"),
      flameFrames: Object.freeze(Array.from({ length: 6 }, (_, index) =>
        texture(`flame.frame-${String(index).padStart(2, "0")}`)
      )),
      emissiveMaskGeometry: Object.freeze({
        logicalSize: contract.logicalSize,
        anchor: [0.5, 0.5] as const
      }),
      localLightMaskGeometry: Object.freeze({
        logicalSize: contract.logicalSize,
        anchor: [0.5, 0.5] as const
      }),
      flameGeometry: Object.freeze({
        logicalSize: contract.logicalSize,
        anchor: [0.5, 0.5] as const
      }),
      frameDurationMs: 100 as const,
      reducedMotionFrame: 2 as const,
      visualRadiusCells: contract.visualRadiusCells,
      strength: contract.strength,
      colorTemperatureKelvin: contract.colorTemperatureKelvin
    }));
  }
  const standaloneProfiles = await loadStandaloneLightingProfiles(
    density, fetchImpl
  );
  for (const [profileId, profile] of standaloneProfiles) {
    profiles.set(profileId, profile);
  }
  return Object.freeze({ density, profiles });
}

async function loadStandaloneLightingProfiles(
  density: V5FireseedLightingDensity,
  fetchImpl: typeof fetch
): Promise<ReadonlyMap<LightingProfileId, V5FireseedLightingProfileAsset>> {
  const manifestBytes = await fetchBytes(
    STANDALONE_LIGHTING_MANIFEST_URL, fetchImpl, "standalone manifest"
  );
  await verifyHash(manifestBytes, STANDALONE_LIGHTING_MANIFEST_SHA256, "standalone manifest");
  const manifest = parseObject(manifestBytes, "standalone manifest");
  const frameRef = record(manifest.frameData);
  const renderLayerContract = record(manifest.renderLayerContract);
  if (manifest.schemaVersion !== 1 ||
      manifest.manifestId !== "v5-fireseed-standalone-lighting-buildings-v1" ||
      manifest.status !== "published-current-buildings-awaiting-runtime-wiring" ||
      manifest.runtimePublication !== true || manifest.ag05Consumable !== true ||
      frameRef.sha256 !== STANDALONE_LIGHTING_FRAME_DATA_SHA256 ||
      typeof frameRef.path !== "string" ||
      renderLayerContract.localLightMaskPlacement !==
        "above-ground-below-all-world-identities" ||
      !sameStrings(renderLayerContract.fixedRenderStackBottomToTop, [
        "terrain-surface",
        "local-light-mask",
        "contact-shadow",
        "building-identity",
        "emissive-mask",
        "flame",
        "functional-overlays"
      ]) ||
      renderLayerContract.runtimeRule !==
        "local-light-mask must use a fixed ground-lighting layer; it must not share the building identity container or participate in building y-sort") {
    throw new Error("standalone lighting manifest contract is invalid");
  }
  const frameBytes = await fetchBytes(
    resolveV5RuntimeAssetUrl(frameRef.path, STANDALONE_LIGHTING_MANIFEST_URL),
    fetchImpl,
    "standalone frame data"
  );
  await verifyHash(frameBytes, STANDALONE_LIGHTING_FRAME_DATA_SHA256, "standalone frame data");
  const frameData = parseObject(frameBytes, "standalone frame data");
  if (frameData.schemaVersion !== 1 ||
      frameData.atlasId !== "atlas.sprite.v5-fireseed-standalone-lighting-buildings-v1" ||
      !isObject(frameData.roles)) {
    throw new Error("standalone lighting frame-data contract is invalid");
  }
  const roleNames = ["emissive-mask", "local-light-mask", "flame"] as const;
  const loadedRoles = new Map<string, StandaloneLightingRole>();
  for (const roleName of roleNames) {
    const role = record(frameData.roles[roleName]);
    const selected = record(role[`${density}x`]);
    const atlasMeta = record(selected.atlas);
    if (typeof atlasMeta.path !== "string" || !isSha256(atlasMeta.sha256) ||
        !Array.isArray(atlasMeta.size) || atlasMeta.size.length !== 2 ||
        !Array.isArray(selected.frames)) {
      throw new Error(`standalone lighting ${roleName} metadata is invalid`);
    }
    const atlasBytes = await fetchBytes(
      resolveV5RuntimeAssetUrl(atlasMeta.path, STANDALONE_LIGHTING_MANIFEST_URL),
      fetchImpl,
      `standalone ${roleName} atlas`
    );
    await verifyHash(atlasBytes, atlasMeta.sha256, `standalone ${roleName} atlas`);
    const copy = new Uint8Array(atlasBytes.byteLength);
    copy.set(atlasBytes);
    const blobUrl = URL.createObjectURL(new Blob([copy], { type: "image/png" }));
    const atlas = await Assets.load<Texture>({ src: blobUrl, parser: "texture" });
    atlas.source.label = blobUrl;
    if (atlas.width !== atlasMeta.size[0] || atlas.height !== atlasMeta.size[1]) {
      throw new Error(`standalone ${roleName} atlas dimensions are invalid`);
    }
    atlas.source.scaleMode = "linear";
    const textures = new Map<string, Texture>();
    const geometries = new Map<string, V5FireseedLightingRoleGeometry>();
    for (const entry of selected.frames) {
      if (!isObject(entry) || typeof entry.stableFrameId !== "string" ||
          entry.densityScale !== density ||
          !isPositivePair(entry.logicalSize) ||
          !isAnchor(entry.anchor) ||
          !isRect(entry.rect) ||
          entry.rect[2] !== entry.logicalSize[0] * density ||
          entry.rect[3] !== entry.logicalSize[1] * density ||
          textures.has(entry.stableFrameId)) {
        throw new Error(`standalone ${roleName} frame is invalid`);
      }
      textures.set(entry.stableFrameId, new Texture({
        source: atlas.source,
        frame: new Rectangle(entry.rect[0], entry.rect[1], entry.rect[2], entry.rect[3])
      }));
      geometries.set(entry.stableFrameId, Object.freeze({
        logicalSize: [entry.logicalSize[0], entry.logicalSize[1]] as const,
        anchor: [entry.anchor[0], entry.anchor[1]] as const
      }));
    }
    const expectedFrameCount = roleName === "flame" ? 12 : 2;
    if (textures.size !== expectedFrameCount) {
      throw new Error(`standalone lighting ${roleName} frame set is incomplete`);
    }
    loadedRoles.set(roleName, { textures, geometries });
  }
  const contracts = [
    ["building.fireseed.torch", "lighting-profile.fireseed-torch", 4, 0.55, 2_400],
    ["building.fireseed.campfire", "lighting-profile.fireseed-campfire", 7, 0.78, 2_000]
  ] as const;
  return new Map(contracts.map(([buildingId, profileId, radius, strength, kelvin]) => {
    const stableId = (suffix: string) => `asset.${buildingId}.${suffix}`;
    const frame = (role: string, suffix: string) => {
      const texture = loadedRoles.get(role)?.textures.get(stableId(suffix));
      if (!texture) throw new Error(`standalone lighting frame missing: ${buildingId}/${suffix}`);
      return texture;
    };
    const geometry = (role: string, suffix: string) => {
      const value = loadedRoles.get(role)?.geometries.get(stableId(suffix));
      if (!value) throw new Error(`standalone lighting geometry missing: ${buildingId}/${suffix}`);
      return value;
    };
    const flameGeometry = geometry("flame", "flame.frame-00");
    for (let index = 1; index < 6; index += 1) {
      const candidate = geometry(
        "flame", `flame.frame-${String(index).padStart(2, "0")}`
      );
      if (!sameNumbers(candidate.logicalSize, flameGeometry.logicalSize) ||
          !sameNumbers(candidate.anchor, flameGeometry.anchor)) {
        throw new Error(`standalone lighting flame geometry drifts: ${buildingId}`);
      }
    }
    return [profileId, Object.freeze({
      profileId,
      identity: null,
      contactShadow: null,
      emissiveMask: frame("emissive-mask", "emissive-mask"),
      localLightMask: frame("local-light-mask", "local-light-mask"),
      flameFrames: Object.freeze(Array.from({ length: 6 }, (_, index) =>
        frame("flame", `flame.frame-${String(index).padStart(2, "0")}`)
      )),
      emissiveMaskGeometry: geometry("emissive-mask", "emissive-mask"),
      localLightMaskGeometry: geometry("local-light-mask", "local-light-mask"),
      flameGeometry,
      frameDurationMs: 100 as const,
      reducedMotionFrame: 2 as const,
      visualRadiusCells: radius,
      strength,
      colorTemperatureKelvin: kelvin
    })];
  }));
}

interface StandaloneLightingRole {
  readonly textures: ReadonlyMap<string, Texture>;
  readonly geometries: ReadonlyMap<string, V5FireseedLightingRoleGeometry>;
}

function parseManifest(
  bytes: Uint8Array,
  density: V5FireseedLightingDensity
): ParsedManifest {
  const value = parseObject(bytes, "manifest");
  const scope = record(value.scope);
  const contract = record(value.contract);
  const frameData = record(value.frameData);
  const atlases = record(value.atlases);
  const atlas = record(atlases[`${density}x`]);
  const expectedAtlasSize: readonly [number, number] = density === 1
    ? [1_600, 80]
    : [3_200, 160];
  if (
    value.schemaVersion !== 1 ||
    value.manifestId !== "v5-fireseed-lighting-effects-v1" ||
    value.familyId !== "v5-fireseed-lighting-effects-v1" ||
    value.status !== "ag05-consumable-runtime-effects-only" ||
    value.productionCutout !== true ||
    value.ag05Consumable !== true ||
    value.failClosed !== true ||
    !sameStrings(scope.runtimeProfiles, PROFILE_CONTRACTS.map(({ profileId }) => profileId)) ||
    !sameStrings(scope.holdCandidatesExcluded, [
      "building.fireseed.torch",
      "building.fireseed.campfire"
    ]) ||
    contract.presentationMotionOnly !== true ||
    contract.mathRandomAuthorityForbidden !== true ||
    contract.reducedMotionStaticFrame !== 2 ||
    contract.localLightOverlap !== "max-clarity-not-additive" ||
    contract.nightAmbientFloor !== 0.4 ||
    contract.carrierAnchorResolvedFromPublicRuntimeFact !== true ||
    frameData.sha256 !== V5_FIRESEED_LIGHTING_EFFECTS_FRAME_DATA_SHA256 ||
    typeof frameData.path !== "string" ||
    typeof atlas.path !== "string" ||
    !isSha256(atlas.sha256) ||
    !sameNumbers(atlas.size, expectedAtlasSize)
  ) {
    throw new Error("Fireseed lighting effects manifest contract is invalid");
  }
  return {
    frameDataPath: frameData.path,
    atlasPath: atlas.path,
    atlasHash: atlas.sha256,
    atlasSize: expectedAtlasSize
  };
}

function parseFrameData(
  bytes: Uint8Array,
  density: V5FireseedLightingDensity
): ReadonlyMap<string, readonly [number, number, number, number]> {
  const value = parseObject(bytes, "frame data");
  const densities = record(value.densities);
  const selected = record(densities[`${density}x`]);
  const frames = selected.frames;
  if (
    value.schemaVersion !== 1 ||
    value.atlasId !== "atlas.sprite.v5-fireseed-lighting-effects-v1" ||
    value.status !== "ag05-consumable-runtime-effects-only" ||
    value.sourceMasterTo2x !== true ||
    value.upscaleFrom1x !== false ||
    !Array.isArray(frames) ||
    !sameStrings(value.stableFrameOrder, expectedStableFrameOrder()) ||
    !Array.isArray(value.profiles) ||
    value.profiles.length !== 2
  ) {
    throw new Error("Fireseed lighting frame data contract is invalid");
  }
  for (const [index, expected] of PROFILE_CONTRACTS.entries()) {
    const profile = record(value.profiles[index]);
    const motion = record(profile.motion);
    if (
      profile.profileId !== expected.profileId ||
      profile.baseId !== expected.baseId ||
      profile.visualRadiusCells !== expected.visualRadiusCells ||
      profile.strength !== expected.strength ||
      profile.kelvin !== expected.colorTemperatureKelvin ||
      motion.frameCount !== 6 ||
      motion.frameDurationMs !== 100 ||
      motion.reducedMotionFrame !== 2
    ) {
      throw new Error("Fireseed lighting profile metadata is invalid");
    }
  }
  const result = new Map<string, readonly [number, number, number, number]>();
  for (const [index, entry] of frames.entries()) {
    const frame = record(entry);
    if (
      frame.stableFrameId !== expectedStableFrameOrder()[index] ||
      frame.densityScale !== density ||
      !sameNumbers(frame.anchor, [0.5, 0.5]) ||
      !Array.isArray(frame.rect) ||
      frame.rect.length !== 4 ||
      !frame.rect.every(Number.isSafeInteger) ||
      frame.rect[0] < 0 || frame.rect[1] < 0 ||
      frame.rect[2] <= 0 || frame.rect[3] <= 0
    ) {
      throw new Error("Fireseed lighting frame entry is invalid");
    }
    result.set(frame.stableFrameId, frame.rect as [number, number, number, number]);
  }
  if (result.size !== 20) {
    throw new Error("Fireseed lighting frame set is incomplete");
  }
  return result;
}

function expectedStableFrameOrder(): readonly string[] {
  return PROFILE_CONTRACTS.flatMap(({ baseId }) => [
    `${baseId}.identity`,
    `${baseId}.contact-shadow`,
    `${baseId}.emissive-mask`,
    `${baseId}.local-light-mask`,
    ...Array.from({ length: 6 }, (_, index) =>
      `${baseId}.flame.frame-${String(index).padStart(2, "0")}`
    )
  ]);
}

async function fetchBytes(url: string, fetchImpl: typeof fetch, label: string) {
  const response = await fetchImpl(url, { cache: "default" });
  if (!response.ok) throw new Error(`Fireseed lighting ${label} returned ${response.status}`);
  return new Uint8Array(await response.arrayBuffer());
}

async function verifyHash(bytes: Uint8Array, expected: string, label: string) {
  const actual = await sha256(bytes);
  if (actual !== expected) throw new Error(`Fireseed lighting ${label} hash mismatch: ${actual}`);
}

function parseObject(bytes: Uint8Array, label: string): Record<string, any> {
  try {
    const value: unknown = JSON.parse(new TextDecoder().decode(bytes));
    if (value && typeof value === "object" && !Array.isArray(value)) {
      return value as Record<string, any>;
    }
  } catch (error) {
    throw new Error(`Fireseed lighting ${label} is not valid JSON`, { cause: error });
  }
  throw new Error(`Fireseed lighting ${label} must be an object`);
}

function record(value: unknown): Record<string, any> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, any>
    : {};
}

function isObject(value: unknown): value is Record<string, any> {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

function isPositivePair(value: unknown): value is readonly [number, number] {
  return Array.isArray(value) && value.length === 2 &&
    value.every((entry) => Number.isSafeInteger(entry) && entry > 0);
}

function isAnchor(value: unknown): value is readonly [number, number] {
  return Array.isArray(value) && value.length === 2 &&
    value.every((entry) =>
      typeof entry === "number" && Number.isFinite(entry) && entry >= 0 && entry <= 1
    );
}

function isRect(
  value: unknown
): value is readonly [number, number, number, number] {
  return Array.isArray(value) && value.length === 4 &&
    value.every((entry, index) =>
      Number.isSafeInteger(entry) && entry >= (index < 2 ? 0 : 1)
    );
}

function sameStrings(value: unknown, expected: readonly string[]): boolean {
  return Array.isArray(value) && value.length === expected.length &&
    value.every((entry, index) => entry === expected[index]);
}

function sameNumbers(value: unknown, expected: readonly number[]): boolean {
  return Array.isArray(value) && value.length === expected.length &&
    value.every((entry, index) => entry === expected[index]);
}

function isSha256(value: unknown): value is string {
  return typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
}

function preferredDensity(): V5FireseedLightingDensity {
  return typeof window !== "undefined" && window.devicePixelRatio >= 1.5 ? 2 : 1;
}
