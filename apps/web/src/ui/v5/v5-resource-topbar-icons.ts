import { useEffect, useState } from "preact/hooks";
import {
  CURRENT_AUTOMATION_ITEM_IDS,
  CURRENT_ELECTRIC_ITEM_IDS,
  HOLD_ELECTRIC_ITEM_IDS,
  HOLD_AUTOMATION_ITEM_IDS,
  V5_CURRENT_PLAYER_VISUALS_REGISTRY_SHA256,
  V5_CURRENT_PLAYER_VISUALS_REGISTRY_URL
} from "../../application/assets/current-player-visual-registry";

export const V5_RESOURCE_TOPBAR_MANIFEST_URL =
  V5_CURRENT_PLAYER_VISUALS_REGISTRY_URL;
export const V5_RESOURCE_TOPBAR_MANIFEST_SHA256 =
  V5_CURRENT_PLAYER_VISUALS_REGISTRY_SHA256;
export const V5_RESOURCE_TOPBAR_FRAME_DATA_SHA256 =
  "a2e472b508765688330b324f074869741b362c93dfd30d2946d29bf8362baa8a";
export const V5_LEGACY_RESOURCE_ICON_MANIFEST_SHA256 =
  "7b09655594015bd632ad8dca9d43e982d24e64f625ee4391c7ef69a785919ee2";
export const V5_LEGACY_RESOURCE_ICON_FRAME_DATA_SHA256 =
  "fbf3a9343e35062abee2bf232b18e8eb4a1da9ee5b200c96d793c3557cd5a965";
export const V5_STEAM_RAW_ITEM_ICON_MANIFEST_URL =
  "/assets/manifests/v5-steam-raw-item-identities-v1.json";
export const V5_STEAM_RAW_ITEM_ICON_MANIFEST_SHA256 =
  "307ae32e6fe0c2a7429f104775293774dcc05936c490b153e6aec98b9f6f931b";
export const V5_STEAM_RAW_ITEM_ICON_FRAME_DATA_SHA256 =
  "e42643a61aff4d2640d6f526a84aff9a402274b52b4f88eef2fad174a8990547";
export const V5_STEAM_PROCESSED_ITEM_ICON_MANIFEST_URL =
  "/assets/manifests/v5-steam-material-items-v1.json";
export const V5_STEAM_PROCESSED_ITEM_ICON_MANIFEST_SHA256 =
  "53a89a510c535f8b707ccb65b416af579d01af20f59210d504f2375929a89474";
export const V5_STEAM_PROCESSED_ITEM_ICON_FRAME_DATA_SHA256 =
  "37799f2f5786c26abff21e9500e6347188f7f85fbe86f2e32b2f60f36141a6b0";
export const V5_ELECTRIC_ITEM_ICON_MANIFEST_URL =
  "/assets/manifests/v5-electric-material-items-v1.json";
export const V5_ELECTRIC_ITEM_ICON_MANIFEST_SHA256 =
  "0d822b4d5e5b40bfe4f147c78bfa0292f5043acfc6d69a98dc9339c372fcd646";
export const V5_ELECTRIC_ITEM_ICON_FRAME_DATA_SHA256 =
  "4e7e8e3b2c88dad3f96272f07162f8171504505e66a193422c73f0432c6a2fb1";
export const V5_AUTOMATION_ITEM_ICON_MANIFEST_URL =
  "/assets/manifests/v5-automation-material-items-v1.json";
export const V5_AUTOMATION_ITEM_ICON_MANIFEST_SHA256 =
  "fba2498f9ebe67848a83b647a6f20942e3dd6d6f012c1d7c6432f13e8eed8c89";
export const V5_AUTOMATION_ITEM_ICON_FRAME_DATA_SHA256 =
  "07b89a52611821cf979c606c4103467d90b40ce031f6b041b69da7f1c7e8b0dd";

const FIRESEED_RESOURCE_ICON_IDS = [
  "asset.item.wood.icon",
  "asset.item.fireseed.fiber-grass.icon",
  "asset.item.fireseed.river-clay.icon",
  "asset.item.fireseed.flint.icon",
  "asset.item.fireseed.moss-gel.icon",
  "asset.item.fireseed.salt-crystal.icon"
] as const;

const FRONTIER_RAW_RESOURCE_ICON_IDS = [
  "asset.item.iron-ore.icon",
  "asset.item.frontier.limestone.icon",
  "asset.item.frontier.quartz-sand.icon",
  "asset.item.frontier.sulfur-clay.icon",
  "asset.item.frontier.hardwood.icon",
  "asset.item.frontier.mineral-fiber.icon"
] as const;

const FRONTIER_PROCESSED_RESOURCE_ICON_IDS = [
  "asset.item.frontier.iron-plate.icon",
  "asset.item.frontier.quicklime.icon",
  "asset.item.frontier.glass-blank.icon",
  "asset.item.frontier.sulfur-compound.icon",
  "asset.item.frontier.hardwood-plank.icon",
  "asset.item.frontier.woven-mineral-cloth.icon",
  "asset.item.frontier.structural-frame.icon",
  "asset.item.frontier.mechanical-part.icon",
  "asset.item.frontier.glass-tube.icon",
  "asset.item.frontier.bearing-set.icon",
  "asset.item.frontier.fastener-set.icon",
  "asset.item.frontier.reinforced-panel.icon",
  "asset.item.frontier.pump-core.icon",
  "asset.item.frontier.gear-train.icon",
  "asset.item.frontier.pressure-seal.icon",
  "asset.item.frontier.survey-lens.icon",
  "asset.item.frontier.buffer-cassette.icon",
  "asset.item.frontier.outpost-service-kit.icon",
  "asset.item.frontier.settlement-beam.icon",
  "asset.item.frontier.service-conduit.icon",
  "asset.item.frontier.water-tank.icon",
  "asset.item.frontier.roadbed-slab.icon",
  "asset.item.frontier.repair-crate.icon",
  "asset.item.frontier.frontier-charter.icon",
  "asset.item.frontier.land-survey-map.icon",
  "asset.item.frontier.workshop-permit.icon",
  "asset.item.frontier.field-medicine-kit.icon",
  "asset.item.frontier.settlement-archive.icon"
] as const;

export const STEAM_RAW_RESOURCE_ICON_IDS = [
  "asset.item.steam.tar-sand.icon",
  "asset.item.steam.graphite.icon",
  "asset.item.steam.sulfur-crystal.icon",
  "asset.item.steam.hot-spring-brine.icon",
  "asset.item.steam.iron-rich-clay.icon"
] as const;

export const STEAM_PROCESSED_RESOURCE_ICON_IDS = [
  "asset.item.steam.coke.icon",
  "asset.item.steam.carbon-fuel.icon",
  "asset.item.steam.enzyme-catalyst.icon",
  "asset.item.steam.bio-carbon.icon",
  "asset.item.steam.steam-oil.icon",
  "asset.item.steam.refractory-brick.icon",
  "asset.item.steam.pressure-vessel.icon",
  "asset.item.steam.boiler-tube.icon",
  "asset.item.steam.piston-ring.icon",
  "asset.item.steam.steam-valve.icon",
  "asset.item.steam.thermal-bearing.icon",
  "asset.item.steam.insulation-felt.icon",
  "asset.item.steam.steam-engine-core.icon",
  "asset.item.steam.heat-exchanger.icon",
  "asset.item.steam.turbine-blade.icon",
  "asset.item.steam.pump-governor.icon",
  "asset.item.steam.pressure-gauge.icon",
  "asset.item.steam.catalytic-bed.icon",
  "asset.item.steam.boiler-module.icon",
  "asset.item.steam.rail-coupler.icon",
  "asset.item.steam.batch-drum.icon",
  "asset.item.steam.steam-process-manual.icon"
] as const;

export const ELECTRIC_RESOURCE_ICON_IDS = CURRENT_ELECTRIC_ITEM_IDS.map(
  (itemId) => `asset.${itemId}.icon`
);

const LEGACY_RESOURCE_ICON_IDS = [
  "asset.item.wood.icon",
  "asset.item.iron-ore.icon",
  "asset.item.copper-ore.icon",
  "asset.item.coal.icon",
  "asset.item.gold-ore.icon",
  "asset.item.wood-plank.icon"
] as const;

type ResourceIconDensity = 1 | 2;

interface ResourceIconAtlas {
  readonly path: string;
  readonly sha256: string;
  readonly size: readonly [number, number];
}

interface ResourceIconManifest {
  readonly atlasId: string;
  readonly expectedIds: readonly string[];
  readonly frameDataPath: string;
  readonly frameDataSha256?: string;
  readonly atlases: Readonly<Record<ResourceIconDensity, ResourceIconAtlas>>;
}

interface ResourceIconFrame {
  readonly id: string;
  readonly atlasUrl: string;
  readonly atlasSize: readonly [number, number];
  readonly rectByDensity: Readonly<
    Record<ResourceIconDensity, readonly [number, number, number, number]>
  >;
}

export interface V5ResourceTopbarIconAssets {
  readonly density: ResourceIconDensity;
  readonly logicalIconSize: readonly [number, number];
  readonly frames: ReadonlyMap<string, ResourceIconFrame>;
}

export type V5ResourceTopbarIconState =
  | { readonly status: "loading" }
  | { readonly status: "ready"; readonly assets: V5ResourceTopbarIconAssets }
  | { readonly status: "error" };

let resourceIconPromise: Promise<V5ResourceTopbarIconAssets> | null = null;
const RESOURCE_ICON_RETRY_DELAY_MS = 1_000;

export function useV5ResourceTopbarIcons(): V5ResourceTopbarIconState {
  const [state, setState] = useState<V5ResourceTopbarIconState>({
    status: "loading"
  });
  useEffect(() => {
    let mounted = true;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    const load = () => {
      loadV5ResourceTopbarIcons()
        .then((assets) => {
          if (mounted) setState({ status: "ready", assets });
        })
        .catch(() => {
          if (!mounted) return;
          setState({ status: "error" });
          retryTimer = setTimeout(() => {
            if (!mounted) return;
            setState({ status: "loading" });
            load();
          }, RESOURCE_ICON_RETRY_DELAY_MS);
        });
    };
    load();
    return () => {
      mounted = false;
      if (retryTimer) clearTimeout(retryTimer);
    };
  }, []);
  return state;
}

export function loadV5ResourceTopbarIcons(): Promise<V5ResourceTopbarIconAssets> {
  if (!resourceIconPromise) {
    resourceIconPromise = loadResourceIconAssets().catch((error: unknown) => {
      resourceIconPromise = null;
      throw error;
    });
  }
  return resourceIconPromise;
}

async function loadResourceIconAssets(): Promise<V5ResourceTopbarIconAssets> {
  const manifestBytes = await fetchBytes(V5_RESOURCE_TOPBAR_MANIFEST_URL);
  await verifyHash(
    manifestBytes,
    V5_RESOURCE_TOPBAR_MANIFEST_SHA256,
    "resource topbar manifest"
  );
  const registry = parseV5ResourceTopbarRegistry(
    parseJson(manifestBytes, "current player visual registry")
  );
  const [resourceManifestBytes, legacyManifestBytes, frontierResourceManifestBytes,
    frontierItemManifestBytes, steamItemManifestBytes,
    steamProcessedItemManifestBytes, electricItemManifestBytes,
    automationItemManifestBytes] = await Promise.all([
    fetchBytes(publicUrl(registry.native.path)),
    fetchBytes(publicUrl(registry.legacy.path)),
    fetchBytes(publicUrl(registry.frontierNative.path)),
    fetchBytes(publicUrl(registry.frontierItems.path)),
    fetchBytes(publicUrl(registry.steamRawItems.path)),
    fetchBytes(publicUrl(registry.steamProcessedItems.path)),
    fetchBytes(publicUrl(registry.electricItems.path)),
    fetchBytes(publicUrl(registry.automationItems.path))
  ]);
  await Promise.all([
    verifyHash(resourceManifestBytes, registry.native.sha256,
      "Fireseed resource presentation manifest"),
    verifyHash(legacyManifestBytes, registry.legacy.sha256,
      "foundational resource icon manifest"),
    verifyHash(frontierResourceManifestBytes, registry.frontierNative.sha256,
      "Frontier native resource manifest"),
    verifyHash(frontierItemManifestBytes, registry.frontierItems.sha256,
      "Frontier processed material manifest"),
    verifyHash(steamItemManifestBytes, registry.steamRawItems.sha256,
      "Steam raw item manifest"),
    verifyHash(steamProcessedItemManifestBytes, registry.steamProcessedItems.sha256,
      "Steam processed item manifest"),
    verifyHash(electricItemManifestBytes, registry.electricItems.sha256,
      "Electric item manifest"),
    verifyHash(automationItemManifestBytes, registry.automationItems.sha256,
      "Automation item manifest")
  ]);
  const manifest = parseManifest(parseJson(resourceManifestBytes, "resource presentation manifest"));
  const legacyManifest = parseLegacyManifest(
    parseJson(legacyManifestBytes, "foundational resource icon manifest")
  );
  const frontierResourceManifest = parseFrontierIconManifest(
    parseJson(frontierResourceManifestBytes, "Frontier native resource manifest"),
    "v5-frontier-native-resource-design-v1",
    "production-ready-frontier-six-current-runtime-publication",
    FRONTIER_RAW_RESOURCE_ICON_IDS
  );
  const frontierItemManifest = parseFrontierIconManifest(
    parseJson(frontierItemManifestBytes, "Frontier processed material manifest"),
    "v5-frontier-material-items-v1",
    "production-ready-frontier-materials-current-runtime-publication",
    FRONTIER_PROCESSED_RESOURCE_ICON_IDS
  );
  const steamItemManifest = parseSteamIconManifest(
    parseJson(steamItemManifestBytes, "Steam raw item manifest")
  );
  const steamProcessedItemManifest = parseSteamProcessedIconManifest(
    parseJson(steamProcessedItemManifestBytes, "Steam processed item manifest")
  );
  const electricItemManifest = parseElectricIconManifest(
    parseJson(electricItemManifestBytes, "Electric item manifest")
  );
  const automationItemManifest = parseAutomationIconManifest(
    parseJson(automationItemManifestBytes, "Automation item manifest")
  );
  const [frameDataBytes, legacyFrameDataBytes, frontierResourceFrameDataBytes,
    frontierItemFrameDataBytes, steamItemFrameDataBytes,
    steamProcessedItemFrameDataBytes, electricItemFrameDataBytes,
    automationItemFrameDataBytes] = await Promise.all([
    fetchBytes(publicUrl(manifest.frameDataPath)),
    fetchBytes(publicUrl(legacyManifest.frameDataPath)),
    fetchBytes(publicUrl(frontierResourceManifest.frameDataPath)),
    fetchBytes(publicUrl(frontierItemManifest.frameDataPath)),
    fetchBytes(publicUrl(steamItemManifest.frameDataPath)),
    fetchBytes(publicUrl(steamProcessedItemManifest.frameDataPath)),
    fetchBytes(publicUrl(electricItemManifest.frameDataPath)),
    fetchBytes(publicUrl(automationItemManifest.frameDataPath))
  ]);
  await Promise.all([
    verifyHash(frameDataBytes, V5_RESOURCE_TOPBAR_FRAME_DATA_SHA256,
      "Fireseed resource icon frame data"),
    verifyHash(legacyFrameDataBytes, V5_LEGACY_RESOURCE_ICON_FRAME_DATA_SHA256,
      "foundational resource icon frame data"),
    verifyHash(frontierResourceFrameDataBytes,
      requiredFrameDataHash(frontierResourceManifest),
      "Frontier native resource icon frame data"),
    verifyHash(frontierItemFrameDataBytes,
      requiredFrameDataHash(frontierItemManifest),
      "Frontier processed material icon frame data"),
    verifyHash(steamItemFrameDataBytes,
      requiredFrameDataHash(steamItemManifest),
      "Steam raw item icon frame data"),
    verifyHash(steamProcessedItemFrameDataBytes,
      V5_STEAM_PROCESSED_ITEM_ICON_FRAME_DATA_SHA256,
      "Steam processed item icon frame data"),
    verifyHash(electricItemFrameDataBytes,
      V5_ELECTRIC_ITEM_ICON_FRAME_DATA_SHA256,
      "Electric item icon frame data"),
    verifyHash(automationItemFrameDataBytes,
      V5_AUTOMATION_ITEM_ICON_FRAME_DATA_SHA256,
      "Automation item icon frame data")
  ]);
  const frameData = parseFrameData(
    parseJson(frameDataBytes, "resource topbar frame data"),
    manifest
  );
  const legacyFrameData = parseLegacyFrameData(
    parseJson(legacyFrameDataBytes, "foundational resource icon frame data"),
    legacyManifest
  );
  const frontierResourceFrameData = parseFrameData(
    parseJson(frontierResourceFrameDataBytes, "Frontier resource icon frame data"),
    frontierResourceManifest
  );
  const frontierItemFrameData = parseFrameData(
    parseJson(frontierItemFrameDataBytes, "Frontier material icon frame data"),
    frontierItemManifest
  );
  const steamItemFrameData = parseFrameData(
    parseJson(steamItemFrameDataBytes, "Steam raw item icon frame data"),
    steamItemManifest
  );
  const steamProcessedItemFrameData = parseFrameData(
    parseJson(steamProcessedItemFrameDataBytes,
      "Steam processed item icon frame data"),
    steamProcessedItemManifest
  );
  const electricItemFrameData = parseFrameData(
    parseJson(electricItemFrameDataBytes, "Electric item icon frame data"),
    electricItemManifest
  );
  const automationItemFrameData = parseAutomationFrameData(
    parseJson(automationItemFrameDataBytes, "Automation item icon frame data"),
    automationItemManifest
  );
  const density: ResourceIconDensity = window.devicePixelRatio >= 1.5 ? 2 : 1;
  const [nativeAtlasUrl, legacyAtlasUrl, frontierResourceAtlasUrl,
    frontierItemAtlasUrl, steamItemAtlasUrl,
    steamProcessedItemAtlasUrl, electricItemAtlasUrl,
    automationItemAtlasUrl] = await Promise.all([
    loadIconAtlas(manifest.atlases[density], density, "Fireseed resource icons"),
    loadIconAtlas(legacyManifest.atlases[density], density,
      "foundational resource icons"),
    loadIconAtlas(frontierResourceManifest.atlases[density], density,
      "Frontier native resource icons"),
    loadIconAtlas(frontierItemManifest.atlases[density], density,
      "Frontier processed material icons"),
    loadIconAtlas(steamItemManifest.atlases[density], density,
      "Steam raw item icons"),
    loadIconAtlas(steamProcessedItemManifest.atlases[density], density,
      "Steam processed item icons"),
    loadIconAtlas(electricItemManifest.atlases[density], density,
      "Electric item icons"),
    loadIconAtlas(automationItemManifest.atlases[density], density,
      "Automation item icons")
  ]);
  const frames = new Map<string, ResourceIconFrame>();
  for (const frame of legacyFrameData.frames.values()) {
    frames.set(frame.id, { ...frame, atlasUrl: legacyAtlasUrl,
      atlasSize: legacyManifest.atlases[density].size });
  }
  for (const frame of frameData.frames.values()) {
    frames.set(frame.id, { ...frame, atlasUrl: nativeAtlasUrl,
      atlasSize: manifest.atlases[density].size });
  }
  for (const frame of frontierResourceFrameData.frames.values()) {
    frames.set(frame.id, { ...frame, atlasUrl: frontierResourceAtlasUrl,
      atlasSize: frontierResourceManifest.atlases[density].size });
  }
  for (const frame of frontierItemFrameData.frames.values()) {
    frames.set(frame.id, { ...frame, atlasUrl: frontierItemAtlasUrl,
      atlasSize: frontierItemManifest.atlases[density].size });
  }
  for (const frame of steamItemFrameData.frames.values()) {
    frames.set(frame.id, { ...frame, atlasUrl: steamItemAtlasUrl,
      atlasSize: steamItemManifest.atlases[density].size });
  }
  for (const frame of steamProcessedItemFrameData.frames.values()) {
    frames.set(frame.id, { ...frame, atlasUrl: steamProcessedItemAtlasUrl,
      atlasSize: steamProcessedItemManifest.atlases[density].size });
  }
  for (const frame of electricItemFrameData.frames.values()) {
    frames.set(frame.id, { ...frame, atlasUrl: electricItemAtlasUrl,
      atlasSize: electricItemManifest.atlases[density].size });
  }
  for (const frame of automationItemFrameData.frames.values()) {
    frames.set(frame.id, { ...frame, atlasUrl: automationItemAtlasUrl,
      atlasSize: automationItemManifest.atlases[density].size });
  }
  return {
    density,
    logicalIconSize: frameData.logicalIconSize,
    frames
  };
}

async function loadIconAtlas(
  atlas: ResourceIconAtlas,
  density: ResourceIconDensity,
  label: string
): Promise<string> {
  const atlasBytes = await fetchBytes(publicUrl(atlas.path));
  await verifyHash(atlasBytes, atlas.sha256, `${label} ${density}x atlas`);
  const atlasBlob = new Blob([atlasBytes], { type: "image/png" });
  const atlasBitmap = await createImageBitmap(atlasBlob);
  if (atlasBitmap.width !== atlas.size[0] || atlasBitmap.height !== atlas.size[1]) {
    atlasBitmap.close();
    throw new Error(`${label} ${density}x atlas dimensions are invalid`);
  }
  atlasBitmap.close();
  return URL.createObjectURL(atlasBlob);
}

export function parseV5ResourceTopbarRegistry(value: unknown): {
  readonly native: { readonly path: string; readonly sha256: string };
  readonly legacy: { readonly path: string; readonly sha256: string };
  readonly frontierNative: { readonly path: string; readonly sha256: string };
  readonly frontierItems: { readonly path: string; readonly sha256: string };
  readonly steamRawItems: { readonly path: string; readonly sha256: string };
  readonly steamProcessedItems: { readonly path: string; readonly sha256: string };
  readonly electricItems: { readonly path: string; readonly sha256: string };
  readonly automationItems: { readonly path: string; readonly sha256: string };
} {
  if (!isRecord(value) || value.schemaVersion !== 1 ||
      value.registryId !== "v5-current-player-visuals-v1" ||
      value.runtimePublication !== true || value.runtimeIntegration !== false ||
      value.failClosed !== true || value.singleAuthority !== true ||
      !isRecord(value.families) ||
      !isRecord(value.families.fireseedSixNativeResources) ||
      !isRecord(value.families.smallIcons) ||
      !isRecord(value.families.frontierSixNativeResources) ||
      !isRecord(value.families.frontierProcessedMaterials) ||
      !isRecord(value.families.steamRawItems) ||
      !isRecord(value.families.steamProcessedMaterials) ||
      !isRecord(value.families.electricMaterialItems) ||
      !isRecord(value.families.automationMaterialItems)) {
    throw new Error("current player visual registry is invalid");
  }
  const resource = value.families.fireseedSixNativeResources;
  const smallIcons = value.families.smallIcons;
  const frontierNative = value.families.frontierSixNativeResources;
  const frontierItems = value.families.frontierProcessedMaterials;
  const steamItems = value.families.steamRawItems;
  const steamProcessedItems = value.families.steamProcessedMaterials;
  const electricItems = value.families.electricMaterialItems;
  const automationItems = value.families.automationMaterialItems;
  if (resource.manifestPath !== "assets/manifests/v5-fireseed-native-resource-design-v1.json" ||
      resource.manifestSha256 !== "a0a1628705b6defafe4caa882b5c9aad58ca932d573fd956b232e454bef81942" ||
      resource.runtimePublication !== true || resource.ag05Consumable !== true ||
      smallIcons.manifestPath !== "assets/manifests/v5-current-resource-presentation-v1.json" ||
      smallIcons.manifestSha256 !== V5_LEGACY_RESOURCE_ICON_MANIFEST_SHA256 ||
      smallIcons.runtimeApproved !== true ||
      frontierNative.manifestPath !==
        "assets/manifests/v5-frontier-native-resource-design-v1.json" ||
      frontierNative.manifestSha256 !==
        "ac72a5f4cc9463c85921aa4f9ca667ced901be5530efcfd38a0bf192eadaa8bb" ||
      frontierNative.runtimePublication !== true ||
      frontierNative.ag05Consumable !== true ||
      frontierItems.manifestPath !==
        "assets/manifests/v5-frontier-material-items-v1.json" ||
      frontierItems.manifestSha256 !==
        "e1f865fe0911ae7ee26e9d98d2f1f7ecc9f996f4bb38801ebff465ff9485b5b7" ||
      frontierItems.runtimePublication !== true ||
      frontierItems.ag05Consumable !== true ||
      steamItems.manifestPath !==
        V5_STEAM_RAW_ITEM_ICON_MANIFEST_URL.replace(/^\//, "") ||
      steamItems.manifestSha256 !== V5_STEAM_RAW_ITEM_ICON_MANIFEST_SHA256 ||
      steamItems.runtimePublication !== true ||
      steamItems.ag05Consumable !== true ||
      steamProcessedItems.manifestPath !==
        V5_STEAM_PROCESSED_ITEM_ICON_MANIFEST_URL.replace(/^\//, "") ||
      steamProcessedItems.manifestSha256 !==
        V5_STEAM_PROCESSED_ITEM_ICON_MANIFEST_SHA256 ||
      steamProcessedItems.runtimePublication !== true ||
      steamProcessedItems.ag05Consumable !== true ||
      electricItems.manifestPath !==
        V5_ELECTRIC_ITEM_ICON_MANIFEST_URL.replace(/^\//, "") ||
      electricItems.manifestSha256 !== V5_ELECTRIC_ITEM_ICON_MANIFEST_SHA256 ||
      electricItems.runtimePublication !== true ||
      electricItems.ag05Consumable !== true ||
      !sameStringOrder(electricItems.itemIds, CURRENT_ELECTRIC_ITEM_IDS) ||
      !sameStringOrder(electricItems.holdExcludedItemIds, HOLD_ELECTRIC_ITEM_IDS) ||
      electricItems.externalCopperItemAuthority !==
        "assets/manifests/v5-imagegen-asset-library-v1.json" ||
      automationItems.manifestPath !==
        V5_AUTOMATION_ITEM_ICON_MANIFEST_URL.replace(/^\//, "") ||
      automationItems.manifestSha256 !==
        V5_AUTOMATION_ITEM_ICON_MANIFEST_SHA256 ||
      automationItems.runtimePublication !== true ||
      automationItems.ag05Consumable !== true ||
      !sameStringOrder(automationItems.itemIds, [
        "item.gold-ore",
        ...CURRENT_AUTOMATION_ITEM_IDS
      ]) ||
      !sameStringOrder(
        automationItems.holdExcludedItemIds,
        HOLD_AUTOMATION_ITEM_IDS
      ) ||
      automationItems.externalGoldAuthority !==
        "assets/manifests/v5-imagegen-asset-library-v1.json") {
    throw new Error("current resource registry is invalid");
  }
  return {
    native: { path: resource.manifestPath, sha256: resource.manifestSha256 },
    legacy: { path: smallIcons.manifestPath, sha256: smallIcons.manifestSha256 },
    frontierNative: {
      path: frontierNative.manifestPath,
      sha256: frontierNative.manifestSha256
    },
    frontierItems: {
      path: frontierItems.manifestPath,
      sha256: frontierItems.manifestSha256
    },
    steamRawItems: {
      path: steamItems.manifestPath,
      sha256: steamItems.manifestSha256
    },
    steamProcessedItems: {
      path: steamProcessedItems.manifestPath,
      sha256: steamProcessedItems.manifestSha256
    },
    electricItems: {
      path: electricItems.manifestPath,
      sha256: electricItems.manifestSha256
    },
    automationItems: {
      path: automationItems.manifestPath,
      sha256: automationItems.manifestSha256
    }
  };
}

function parseManifest(value: unknown): ResourceIconManifest {
  if (!isRecord(value) ||
      value.schemaVersion !== 1 ||
      value.manifestId !== "v5-fireseed-native-resource-design-v1" ||
      value.familyId !== "v5-fireseed-native-resource-design-v1" ||
      value.runtimePublication !== true || value.ag05Consumable !== true ||
      !isRecord(value.frameData)) {
    throw new Error("resource topbar manifest identity is invalid");
  }
  const frameData = value.frameData["compact-icons"];
  if (!isRecord(frameData) ||
      frameData.sha256 !== V5_RESOURCE_TOPBAR_FRAME_DATA_SHA256 ||
      typeof frameData.path !== "string" ||
      !approvedGeneratedPath(frameData.path, "v5-fireseed-native-resource-design-v1")) {
    throw new Error("resource topbar runtime icon contract is invalid");
  }
  return {
    atlasId: "atlas.sprite.v5-fireseed-native-resource-design-v1",
    expectedIds: FIRESEED_RESOURCE_ICON_IDS,
    frameDataPath: frameData.path,
    frameDataSha256: frameData.sha256,
    atlases: {
      1: { path: "", sha256: "", size: [0, 0] },
      2: { path: "", sha256: "", size: [0, 0] }
    }
  };
}

function parseFrontierIconManifest(
  value: unknown,
  manifestId: string,
  status: string,
  expectedIds: readonly string[]
): ResourceIconManifest {
  if (!isRecord(value) || value.schemaVersion !== 1 ||
      value.manifestId !== manifestId || value.status !== status ||
      value.productionCutout !== true || value.ag05Consumable !== true ||
      value.runtimePublication !== true || value.failClosed !== true ||
      !isRecord(value.frameData) || !isRecord(value.frameData["compact-icons"])) {
    throw new Error(`${manifestId} compact-icon manifest is invalid`);
  }
  const frameData = value.frameData["compact-icons"];
  if (typeof frameData.path !== "string" || !isSha256(frameData.sha256) ||
      !approvedGeneratedPath(frameData.path, manifestId)) {
    throw new Error(`${manifestId} compact-icon frame-data reference is invalid`);
  }
  return {
    atlasId: `atlas.sprite.${manifestId}`,
    expectedIds,
    frameDataPath: frameData.path,
    frameDataSha256: frameData.sha256,
    atlases: {
      1: { path: "", sha256: "", size: [0, 0] },
      2: { path: "", sha256: "", size: [0, 0] }
    }
  };
}

function parseSteamIconManifest(value: unknown): ResourceIconManifest {
  if (!isRecord(value) || value.schemaVersion !== 1 ||
      value.manifestId !== "v5-steam-raw-item-identities-v1" ||
      value.status !== "production-ready-steam-raw-items-current-runtime-publication" ||
      value.productionCutout !== true || value.ag05Consumable !== true ||
      value.runtimePublication !== true || value.failClosed !== true ||
      value.recordCount !== STEAM_RAW_RESOURCE_ICON_IDS.length ||
      !Array.isArray(value.records) ||
      value.records.length !== STEAM_RAW_RESOURCE_ICON_IDS.length ||
      !isRecord(value.consumerFrameData) ||
      !isRecord(value.consumerFrameData["compact-icons"])) {
    throw new Error("Steam raw item compact-icon manifest is invalid");
  }
  value.records.forEach((record, index) => {
    if (!isRecord(record) ||
        record.iconAssetId !== STEAM_RAW_RESOURCE_ICON_IDS[index] ||
        record.productStatus !== "CURRENT-EXECUTABLE" ||
        record.runtimePublication !== true) {
      throw new Error(`Steam raw item compact-icon record ${index} is invalid`);
    }
  });
  const frameData = value.consumerFrameData["compact-icons"];
  if (typeof frameData.path !== "string" ||
      frameData.sha256 !== V5_STEAM_RAW_ITEM_ICON_FRAME_DATA_SHA256 ||
      !approvedGeneratedPath(frameData.path, "v5-steam-raw-item-identities-v1")) {
    throw new Error("Steam raw item compact-icon frame-data reference is invalid");
  }
  return {
    atlasId: "atlas.sprite.v5-steam-raw-item-identities-v1",
    expectedIds: STEAM_RAW_RESOURCE_ICON_IDS,
    frameDataPath: frameData.path,
    frameDataSha256: frameData.sha256,
    atlases: {
      1: { path: "", sha256: "", size: [0, 0] },
      2: { path: "", sha256: "", size: [0, 0] }
    }
  };
}

function parseSteamProcessedIconManifest(value: unknown): ResourceIconManifest {
  const holdIds = [
    "item.steam.emergency-steam-pack",
    "item.steam.guild-foundry-seal",
    "item.steam.safety-manifold",
    "item.steam.smoke-filter",
    "item.steam.steam-era-codex",
    "item.steam.town-heat-certificate"
  ];
  if (!isRecord(value) || value.schemaVersion !== 1 ||
      value.manifestId !== "v5-steam-material-items-v1" ||
      value.status !== "production-ready-steam-materials-current-runtime-publication" ||
      value.productionCutout !== true || value.ag05Consumable !== true ||
      value.runtimePublication !== true || value.failClosed !== true ||
      value.recordCount !== STEAM_PROCESSED_RESOURCE_ICON_IDS.length ||
      value.currentExecutableCount !== STEAM_PROCESSED_RESOURCE_ICON_IDS.length ||
      !sameStringOrder(value.holdExcludedItemIds, holdIds) ||
      !Array.isArray(value.records) ||
      value.records.length !== STEAM_PROCESSED_RESOURCE_ICON_IDS.length ||
      !isRecord(value.frameData) ||
      !isRecord(value.frameData["compact-icons"])) {
    throw new Error("Steam processed item compact-icon manifest is invalid");
  }
  value.records.forEach((record, index) => {
    if (!isRecord(record) ||
        record.iconAssetId !== STEAM_PROCESSED_RESOURCE_ICON_IDS[index] ||
        record.productStatus !== "CURRENT-EXECUTABLE" ||
        record.runtimePublicationEligible !== true ||
        record.runtimePublication !== true || record.ag05Consumable !== true) {
      throw new Error(`Steam processed item compact-icon record ${index} is invalid`);
    }
  });
  const frameData = value.frameData["compact-icons"];
  if (typeof frameData.path !== "string" ||
      frameData.sha256 !== V5_STEAM_PROCESSED_ITEM_ICON_FRAME_DATA_SHA256 ||
      !approvedGeneratedPath(frameData.path, "v5-steam-material-items-v1")) {
    throw new Error("Steam processed item compact-icon frame-data reference is invalid");
  }
  return {
    atlasId: "atlas.sprite.v5-steam-material-items-v1",
    expectedIds: STEAM_PROCESSED_RESOURCE_ICON_IDS,
    frameDataPath: frameData.path,
    frameDataSha256: frameData.sha256,
    atlases: {
      1: { path: "", sha256: "", size: [0, 0] },
      2: { path: "", sha256: "", size: [0, 0] }
    }
  };
}

function parseElectricIconManifest(value: unknown): ResourceIconManifest {
  const externalCopper = isRecord(value) && isRecord(value.externalCopperAuthority)
    ? value.externalCopperAuthority
    : null;
  if (!isRecord(value) || value.schemaVersion !== 1 ||
      value.manifestId !== "v5-electric-material-items-v1" ||
      value.status !== "production-ready-electric-materials-current-runtime-publication" ||
      value.productionCutout !== true || value.ag05Consumable !== true ||
      value.runtimePublication !== true || value.failClosed !== true ||
      value.noGenericFallback !== true ||
      value.recordCount !== ELECTRIC_RESOURCE_ICON_IDS.length ||
      value.currentExecutableCount !== ELECTRIC_RESOURCE_ICON_IDS.length + 1 ||
      !sameStringOrder(value.holdExcludedItemIds, HOLD_ELECTRIC_ITEM_IDS) ||
      !Array.isArray(value.records) ||
      value.records.length !== ELECTRIC_RESOURCE_ICON_IDS.length ||
      !isRecord(value.frameData) ||
      !isRecord(value.frameData["compact-icons"]) || externalCopper === null ||
      externalCopper.itemId !== "item.copper-ore" ||
      externalCopper.iconAssetId !== "asset.item.copper-ore.icon" ||
      externalCopper.manifest !== "assets/manifests/v5-imagegen-asset-library-v1.json") {
    throw new Error("Electric item compact-icon manifest is invalid");
  }
  value.records.forEach((record, index) => {
    if (!isRecord(record) || record.itemId !== CURRENT_ELECTRIC_ITEM_IDS[index] ||
        record.iconAssetId !== ELECTRIC_RESOURCE_ICON_IDS[index] ||
        record.productStatus !== "CURRENT-EXECUTABLE" ||
        record.runtimePublicationEligible !== true ||
        record.runtimePublication !== true || record.ag05Consumable !== true) {
      throw new Error(`Electric item compact-icon record ${index} is invalid`);
    }
  });
  const frameData = value.frameData["compact-icons"];
  if (typeof frameData.path !== "string" ||
      frameData.sha256 !== V5_ELECTRIC_ITEM_ICON_FRAME_DATA_SHA256 ||
      !approvedGeneratedPath(frameData.path, "v5-electric-material-items-v1")) {
    throw new Error("Electric item compact-icon frame-data reference is invalid");
  }
  return {
    atlasId: "atlas.sprite.v5-electric-material-items-v1",
    expectedIds: ELECTRIC_RESOURCE_ICON_IDS,
    frameDataPath: frameData.path,
    frameDataSha256: frameData.sha256,
    atlases: {
      1: { path: "", sha256: "", size: [0, 0] },
      2: { path: "", sha256: "", size: [0, 0] }
    }
  };
}

export function parseAutomationIconManifest(value: unknown): ResourceIconManifest {
  const externalGold = isRecord(value) && isRecord(value.externalGoldAuthority)
    ? value.externalGoldAuthority
    : null;
  if (!isRecord(value) || value.schemaVersion !== 1 ||
      value.manifestId !== "v5-automation-material-items-v1" ||
      value.status !== "production-ready-automation-current-runtime-publication" ||
      value.productionCutout !== true || value.ag05Consumable !== true ||
      value.runtimePublication !== true || value.failClosed !== true ||
      value.noAlias !== true || value.noGenericFallback !== true ||
      value.holdPublished !== false ||
      value.currentCoverageCount !== CURRENT_AUTOMATION_ITEM_IDS.length + 1 ||
      value.newAtlasRecordCount !== CURRENT_AUTOMATION_ITEM_IDS.length ||
      !sameStringOrder(value.holdExcludedItemIds, HOLD_AUTOMATION_ITEM_IDS) ||
      !Array.isArray(value.records) ||
      value.records.length !== CURRENT_AUTOMATION_ITEM_IDS.length ||
      !isRecord(value.frameData) ||
      !isRecord(value.frameData["compact-icons"]) || externalGold === null ||
      externalGold.manifest !== "assets/manifests/v5-imagegen-asset-library-v1.json") {
    throw new Error("Automation item compact-icon manifest is invalid");
  }
  const expectedIds = value.records.map((record, index) => {
    if (!isRecord(record) || record.itemId !== CURRENT_AUTOMATION_ITEM_IDS[index] ||
        typeof record.iconAssetId !== "string" ||
        record.productStatus !== "CURRENT-EXECUTABLE" ||
        record.runtimePublicationAllowed !== true) {
      throw new Error(`Automation item compact-icon record ${index} is invalid`);
    }
    return record.iconAssetId;
  });
  const frameData = value.frameData["compact-icons"];
  if (typeof frameData.path !== "string" ||
      frameData.sha256 !== V5_AUTOMATION_ITEM_ICON_FRAME_DATA_SHA256 ||
      !approvedGeneratedPath(frameData.path, "v5-automation-material-items-v1")) {
    throw new Error(
      "Automation item compact-icon frame-data reference is invalid"
    );
  }
  return {
    atlasId: "atlas.sprite.v5-automation-material-items-v1",
    expectedIds,
    frameDataPath: frameData.path,
    frameDataSha256: frameData.sha256,
    atlases: {
      1: { path: "", sha256: "", size: [0, 0] },
      2: { path: "", sha256: "", size: [0, 0] }
    }
  };
}

function parseAtlas(
  value: unknown,
  density: ResourceIconDensity,
  manifestId: string
): ResourceIconAtlas {
  if (!isRecord(value) ||
      typeof value.path !== "string" ||
      !approvedGeneratedPath(value.path, manifestId) ||
      !isSha256(value.sha256) ||
      !isSize(value.size)) {
    throw new Error(`resource topbar ${density}x atlas metadata is invalid`);
  }
  return {
    path: value.path,
    sha256: value.sha256.toLowerCase(),
    size: [value.size[0], value.size[1]]
  };
}

function parseLegacyManifest(value: unknown): ResourceIconManifest {
  if (!isRecord(value) || value.schemaVersion !== 1 ||
      value.manifestId !== "v5-current-resource-presentation-v1" ||
      !isRecord(value.smallIcons) || !isRecord(value.smallIcons.atlas) ||
      !isRecord(value.smallIcons.frameData) ||
      value.smallIcons.frameData.sha256 !== V5_LEGACY_RESOURCE_ICON_FRAME_DATA_SHA256 ||
      typeof value.smallIcons.frameData.path !== "string") {
    throw new Error("foundational resource icon manifest is invalid");
  }
  const oneX = value.smallIcons.atlas["1x"];
  const twoX = value.smallIcons.atlas["2x"];
  if (!isRecord(oneX) || !isRecord(twoX)) {
    throw new Error("foundational resource icon density pair is missing");
  }
  return {
    atlasId: "atlas.sprite.v5-current-resource-presentation-v1.small-icons",
    expectedIds: LEGACY_RESOURCE_ICON_IDS,
    frameDataPath: value.smallIcons.frameData.path,
    frameDataSha256: value.smallIcons.frameData.sha256,
    atlases: {
      1: parseLegacyAtlas(oneX, 1),
      2: parseLegacyAtlas(twoX, 2)
    }
  };
}

function parseLegacyAtlas(value: unknown, density: ResourceIconDensity): ResourceIconAtlas {
  if (!isRecord(value) || typeof value.path !== "string" ||
      !value.path.startsWith(
        "assets/generated/atlases/atlas.sprite.v5-current-resource-presentation-v1/small-icons/"
      ) || value.path.includes("..") || !isSha256(value.sha256) || !isSize(value.size)) {
    throw new Error(`foundational resource icon ${density}x atlas is invalid`);
  }
  const expected = density === 1 ? [240, 40] : [480, 80];
  if (value.size[0] !== expected[0] || value.size[1] !== expected[1]) {
    throw new Error(`foundational resource icon ${density}x atlas size is invalid`);
  }
  return { path: value.path, sha256: value.sha256.toLowerCase(),
    size: [value.size[0], value.size[1]] };
}

function parseFrameData(
  value: unknown,
  manifest: ResourceIconManifest
): {
  readonly logicalIconSize: readonly [number, number];
  readonly frames: ReadonlyMap<string, ResourceIconFrame>;
} {
  if (!isRecord(value) ||
      value.schemaVersion !== 1 ||
      value.atlasId !== manifest.atlasId ||
      value.role !== "compact-icons" ||
      !isRecord(value.densities)) {
    throw new Error("resource topbar frame-data identity is invalid");
  }
  const densityRecords = value.densities;
  const oneXRecord = densityRecords["1x"];
  const twoXRecord = densityRecords["2x"];
  if (!isRecord(oneXRecord) || !isRecord(twoXRecord) ||
      !isRecord(oneXRecord.atlas) || !isRecord(twoXRecord.atlas) ||
      !isSize(oneXRecord.logicalFrameSize) ||
      oneXRecord.logicalFrameSize[0] !== 48 || oneXRecord.logicalFrameSize[1] !== 48 ||
      !Array.isArray(oneXRecord.frames) || !Array.isArray(twoXRecord.frames) ||
      oneXRecord.frames.length !== manifest.expectedIds.length ||
      twoXRecord.frames.length !== manifest.expectedIds.length) {
    throw new Error("resource topbar density records are invalid");
  }
  (manifest.atlases as Record<number, ResourceIconAtlas>)[1] = parseAtlas(
    oneXRecord.atlas,
    1,
    manifest.atlasId.replace(/^atlas\.sprite\./, "")
  );
  (manifest.atlases as Record<number, ResourceIconAtlas>)[2] = parseAtlas(
    twoXRecord.atlas,
    2,
    manifest.atlasId.replace(/^atlas\.sprite\./, "")
  );
  const frames = new Map<string, ResourceIconFrame>();
  oneXRecord.frames.forEach((entry, index) => {
    const twoXEntry = twoXRecord.frames[index];
    if (!isRecord(entry) || !isRecord(twoXEntry) ||
        entry.stableFrameId !== manifest.expectedIds[index] ||
        twoXEntry.stableFrameId !== manifest.expectedIds[index]) {
      throw new Error(`resource topbar frame ${index} is invalid`);
    }
    const oneX = parseV5ResourceTopbarDensityFrame(
      { densityScale: entry.densityScale, physicalSize: [entry.rect?.[2], entry.rect?.[3]], logicalSize: [48, 48], atlasRect: rectRecord(entry.rect) },
      1,
      manifest.atlases[1].size
    );
    const twoX = parseV5ResourceTopbarDensityFrame(
      { densityScale: twoXEntry.densityScale, physicalSize: [twoXEntry.rect?.[2], twoXEntry.rect?.[3]], logicalSize: [48, 48], atlasRect: rectRecord(twoXEntry.rect) },
      2,
      manifest.atlases[2].size
    );
    frames.set(entry.stableFrameId, {
      id: entry.stableFrameId,
      atlasUrl: "",
      atlasSize: [0, 0],
      rectByDensity: { 1: oneX, 2: twoX }
    });
  });
  if (frames.size !== manifest.expectedIds.length) {
    throw new Error("resource topbar stable icon IDs are incomplete");
  }
  return {
    logicalIconSize: [48, 48],
    frames
  };
}

export function parseAutomationFrameData(
  value: unknown,
  manifest: ResourceIconManifest
): {
  readonly logicalIconSize: readonly [number, number];
  readonly frames: ReadonlyMap<string, ResourceIconFrame>;
} {
  if (!isRecord(value) || value.schemaVersion !== 1 ||
      value.atlasId !== manifest.atlasId || value.role !== "compact-icons" ||
      !isRecord(value.densities)) {
    throw new Error("Automation resource topbar frame-data identity is invalid");
  }
  const oneXRecord = value.densities["1x"];
  const twoXRecord = value.densities["2x"];
  if (!isRecord(oneXRecord) || !isRecord(twoXRecord) ||
      oneXRecord.densityScale !== 1 || twoXRecord.densityScale !== 2 ||
      oneXRecord.padding !== 4 || twoXRecord.padding !== 8 ||
      !sameNumberPair(oneXRecord.cellSize, [56, 56]) ||
      !sameNumberPair(twoXRecord.cellSize, [112, 112]) ||
      !isRecord(oneXRecord.atlas) || !isRecord(twoXRecord.atlas) ||
      !Array.isArray(oneXRecord.frames) || !Array.isArray(twoXRecord.frames) ||
      oneXRecord.frames.length !== manifest.expectedIds.length ||
      twoXRecord.frames.length !== manifest.expectedIds.length) {
    throw new Error("Automation resource topbar density records are invalid");
  }
  (manifest.atlases as Record<number, ResourceIconAtlas>)[1] = parseAtlas(
    oneXRecord.atlas,
    1,
    manifest.atlasId.replace(/^atlas\.sprite\./, "")
  );
  (manifest.atlases as Record<number, ResourceIconAtlas>)[2] = parseAtlas(
    twoXRecord.atlas,
    2,
    manifest.atlasId.replace(/^atlas\.sprite\./, "")
  );
  const frames = new Map<string, ResourceIconFrame>();
  oneXRecord.frames.forEach((entry, index) => {
    const twoXEntry = twoXRecord.frames[index];
    if (!isRecord(entry) || !isRecord(twoXEntry) ||
        entry.stableFrameId !== manifest.expectedIds[index] ||
        twoXEntry.stableFrameId !== manifest.expectedIds[index] ||
        !sameNumberPair(entry.logicalSize, [48, 48]) ||
        !sameNumberPair(twoXEntry.logicalSize, [48, 48]) ||
        !sameNumberPair(entry.anchor, [0.5, 0.5]) ||
        !sameNumberPair(twoXEntry.anchor, [0.5, 0.5])) {
      throw new Error(`Automation resource topbar frame ${index} is invalid`);
    }
    const oneX = parseV5ResourceTopbarDensityFrame(
      {
        densityScale: entry.densityScale,
        physicalSize: [entry.rect?.[2], entry.rect?.[3]],
        logicalSize: entry.logicalSize,
        atlasRect: rectRecord(entry.rect)
      },
      1,
      manifest.atlases[1].size
    );
    const twoX = parseV5ResourceTopbarDensityFrame(
      {
        densityScale: twoXEntry.densityScale,
        physicalSize: [twoXEntry.rect?.[2], twoXEntry.rect?.[3]],
        logicalSize: twoXEntry.logicalSize,
        atlasRect: rectRecord(twoXEntry.rect)
      },
      2,
      manifest.atlases[2].size
    );
    frames.set(entry.stableFrameId, {
      id: entry.stableFrameId,
      atlasUrl: "",
      atlasSize: [0, 0],
      rectByDensity: { 1: oneX, 2: twoX }
    });
  });
  if (frames.size !== manifest.expectedIds.length) {
    throw new Error("Automation resource topbar stable icon IDs are incomplete");
  }
  return { logicalIconSize: [48, 48], frames };
}

function parseLegacyFrameData(
  value: unknown,
  manifest: ResourceIconManifest
): {
  readonly logicalIconSize: readonly [number, number];
  readonly frames: ReadonlyMap<string, ResourceIconFrame>;
} {
  if (!isRecord(value) || value.schemaVersion !== 1 ||
      value.atlasId !== "atlas.sprite.v5-current-resource-presentation-v1.small-icons" ||
      !Array.isArray(value.frames) || value.frames.length !== LEGACY_RESOURCE_ICON_IDS.length) {
    throw new Error("foundational resource icon frame data is invalid");
  }
  const frames = new Map<string, ResourceIconFrame>();
  value.frames.forEach((entry, index) => {
    if (!isRecord(entry) || entry.stableAssetId !== LEGACY_RESOURCE_ICON_IDS[index] ||
        !isRecord(entry.outputs) || !isRecord(entry.outputs["1x"]) ||
        !isRecord(entry.outputs["2x"])) {
      throw new Error(`foundational resource icon frame ${index} is invalid`);
    }
    const oneX = parseV5ResourceTopbarDensityFrame(entry.outputs["1x"], 1,
      manifest.atlases[1].size, 32);
    const twoX = parseV5ResourceTopbarDensityFrame(entry.outputs["2x"], 2,
      manifest.atlases[2].size, 32);
    frames.set(entry.stableAssetId, { id: entry.stableAssetId, atlasUrl: "",
      atlasSize: [0, 0], rectByDensity: { 1: oneX, 2: twoX } });
  });
  return { logicalIconSize: [32, 32], frames };
}

export function parseV5ResourceTopbarDensityFrame(
  value: unknown,
  density: ResourceIconDensity,
  atlasSize: readonly [number, number],
  logicalSize = 48
): readonly [number, number, number, number] {
  const atlasRect = tupleRect(value) ?? objectRect(value);
  if (!isRecord(value) ||
      value.densityScale !== density ||
      !isSize(value.physicalSize) ||
      !isSize(value.logicalSize) ||
      value.logicalSize[0] !== logicalSize || value.logicalSize[1] !== logicalSize ||
      value.physicalSize[0] !== value.logicalSize[0] * density ||
      value.physicalSize[1] !== value.logicalSize[1] * density ||
      !atlasRect ||
      atlasRect[2] !== value.physicalSize[0] ||
      atlasRect[3] !== value.physicalSize[1]) {
    throw new Error(`resource topbar ${density}x frame metadata is invalid`);
  }
  const rect = atlasRect;
  if (rect[0] + rect[2] > atlasSize[0] || rect[1] + rect[3] > atlasSize[1]) {
    throw new Error(`resource topbar ${density}x frame escapes atlas`);
  }
  return rect;
}

function tupleRect(value: unknown): readonly [number, number, number, number] | null {
  if (!isRecord(value) || !Array.isArray(value.atlasRect) ||
      value.atlasRect.length !== 4 ||
      !value.atlasRect.every((entry, index) =>
        Number.isInteger(entry) && entry >= (index < 2 ? 0 : 1))) {
    return null;
  }
  return value.atlasRect as [number, number, number, number];
}

function objectRect(value: unknown): readonly [number, number, number, number] | null {
  if (!isRecord(value) || !isRect(value.atlasRect)) return null;
  return [value.atlasRect.x, value.atlasRect.y, value.atlasRect.w, value.atlasRect.h];
}

async function fetchBytes(url: string): Promise<Uint8Array<ArrayBuffer>> {
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) throw new Error(`resource topbar request returned ${response.status}`);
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

function approvedGeneratedPath(path: string, manifestId: string): boolean {
  return path.startsWith(
    `assets/generated/atlases/atlas.sprite.${manifestId}/compact-icons/`
  ) && !path.includes("..");
}

function requiredFrameDataHash(manifest: ResourceIconManifest): string {
  if (!manifest.frameDataSha256) {
    throw new Error(`${manifest.atlasId} compact-icon frame-data hash is missing`);
  }
  return manifest.frameDataSha256;
}

function publicUrl(path: string): string {
  return `/${path.replace(/^\/+/, "")}`;
}

function sameStringOrder(value: unknown, expected: readonly string[]): boolean {
  return Array.isArray(value) && value.length === expected.length &&
    value.every((entry, index) => entry === expected[index]);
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

function sameNumberPair(
  value: unknown,
  expected: readonly [number, number]
): value is readonly [number, number] {
  return Array.isArray(value) && value.length === 2 &&
    value[0] === expected[0] && value[1] === expected[1];
}

function isRect(value: unknown): value is {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
} {
  return isRecord(value) && [value.x, value.y, value.w, value.h]
    .every((entry, index) => Number.isInteger(entry) && entry >= (index < 2 ? 0 : 1));
}

function rectRecord(value: unknown): unknown {
  return Array.isArray(value) && value.length === 4
    ? { x: value[0], y: value[1], w: value[2], h: value[3] }
    : value;
}
