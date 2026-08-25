import { createHash } from "node:crypto";
import { readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import type { Plugin } from "vite";

export const V5_RUNTIME_PUBLICATION_MANIFEST_URL =
  "/assets/manifests/v5-imagegen-asset-library-v1.json";
export const V5_RUNTIME_PUBLICATION_MANIFEST_PATH =
  "assets/manifests/v5-imagegen-asset-library-v1.json";
export const V5_RUNTIME_PUBLICATION_ATLAS_ROOT =
  "assets/generated/atlases/atlas.sprite.v5-imagegen-asset-library-v1";
export const V5_CONVEYOR_RUNTIME_PUBLICATION_MANIFEST_URL =
  "/assets/manifests/v5-fireseed-conveyor-svg-v1.json";
export const V5_CONVEYOR_RUNTIME_PUBLICATION_MANIFEST_PATH =
  "assets/manifests/v5-fireseed-conveyor-svg-v1.json";
export const V5_CONVEYOR_RUNTIME_PUBLICATION_ATLAS_ROOT =
  "assets/generated/sprites/v5-fireseed-conveyor-svg-v1";
export const V5_CONVEYOR_RUNTIME_PUBLICATION_MANIFEST_SHA256 =
  "c6c696f1f0f0a3b0d513e90d24af57ccb1d8ef8ecebab60bdfa2c5d5be634e8e";
export const V5_PALISADE_FENCE_RUNTIME_PUBLICATION_MANIFEST_URL =
  "/assets/manifests/v5-fireseed-palisade-fence-svg-v1.json";
export const V5_PALISADE_FENCE_RUNTIME_PUBLICATION_MANIFEST_PATH =
  "assets/manifests/v5-fireseed-palisade-fence-svg-v1.json";
export const V5_PALISADE_FENCE_RUNTIME_PUBLICATION_ASSET_ROOT =
  "assets/generated/sprites/v5-fireseed-palisade-fence-svg-v1";
export const V5_PALISADE_FENCE_RUNTIME_PUBLICATION_MANIFEST_SHA256 =
  "6dd569f62ca1dec96efa942ae2843e5baaf7ba539f54e10a274eddd7ae8f35ab";
export const V5_UI_SHELL_PUBLICATION_MANIFEST_URL =
  "/assets/manifests/fullscreen-ui-shell-v1.json";
export const V5_UI_SHELL_PUBLICATION_MANIFEST_PATH =
  "assets/manifests/fullscreen-ui-shell-v1.json";
export const V5_UI_SHELL_PUBLICATION_ATLAS_ROOT =
  "assets/generated/atlases/fullscreen-ui-shell-v1";
export const V5_CHRONICLE_HUD_PUBLICATION_MANIFEST_URL =
  "/assets/manifests/v5-civilization-chronicle-hud-v1.json";
export const V5_CHRONICLE_HUD_PUBLICATION_MANIFEST_PATH =
  "assets/manifests/v5-civilization-chronicle-hud-v1.json";
export const V5_CHRONICLE_HUD_PUBLICATION_ATLAS_ROOT =
  "assets/generated/atlases/atlas.ui.v5-civilization-chronicle-hud-v1";
export const V5_CHRONICLE_HUD_PUBLICATION_MANIFEST_SHA256 =
  "bef1444c4122e644070b923cf84ce322576377ddc70bd39d12b2ea6ea7dc1d29";
export const V5_CHRONICLE_HUD_PUBLICATION_FRAME_DATA_SHA256 =
  "955b797d6b9191a41abb9dd1185b2de363e319f1ba210a81ff756d989feb0fcc";
export const V5_RESOURCE_TOPBAR_PUBLICATION_MANIFEST_URL =
  "/assets/manifests/v5-fireseed-resource-topbar-v1.json";
export const V5_RESOURCE_TOPBAR_PUBLICATION_MANIFEST_PATH =
  "assets/manifests/v5-fireseed-resource-topbar-v1.json";
export const V5_RESOURCE_TOPBAR_PUBLICATION_ATLAS_ROOT =
  "assets/generated/atlases/atlas.sprite.v5-fireseed-resource-topbar-v1/runtime-icons";
export const V5_RESOURCE_TOPBAR_PUBLICATION_MANIFEST_SHA256 =
  "6dfffabe5f2e5493696b110f81f47f40665c685e8c1b3b667566dd9c46129351";
export const V5_RESOURCE_TOPBAR_PUBLICATION_FRAME_DATA_SHA256 =
  "b7d94ef32e3aa3bd0c47a5dab88a0934439b6e498e2b30fecab8f99604e3f8dc";
export const V5_HEADQUARTERS_INPUT_GATE_PUBLICATION_MANIFEST_URL =
  "/assets/manifests/v5-hq-material-input-gate-v1.json";
export const V5_HEADQUARTERS_INPUT_GATE_PUBLICATION_MANIFEST_PATH =
  "assets/manifests/v5-hq-material-input-gate-v1.json";
export const V5_HEADQUARTERS_INPUT_GATE_PUBLICATION_ATLAS_ROOT =
  "assets/generated/atlases/atlas.sprite.v5-hq-material-input-gate-v1";
export const V5_HEADQUARTERS_INPUT_GATE_PUBLICATION_MANIFEST_SHA256 =
  "60f5f957e9f4875673a09ab3a3cbca036fe3a31bdc216a0fdfe2f9e0426bb3b6";
export const V5_HEADQUARTERS_INPUT_GATE_PUBLICATION_FRAME_DATA_SHA256 =
  "ec622930ec6902729ffe3b1e8e1f7957b0e23fa8e7f09f15245b3075d79c3d93";
export const V5_FIRESEED_LIGHTING_EFFECTS_PUBLICATION_MANIFEST_URL =
  "/assets/manifests/v5-fireseed-lighting-effects-v1.json";
export const V5_FIRESEED_LIGHTING_EFFECTS_PUBLICATION_MANIFEST_PATH =
  "assets/manifests/v5-fireseed-lighting-effects-v1.json";
export const V5_FIRESEED_LIGHTING_EFFECTS_PUBLICATION_ATLAS_ROOT =
  "assets/generated/atlases/atlas.sprite.v5-fireseed-lighting-effects-v1";
export const V5_FIRESEED_LIGHTING_EFFECTS_PUBLICATION_MANIFEST_SHA256 =
  "0d4c7ee6acc5f4dc533a9ab44648f556cbaab2af04c73b83e3eb863a99b78047";
export const V5_FIRESEED_LIGHTING_EFFECTS_PUBLICATION_FRAME_DATA_SHA256 =
  "96bfd703b2d4565b57d8ee09c807031c6002c21428151e42f86debda6d8fe230";
export const V5_ASSET_MODULE_PUBLICATION_MANIFEST_URL =
  "/assets/manifests/v5-civilization-chronicle-asset-module-v1.json";
export const V5_ASSET_MODULE_PUBLICATION_MANIFEST_PATH =
  "assets/manifests/v5-civilization-chronicle-asset-module-v1.json";
export const V5_ASSET_MODULE_PUBLICATION_ATLAS_ROOT =
  "assets/generated/atlases/atlas.ui.v5-civilization-chronicle-asset-module-v1";
export const V5_ASSET_MODULE_PUBLICATION_MANIFEST_SHA256 =
  "8c4997a752babd14062f81907aa3abaffafd00746dbad58e7c5ebcbd83fadd0d";
export const V5_ASSET_MODULE_PUBLICATION_FRAME_DATA_SHA256 =
  "cca9aed40d5e99ebb5e3e81f8f070a89e2252b252fc13e3b884fb4f23a856a29";
export const V5_TECHNOLOGY_TREE_PUBLICATION_MANIFEST_URL =
  "/assets/manifests/v5-civilization-chronicle-tech-tree-v1.json";
export const V5_TECHNOLOGY_TREE_PUBLICATION_MANIFEST_PATH =
  "assets/manifests/v5-civilization-chronicle-tech-tree-v1.json";
export const V5_TECHNOLOGY_TREE_PUBLICATION_ATLAS_ROOT =
  "assets/generated/atlases/atlas.ui.v5-civilization-chronicle-tech-tree-v1";
export const V5_TECHNOLOGY_TREE_PUBLICATION_MANIFEST_SHA256 =
  "16f341df6680be12e3f935306347db0ecd35b865572b91bec64c3afb3451db08";
export const V5_TECHNOLOGY_TREE_PUBLICATION_FRAME_DATA_SHA256 =
  "efa38e3afd5e937ab7d3e60dd3c040fafd2768bafe9eef21e65f0dd201f61fec";
export const V5_ACHIEVEMENT_COMPLETION_PUBLICATION_MANIFEST_URL =
  "/assets/manifests/v5-achievement-completion-toast-v1.json";
export const V5_ACHIEVEMENT_COMPLETION_PUBLICATION_MANIFEST_PATH =
  "assets/manifests/v5-achievement-completion-toast-v1.json";
export const V5_ACHIEVEMENT_COMPLETION_PUBLICATION_ATLAS_ROOT =
  "assets/generated/atlases/atlas.ui.v5-achievement-completion-toast-v1";
export const V5_ACHIEVEMENT_COMPLETION_PUBLICATION_HANDOFF_URL =
  "/assets/generated/atlases/atlas.ui.v5-achievement-completion-toast-v1/ag05-runtime-handoff.json";
export const V5_ACHIEVEMENT_COMPLETION_PUBLICATION_HANDOFF_PATH =
  "assets/generated/atlases/atlas.ui.v5-achievement-completion-toast-v1/ag05-runtime-handoff.json";
export const V5_ACHIEVEMENT_COMPLETION_PUBLICATION_MANIFEST_SHA256 =
  "0f71612952ae78aadfc037a387e6c90a6a02fcd991996ee63eb56364f5227449";
export const V5_ACHIEVEMENT_COMPLETION_PUBLICATION_HANDOFF_SHA256 =
  "b2f2eca37940f298a3d03fdd5b0c2aa8f7287a22a5f775a81712a9d6dc90c900";
export const V5_ACHIEVEMENT_COMPLETION_PUBLICATION_FRAME_DATA_SHA256 =
  "0b0b2ce32f243339aeefe5508e172201addd7703d5830be5e2feba7a1374a209";
export const V5_SAVE_LOAD_PUBLICATION_MANIFEST_URL =
  "/assets/manifests/v5-save-load-ui-v1.json";
export const V5_SAVE_LOAD_PUBLICATION_MANIFEST_PATH =
  "assets/manifests/v5-save-load-ui-v1.json";
export const V5_SAVE_LOAD_PUBLICATION_ATLAS_ROOT =
  "assets/generated/atlases/atlas.ui.v5-save-load-ui-v1";
export const V5_SAVE_LOAD_PUBLICATION_MANIFEST_SHA256 =
  "695134a4a216be05bc7ebc604289444f1e14174a4b365b5e8829fbf6de795098";
export const V5_SAVE_LOAD_PUBLICATION_FRAME_DATA_SHA256 =
  "bd51de3a54908a44c0422259a37765e165ac1bc0fb82774b87585436e51de1ea";
export const V5_CURRENT_PLAYER_VISUALS_PUBLICATION_REGISTRY_URL =
  "/assets/manifests/v5-current-player-visuals-v1.json";
export const V5_CURRENT_PLAYER_VISUALS_PUBLICATION_REGISTRY_PATH =
  "assets/manifests/v5-current-player-visuals-v1.json";
export const V5_CURRENT_PLAYER_VISUALS_PUBLICATION_REGISTRY_SHA256 =
  "c90c8d418bcc10a03bacdf787ac6d93bd3f2740b48656236bde744eed47d3de2";
export const V5_STEAM_RAW_ITEM_PUBLICATION_MANIFEST_URL =
  "/assets/manifests/v5-steam-raw-item-identities-v1.json";
export const V5_STEAM_RAW_ITEM_PUBLICATION_MANIFEST_PATH =
  "assets/manifests/v5-steam-raw-item-identities-v1.json";
export const V5_STEAM_RAW_ITEM_PUBLICATION_MANIFEST_SHA256 =
  "307ae32e6fe0c2a7429f104775293774dcc05936c490b153e6aec98b9f6f931b";
export const V5_STEAM_RESOURCE_PUBLICATION_MANIFEST_URL =
  "/assets/manifests/v5-steam-native-resource-design-v1.json";
export const V5_STEAM_RESOURCE_PUBLICATION_MANIFEST_PATH =
  "assets/manifests/v5-steam-native-resource-design-v1.json";
export const V5_STEAM_RESOURCE_PUBLICATION_MANIFEST_SHA256 =
  "77d37f723f1aeb06ae9aa7b17f17aeae08bbdf6c153cac70fcefb106503f370b";
export const V5_STEAM_PROCESSED_ITEM_PUBLICATION_MANIFEST_URL =
  "/assets/manifests/v5-steam-material-items-v1.json";
export const V5_STEAM_PROCESSED_ITEM_PUBLICATION_MANIFEST_PATH =
  "assets/manifests/v5-steam-material-items-v1.json";
export const V5_STEAM_PROCESSED_ITEM_PUBLICATION_MANIFEST_SHA256 =
  "53a89a510c535f8b707ccb65b416af579d01af20f59210d504f2375929a89474";
export const V5_STEAM_BUILDING_PUBLICATION_MANIFEST_URL =
  "/assets/manifests/v5-steam-building-identities-v1.json";
export const V5_STEAM_BUILDING_PUBLICATION_MANIFEST_PATH =
  "assets/manifests/v5-steam-building-identities-v1.json";
export const V5_STEAM_BUILDING_PUBLICATION_MANIFEST_SHA256 =
  "f0451ba491b081c4e548b40de4f5d4b943c06685b505558fd3a5219719577585";
export const V5_ELECTRIC_RESOURCE_PUBLICATION_MANIFEST_PATH =
  "assets/manifests/v5-electric-native-resource-design-v1.json";
export const V5_ELECTRIC_RESOURCE_PUBLICATION_MANIFEST_SHA256 =
  "67f6a434ff8c12af6f6ec9c0fae865c4ba1ba7bcff3f340ebbeeeb2ea8ac3fc4";
export const V5_ELECTRIC_ITEM_PUBLICATION_MANIFEST_PATH =
  "assets/manifests/v5-electric-material-items-v1.json";
export const V5_ELECTRIC_ITEM_PUBLICATION_MANIFEST_SHA256 =
  "0d822b4d5e5b40bfe4f147c78bfa0292f5043acfc6d69a98dc9339c372fcd646";
export const V5_ELECTRIC_BUILDING_PUBLICATION_MANIFEST_PATH =
  "assets/manifests/v5-electric-building-identities-v1.json";
export const V5_ELECTRIC_BUILDING_PUBLICATION_MANIFEST_SHA256 =
  "f9e3f7ecaa7d9641d2067b5ef4a600bf8ec4f2e725a3e463f8f0e567bcaba1e7";
export const V5_AUTOMATION_RESOURCE_PUBLICATION_MANIFEST_PATH =
  "assets/manifests/v5-automation-native-resource-design-v1.json";
export const V5_AUTOMATION_RESOURCE_PUBLICATION_MANIFEST_SHA256 =
  "713461c3f922ea2af7c78fef64f7ff0b40f951f81f565011c3eec639e65fa647";
export const V5_AUTOMATION_ITEM_PUBLICATION_MANIFEST_PATH =
  "assets/manifests/v5-automation-material-items-v1.json";
export const V5_AUTOMATION_ITEM_PUBLICATION_MANIFEST_SHA256 =
  "fba2498f9ebe67848a83b647a6f20942e3dd6d6f012c1d7c6432f13e8eed8c89";
export const V5_AUTOMATION_BUILDING_PUBLICATION_MANIFEST_PATH =
  "assets/manifests/v5-automation-building-identities-v1.json";
export const V5_AUTOMATION_BUILDING_PUBLICATION_MANIFEST_SHA256 =
  "178d77a1e3f44d170bf32967c70d73782c78f6ca63ca606cbbeb106416f010a0";
export const V5_LOADING_PROLOGUE_PUBLICATION_MANIFEST_URL =
  "/assets/manifests/v5-loading-prologue-severance-comic-v1.json";
export const V5_LOADING_PROLOGUE_PUBLICATION_MANIFEST_PATH =
  "assets/manifests/v5-loading-prologue-severance-comic-v1.json";
export const V5_LOADING_PROLOGUE_PUBLICATION_ROOT =
  "assets/generated/atlases/atlas.ui.v5-loading-prologue-severance-comic-v1";
export const V5_LOADING_PROLOGUE_PUBLICATION_MANIFEST_SHA256 =
  "67b22f2e7ee1001fe59f0006395dde7ea5a7840139d551358d750a99d1d06345";
export const GENERAL_BACKGROUND_MUSIC_PUBLICATION_MANIFEST_URL =
  "/assets/manifests/audio/general-background-music-v1.json";
export const GENERAL_BACKGROUND_MUSIC_PUBLICATION_MANIFEST_PATH =
  "assets/manifests/audio/general-background-music-v1.json";
export const GENERAL_BACKGROUND_MUSIC_PUBLICATION_ROOT =
  "assets/generated/audio/general-background-music-v1";

const V5_RUNTIME_MANIFEST_ID = "atlas.sprite.v5-imagegen-asset-library-v1";
const REQUIRED_TOPOLOGY_STABLE_ASSET_IDS = [
  "asset.building.transport-belt.straight",
  "asset.building.transport-belt.corner",
  "asset.building.transport-belt.merge",
  "asset.building.transport-belt.opposed",
  "asset.surface.dirt-path-corner",
  "asset.surface.dirt-path-cross",
  "asset.surface.dirt-path-end",
  "asset.surface.dirt-path-straight",
  "asset.surface.dirt-path-tee"
] as const;

interface RawCategoricalAtlas {
  readonly category?: unknown;
  readonly body?: unknown;
  readonly hashLedger?: unknown;
  readonly body2x?: unknown;
  readonly frameData2x?: unknown;
  readonly hashLedger2x?: unknown;
}

interface RawRuntimeManifest {
  readonly assetLibraryId?: unknown;
  readonly status?: unknown;
  readonly categoricalAtlases?: unknown;
  readonly entries?: unknown;
}

interface RawHashLedger {
  readonly bodyAtlas?: unknown;
}

export interface V5RuntimePublishedAsset {
  readonly urlPath: string;
  readonly filePath: string;
  readonly bytes: Buffer;
  readonly sha256: string;
  readonly contentType:
    | "application/json; charset=utf-8"
    | "image/png"
    | "image/svg+xml; charset=utf-8"
    | "audio/mpeg";
}

export interface V5RuntimeVisualPublication {
  readonly repoRoot: string;
  readonly manifest: V5RuntimePublishedAsset;
  readonly atlases: readonly V5RuntimePublishedAsset[];
  readonly assets: readonly V5RuntimePublishedAsset[];
}

export interface V5ConveyorRuntimePublication {
  readonly repoRoot: string;
  readonly manifest: V5RuntimePublishedAsset;
  readonly assets: readonly V5RuntimePublishedAsset[];
}

export interface V5PalisadeFenceRuntimePublication {
  readonly repoRoot: string;
  readonly manifest: V5RuntimePublishedAsset;
  readonly assets: readonly V5RuntimePublishedAsset[];
}

export interface V5UiShellRuntimePublication {
  readonly repoRoot: string;
  readonly manifest: V5RuntimePublishedAsset;
  readonly assets: readonly V5RuntimePublishedAsset[];
}

export interface V5ChronicleHudRuntimePublication {
  readonly repoRoot: string;
  readonly manifest: V5RuntimePublishedAsset;
  readonly assets: readonly V5RuntimePublishedAsset[];
}

export interface V5ResourceTopbarRuntimePublication {
  readonly repoRoot: string;
  readonly manifest: V5RuntimePublishedAsset;
  readonly assets: readonly V5RuntimePublishedAsset[];
}

export interface V5HeadquartersInputGateRuntimePublication {
  readonly repoRoot: string;
  readonly manifest: V5RuntimePublishedAsset;
  readonly assets: readonly V5RuntimePublishedAsset[];
}

export interface V5AssetModuleRuntimePublication {
  readonly repoRoot: string;
  readonly manifest: V5RuntimePublishedAsset;
  readonly assets: readonly V5RuntimePublishedAsset[];
}

export interface V5TechnologyTreeRuntimePublication {
  readonly repoRoot: string;
  readonly manifest: V5RuntimePublishedAsset;
  readonly assets: readonly V5RuntimePublishedAsset[];
}

export interface V5AchievementCompletionRuntimePublication {
  readonly repoRoot: string;
  readonly manifest: V5RuntimePublishedAsset;
  readonly assets: readonly V5RuntimePublishedAsset[];
}

export interface V5SaveLoadRuntimePublication {
  readonly repoRoot: string;
  readonly manifest: V5RuntimePublishedAsset;
  readonly assets: readonly V5RuntimePublishedAsset[];
}

export interface V5LoadingPrologueRuntimePublication {
  readonly repoRoot: string;
  readonly manifest: V5RuntimePublishedAsset;
  readonly assets: readonly V5RuntimePublishedAsset[];
}

export interface V5FireseedLightingEffectsPublication {
  readonly repoRoot: string;
  readonly manifest: V5RuntimePublishedAsset;
  readonly assets: readonly V5RuntimePublishedAsset[];
}

export interface V5CurrentPlayerVisualsPublication {
  readonly repoRoot: string;
  readonly registry: V5RuntimePublishedAsset;
  readonly assets: readonly V5RuntimePublishedAsset[];
}

export interface V5SteamCurrentVisualsPublication {
  readonly repoRoot: string;
  readonly manifests: readonly V5RuntimePublishedAsset[];
  readonly assets: readonly V5RuntimePublishedAsset[];
}

export interface V5ElectricCurrentVisualsPublication {
  readonly repoRoot: string;
  readonly manifests: readonly V5RuntimePublishedAsset[];
  readonly assets: readonly V5RuntimePublishedAsset[];
}

export type V5AutomationCurrentVisualsPublication =
  V5ElectricCurrentVisualsPublication;

export interface GeneralBackgroundMusicPublication {
  readonly repoRoot: string;
  readonly manifest: V5RuntimePublishedAsset;
  readonly tracks: readonly V5RuntimePublishedAsset[];
  readonly assets: readonly V5RuntimePublishedAsset[];
}

/**
 * Resolve and validate the exact V5 runtime manifest plus its six body atlases.
 * The returned bytes are the bytes served by dev and emitted by build.
 */
export function createV5RuntimeVisualPublication(): V5RuntimeVisualPublication {
  const repoRoot = findRepositoryRoot();
  const manifestFilePath = resolve(repoRoot, V5_RUNTIME_PUBLICATION_MANIFEST_PATH);
  const sourceManifestBytes = readFile(manifestFilePath, "manifest");
  const manifestValue = parseManifest(sourceManifestBytes);
  const manifestBytes = normalizeBodyOnlyJson(sourceManifestBytes, "manifest");
  const manifest: V5RuntimePublishedAsset = {
    urlPath: V5_RUNTIME_PUBLICATION_MANIFEST_URL,
    filePath: manifestFilePath,
    bytes: manifestBytes,
    sha256: sha256(manifestBytes),
    contentType: "application/json; charset=utf-8"
  };

  const atlasRoot = resolve(repoRoot, V5_RUNTIME_PUBLICATION_ATLAS_ROOT);
  const atlases = manifestValue.categoricalAtlases.flatMap((category, index) => {
    const bodyPath = generatedPath(category.body, index, "body");
    const ledgerPath = generatedPath(category.hashLedger, index, "hash-ledger");
    const ledgerFilePath = resolve(repoRoot, ledgerPath);
    assertInsideRoot(ledgerFilePath, atlasRoot, ledgerPath);
    const sourceLedgerBytes = readFile(ledgerFilePath, `hash ledger ${ledgerPath}`);
    const ledger = parseHashLedger(sourceLedgerBytes, index);
    const published = [
      publishedGeneratedAsset(repoRoot, atlasRoot, bodyPath, ledger.bodyAtlas, "body"),
      publishedJsonAsset(
        repoRoot,
        atlasRoot,
        ledgerPath,
        normalizeBodyOnlyJson(sourceLedgerBytes, `hash ledger ${ledgerPath}`)
      )
    ];
    if (category.body2x && category.hashLedger2x) {
      const body2xPath = generatedPath(category.body2x, index, "body-2x");
      const ledger2xPath = generatedPath(category.hashLedger2x, index, "hash-ledger-2x");
      const ledger2xFilePath = resolve(repoRoot, ledger2xPath);
      assertInsideRoot(ledger2xFilePath, atlasRoot, ledger2xPath);
      const sourceLedger2xBytes = readFile(
        ledger2xFilePath,
        `hash ledger ${ledger2xPath}`
      );
      const ledger2x = parseHashLedger(sourceLedger2xBytes, index);
      published.push(
        publishedGeneratedAsset(
          repoRoot,
          atlasRoot,
          body2xPath,
          ledger2x.bodyAtlas,
          "body-2x"
        ),
        publishedJsonAsset(
          repoRoot,
          atlasRoot,
          ledger2xPath,
          normalizeBodyOnlyJson(sourceLedger2xBytes, `hash ledger ${ledger2xPath}`)
        )
      );
      if (category.frameData2x) {
        const frameData2xPath = generatedPath(
          category.frameData2x,
          index,
          "frame-data-2x"
        );
        const frameData2xBytes = readFile(
          resolve(repoRoot, frameData2xPath),
          `frame-data ${frameData2xPath}`
        );
        published.push(
          publishedJsonAsset(
            repoRoot,
            atlasRoot,
            frameData2xPath,
            normalizeBodyOnlyJson(frameData2xBytes, `frame-data ${frameData2xPath}`)
          )
        );
      }
    }
    return published;
  });

  return {
    repoRoot,
    manifest,
    atlases,
    assets: [manifest, ...atlases]
  };
}

export function createV5RuntimeVisualPublicationPlugin(): Plugin {
  const publication = createV5RuntimeVisualPublication();
  const conveyorPublication = createV5ConveyorRuntimePublication();
  const palisadeFencePublication = createV5PalisadeFenceRuntimePublication();
  const uiShellPublication = createV5UiShellRuntimePublication();
  const chronicleHudPublication = createV5ChronicleHudRuntimePublication();
  const currentPlayerVisualsPublication = createV5CurrentPlayerVisualsPublication();
  const headquartersInputGatePublication =
    createV5HeadquartersInputGateRuntimePublication();
  const fireseedLightingEffectsPublication =
    createV5FireseedLightingEffectsPublication();
  const assetModulePublication = createV5AssetModuleRuntimePublication();
  const technologyTreePublication = createV5TechnologyTreeRuntimePublication();
  const achievementCompletionPublication =
    createV5AchievementCompletionRuntimePublication();
  const saveLoadPublication = createV5SaveLoadRuntimePublication();
  const loadingProloguePublication = createV5LoadingPrologueRuntimePublication();
  const generalBackgroundMusicPublication =
    createGeneralBackgroundMusicPublication();
  const publishedAssets = [
    ...publication.assets,
    ...conveyorPublication.assets,
    ...palisadeFencePublication.assets,
    uiShellPublication.manifest,
    ...uiShellPublication.assets,
    ...chronicleHudPublication.assets,
    ...currentPlayerVisualsPublication.assets,
    ...headquartersInputGatePublication.assets,
    ...fireseedLightingEffectsPublication.assets,
    ...assetModulePublication.assets,
    ...technologyTreePublication.assets,
    ...achievementCompletionPublication.assets,
    ...saveLoadPublication.assets,
    ...loadingProloguePublication.assets,
    ...generalBackgroundMusicPublication.assets
  ];
  const byUrl = new Map(
    publishedAssets.map((asset) => [asset.urlPath, asset] as const)
  );

  return {
    name: "v5-runtime-visual-publication",
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        if (request.method !== "GET" && request.method !== "HEAD") {
          next();
          return;
        }
        const requestPath = request.url
          ? new URL(request.url, "http://vite.local").pathname
          : null;
        const asset = requestPath ? byUrl.get(requestPath) : undefined;
        if (!asset) {
          next();
          return;
        }
        response.statusCode = 200;
        response.setHeader("Content-Type", asset.contentType);
        response.setHeader("Content-Length", asset.bytes.byteLength);
        response.setHeader("Cache-Control", "no-cache");
        if (request.method === "HEAD") {
          response.end();
          return;
        }
        response.end(asset.bytes);
      });
    },
    generateBundle() {
      for (const asset of publishedAssets) {
        this.emitFile({
          type: "asset",
          fileName: asset.urlPath.slice(1),
          source: asset.bytes
        });
      }
    }
  };
}

/** Publish only the validated general BGM manifest and exact generated MP3 copies. */
export function createGeneralBackgroundMusicPublication(): GeneralBackgroundMusicPublication {
  const repoRoot = findRepositoryRoot();
  const manifestFilePath = resolve(
    repoRoot,
    GENERAL_BACKGROUND_MUSIC_PUBLICATION_MANIFEST_PATH
  );
  const manifestBytes = readFile(manifestFilePath, "general background music manifest");
  const manifestValue = parseGeneralBackgroundMusicManifest(manifestBytes);
  const manifest: V5RuntimePublishedAsset = {
    urlPath: GENERAL_BACKGROUND_MUSIC_PUBLICATION_MANIFEST_URL,
    filePath: manifestFilePath,
    bytes: manifestBytes,
    sha256: sha256(manifestBytes),
    contentType: "application/json; charset=utf-8"
  };
  const generatedRoot = resolve(repoRoot, GENERAL_BACKGROUND_MUSIC_PUBLICATION_ROOT);
  const tracks = manifestValue.tracks.map((track, index) => {
    const filePath = resolve(repoRoot, track.file);
    assertInsideRoot(filePath, generatedRoot, track.file);
    const bytes = readFile(filePath, `general background music track ${index}`);
    const actualHash = sha256(bytes);
    if (actualHash !== track.fileSha256.slice("sha256:".length)) {
      throw new Error(
        `general background music track hash mismatch for ${track.file}`
      );
    }
    if (track.acceptance?.runtimeApproved !== true ||
      track.acceptance.runtimeConsumer !==
        "apps/web/src/presentation/audio/general-background-music-player.ts") {
      throw new Error(`general background music track ${track.trackId} is not runtime-approved`);
    }
    return {
      urlPath: `/${track.file}`,
      filePath,
      bytes,
      sha256: actualHash,
      contentType: "audio/mpeg" as const
    };
  });
  return {
    repoRoot,
    manifest,
    tracks,
    assets: [manifest, ...tracks]
  };
}

function parseGeneralBackgroundMusicManifest(bytes: Buffer): {
  readonly tracks: readonly {
    readonly trackId: string;
    readonly file: string;
    readonly fileSha256: string;
    readonly acceptance?: {
      readonly runtimeApproved?: boolean;
      readonly runtimeConsumer?: string | null;
    };
  }[];
} {
  let value: unknown;
  try {
    value = JSON.parse(bytes.toString("utf8"));
  } catch (error) {
    throw new Error("general background music manifest is not valid JSON", {
      cause: error
    });
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("general background music manifest must be an object");
  }
  const record = value as Record<string, unknown>;
  if (record.schemaVersion !== 1 ||
    record.batchId !== "general-background-music-v1" ||
    record.status !== "runtime-approved" ||
    !Array.isArray(record.tracks) || record.tracks.length !== 5) {
    throw new Error("general background music manifest is incomplete");
  }
  const tracks = record.tracks.map((raw, index) => {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      throw new Error(`general background music track ${index} is invalid`);
    }
    const track = raw as Record<string, unknown>;
    if (typeof track.trackId !== "string" ||
      typeof track.file !== "string" ||
      typeof track.fileSha256 !== "string" ||
      !/^sha256:[a-f0-9]{64}$/i.test(track.fileSha256)) {
      throw new Error(`general background music track ${index} is incomplete`);
    }
    return {
      trackId: track.trackId,
      file: track.file,
      fileSha256: track.fileSha256,
      ...(track.acceptance && typeof track.acceptance === "object"
        ? { acceptance: track.acceptance as {
            readonly runtimeApproved?: boolean;
            readonly runtimeConsumer?: string | null;
          } }
        : {})
    };
  });
  return { tracks };
}

/**
 * Publish the one current-player visual registry and only the immutable files
 * referenced by its active resource/catalog families. Source masters, review
 * sheets and retired topbar/catalog publications never cross this seam.
 */
export function createV5CurrentPlayerVisualsPublication(): V5CurrentPlayerVisualsPublication {
  const repoRoot = findRepositoryRoot();
  const assetRoot = resolve(repoRoot, "assets");
  const registryFilePath = resolve(
    repoRoot,
    V5_CURRENT_PLAYER_VISUALS_PUBLICATION_REGISTRY_PATH
  );
  const registryBytes = readFile(registryFilePath, "current player visual registry");
  const registryHash = sha256(registryBytes);
  if (registryHash !== V5_CURRENT_PLAYER_VISUALS_PUBLICATION_REGISTRY_SHA256) {
    throw new Error(
      `current player visual registry hash mismatch: expected ${V5_CURRENT_PLAYER_VISUALS_PUBLICATION_REGISTRY_SHA256}, got ${registryHash}`
    );
  }
  const registryValue = parseJsonObject(registryBytes, "current player visual registry");
  if (
    registryValue.schemaVersion !== 1 ||
    registryValue.registryId !== "v5-current-player-visuals-v1" ||
    registryValue.runtimePublication !== true ||
    registryValue.runtimeIntegration !== false ||
    registryValue.failClosed !== true ||
    registryValue.singleAuthority !== true
  ) {
    throw new Error("current player visual registry contract is invalid");
  }
  const registry: V5RuntimePublishedAsset = {
    urlPath: V5_CURRENT_PLAYER_VISUALS_PUBLICATION_REGISTRY_URL,
    filePath: registryFilePath,
    bytes: registryBytes,
    sha256: registryHash,
    contentType: "application/json; charset=utf-8"
  };
  const referenced: Array<readonly [string, string]> = [
    ["assets/manifests/v5-fireseed-native-resource-design-v1.json", "a0a1628705b6defafe4caa882b5c9aad58ca932d573fd956b232e454bef81942"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-native-resource-design-v1/world-nodes/frame-data.json", "3ce0a7f5b7902bfa7ac00fa005986a8898cbdaf2a094e3e35c71062093dec570"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-native-resource-design-v1/world-contact-shadows/frame-data.json", "1bef26e82961faa523d020065a6710d9c324d81be583b82223e82cd55d1d08f3"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-native-resource-design-v1/raw-items/frame-data.json", "aef68b736f79c92dae0892c2630380503c77aeeaca8f0d1d5502e3757204bdb3"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-native-resource-design-v1/compact-icons/frame-data.json", "a2e472b508765688330b324f074869741b362c93dfd30d2946d29bf8362baa8a"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-native-resource-design-v1/node-compact-icons/frame-data.json", "456a9898d743cbb07b3ca640f5c02a260f1250ba699f2f3ddf53538ce5b3d814"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-native-resource-design-v1/world-nodes/body@1x.png", "109a0933ee5c299d9c526e46ed1840a289b26e161d94176b8107a6630bf8471c"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-native-resource-design-v1/world-nodes/body@2x.png", "20f8e3374b472b85e508782fddee02ed8bf7be6dcbb4a499e0eecba173da6cbe"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-native-resource-design-v1/world-contact-shadows/body@1x.png", "b3d2372adc4ee18d28f3de778185e6ea057257f48ddc3e2f31ab4679bb994816"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-native-resource-design-v1/world-contact-shadows/body@2x.png", "f659f3140dd35f88c9b04f3849ac7aa760c0584b5cbba7acf9e017205fbd06f3"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-native-resource-design-v1/raw-items/body@1x.png", "c271a1953b136af74084d509928f2c08978ee26cabda2e55bd76b98fc276494e"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-native-resource-design-v1/raw-items/body@2x.png", "11e380a0e53b9eb6ba6e6544668c5af5fbc8249f9935142ece756d062979dab7"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-native-resource-design-v1/compact-icons/body@1x.png", "a0355826d958a4a7fe4770117110dbf59bb5fa0959067da55c1d0e7be1bca9b0"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-native-resource-design-v1/compact-icons/body@2x.png", "dd1598664deca12bc9e5a70be27d84ac04b92f12c54cee30d8c37a39ca72bc53"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-native-resource-design-v1/node-compact-icons/body@1x.png", "a0355826d958a4a7fe4770117110dbf59bb5fa0959067da55c1d0e7be1bca9b0"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-native-resource-design-v1/node-compact-icons/body@2x.png", "dd1598664deca12bc9e5a70be27d84ac04b92f12c54cee30d8c37a39ca72bc53"],
    ["assets/manifests/v5-current-resource-presentation-v1.json", "7b09655594015bd632ad8dca9d43e982d24e64f625ee4391c7ef69a785919ee2"],
    ["assets/generated/atlases/atlas.sprite.v5-current-resource-presentation-v1/small-icons/frame-data.json", "fbf3a9343e35062abee2bf232b18e8eb4a1da9ee5b200c96d793c3557cd5a965"],
    ["assets/generated/atlases/atlas.sprite.v5-current-resource-presentation-v1/small-icons/body@1x.png", "33163a49210975d7f47169c38c1954bceff034989fe44cb6bfa414cf5c4759de"],
    ["assets/generated/atlases/atlas.sprite.v5-current-resource-presentation-v1/small-icons/body@2x.png", "f9792323fe4c26d5a3f831ec870f1077fb7112c5738e85b2560496aee457771f"],
    ["assets/manifests/v5-fireseed-building-identities-v1.json", "78afcbc5e6b44b3170542707c19b599d90b470c3a41f802560d0fe48f8c1f136"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-building-identities-v1/frame-data.json", "fc4834aad6d318d7a7e5c817084e2f55b668cc4a91d120244de7b3263a7679b9"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-building-identities-v1/world/body@1x.png", "cea6ebe86c0043bd605e94fe9fe0d39bcbcdf424ac6eaa8c722bac6fd0696d68"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-building-identities-v1/world/body@2x.png", "905c3e42b9596c7c0cf671845de5ecd75d1736eb270238558f49c71652755eb9"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-building-identities-v1/world/contact-shadow@1x.png", "e6c09ece1a1d752bf4d49496712284d4563d66aee187d03198ebf77363a88359"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-building-identities-v1/world/contact-shadow@2x.png", "9301e47e16b97eaeaa2a77d2bf6dded34d08d3a1185cb4d633ec68957ba5c25f"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-building-identities-v1/world/emissive@1x.png", "b1c2db5544f577aac98bf538b48155dc83b0a2b29ee4c318ae57dbeb5c6a625d"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-building-identities-v1/world/emissive@2x.png", "c7acdae7979d942b7a09cf0e42a7b8d44528d4572aa14dac38ed1082c94b16a7"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-building-identities-v1/catalog/body@1x.png", "ef60d667a9a5f591d9b89e63e0df046a8517622ad750226e97ca21e16b9972ec"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-building-identities-v1/catalog/body@2x.png", "67a596148fcbade676d4c403bbd545544ef91a2ba9f98a5e5cd0ba8731736215"],
    ["assets/manifests/v5-fireseed-standalone-lighting-buildings-v1.json", "de00017467212dd033ca3ed0a8c14d50e39a8277e9c69531b12a315b4e3ee79e"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-standalone-lighting-buildings-v1/frame-data.json", "f676f446f32dc6b14210028fe0fbd7436a6d25eff5dd991bf8a61fec8d6e27c4"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-standalone-lighting-buildings-v1/identity/body@1x.png", "1ae9c291861e8632bcdf60750689a7001ae7511991b57cbdcab76397e2f7994c"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-standalone-lighting-buildings-v1/identity/body@2x.png", "2196bedd2d23dc31722e90bd9408157dc470a74301d4949502bab124d4a9c6b0"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-standalone-lighting-buildings-v1/contact-shadow/body@1x.png", "4a494acaa2b2202dd586cf3dade5b0b7b0650a32ed516babc9fd83228f912726"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-standalone-lighting-buildings-v1/contact-shadow/body@2x.png", "8f05e80035b3279be528176d5de87210699d48f164a1b03c7b33efaff57c0f42"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-standalone-lighting-buildings-v1/emissive-mask/body@1x.png", "4236f472e0fa1e512fb83103a02891b910135451a6e56f17b6633630ca1363e7"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-standalone-lighting-buildings-v1/emissive-mask/body@2x.png", "abe678a779298d9284c3b1bd8825d3f886f1035279387c6f9a9f129cc8e9dd3d"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-standalone-lighting-buildings-v1/local-light-mask/body@1x.png", "9b282630212c94ebd893bafa78737489b413f2e21d6bc3278a5233933dac4499"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-standalone-lighting-buildings-v1/local-light-mask/body@2x.png", "799011b1a0930379edf86ad5d573e4512df60bc2d435edb89ae70389e1a36561"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-standalone-lighting-buildings-v1/catalog-thumbnail/body@1x.png", "1ae2e0ef6b2066f67a6a4a4979ed4d641c1fc551cc80be0da3e0babeb3c976e3"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-standalone-lighting-buildings-v1/catalog-thumbnail/body@2x.png", "f70e4b57573b67b43b00e43d8738f513bfd7d7a5a2adb3b26d8f2e4b83f05cb5"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-standalone-lighting-buildings-v1/compact-icon/body@1x.png", "9355850cea9c6bdec2d099e320facfb92304bae5c6634fc4b91af90fbeb866cd"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-standalone-lighting-buildings-v1/compact-icon/body@2x.png", "f296a040f6ae0cbb0cc9aff63b07a19c92dcca8399114b6c71b7c87dd6c5870c"],
    ["assets/manifests/v5-fireseed-specialized-extractors-v1.json", "68730c5f834854b05c0d5683e20f24e350f69032a838e0d10636c8110ea433ba"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-specialized-extractors-v1/asset-registry.json", "1d8a2559ab58e003771334f0f08e08801e46b858efbc9bb913120ec6f243a638"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-specialized-extractors-v1/frame-data.json", "b3bc6a3a6d9283ffb0da7c27b8da7aa0a26f30e6c8c1ffdcf105daa67722d717"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-specialized-extractors-v1/world/body@1x.png", "b36d7faa60b2f7b6d1923a95aff8d952f9ec57cc85daa4c2126cc03339158b0b"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-specialized-extractors-v1/world/body@2x.png", "4058229141577410c09176f96ca35680cf067ec4229e261d4c2516fbcd692c17"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-specialized-extractors-v1/world/contact-shadow@1x.png", "afb3834871b0da4ba6f88f8fea74ae6326316f9cf1b6607c7ee6dac1124c0d68"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-specialized-extractors-v1/world/contact-shadow@2x.png", "f886a8794c3e2a2c9caed17f2a48054c2b0dc80a99f3bf8a4bdebde00dad8f4e"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-specialized-extractors-v1/catalog/body@1x.png", "c8edaf0e9f1950066a381a7620d905d4089d025d4d5c965f8920a70aef39df10"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-specialized-extractors-v1/catalog/body@2x.png", "02218517226973ff11dd51910a26c78a886dc67524f1e44d679b32cddd3a46fd"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-specialized-extractors-v1/icons/body@1x.png", "069b920f2f38cd6f6ca73a90c17ece548370fac56a2418c564b101e406350e94"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-specialized-extractors-v1/icons/body@2x.png", "db76b3d9ecf916748fa35cf80a03604da3e1f65598fc6227ae0a9c1ad68cd6b6"],
    ["assets/manifests/v5-fireseed-three-four-phase-splitters-v1.json", "7d821949a559c0c94b2721c381b68a80625b4eafd478a78b51815006abf80910"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-three-four-phase-splitters-v1/asset-registry.json", "9821493a9492f5e430dda7badb3233b76cac7105a6750d8584d1aa265a5038f8"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-three-four-phase-splitters-v1/frame-data.json", "daf0eabb0228d834076e0fa8fa08ba08f4bf11a752f1321fa76b6fafe92ab3c2"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-three-four-phase-splitters-v1/world/body@1x.png", "0d22b5859aa6e200d6220f09e677a64e806de1d30c22bb6f64ae4552e16b5bcc"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-three-four-phase-splitters-v1/world/body@2x.png", "bae27500d14b6c73ca706ce7f9c68cee5c534678a65046b5d43baf32bdd5b539"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-three-four-phase-splitters-v1/world/contact-shadow@1x.png", "c2a1926c8b680c547f17f1e2144c9e6e62d015c735ccffb9ce07abdda9cff552"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-three-four-phase-splitters-v1/world/contact-shadow@2x.png", "3af58007d1fe4bb7b0ea37fa6523cd16a15154ad36fcd0de92919657b1d6d636"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-three-four-phase-splitters-v1/catalog/body@1x.png", "7bf3896356f439fc1331f9dc81d657dd2b4562c4de0d69e5fae7d5d31269c5b2"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-three-four-phase-splitters-v1/catalog/body@2x.png", "3e6010be08fdbf88c7cee232bbbe5d3f40e16395659287984302d3228e3ec240"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-three-four-phase-splitters-v1/icons/body@1x.png", "2ee1642b6b9a4f8646f9e17d84d397b7cf817d45ce75c8bd3fe746ea259c5cf3"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-three-four-phase-splitters-v1/icons/body@2x.png", "15e0434a97a87419f7fda73843d5c900593307638239eeb2e5e128bc5db65fd3"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-standalone-lighting-buildings-v1/flame/body@1x.png", "cd7d24ca52dd3896ea8db1744b275795b8ff72c662ac0c351f20caf216e141ff"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-standalone-lighting-buildings-v1/flame/body@2x.png", "deac99534ea24c47aeeb347886a484eb030752f05c74f4343911089b2789ba2d"],
    ["assets/manifests/v5-fireseed-world-resource-nodes-v1.json", "30f5695965367b39476f4922e725528d8f2225e25cc7aa7e37f6bdcc8ef0cb74"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-world-resource-nodes-v1/frame-data.json", "394b69f098cdb517a42586b6c3e6d5a49f09dd6b043c080b746821194721bdd8"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-world-resource-nodes-v1/compact-icons/frame-data.json", "0ce1915876d867761773f9f8ece1fec105ee477ff546f94b4c72c9632f0a541b"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-world-resource-nodes-v1/body@1x.png", "b3bbea6078fa2df9e0a9ef1fcce635b5d0f20d67acd10ebc54d21548ac73aa48"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-world-resource-nodes-v1/body@2x.png", "33b0984c637dd1e216280d566590514605536bf8421b6e117ddf94754e06eaa0"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-world-resource-nodes-v1/contact-shadow@1x.png", "6319ec10ee411be2d3bcb5d1ba6adb30f0637d172ce2a37391d9ede22acc466b"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-world-resource-nodes-v1/contact-shadow@2x.png", "edf7d4044db05c7de7f5bfb6e380a74b04323d9458a964c84badf695273277fe"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-world-resource-nodes-v1/compact-icons/body@1x.png", "2bb2a70cdba72c04d1511152ec4f1d923395aa94497fdcd314aefe06beb07f34"],
    ["assets/generated/atlases/atlas.sprite.v5-fireseed-world-resource-nodes-v1/compact-icons/body@2x.png", "00333f769d5ba1ae6e0b6155d28b601deaf5cb510b54f26d246bf769eb075200"]
  ];
  referenced.push(...frontierCurrentPlayerPublicationReferences(repoRoot));
  const published = referenced.map(([relativePath, expectedHash]) => {
    const filePath = resolve(repoRoot, relativePath);
    assertInsideRoot(filePath, assetRoot, relativePath);
    const bytes = readFile(filePath, `current player visual ${relativePath}`);
    const actualHash = sha256(bytes);
    if (actualHash !== expectedHash) {
      throw new Error(
        `current player visual hash mismatch for ${relativePath}: expected ${expectedHash}, got ${actualHash}`
      );
    }
    const contentType = relativePath.endsWith(".png")
      ? "image/png" as const
      : "application/json; charset=utf-8" as const;
    if (contentType === "image/png" &&
        !bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) {
      throw new Error(`current player visual PNG signature is invalid: ${relativePath}`);
    }
    return {
      urlPath: `/${relativePath}`,
      filePath,
      bytes,
      sha256: actualHash,
      contentType
    } satisfies V5RuntimePublishedAsset;
  });
  const steam = createV5SteamCurrentVisualsPublication();
  const electric = createV5ElectricCurrentVisualsPublication();
  const automation = createV5AutomationCurrentVisualsPublication();
  const assets = [
    registry,
    ...published,
    ...steam.assets,
    ...electric.assets,
    ...automation.assets
  ];
  if (new Set(assets.map(({ urlPath }) => urlPath)).size !== assets.length) {
    throw new Error("current player visual publication contains duplicate paths");
  }
  return { repoRoot, registry, assets };
}

function frontierCurrentPlayerPublicationReferences(
  repoRoot: string
): Array<readonly [string, string]> {
  const publications = [
    {
      path: "assets/manifests/v5-frontier-native-resource-design-v1.json",
      sha256: "ac72a5f4cc9463c85921aa4f9ca667ced901be5530efcfd38a0bf192eadaa8bb",
      manifestId: "v5-frontier-native-resource-design-v1",
      status: "production-ready-frontier-six-current-runtime-publication",
      frameCount: 5
    },
    {
      path: "assets/manifests/v5-frontier-material-items-v1.json",
      sha256: "e1f865fe0911ae7ee26e9d98d2f1f7ecc9f996f4bb38801ebff465ff9485b5b7",
      manifestId: "v5-frontier-material-items-v1",
      status: "production-ready-frontier-materials-current-runtime-publication",
      frameCount: 2
    },
    {
      path: "assets/manifests/v5-frontier-building-identities-v1.json",
      sha256: "cd856c4a63c05cd33f7758e6774edb9233db41d634e4fa838b86c00235c5f7b9",
      manifestId: "v5-frontier-building-identities-v1",
      status: "production-ready-frontier-buildings-current-runtime-publication",
      frameCount: 5
    },
    {
      path: "assets/manifests/v5-planetary-native-resource-nodes-v1.json",
      sha256: "c931adad702c71ab3e804aa670095efcab5381e7f8964bd6c1b8ebf9519fccc9",
      manifestId: "v5-planetary-native-resource-nodes-v1",
      status: "production-ready-planetary-current-runtime-publication",
      frameCount: 3
    },
    {
      path: "assets/manifests/v5-planetary-material-items-v1.json",
      sha256: "1572cbeaf9b20a455ac8b48e95cbf9e9d40b5078a849a2cc2690b90d39938136",
      manifestId: "v5-planetary-material-items-v1",
      status: "production-ready-planetary-materials-current-runtime-publication",
      frameCount: 2
    },
    {
      path: "assets/manifests/v5-planetary-building-identities-v1.json",
      sha256: "0dd13e131f4b85002bccde876a0f4297db937bae8ed878e545d2427c318edb52",
      manifestId: "v5-planetary-building-identities-v1",
      status: "production-ready-planetary-buildings-current-runtime-publication",
      frameCount: 3
    },
    {
      path: "assets/manifests/v5-starseed-native-resource-nodes-v1.json",
      sha256: "5fabfd6e24dc0ca6cb7e0e9cb2fe1f5c78eabe17f40dde31873e8b8e427085aa",
      manifestId: "v5-starseed-native-resource-nodes-v1",
      status: "production-ready-starseed-current-runtime-publication",
      frameCount: 3
    },
    {
      path: "assets/manifests/v5-starseed-material-items-v1.json",
      sha256: "554d9645563941a507cab651113e33909347563434ea44d652ee355b54b0342a",
      manifestId: "v5-starseed-material-items-v1",
      status: "production-ready-starseed-materials-current-runtime-publication",
      frameCount: 2
    },
    {
      path: "assets/manifests/v5-starseed-building-identities-v1.json",
      sha256: "28d546c56b2f3fa17d06b3a0c3df0fbdf92ebcd6c2dce453eac341b27e779c5b",
      manifestId: "v5-starseed-building-identities-v1",
      status: "production-ready-starseed-buildings-current-runtime-publication",
      frameCount: 3
    }
  ] as const;
  const references: Array<readonly [string, string]> = [];
  for (const publication of publications) {
    const manifestBytes = readFile(
      resolve(repoRoot, publication.path),
      `${publication.manifestId} manifest`
    );
    const actualManifestHash = sha256(manifestBytes);
    if (actualManifestHash !== publication.sha256) {
      throw new Error(`${publication.manifestId} manifest hash mismatch`);
    }
    const manifest = parseJsonObject(manifestBytes, `${publication.manifestId} manifest`);
    if (manifest.schemaVersion !== 1 ||
        manifest.manifestId !== publication.manifestId ||
        manifest.status !== publication.status ||
        manifest.productionCutout !== true || manifest.ag05Consumable !== true ||
        manifest.runtimePublication !== true || manifest.failClosed !== true ||
        !manifest.frameData || typeof manifest.frameData !== "object" ||
        Array.isArray(manifest.frameData)) {
      throw new Error(`${publication.manifestId} publication contract is invalid`);
    }
    const frameDataRecords = Object.values(
      manifest.frameData as Record<string, unknown>
    );
    if (frameDataRecords.length !== publication.frameCount) {
      throw new Error(`${publication.manifestId} frame-data coverage is invalid`);
    }
    references.push([publication.path, publication.sha256]);
    for (const [index, candidate] of frameDataRecords.entries()) {
      if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) {
        throw new Error(`${publication.manifestId} frame-data ${index} is invalid`);
      }
      const record = candidate as Record<string, unknown>;
      if (typeof record.path !== "string" || !isSha256(record.sha256)) {
        throw new Error(`${publication.manifestId} frame-data ${index} is incomplete`);
      }
      const framePath = approvedFrontierGeneratedPath(
        record.path,
        publication.manifestId,
        `frame-data ${index}`
      );
      const frameBytes = readFile(
        resolve(repoRoot, framePath),
        `${publication.manifestId} frame data ${index}`
      );
      if (sha256(frameBytes) !== record.sha256) {
        throw new Error(`${publication.manifestId} frame-data ${index} hash mismatch`);
      }
      const frameData = parseJsonObject(
        frameBytes,
        `${publication.manifestId} frame data ${index}`
      );
      if (frameData.schemaVersion !== 1 ||
          frameData.atlasId !== `atlas.sprite.${publication.manifestId}` ||
          !frameData.densities || typeof frameData.densities !== "object" ||
          Array.isArray(frameData.densities)) {
        throw new Error(`${publication.manifestId} frame-data ${index} contract is invalid`);
      }
      references.push([framePath, record.sha256]);
      for (const density of ["1x", "2x"] as const) {
        const densityRecord = (frameData.densities as Record<string, unknown>)[density];
        if (!densityRecord || typeof densityRecord !== "object" ||
            Array.isArray(densityRecord)) {
          throw new Error(`${publication.manifestId} ${density} density is missing`);
        }
        const atlas = (densityRecord as Record<string, unknown>).atlas;
        if (!atlas || typeof atlas !== "object" || Array.isArray(atlas)) {
          throw new Error(`${publication.manifestId} ${density} atlas is missing`);
        }
        const atlasRecord = atlas as Record<string, unknown>;
        if (typeof atlasRecord.path !== "string" || !isSha256(atlasRecord.sha256)) {
          throw new Error(`${publication.manifestId} ${density} atlas is invalid`);
        }
        references.push([
          approvedFrontierGeneratedPath(
            atlasRecord.path,
            publication.manifestId,
            `${density} atlas`
          ),
          atlasRecord.sha256
        ]);
      }
    }
  }
  if (new Set(references.map(([path]) => path)).size !== references.length) {
    throw new Error("Frontier current-player publication contains duplicate paths");
  }
  return references;
}

function approvedFrontierGeneratedPath(
  value: string,
  manifestId: string,
  label: string
): string {
  const normalized = value.replace(/^\/+/, "");
  const approvedRoot = `assets/generated/atlases/atlas.sprite.${manifestId}/`;
  if (!normalized.startsWith(approvedRoot) || normalized.includes("..")) {
    throw new Error(`${manifestId} ${label} escapes the approved generated root`);
  }
  return normalized;
}

/** Publish the exact CURRENT Steam resource, item and building visual families. */
export function createV5SteamCurrentVisualsPublication(): V5SteamCurrentVisualsPublication {
  const repoRoot = findRepositoryRoot();
  const items = [
    ["item.steam.tar-sand", "asset.item.steam.tar-sand.world", "asset.item.steam.tar-sand.icon"],
    ["item.steam.graphite", "asset.item.steam.graphite.world", "asset.item.steam.graphite.icon"],
    ["item.steam.sulfur-crystal", "asset.item.steam.sulfur-crystal.world", "asset.item.steam.sulfur-crystal.icon"],
    ["item.steam.hot-spring-brine", "asset.item.steam.hot-spring-brine.world", "asset.item.steam.hot-spring-brine.icon"],
    ["item.steam.iron-rich-clay", "asset.item.steam.iron-rich-clay.world", "asset.item.steam.iron-rich-clay.icon"]
  ] as const;
  const nodes = [
    ["resource-node.steam.tar-sand", "asset.world.resource-node.steam.tar-sand", "asset.world.resource-node.steam.tar-sand.contact-shadow", "asset.world.resource-node.steam.tar-sand.compact-icon"],
    ["resource-node.steam.graphite", "asset.world.resource-node.steam.graphite", "asset.world.resource-node.steam.graphite.contact-shadow", "asset.world.resource-node.steam.graphite.compact-icon"],
    ["resource-node.steam.sulfur-crystal", "asset.world.resource-node.steam.sulfur-crystal", "asset.world.resource-node.steam.sulfur-crystal.contact-shadow", "asset.world.resource-node.steam.sulfur-crystal.compact-icon"],
    ["resource-node.steam.hot-spring-brine", "asset.world.resource-node.steam.hot-spring-brine", "asset.world.resource-node.steam.hot-spring-brine.contact-shadow", "asset.world.resource-node.steam.hot-spring-brine.compact-icon"],
    ["resource-node.steam.iron-rich-clay", "asset.world.resource-node.steam.iron-rich-clay", "asset.world.resource-node.steam.iron-rich-clay.contact-shadow", "asset.world.resource-node.steam.iron-rich-clay.compact-icon"]
  ] as const;
  const processedItems = [
    ["item.steam.coke", "asset.item.steam.coke.world", "asset.item.steam.coke.icon"],
    ["item.steam.carbon-fuel", "asset.item.steam.carbon-fuel.world", "asset.item.steam.carbon-fuel.icon"],
    ["item.steam.enzyme-catalyst", "asset.item.steam.enzyme-catalyst.world", "asset.item.steam.enzyme-catalyst.icon"],
    ["item.steam.bio-carbon", "asset.item.steam.bio-carbon.world", "asset.item.steam.bio-carbon.icon"],
    ["item.steam.steam-oil", "asset.item.steam.steam-oil.world", "asset.item.steam.steam-oil.icon"],
    ["item.steam.refractory-brick", "asset.item.steam.refractory-brick.world", "asset.item.steam.refractory-brick.icon"],
    ["item.steam.pressure-vessel", "asset.item.steam.pressure-vessel.world", "asset.item.steam.pressure-vessel.icon"],
    ["item.steam.boiler-tube", "asset.item.steam.boiler-tube.world", "asset.item.steam.boiler-tube.icon"],
    ["item.steam.piston-ring", "asset.item.steam.piston-ring.world", "asset.item.steam.piston-ring.icon"],
    ["item.steam.steam-valve", "asset.item.steam.steam-valve.world", "asset.item.steam.steam-valve.icon"],
    ["item.steam.thermal-bearing", "asset.item.steam.thermal-bearing.world", "asset.item.steam.thermal-bearing.icon"],
    ["item.steam.insulation-felt", "asset.item.steam.insulation-felt.world", "asset.item.steam.insulation-felt.icon"],
    ["item.steam.steam-engine-core", "asset.item.steam.steam-engine-core.world", "asset.item.steam.steam-engine-core.icon"],
    ["item.steam.heat-exchanger", "asset.item.steam.heat-exchanger.world", "asset.item.steam.heat-exchanger.icon"],
    ["item.steam.turbine-blade", "asset.item.steam.turbine-blade.world", "asset.item.steam.turbine-blade.icon"],
    ["item.steam.pump-governor", "asset.item.steam.pump-governor.world", "asset.item.steam.pump-governor.icon"],
    ["item.steam.pressure-gauge", "asset.item.steam.pressure-gauge.world", "asset.item.steam.pressure-gauge.icon"],
    ["item.steam.catalytic-bed", "asset.item.steam.catalytic-bed.world", "asset.item.steam.catalytic-bed.icon"],
    ["item.steam.boiler-module", "asset.item.steam.boiler-module.world", "asset.item.steam.boiler-module.icon"],
    ["item.steam.rail-coupler", "asset.item.steam.rail-coupler.world", "asset.item.steam.rail-coupler.icon"],
    ["item.steam.batch-drum", "asset.item.steam.batch-drum.world", "asset.item.steam.batch-drum.icon"],
    ["item.steam.steam-process-manual", "asset.item.steam.steam-process-manual.world", "asset.item.steam.steam-process-manual.icon"]
  ] as const;
  const holdItems = [
    "item.steam.emergency-steam-pack",
    "item.steam.guild-foundry-seal",
    "item.steam.safety-manifold",
    "item.steam.smoke-filter",
    "item.steam.steam-era-codex",
    "item.steam.town-heat-certificate"
  ] as const;
  const itemIds = items.map(([itemId]) => itemId);
  const itemWorldIds = items.map(([, worldAssetId]) => worldAssetId);
  const itemIconIds = items.map(([, , iconAssetId]) => iconAssetId);
  const nodeIds = nodes.map(([resourceNodeId]) => resourceNodeId);
  const nodeBodyIds = nodes.map(([, bodyAssetId]) => bodyAssetId);
  const nodeShadowIds = nodes.map(([, , shadowAssetId]) => shadowAssetId);
  const nodeIconIds = nodes.map(([, , , iconAssetId]) => iconAssetId);
  const processedItemIds = processedItems.map(([itemId]) => itemId);
  const processedWorldIds = processedItems.map(([, worldAssetId]) => worldAssetId);
  const processedIconIds = processedItems.map(([, , iconAssetId]) => iconAssetId);

  const itemFamily = publishSteamVisualFamily(repoRoot, {
    manifestPath: V5_STEAM_RAW_ITEM_PUBLICATION_MANIFEST_PATH,
    manifestUrl: V5_STEAM_RAW_ITEM_PUBLICATION_MANIFEST_URL,
    manifestSha256: V5_STEAM_RAW_ITEM_PUBLICATION_MANIFEST_SHA256,
    manifestId: "v5-steam-raw-item-identities-v1",
    status: "production-ready-steam-raw-items-current-runtime-publication",
    canonicalKey: "itemId",
    frameDataKey: "consumerFrameData",
    canonicalIds: itemIds,
    recordRoles: {
      worldAssetId: itemWorldIds,
      iconAssetId: itemIconIds
    },
    roles: [
      { id: "world-items", stableIds: itemWorldIds, logicalSize: 32 },
      { id: "compact-icons", stableIds: itemIconIds, logicalSize: 48 }
    ]
  });
  const nodeFamily = publishSteamVisualFamily(repoRoot, {
    manifestPath: V5_STEAM_RESOURCE_PUBLICATION_MANIFEST_PATH,
    manifestUrl: V5_STEAM_RESOURCE_PUBLICATION_MANIFEST_URL,
    manifestSha256: V5_STEAM_RESOURCE_PUBLICATION_MANIFEST_SHA256,
    manifestId: "v5-steam-native-resource-design-v1",
    status: "production-ready-steam-native-resource-nodes-current-runtime-publication",
    canonicalKey: "resourceNodeId",
    frameDataKey: "consumerFrameData",
    canonicalIds: nodeIds,
    recordRoles: {
      assetSetId: nodeBodyIds,
      contactShadowAssetId: nodeShadowIds,
      compactIconAssetId: nodeIconIds
    },
    roles: [
      { id: "body", stableIds: nodeBodyIds, logicalSize: 56 },
      { id: "contact-shadow", stableIds: nodeShadowIds, logicalSize: 56 },
      { id: "compact-icons", stableIds: nodeIconIds, logicalSize: 48 }
    ]
  });
  const processedItemFamily = publishSteamVisualFamily(repoRoot, {
    manifestPath: V5_STEAM_PROCESSED_ITEM_PUBLICATION_MANIFEST_PATH,
    manifestUrl: V5_STEAM_PROCESSED_ITEM_PUBLICATION_MANIFEST_URL,
    manifestSha256: V5_STEAM_PROCESSED_ITEM_PUBLICATION_MANIFEST_SHA256,
    manifestId: "v5-steam-material-items-v1",
    status: "production-ready-steam-materials-current-runtime-publication",
    canonicalKey: "itemId",
    canonicalIds: processedItemIds,
    frameDataKey: "frameData",
    holdExcludedIds: holdItems,
    recordRoles: {
      worldAssetId: processedWorldIds,
      iconAssetId: processedIconIds
    },
    roles: [
      { id: "world-items", stableIds: processedWorldIds, logicalSize: 32 },
      { id: "compact-icons", stableIds: processedIconIds, logicalSize: 48 }
    ]
  });
  const buildingFamily = publishSteamBuildingVisualFamily(repoRoot);
  const assets = [
    ...itemFamily,
    ...nodeFamily,
    ...processedItemFamily,
    ...buildingFamily
  ];
  if (new Set(assets.map(({ urlPath }) => urlPath)).size !== assets.length) {
    throw new Error("Steam current visual publication contains duplicate paths");
  }
  return {
    repoRoot,
    manifests: [
      itemFamily[0]!,
      nodeFamily[0]!,
      processedItemFamily[0]!,
      buildingFamily[0]!
    ],
    assets
  };
}

/** Publish the exact CURRENT Electric families while keeping copper external. */
export function createV5ElectricCurrentVisualsPublication(): V5ElectricCurrentVisualsPublication {
  const repoRoot = findRepositoryRoot();
  const resourceNodeIds = [
    "resource-node.electric.zinc-ore",
    "resource-node.electric.nickel-ore",
    "resource-node.electric.mica",
    "resource-node.electric.silver-sand",
    "resource-node.electric.quartz-crystal"
  ] as const;
  const itemIds = [
    "item.electric.zinc-ore", "item.electric.nickel-ore", "item.electric.mica",
    "item.electric.silver-sand", "item.electric.quartz-crystal",
    "item.electric.copper-wire", "item.electric.zinc-plate",
    "item.electric.nickel-ingot", "item.electric.mica-sheet",
    "item.electric.silver-contact", "item.electric.silicon-wafer",
    "item.electric.copper-coil", "item.electric.capacitor-cell",
    "item.electric.resistor-pack", "item.electric.insulated-cable",
    "item.electric.relay-core", "item.electric.rectifier-plate",
    "item.electric.power-unit", "item.electric.motor-stator",
    "item.electric.transformer-core", "item.electric.switchgear-module",
    "item.electric.sensor-probe", "item.electric.grid-meter",
    "item.electric.power-conduit", "item.electric.battery-rack",
    "item.electric.substation-busbar", "item.electric.circuit-textbook",
    "item.electric.city-signal-beacon", "item.electric.electrification-charter"
  ] as const;
  const holdItemIds = [
    "item.electric.emergency-power-pack", "item.electric.grid-permit",
    "item.electric.lighting-module", "item.electric.surge-arrestor"
  ] as const;
  const resourceRoles = pinnedManifestRecordRoles(
    repoRoot,
    V5_ELECTRIC_RESOURCE_PUBLICATION_MANIFEST_PATH,
    V5_ELECTRIC_RESOURCE_PUBLICATION_MANIFEST_SHA256,
    "resourceNodeId",
    resourceNodeIds,
    ["assetSetId", "contactShadowAssetId", "compactIconAssetId"]
  );
  const itemRoles = pinnedManifestRecordRoles(
    repoRoot,
    V5_ELECTRIC_ITEM_PUBLICATION_MANIFEST_PATH,
    V5_ELECTRIC_ITEM_PUBLICATION_MANIFEST_SHA256,
    "itemId",
    itemIds,
    ["worldAssetId", "iconAssetId"]
  );
  const resourceFamily = publishSteamVisualFamily(repoRoot, {
    manifestPath: V5_ELECTRIC_RESOURCE_PUBLICATION_MANIFEST_PATH,
    manifestUrl: `/${V5_ELECTRIC_RESOURCE_PUBLICATION_MANIFEST_PATH}`,
    manifestSha256: V5_ELECTRIC_RESOURCE_PUBLICATION_MANIFEST_SHA256,
    manifestId: "v5-electric-native-resource-design-v1",
    status: "production-ready-electric-native-resource-nodes-current-runtime-publication",
    canonicalKey: "resourceNodeId",
    canonicalIds: resourceNodeIds,
    frameDataKey: "frameData",
    recordRoles: resourceRoles,
    roles: [
      { id: "body", stableIds: resourceRoles.assetSetId!, logicalSize: 56 },
      { id: "contact-shadow", stableIds: resourceRoles.contactShadowAssetId!, logicalSize: 56 },
      { id: "compact-icons", stableIds: resourceRoles.compactIconAssetId!, logicalSize: 48 }
    ]
  });
  const itemFamily = publishSteamVisualFamily(repoRoot, {
    manifestPath: V5_ELECTRIC_ITEM_PUBLICATION_MANIFEST_PATH,
    manifestUrl: `/${V5_ELECTRIC_ITEM_PUBLICATION_MANIFEST_PATH}`,
    manifestSha256: V5_ELECTRIC_ITEM_PUBLICATION_MANIFEST_SHA256,
    manifestId: "v5-electric-material-items-v1",
    status: "production-ready-electric-materials-current-runtime-publication",
    canonicalKey: "itemId",
    canonicalIds: itemIds,
    frameDataKey: "frameData",
    holdExcludedIds: holdItemIds,
    recordRoles: itemRoles,
    roles: [
      { id: "world-items", stableIds: itemRoles.worldAssetId!, logicalSize: 32 },
      { id: "compact-icons", stableIds: itemRoles.iconAssetId!, logicalSize: 48 }
    ]
  });
  const buildingFamily = publishElectricBuildingVisualFamily(repoRoot);
  const assets = [...resourceFamily, ...itemFamily, ...buildingFamily];
  if (new Set(assets.map(({ urlPath }) => urlPath)).size !== assets.length) {
    throw new Error("Electric current visual publication contains duplicate paths");
  }
  return {
    repoRoot,
    manifests: [resourceFamily[0]!, itemFamily[0]!, buildingFamily[0]!],
    assets
  };
}

/** Publish the exact CURRENT Automation families while keeping gold/deep-mine external. */
export function createV5AutomationCurrentVisualsPublication(): V5AutomationCurrentVisualsPublication {
  const repoRoot = findRepositoryRoot();
  const resourceNodeIds = [
    "resource-node.automation.rare-earth-ore",
    "resource-node.automation.cobalt-ore",
    "resource-node.automation.lithium-brine",
    "resource-node.automation.optical-crystal",
    "resource-node.automation.polymer-feedstock"
  ] as const;
  const itemIds = [
    "item.automation.rare-earth-ore", "item.automation.cobalt-ore",
    "item.automation.lithium-brine", "item.automation.optical-crystal",
    "item.automation.polymer-feedstock", "item.automation.gold-contact",
    "item.automation.rare-earth-magnet", "item.automation.cobalt-alloy",
    "item.automation.lithium-cell", "item.automation.optical-glass",
    "item.automation.polymer-resin", "item.automation.control-circuit",
    "item.automation.sensor-module", "item.automation.servo-motor",
    "item.automation.logic-array", "item.automation.memory-wafer",
    "item.automation.actuator-joint", "item.automation.robot-chassis",
    "item.automation.machine-vision-core", "item.automation.knowledge-carrier",
    "item.automation.control-cabinet", "item.automation.data-trunk",
    "item.automation.autonomy-protocol", "item.automation.production-genome",
    "item.automation.unattended-zone-license"
  ] as const;
  const holdItemIds = [
    "item.automation.programmable-sorter-core",
    "item.automation.maintenance-drone-kit",
    "item.automation.blueprint-matrix",
    "item.automation.automated-warehouse-pod",
    "item.automation.diagnostic-relay",
    "item.automation.remote-repair-package",
    "item.automation.safety-model-capsule",
    "item.automation.regional-control-key"
  ] as const;
  const resourceRoles = pinnedManifestRecordRoles(
    repoRoot,
    V5_AUTOMATION_RESOURCE_PUBLICATION_MANIFEST_PATH,
    V5_AUTOMATION_RESOURCE_PUBLICATION_MANIFEST_SHA256,
    "resourceNodeId",
    resourceNodeIds,
    ["bodyAssetId", "contactShadowAssetId", "compactIconAssetId"]
  );
  const itemRoles = pinnedManifestRecordRoles(
    repoRoot,
    V5_AUTOMATION_ITEM_PUBLICATION_MANIFEST_PATH,
    V5_AUTOMATION_ITEM_PUBLICATION_MANIFEST_SHA256,
    "itemId",
    itemIds,
    ["worldAssetId", "iconAssetId"]
  );
  const resourceFamily = publishAutomationVisualFamily(repoRoot, {
    manifestPath: V5_AUTOMATION_RESOURCE_PUBLICATION_MANIFEST_PATH,
    manifestSha256: V5_AUTOMATION_RESOURCE_PUBLICATION_MANIFEST_SHA256,
    manifestId: "v5-automation-native-resource-design-v1",
    canonicalKey: "resourceNodeId",
    canonicalIds: resourceNodeIds,
    recordRoles: resourceRoles,
    externalAuthorityKey: "externalGoldAuthority",
    externalAuthorityManifest:
      "assets/manifests/v5-fireseed-world-resource-nodes-v1.json",
    roles: [
      { id: "body", stableIds: resourceRoles.bodyAssetId!, logicalSize: 56 },
      { id: "contact-shadow", stableIds: resourceRoles.contactShadowAssetId!, logicalSize: 56 },
      { id: "compact-icons", stableIds: resourceRoles.compactIconAssetId!, logicalSize: 48 }
    ]
  });
  const itemFamily = publishAutomationVisualFamily(repoRoot, {
    manifestPath: V5_AUTOMATION_ITEM_PUBLICATION_MANIFEST_PATH,
    manifestSha256: V5_AUTOMATION_ITEM_PUBLICATION_MANIFEST_SHA256,
    manifestId: "v5-automation-material-items-v1",
    canonicalKey: "itemId",
    canonicalIds: itemIds,
    holdExcludedIds: holdItemIds,
    recordRoles: itemRoles,
    externalAuthorityKey: "externalGoldAuthority",
    externalAuthorityManifest:
      "assets/manifests/v5-imagegen-asset-library-v1.json",
    roles: [
      { id: "world-items", stableIds: itemRoles.worldAssetId!, logicalSize: 32 },
      { id: "compact-icons", stableIds: itemRoles.iconAssetId!, logicalSize: 48 }
    ]
  });
  const buildingFamily = publishAutomationBuildingVisualFamily(repoRoot);
  const assets = [...resourceFamily, ...itemFamily, ...buildingFamily];
  if (new Set(assets.map(({ urlPath }) => urlPath)).size !== assets.length) {
    throw new Error("Automation current visual publication contains duplicate paths");
  }
  return {
    repoRoot,
    manifests: [resourceFamily[0]!, itemFamily[0]!, buildingFamily[0]!],
    assets
  };
}

interface AutomationVisualFamilyPublicationContract {
  readonly manifestPath: string;
  readonly manifestSha256: string;
  readonly manifestId: string;
  readonly canonicalKey: "itemId" | "resourceNodeId";
  readonly canonicalIds: readonly string[];
  readonly holdExcludedIds?: readonly string[];
  readonly recordRoles: Readonly<Record<string, readonly string[]>>;
  readonly externalAuthorityKey: string;
  readonly externalAuthorityManifest: string;
  readonly roles: readonly {
    readonly id: string;
    readonly stableIds: readonly string[];
    readonly logicalSize: number;
  }[];
}

function publishAutomationVisualFamily(
  repoRoot: string,
  contract: AutomationVisualFamilyPublicationContract
): V5RuntimePublishedAsset[] {
  const manifestFilePath = resolve(repoRoot, contract.manifestPath);
  const manifestBytes = readFile(manifestFilePath, `${contract.manifestId} manifest`);
  if (sha256(manifestBytes) !== contract.manifestSha256) {
    throw new Error(`${contract.manifestId} manifest hash mismatch`);
  }
  const manifest = parseJsonObject(manifestBytes, `${contract.manifestId} manifest`);
  const externalAuthority = manifest[contract.externalAuthorityKey];
  if (manifest.schemaVersion !== 1 || manifest.manifestId !== contract.manifestId ||
      manifest.status !== "production-ready-automation-current-runtime-publication" ||
      manifest.productionCutout !== true || manifest.ag05Consumable !== true ||
      manifest.runtimePublication !== true || manifest.failClosed !== true ||
      manifest.noAlias !== true || manifest.noGenericFallback !== true ||
      manifest.currentCoverageCount !== contract.canonicalIds.length + 1 ||
      manifest.newAtlasRecordCount !== contract.canonicalIds.length ||
      !Array.isArray(manifest.records) ||
      manifest.records.length !== contract.canonicalIds.length ||
      !manifest.frameData || typeof manifest.frameData !== "object" ||
      Array.isArray(manifest.frameData) || !externalAuthority ||
      typeof externalAuthority !== "object" || Array.isArray(externalAuthority) ||
      (externalAuthority as Record<string, unknown>).manifest !==
        contract.externalAuthorityManifest ||
      (contract.holdExcludedIds &&
        (!sameStringOrder(manifest.holdExcludedItemIds, contract.holdExcludedIds) ||
          manifest.holdPublished !== false))) {
    throw new Error(`${contract.manifestId} publication contract is invalid`);
  }
  manifest.records.forEach((raw, index) => {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      throw new Error(`${contract.manifestId} record ${index} is invalid`);
    }
    const record = raw as Record<string, unknown>;
    if (record[contract.canonicalKey] !== contract.canonicalIds[index] ||
        record.productStatus !== "CURRENT-EXECUTABLE" ||
        record.runtimePublicationAllowed !== true) {
      throw new Error(`${contract.manifestId} record ${index} authority is invalid`);
    }
    for (const [field, expected] of Object.entries(contract.recordRoles)) {
      if (record[field] !== expected[index]) {
        throw new Error(`${contract.manifestId} record ${index} ${field} is invalid`);
      }
    }
  });
  const manifestAsset: V5RuntimePublishedAsset = {
    urlPath: `/${contract.manifestPath}`,
    filePath: manifestFilePath,
    bytes: manifestBytes,
    sha256: contract.manifestSha256,
    contentType: "application/json; charset=utf-8"
  };
  const generatedRoot = resolve(
    repoRoot,
    `assets/generated/atlases/atlas.sprite.${contract.manifestId}`
  );
  const references = manifest.frameData as Record<string, unknown>;
  const assets: V5RuntimePublishedAsset[] = [manifestAsset];
  for (const role of contract.roles) {
    const rawReference = references[role.id];
    if (!rawReference || typeof rawReference !== "object" ||
        Array.isArray(rawReference)) {
      throw new Error(`${contract.manifestId} ${role.id} frame data is missing`);
    }
    const reference = rawReference as Record<string, unknown>;
    if (typeof reference.path !== "string" || !isSha256(reference.sha256)) {
      throw new Error(`${contract.manifestId} ${role.id} frame reference is invalid`);
    }
    const framePath = approvedSteamGeneratedPath(
      reference.path,
      contract.manifestId,
      `${role.id} frame data`
    );
    const frameBytes = readFile(resolve(repoRoot, framePath), `${role.id} frame data`);
    if (sha256(frameBytes) !== reference.sha256) {
      throw new Error(`${contract.manifestId} ${role.id} frame-data hash mismatch`);
    }
    const frameData = parseJsonObject(frameBytes, `${contract.manifestId} ${role.id}`);
    if (frameData.schemaVersion !== 1 ||
        frameData.atlasId !== `atlas.sprite.${contract.manifestId}` ||
        frameData.role !== role.id ||
        !sameStringOrder(frameData.stableFrameOrder, role.stableIds) ||
        !frameData.densities || typeof frameData.densities !== "object" ||
        Array.isArray(frameData.densities)) {
      throw new Error(`${contract.manifestId} ${role.id} frame-data contract is invalid`);
    }
    assets.push(publishedJsonAsset(repoRoot, generatedRoot, framePath, frameBytes));
    const densities = frameData.densities as Record<string, unknown>;
    for (const density of [1, 2] as const) {
      const rawDensity = densities[`${density}x`];
      if (!rawDensity || typeof rawDensity !== "object" ||
          Array.isArray(rawDensity)) {
        throw new Error(`${contract.manifestId} ${role.id} ${density}x is missing`);
      }
      const densityRecord = rawDensity as Record<string, unknown>;
      if (densityRecord.densityScale !== density ||
          !Array.isArray(densityRecord.frames) ||
          densityRecord.frames.length !== role.stableIds.length ||
          !densityRecord.atlas || typeof densityRecord.atlas !== "object" ||
          Array.isArray(densityRecord.atlas)) {
        throw new Error(`${contract.manifestId} ${role.id} ${density}x is invalid`);
      }
      densityRecord.frames.forEach((rawFrame, index) => {
        if (!rawFrame || typeof rawFrame !== "object" || Array.isArray(rawFrame)) {
          throw new Error(`${contract.manifestId} ${role.id} frame ${index} is invalid`);
        }
        const frame = rawFrame as Record<string, unknown>;
        if (frame.stableFrameId !== role.stableIds[index] ||
            frame.densityScale !== density ||
            !sameNumberPair(frame.logicalSize, [role.logicalSize, role.logicalSize]) ||
            !sameNumberPair(frame.anchor, [0.5, 0.5]) ||
            !isAtlasRect(frame.rect) || frame.rect[2] !== role.logicalSize * density ||
            frame.rect[3] !== role.logicalSize * density) {
          throw new Error(`${contract.manifestId} ${role.id} frame ${index} geometry is invalid`);
        }
      });
      const atlas = densityRecord.atlas as Record<string, unknown>;
      if (typeof atlas.path !== "string" || !isSha256(atlas.sha256) ||
          !isPositivePair(atlas.size)) {
        throw new Error(`${contract.manifestId} ${role.id} ${density}x atlas is invalid`);
      }
      const atlasPath = approvedSteamGeneratedPath(
        atlas.path,
        contract.manifestId,
        `${role.id} ${density}x atlas`
      );
      const atlasAsset = publishedGeneratedAsset(
        repoRoot,
        generatedRoot,
        atlasPath,
        atlas.sha256,
        `${contract.manifestId} ${role.id} ${density}x atlas`
      );
      assertPngDimensions(
        atlasAsset.bytes,
        atlas.size as readonly [number, number],
        `${contract.manifestId} ${role.id} ${density}x atlas`
      );
      assets.push(atlasAsset);
    }
  }
  return assets;
}

function publishAutomationBuildingVisualFamily(
  repoRoot: string
): V5RuntimePublishedAsset[] {
  const buildingIds = [
    "building.automation.precision-refiner",
    "building.automation.magnet-sinterer",
    "building.automation.cell-plant",
    "building.automation.polymer-reactor",
    "building.automation.circuit-assembler",
    "building.automation.mechatronics-bay",
    "building.automation.knowledge-compiler",
    "building.automation.control-center",
    "building.automation.automated-depot",
    "building.automation.autonomy-command",
    "building.automation.extractor-cobalt-ore",
    "building.automation.extractor-lithium-brine",
    "building.automation.extractor-optical-crystal",
    "building.automation.extractor-polymer-feedstock"
  ] as const;
  const holdIds = [
    "building.automation.chemical-well",
    "building.automation.remote-maintenance-hub",
    "building.automation.item-filter-splitter",
    "building.automation.priority-router",
    "building.automation.quota-buffer",
    "building.automation.signal-relay",
    "building.automation.condition-gate",
    "building.automation.blueprint-yard"
  ] as const;
  const manifestPath = V5_AUTOMATION_BUILDING_PUBLICATION_MANIFEST_PATH;
  const manifestFilePath = resolve(repoRoot, manifestPath);
  const manifestBytes = readFile(manifestFilePath, "Automation building manifest");
  if (sha256(manifestBytes) !== V5_AUTOMATION_BUILDING_PUBLICATION_MANIFEST_SHA256) {
    throw new Error("Automation building manifest hash mismatch");
  }
  const manifest = parseJsonObject(manifestBytes, "Automation building manifest");
  const externalDeepMine = manifest.externalDeepMineAuthority;
  if (manifest.schemaVersion !== 1 ||
      manifest.manifestId !== "v5-automation-building-identities-v1" ||
      manifest.status !== "production-ready-automation-current-runtime-publication" ||
      manifest.productionCutout !== true || manifest.ag05Consumable !== true ||
      manifest.runtimePublication !== true || manifest.failClosed !== true ||
      manifest.noAlias !== true || manifest.noGenericFallback !== true ||
      manifest.holdPublished !== false ||
      manifest.currentCoverageCount !== buildingIds.length + 1 ||
      manifest.newAtlasRecordCount !== buildingIds.length ||
      !sameStringOrder(manifest.holdExcludedBuildingIds, holdIds) ||
      !externalDeepMine || typeof externalDeepMine !== "object" ||
      Array.isArray(externalDeepMine) ||
      (externalDeepMine as Record<string, unknown>).manifest !==
        "assets/manifests/v5-imagegen-asset-library-v1.json" ||
      !Array.isArray(manifest.records) || manifest.records.length !== buildingIds.length ||
      !manifest.frameData || typeof manifest.frameData !== "object" ||
      Array.isArray(manifest.frameData)) {
    throw new Error("Automation building publication contract is invalid");
  }
  const roles = [
    ["world-body", "bodyAssetId"],
    ["world-contact-shadow", "shadowAssetId"],
    ["catalog-thumbnails", "catalogAssetId"]
  ] as const;
  const records = manifest.records as unknown[];
  records.forEach((raw, index) => {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      throw new Error(`Automation building record ${index} is invalid`);
    }
    const record = raw as Record<string, unknown>;
    if (record.buildingId !== buildingIds[index] ||
        typeof record.assetSetId !== "string" || !isPositivePair(record.footprint) ||
        record.productStatus !== "CURRENT-EXECUTABLE" ||
        record.runtimePublicationAllowed !== true) {
      throw new Error(`Automation building record ${index} authority is invalid`);
    }
    for (const [, field] of roles) {
      if (typeof record[field] !== "string") {
        throw new Error(`Automation building record ${index} ${field} is invalid`);
      }
    }
  });
  const manifestAsset: V5RuntimePublishedAsset = {
    urlPath: `/${manifestPath}`,
    filePath: manifestFilePath,
    bytes: manifestBytes,
    sha256: V5_AUTOMATION_BUILDING_PUBLICATION_MANIFEST_SHA256,
    contentType: "application/json; charset=utf-8"
  };
  const generatedRoot = resolve(
    repoRoot,
    "assets/generated/atlases/atlas.sprite.v5-automation-building-identities-v1"
  );
  const references = manifest.frameData as Record<string, unknown>;
  const assets: V5RuntimePublishedAsset[] = [manifestAsset];
  for (const [role, field] of roles) {
    const rawReference = references[role];
    if (!rawReference || typeof rawReference !== "object" ||
        Array.isArray(rawReference)) {
      throw new Error(`Automation building ${role} frame data is missing`);
    }
    const reference = rawReference as Record<string, unknown>;
    if (typeof reference.path !== "string" || !isSha256(reference.sha256)) {
      throw new Error(`Automation building ${role} frame reference is invalid`);
    }
    const framePath = approvedSteamGeneratedPath(
      reference.path,
      "v5-automation-building-identities-v1",
      `${role} frame data`
    );
    const frameBytes = readFile(resolve(repoRoot, framePath), `Automation ${role}`);
    if (sha256(frameBytes) !== reference.sha256) {
      throw new Error(`Automation building ${role} frame-data hash mismatch`);
    }
    const frameData = parseJsonObject(frameBytes, `Automation building ${role}`);
    if (frameData.schemaVersion !== 1 ||
        frameData.atlasId !== "atlas.sprite.v5-automation-building-identities-v1" ||
        frameData.role !== role || !frameData.densities ||
        typeof frameData.densities !== "object" || Array.isArray(frameData.densities)) {
      throw new Error(`Automation building ${role} frame-data contract is invalid`);
    }
    assets.push(publishedJsonAsset(repoRoot, generatedRoot, framePath, frameBytes));
    const densities = frameData.densities as Record<string, unknown>;
    for (const density of [1, 2] as const) {
      const rawDensity = densities[`${density}x`];
      if (!rawDensity || typeof rawDensity !== "object" ||
          Array.isArray(rawDensity)) {
        throw new Error(`Automation building ${role} ${density}x is missing`);
      }
      const densityRecord = rawDensity as Record<string, unknown>;
      if (densityRecord.densityScale !== density ||
          !Array.isArray(densityRecord.frames) ||
          densityRecord.frames.length !== records.length ||
          !densityRecord.atlas || typeof densityRecord.atlas !== "object" ||
          Array.isArray(densityRecord.atlas)) {
        throw new Error(`Automation building ${role} ${density}x is invalid`);
      }
      densityRecord.frames.forEach((rawFrame, index) => {
        if (!rawFrame || typeof rawFrame !== "object" || Array.isArray(rawFrame)) {
          throw new Error(`Automation building ${role} frame ${index} is invalid`);
        }
        const record = records[index] as Record<string, unknown>;
        const footprint = record.footprint as readonly [number, number];
        const logicalSize = role === "catalog-thumbnails"
          ? [128, 128] as const
          : [footprint[0] * 56, footprint[1] * 56] as const;
        const frame = rawFrame as Record<string, unknown>;
        if (frame.buildingId !== buildingIds[index] ||
            frame.stableFrameId !== record[field] ||
            frame.densityScale !== density ||
            !sameNumberPair(frame.logicalSize, logicalSize) ||
            !sameNumberPair(frame.anchor, [0.5, 0.5]) ||
            !isAtlasRect(frame.rect) || frame.rect[2] !== logicalSize[0] * density ||
            frame.rect[3] !== logicalSize[1] * density) {
          throw new Error(`Automation building ${role} frame ${index} geometry is invalid`);
        }
      });
      const atlas = densityRecord.atlas as Record<string, unknown>;
      if (typeof atlas.path !== "string" || !isSha256(atlas.sha256) ||
          !isPositivePair(atlas.size)) {
        throw new Error(`Automation building ${role} ${density}x atlas is invalid`);
      }
      const atlasPath = approvedSteamGeneratedPath(
        atlas.path,
        "v5-automation-building-identities-v1",
        `${role} ${density}x atlas`
      );
      const atlasAsset = publishedGeneratedAsset(
        repoRoot,
        generatedRoot,
        atlasPath,
        atlas.sha256,
        `Automation building ${role} ${density}x atlas`
      );
      assertPngDimensions(
        atlasAsset.bytes,
        atlas.size as readonly [number, number],
        `Automation building ${role} ${density}x atlas`
      );
      assets.push(atlasAsset);
    }
  }
  return assets;
}

function pinnedManifestRecordRoles(
  repoRoot: string,
  manifestPath: string,
  expectedHash: string,
  canonicalKey: string,
  canonicalIds: readonly string[],
  roleFields: readonly string[]
): Readonly<Record<string, readonly string[]>> {
  const bytes = readFile(resolve(repoRoot, manifestPath), `${manifestPath} manifest`);
  if (sha256(bytes) !== expectedHash) throw new Error(`${manifestPath} hash mismatch`);
  const value = parseJsonObject(bytes, `${manifestPath} manifest`);
  if (!Array.isArray(value.records) || value.records.length !== canonicalIds.length) {
    throw new Error(`${manifestPath} record coverage is invalid`);
  }
  const roles: Record<string, string[]> = Object.fromEntries(
    roleFields.map((field) => [field, []])
  );
  value.records.forEach((raw, index) => {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      throw new Error(`${manifestPath} record ${index} is invalid`);
    }
    const record = raw as Record<string, unknown>;
    if (record[canonicalKey] !== canonicalIds[index]) {
      throw new Error(`${manifestPath} canonical record ${index} is invalid`);
    }
    for (const field of roleFields) {
      const value = record[field];
      if (typeof value !== "string" || value.length === 0) {
        throw new Error(`${manifestPath} ${field} record ${index} is invalid`);
      }
      roles[field]!.push(value);
    }
  });
  return roles;
}

function publishElectricBuildingVisualFamily(
  repoRoot: string
): V5RuntimePublishedAsset[] {
  const buildingIds = [
    "building.electric.conductive-mine", "building.electric.wire-mill",
    "building.electric.electroplating-bath", "building.electric.wafer-furnace",
    "building.electric.insulation-press", "building.electric.coil-winder",
    "building.electric.power-assembler", "building.electric.switchgear-shop",
    "building.electric.electrical-lab", "building.electric.battery-station",
    "building.electric.electrification-hall",
    "building.electric.extractor-nickel-ore", "building.electric.extractor-mica",
    "building.electric.extractor-silver-sand",
    "building.electric.extractor-quartz-crystal"
  ] as const;
  const holdIds = [
    "building.electric.crystal-quarry", "building.electric.power-line",
    "building.electric.priority-switch", "building.electric.steam-generator",
    "building.electric.substation"
  ] as const;
  const manifestPath = V5_ELECTRIC_BUILDING_PUBLICATION_MANIFEST_PATH;
  const manifestFilePath = resolve(repoRoot, manifestPath);
  const manifestBytes = readFile(manifestFilePath, "Electric building manifest");
  if (sha256(manifestBytes) !== V5_ELECTRIC_BUILDING_PUBLICATION_MANIFEST_SHA256) {
    throw new Error("Electric building manifest hash mismatch");
  }
  const manifest = parseJsonObject(manifestBytes, "Electric building manifest");
  if (manifest.schemaVersion !== 1 ||
      manifest.manifestId !== "v5-electric-building-identities-v1" ||
      manifest.status !== "production-ready-electric-buildings-current-runtime-publication" ||
      manifest.productionCutout !== true || manifest.ag05Consumable !== true ||
      manifest.runtimePublication !== true || manifest.failClosed !== true ||
      manifest.noGenericFallback !== true ||
      manifest.noInventedRuntimePublication !== true ||
      manifest.recordCount !== buildingIds.length ||
      manifest.currentExecutableCount !== buildingIds.length ||
      manifest.runtimeBindingEligibleCount !== buildingIds.length ||
      !sameStringOrder(manifest.holdExcludedBuildingIds, holdIds) ||
      !Array.isArray(manifest.records) || manifest.records.length !== buildingIds.length ||
      !manifest.frameData || typeof manifest.frameData !== "object" ||
      Array.isArray(manifest.frameData)) {
    throw new Error("Electric building publication contract is invalid");
  }
  const roleContracts = [
    ["world-body", "bodyAssetId"],
    ["world-contact-shadow", "shadowAssetId"],
    ["world-emissive", "emissiveAssetId"],
    ["catalog-thumbnails", "catalogAssetId"],
    ["compact-icons", "iconAssetId"]
  ] as const;
  const records = manifest.records as unknown[];
  records.forEach((raw, index) => {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      throw new Error(`Electric building record ${index} is invalid`);
    }
    const record = raw as Record<string, unknown>;
    if (record.buildingId !== buildingIds[index] ||
        typeof record.assetSetId !== "string" || !isPositivePair(record.footprint) ||
        record.status !== "current-executable" ||
        record.productStatus !== "CURRENT-EXECUTABLE" ||
        record.runtimeBindingEligible !== true || record.runtimePublication !== true ||
        record.ag05Consumable !== true) {
      throw new Error(`Electric building record ${index} authority is invalid`);
    }
    for (const [, field] of roleContracts) {
      if (typeof record[field] !== "string") {
        throw new Error(`Electric building record ${index} ${field} is invalid`);
      }
    }
  });
  const manifestAsset: V5RuntimePublishedAsset = {
    urlPath: `/${manifestPath}`,
    filePath: manifestFilePath,
    bytes: manifestBytes,
    sha256: V5_ELECTRIC_BUILDING_PUBLICATION_MANIFEST_SHA256,
    contentType: "application/json; charset=utf-8"
  };
  const generatedRoot = resolve(
    repoRoot,
    "assets/generated/atlases/atlas.sprite.v5-electric-building-identities-v1"
  );
  const references = manifest.frameData as Record<string, unknown>;
  const assets: V5RuntimePublishedAsset[] = [manifestAsset];
  for (const [role, field] of roleContracts) {
    const rawReference = references[role];
    if (!rawReference || typeof rawReference !== "object" ||
        Array.isArray(rawReference)) {
      throw new Error(`Electric building ${role} frame data is missing`);
    }
    const reference = rawReference as Record<string, unknown>;
    if (typeof reference.path !== "string" || !isSha256(reference.sha256)) {
      throw new Error(`Electric building ${role} frame reference is invalid`);
    }
    const framePath = approvedSteamGeneratedPath(
      reference.path,
      "v5-electric-building-identities-v1",
      `${role} frame data`
    );
    const frameBytes = readFile(resolve(repoRoot, framePath), `Electric ${role}`);
    if (sha256(frameBytes) !== reference.sha256) {
      throw new Error(`Electric building ${role} frame-data hash mismatch`);
    }
    const frameData = parseJsonObject(frameBytes, `Electric building ${role}`);
    if (frameData.schemaVersion !== 1 ||
        frameData.atlasId !== "atlas.sprite.v5-electric-building-identities-v1" ||
        frameData.role !== role || !frameData.densities ||
        typeof frameData.densities !== "object" || Array.isArray(frameData.densities)) {
      throw new Error(`Electric building ${role} frame-data contract is invalid`);
    }
    assets.push(publishedJsonAsset(repoRoot, generatedRoot, framePath, frameBytes));
    const densities = frameData.densities as Record<string, unknown>;
    for (const density of [1, 2] as const) {
      const rawDensity = densities[`${density}x`];
      if (!rawDensity || typeof rawDensity !== "object" || Array.isArray(rawDensity)) {
        throw new Error(`Electric building ${role} ${density}x is missing`);
      }
      const densityRecord = rawDensity as Record<string, unknown>;
      if (densityRecord.densityScale !== density ||
          !Array.isArray(densityRecord.frames) ||
          densityRecord.frames.length !== records.length ||
          !densityRecord.atlas || typeof densityRecord.atlas !== "object" ||
          Array.isArray(densityRecord.atlas)) {
        throw new Error(`Electric building ${role} ${density}x is invalid`);
      }
      densityRecord.frames.forEach((rawFrame, index) => {
        const record = records[index] as Record<string, unknown>;
        const footprint = record.footprint as readonly [number, number];
        const logicalSize = role === "catalog-thumbnails"
          ? [128, 128] as const
          : role === "compact-icons"
            ? [48, 48] as const
            : [footprint[0] * 56, footprint[1] * 56] as const;
        if (!rawFrame || typeof rawFrame !== "object" || Array.isArray(rawFrame)) {
          throw new Error(`Electric building ${role} frame ${index} is invalid`);
        }
        const frame = rawFrame as Record<string, unknown>;
        if (frame.buildingId !== buildingIds[index] ||
            frame.stableFrameId !== record[field] ||
            frame.densityScale !== density ||
            !sameNumberPair(frame.logicalSize, logicalSize) ||
            !sameNumberPair(frame.anchor, [0.5, 0.5]) ||
            !isAtlasRect(frame.rect) || frame.rect[2] !== logicalSize[0] * density ||
            frame.rect[3] !== logicalSize[1] * density) {
          throw new Error(`Electric building ${role} frame ${index} geometry is invalid`);
        }
      });
      const atlas = densityRecord.atlas as Record<string, unknown>;
      if (typeof atlas.path !== "string" || !isSha256(atlas.sha256) ||
          !isPositivePair(atlas.size)) {
        throw new Error(`Electric building ${role} ${density}x atlas is invalid`);
      }
      const atlasPath = approvedSteamGeneratedPath(
        atlas.path,
        "v5-electric-building-identities-v1",
        `${role} ${density}x atlas`
      );
      const atlasAsset = publishedGeneratedAsset(
        repoRoot,
        generatedRoot,
        atlasPath,
        atlas.sha256,
        `Electric building ${role} ${density}x atlas`
      );
      assertPngDimensions(
        atlasAsset.bytes,
        atlas.size as readonly [number, number],
        `Electric building ${role} ${density}x atlas`
      );
      assets.push(atlasAsset);
    }
  }
  return assets;
}

interface SteamVisualFamilyPublicationContract {
  readonly manifestPath: string;
  readonly manifestUrl: string;
  readonly manifestSha256: string;
  readonly manifestId: string;
  readonly status: string;
  readonly canonicalKey: "itemId" | "resourceNodeId";
  readonly canonicalIds: readonly string[];
  readonly frameDataKey: "consumerFrameData" | "frameData";
  readonly holdExcludedIds?: readonly string[];
  readonly recordRoles: Readonly<Record<string, readonly string[]>>;
  readonly roles: readonly {
    readonly id: string;
    readonly stableIds: readonly string[];
    readonly logicalSize: number;
  }[];
}

function publishSteamVisualFamily(
  repoRoot: string,
  contract: SteamVisualFamilyPublicationContract
): V5RuntimePublishedAsset[] {
  const manifestFilePath = resolve(repoRoot, contract.manifestPath);
  const manifestBytes = readFile(manifestFilePath, `${contract.manifestId} manifest`);
  if (sha256(manifestBytes) !== contract.manifestSha256) {
    throw new Error(`${contract.manifestId} manifest hash mismatch`);
  }
  const manifest = parseJsonObject(manifestBytes, `${contract.manifestId} manifest`);
  if (manifest.schemaVersion !== 1 || manifest.manifestId !== contract.manifestId ||
      manifest.status !== contract.status || manifest.productionCutout !== true ||
      manifest.ag05Consumable !== true || manifest.runtimePublication !== true ||
      manifest.failClosed !== true || manifest.recordCount !== contract.canonicalIds.length ||
      !Array.isArray(manifest.records) ||
      manifest.records.length !== contract.canonicalIds.length ||
      !manifest[contract.frameDataKey] ||
      typeof manifest[contract.frameDataKey] !== "object" ||
      Array.isArray(manifest[contract.frameDataKey]) ||
      (contract.holdExcludedIds &&
        !sameStringOrder(manifest.holdExcludedItemIds, contract.holdExcludedIds))) {
    throw new Error(`${contract.manifestId} publication contract is invalid`);
  }
  manifest.records.forEach((value, index) => {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new Error(`${contract.manifestId} record ${index} is invalid`);
    }
    const record = value as Record<string, unknown>;
    if (record[contract.canonicalKey] !== contract.canonicalIds[index] ||
        record.productStatus !== "CURRENT-EXECUTABLE") {
      throw new Error(`${contract.manifestId} record ${index} authority is invalid`);
    }
    for (const [field, expected] of Object.entries(contract.recordRoles)) {
      if (record[field] !== expected[index]) {
        throw new Error(`${contract.manifestId} record ${index} ${field} is invalid`);
      }
    }
    if ((contract.canonicalKey === "itemId" &&
          (record.runtimePublication !== true ||
            (contract.frameDataKey === "frameData" &&
              record.runtimePublicationEligible !== true))) ||
        (contract.canonicalKey === "resourceNodeId" &&
          record.runtimePublicationAllowed !== true)) {
      throw new Error(`${contract.manifestId} record ${index} is not publishable`);
    }
  });
  const manifestAsset: V5RuntimePublishedAsset = {
    urlPath: contract.manifestUrl,
    filePath: manifestFilePath,
    bytes: manifestBytes,
    sha256: contract.manifestSha256,
    contentType: "application/json; charset=utf-8"
  };
  const generatedRoot = resolve(
    repoRoot,
    `assets/generated/atlases/atlas.sprite.${contract.manifestId}`
  );
  const frameReferences = manifest[contract.frameDataKey] as Record<string, unknown>;
  const assets: V5RuntimePublishedAsset[] = [manifestAsset];
  for (const role of contract.roles) {
    const reference = frameReferences[role.id];
    if (!reference || typeof reference !== "object" || Array.isArray(reference)) {
      throw new Error(`${contract.manifestId} ${role.id} frame data is missing`);
    }
    const frameReference = reference as Record<string, unknown>;
    if (typeof frameReference.path !== "string" || !isSha256(frameReference.sha256)) {
      throw new Error(`${contract.manifestId} ${role.id} frame reference is invalid`);
    }
    const framePath = approvedSteamGeneratedPath(
      frameReference.path,
      contract.manifestId,
      `${role.id} frame data`
    );
    const frameBytes = readFile(resolve(repoRoot, framePath), `${role.id} frame data`);
    if (sha256(frameBytes) !== frameReference.sha256) {
      throw new Error(`${contract.manifestId} ${role.id} frame-data hash mismatch`);
    }
    const frameData = parseJsonObject(frameBytes, `${contract.manifestId} ${role.id}`);
    if (frameData.schemaVersion !== 1 ||
        frameData.atlasId !== `atlas.sprite.${contract.manifestId}` ||
        frameData.role !== role.id ||
        !sameStringOrder(frameData.stableFrameOrder, role.stableIds) ||
        !frameData.densities || typeof frameData.densities !== "object" ||
        Array.isArray(frameData.densities)) {
      throw new Error(`${contract.manifestId} ${role.id} frame-data contract is invalid`);
    }
    assets.push(publishedJsonAsset(repoRoot, generatedRoot, framePath, frameBytes));
    const densities = frameData.densities as Record<string, unknown>;
    for (const density of [1, 2] as const) {
      const value = densities[`${density}x`];
      if (!value || typeof value !== "object" || Array.isArray(value)) {
        throw new Error(`${contract.manifestId} ${role.id} ${density}x is missing`);
      }
      const densityRecord = value as Record<string, unknown>;
      if (densityRecord.densityScale !== density ||
          !sameNumberPair(densityRecord.logicalFrameSize,
            [role.logicalSize, role.logicalSize]) ||
          !Array.isArray(densityRecord.frames) ||
          densityRecord.frames.length !== role.stableIds.length ||
          !densityRecord.atlas || typeof densityRecord.atlas !== "object" ||
          Array.isArray(densityRecord.atlas)) {
        throw new Error(`${contract.manifestId} ${role.id} ${density}x is invalid`);
      }
      densityRecord.frames.forEach((frameValue, index) => {
        if (!frameValue || typeof frameValue !== "object" || Array.isArray(frameValue)) {
          throw new Error(`${contract.manifestId} ${role.id} frame ${index} is invalid`);
        }
        const frame = frameValue as Record<string, unknown>;
        const stableId = frame.stableFrameId ?? frame.stableAssetId;
        const rect = frame.rect;
        if (stableId !== role.stableIds[index] ||
            !sameNumberPair(frame.anchor, [0.5, 0.5]) ||
            !isAtlasRect(rect) || rect[2] !== role.logicalSize * density ||
            rect[3] !== role.logicalSize * density) {
          throw new Error(`${contract.manifestId} ${role.id} frame ${index} geometry is invalid`);
        }
      });
      const atlas = densityRecord.atlas as Record<string, unknown>;
      if (typeof atlas.path !== "string" || !isSha256(atlas.sha256) ||
          !isPositivePair(atlas.size)) {
        throw new Error(`${contract.manifestId} ${role.id} ${density}x atlas is invalid`);
      }
      const atlasPath = approvedSteamGeneratedPath(
        atlas.path,
        contract.manifestId,
        `${role.id} ${density}x atlas`
      );
      const atlasAsset = publishedGeneratedAsset(
        repoRoot,
        generatedRoot,
        atlasPath,
        atlas.sha256,
        `${contract.manifestId} ${role.id} ${density}x atlas`
      );
      assertPngDimensions(
        atlasAsset.bytes,
        atlas.size as readonly [number, number],
        `${contract.manifestId} ${role.id} ${density}x atlas`
      );
      assets.push(atlasAsset);
    }
  }
  return assets;
}

function publishSteamBuildingVisualFamily(
  repoRoot: string
): V5RuntimePublishedAsset[] {
  const buildings = [
    ["building.steam.heavy-extractor", "asset.building.steam.heavy-extractor", 1, 1],
    ["building.steam.coking-oven", "asset.building.steam.coking-oven", 1, 2],
    ["building.steam.enzyme-vat", "asset.building.steam.enzyme-vat", 2, 2],
    ["building.steam.catalytic-carbonizer", "asset.building.steam.catalytic-carbonizer", 2, 2],
    ["building.steam.refractory-kiln", "asset.building.steam.refractory-kiln", 2, 2],
    ["building.steam.heavy-press", "asset.building.steam.heavy-press", 2, 2],
    ["building.steam.boiler-works", "asset.building.steam.boiler-works", 2, 2],
    ["building.steam.turbine-shop", "asset.building.steam.turbine-shop", 3, 3],
    ["building.steam.thermal-institute", "asset.building.steam.thermal-institute", 3, 3],
    ["building.steam.steam-power-house", "asset.building.steam.steam-power-house", 3, 3],
    ["building.steam.extractor-graphite", "asset.building.steam.extractor-graphite", 1, 1],
    ["building.steam.extractor-sulfur-crystal", "asset.building.steam.extractor-sulfur-crystal", 1, 2],
    ["building.steam.extractor-hot-spring-brine", "asset.building.steam.extractor-hot-spring-brine", 1, 2],
    ["building.steam.extractor-iron-rich-clay", "asset.building.steam.extractor-iron-rich-clay", 2, 2]
  ] as const;
  const holdIds = [
    "building.steam.batch-warehouse",
    "building.steam.brine-pump",
    "building.steam.pressure-lamp",
    "building.steam.safety-station"
  ] as const;
  const manifestFilePath = resolve(
    repoRoot,
    V5_STEAM_BUILDING_PUBLICATION_MANIFEST_PATH
  );
  const manifestBytes = readFile(manifestFilePath, "Steam building manifest");
  if (sha256(manifestBytes) !== V5_STEAM_BUILDING_PUBLICATION_MANIFEST_SHA256) {
    throw new Error("Steam building manifest hash mismatch");
  }
  const manifest = parseJsonObject(manifestBytes, "Steam building manifest");
  if (manifest.schemaVersion !== 1 ||
      manifest.manifestId !== "v5-steam-building-identities-v1" ||
      manifest.status !== "production-ready-steam-buildings-current-runtime-publication" ||
      manifest.productionCutout !== true || manifest.ag05Consumable !== true ||
      manifest.runtimePublication !== true || manifest.failClosed !== true ||
      manifest.recordCount !== buildings.length ||
      manifest.currentExecutableCount !== buildings.length ||
      manifest.runtimeBindingEligibleCount !== buildings.length ||
      !sameStringOrder(manifest.holdExcludedBuildingIds, holdIds) ||
      !Array.isArray(manifest.records) || manifest.records.length !== buildings.length ||
      !manifest.frameData || typeof manifest.frameData !== "object" ||
      Array.isArray(manifest.frameData)) {
    throw new Error("Steam building publication contract is invalid");
  }
  const roleContracts = [
    ["world-body", "bodyAssetId", ""],
    ["world-contact-shadow", "shadowAssetId", ".contact-shadow"],
    ["world-emissive", "emissiveAssetId", ".emissive"],
    ["catalog-thumbnails", "catalogAssetId", ".catalog-thumbnail"],
    ["compact-icons", "iconAssetId", ".compact-icon"]
  ] as const;
  const manifestRecords = manifest.records as unknown[];
  manifestRecords.forEach((raw, index) => {
    const expected = buildings[index];
    if (!expected || !raw || typeof raw !== "object" || Array.isArray(raw)) {
      throw new Error(`Steam building record ${index} is invalid`);
    }
    const record = raw as Record<string, unknown>;
    if (record.buildingId !== expected[0] || record.assetSetId !== expected[1] ||
        !sameNumberPair(record.footprint, [expected[2], expected[3]]) ||
        record.status !== "current-executable" ||
        record.productStatus !== "CURRENT-EXECUTABLE" ||
        record.runtimeBindingEligible !== true || record.runtimePublication !== true ||
        record.ag05Consumable !== true) {
      throw new Error(`Steam building record ${index} authority is invalid`);
    }
    for (const [, field, suffix] of roleContracts) {
      if (record[field] !== `${expected[1]}${suffix}`) {
        throw new Error(`Steam building record ${index} ${field} is invalid`);
      }
    }
  });
  const manifestAsset: V5RuntimePublishedAsset = {
    urlPath: V5_STEAM_BUILDING_PUBLICATION_MANIFEST_URL,
    filePath: manifestFilePath,
    bytes: manifestBytes,
    sha256: V5_STEAM_BUILDING_PUBLICATION_MANIFEST_SHA256,
    contentType: "application/json; charset=utf-8"
  };
  const generatedRoot = resolve(
    repoRoot,
    "assets/generated/atlases/atlas.sprite.v5-steam-building-identities-v1"
  );
  const references = manifest.frameData as Record<string, unknown>;
  const assets: V5RuntimePublishedAsset[] = [manifestAsset];
  for (const [role, field] of roleContracts) {
    const reference = references[role];
    if (!reference || typeof reference !== "object" || Array.isArray(reference)) {
      throw new Error(`Steam building ${role} frame data is missing`);
    }
    const ref = reference as Record<string, unknown>;
    if (typeof ref.path !== "string" || !isSha256(ref.sha256)) {
      throw new Error(`Steam building ${role} frame reference is invalid`);
    }
    const framePath = approvedSteamGeneratedPath(
      ref.path,
      "v5-steam-building-identities-v1",
      `${role} frame data`
    );
    const frameBytes = readFile(resolve(repoRoot, framePath), `Steam ${role} frame data`);
    if (sha256(frameBytes) !== ref.sha256) {
      throw new Error(`Steam building ${role} frame-data hash mismatch`);
    }
    const frameData = parseJsonObject(frameBytes, `Steam building ${role}`);
    if (frameData.schemaVersion !== 1 ||
        frameData.atlasId !== "atlas.sprite.v5-steam-building-identities-v1" ||
        frameData.role !== role || !frameData.densities ||
        typeof frameData.densities !== "object" || Array.isArray(frameData.densities)) {
      throw new Error(`Steam building ${role} frame-data contract is invalid`);
    }
    assets.push(publishedJsonAsset(repoRoot, generatedRoot, framePath, frameBytes));
    const densities = frameData.densities as Record<string, unknown>;
    for (const density of [1, 2] as const) {
      const rawDensity = densities[`${density}x`];
      if (!rawDensity || typeof rawDensity !== "object" || Array.isArray(rawDensity)) {
        throw new Error(`Steam building ${role} ${density}x is missing`);
      }
      const densityRecord = rawDensity as Record<string, unknown>;
      if (densityRecord.densityScale !== density ||
          !Array.isArray(densityRecord.frames) ||
          densityRecord.frames.length !== buildings.length ||
          !densityRecord.atlas || typeof densityRecord.atlas !== "object" ||
          Array.isArray(densityRecord.atlas)) {
        throw new Error(`Steam building ${role} ${density}x is invalid`);
      }
      densityRecord.frames.forEach((rawFrame, index) => {
        const expected = buildings[index];
        if (!expected || !rawFrame || typeof rawFrame !== "object" ||
            Array.isArray(rawFrame)) {
          throw new Error(`Steam building ${role} frame ${index} is invalid`);
        }
        const frame = rawFrame as Record<string, unknown>;
        const record = manifestRecords[index] as Record<string, unknown>;
        const expectedLogical: readonly [number, number] =
          role === "catalog-thumbnails"
          ? [128, 128] as const
          : role === "compact-icons"
            ? [48, 48] as const
            : [expected[2] * 56, expected[3] * 56] as const;
        if (frame.buildingId !== expected[0] || frame.stableFrameId !== record[field] ||
            frame.densityScale !== density ||
            !sameNumberPair(frame.logicalSize, expectedLogical) ||
            !sameNumberPair(frame.anchor, [0.5, 0.5]) ||
            !isAtlasRect(frame.rect) ||
            frame.rect[2] !== expectedLogical[0] * density ||
            frame.rect[3] !== expectedLogical[1] * density) {
          throw new Error(`Steam building ${role} frame ${index} geometry is invalid`);
        }
      });
      const atlas = densityRecord.atlas as Record<string, unknown>;
      if (typeof atlas.path !== "string" || !isSha256(atlas.sha256) ||
          !isPositivePair(atlas.size)) {
        throw new Error(`Steam building ${role} ${density}x atlas is invalid`);
      }
      const atlasPath = approvedSteamGeneratedPath(
        atlas.path,
        "v5-steam-building-identities-v1",
        `${role} ${density}x atlas`
      );
      const atlasAsset = publishedGeneratedAsset(
        repoRoot,
        generatedRoot,
        atlasPath,
        atlas.sha256,
        `Steam building ${role} ${density}x atlas`
      );
      assertPngDimensions(
        atlasAsset.bytes,
        atlas.size as readonly [number, number],
        `Steam building ${role} ${density}x atlas`
      );
      assets.push(atlasAsset);
    }
  }
  return assets;
}

function approvedSteamGeneratedPath(
  value: string,
  manifestId: string,
  label: string
): string {
  const normalized = value.replace(/^\/+/, "");
  const root = `assets/generated/atlases/atlas.sprite.${manifestId}/`;
  if (!normalized.startsWith(root) || normalized.includes("..")) {
    throw new Error(`${manifestId} ${label} escapes the generated root`);
  }
  return normalized;
}

/**
 * Publish the single immutable HQ material-input gate identity plus the two
 * density atlases and frame data it declares. Review reports, source masters,
 * hash ledgers and superseded procedural door pixels never cross this seam.
 */
export function createV5HeadquartersInputGateRuntimePublication(): V5HeadquartersInputGateRuntimePublication {
  const repoRoot = findRepositoryRoot();
  const manifestFilePath = resolve(
    repoRoot,
    V5_HEADQUARTERS_INPUT_GATE_PUBLICATION_MANIFEST_PATH
  );
  const manifestBytes = readFile(manifestFilePath, "HQ input gate manifest");
  const manifestHash = sha256(manifestBytes);
  if (manifestHash !== V5_HEADQUARTERS_INPUT_GATE_PUBLICATION_MANIFEST_SHA256) {
    throw new Error(
      `HQ input gate manifest hash mismatch: expected ${V5_HEADQUARTERS_INPUT_GATE_PUBLICATION_MANIFEST_SHA256}, got ${manifestHash}`
    );
  }
  const parsed = parseHeadquartersInputGatePublicationManifest(manifestBytes);
  const manifestAsset: V5RuntimePublishedAsset = {
    urlPath: V5_HEADQUARTERS_INPUT_GATE_PUBLICATION_MANIFEST_URL,
    filePath: manifestFilePath,
    bytes: manifestBytes,
    sha256: manifestHash,
    contentType: "application/json; charset=utf-8"
  };
  const atlasRoot = resolve(
    repoRoot,
    V5_HEADQUARTERS_INPUT_GATE_PUBLICATION_ATLAS_ROOT
  );
  const frameDataFilePath = resolve(repoRoot, parsed.frameData.path);
  assertInsideRoot(frameDataFilePath, atlasRoot, parsed.frameData.path);
  const frameDataBytes = readFile(frameDataFilePath, "HQ input gate frame data");
  const frameDataHash = sha256(frameDataBytes);
  if (frameDataHash !== V5_HEADQUARTERS_INPUT_GATE_PUBLICATION_FRAME_DATA_SHA256) {
    throw new Error(
      `HQ input gate frame-data hash mismatch: expected ${V5_HEADQUARTERS_INPUT_GATE_PUBLICATION_FRAME_DATA_SHA256}, got ${frameDataHash}`
    );
  }
  parseHeadquartersInputGateFrameData(frameDataBytes);
  const frameDataAsset = publishedJsonAsset(
    repoRoot,
    atlasRoot,
    parsed.frameData.path,
    frameDataBytes
  );
  const atlases = parsed.atlases.map((atlas) => {
    const asset = publishedGeneratedAsset(
      repoRoot,
      atlasRoot,
      atlas.path,
      atlas.sha256,
      `HQ input gate ${atlas.density}x atlas`
    );
    assertPngDimensions(
      asset.bytes,
      atlas.size,
      `HQ input gate ${atlas.density}x atlas`
    );
    return asset;
  });
  return {
    repoRoot,
    manifest: manifestAsset,
    assets: [manifestAsset, frameDataAsset, ...atlases]
  };
}

/** Publish only the production-consumable HQ/outpost presentation effects. */
export function createV5FireseedLightingEffectsPublication(): V5FireseedLightingEffectsPublication {
  const repoRoot = findRepositoryRoot();
  const manifestFilePath = resolve(
    repoRoot,
    V5_FIRESEED_LIGHTING_EFFECTS_PUBLICATION_MANIFEST_PATH
  );
  const manifestBytes = readFile(manifestFilePath, "Fireseed lighting manifest");
  const manifestHash = sha256(manifestBytes);
  if (manifestHash !== V5_FIRESEED_LIGHTING_EFFECTS_PUBLICATION_MANIFEST_SHA256) {
    throw new Error(`Fireseed lighting manifest hash mismatch: ${manifestHash}`);
  }
  const value = parseJsonObject(manifestBytes, "Fireseed lighting manifest");
  const scope = asObject(value.scope);
  const contract = asObject(value.contract);
  const frameData = asObject(value.frameData);
  const atlasRecord = asObject(value.atlases);
  if (
    value.schemaVersion !== 1 ||
    value.manifestId !== "v5-fireseed-lighting-effects-v1" ||
    value.status !== "ag05-consumable-runtime-effects-only" ||
    value.ag05Consumable !== true ||
    value.failClosed !== true ||
    !sameStringList(scope.runtimeProfiles, [
      "lighting-profile.civilization-hq-hearth",
      "lighting-profile.civilization-outpost-campfire"
    ]) ||
    !sameStringList(scope.holdCandidatesExcluded, [
      "building.fireseed.torch",
      "building.fireseed.campfire"
    ]) ||
    contract.reducedMotionStaticFrame !== 2 ||
    contract.localLightOverlap !== "max-clarity-not-additive" ||
    contract.nightAmbientFloor !== 0.4 ||
    frameData.sha256 !== V5_FIRESEED_LIGHTING_EFFECTS_PUBLICATION_FRAME_DATA_SHA256 ||
    typeof frameData.path !== "string"
  ) {
    throw new Error("Fireseed lighting publication contract is invalid");
  }
  const atlasRoot = resolve(
    repoRoot,
    V5_FIRESEED_LIGHTING_EFFECTS_PUBLICATION_ATLAS_ROOT
  );
  const frameDataPath = generatedLightingPath(frameData.path, "frame data");
  const frameDataBytes = readFile(resolve(repoRoot, frameDataPath), "Fireseed lighting frame data");
  if (sha256(frameDataBytes) !== V5_FIRESEED_LIGHTING_EFFECTS_PUBLICATION_FRAME_DATA_SHA256) {
    throw new Error("Fireseed lighting frame-data hash mismatch");
  }
  const frameDataValue = parseJsonObject(frameDataBytes, "Fireseed lighting frame data");
  if (
    frameDataValue.schemaVersion !== 1 ||
    frameDataValue.status !== "ag05-consumable-runtime-effects-only" ||
    !Array.isArray(frameDataValue.stableFrameOrder) ||
    frameDataValue.stableFrameOrder.length !== 20 ||
    !Array.isArray(frameDataValue.profiles) ||
    frameDataValue.profiles.length !== 2
  ) {
    throw new Error("Fireseed lighting frame-data contract is invalid");
  }
  const manifest: V5RuntimePublishedAsset = {
    urlPath: V5_FIRESEED_LIGHTING_EFFECTS_PUBLICATION_MANIFEST_URL,
    filePath: manifestFilePath,
    bytes: manifestBytes,
    sha256: manifestHash,
    contentType: "application/json; charset=utf-8"
  };
  const atlases = ([1, 2] as const).map((density) => {
    const entry = asObject(atlasRecord[`${density}x`]);
    const expectedSize: readonly [number, number] = density === 1
      ? [1_600, 80]
      : [3_200, 160];
    if (
      typeof entry.path !== "string" ||
      !isSha256(entry.sha256) ||
      !sameNumberPair(entry.size, expectedSize)
    ) {
      throw new Error(`Fireseed lighting ${density}x atlas contract is invalid`);
    }
    const path = generatedLightingPath(entry.path, `${density}x atlas`);
    const asset = publishedGeneratedAsset(
      repoRoot,
      atlasRoot,
      path,
      entry.sha256,
      `Fireseed lighting ${density}x atlas`
    );
    assertPngDimensions(asset.bytes, expectedSize, `Fireseed lighting ${density}x atlas`);
    return asset;
  });
  const frameDataAsset = publishedJsonAsset(
    repoRoot,
    atlasRoot,
    frameDataPath,
    frameDataBytes
  );
  return {
    repoRoot,
    manifest,
    assets: [manifest, frameDataAsset, ...atlases]
  };
}

function generatedLightingPath(value: string, label: string): string {
  const normalized = value.replace(/^\/+/, "");
  if (
    !normalized.startsWith(`${V5_FIRESEED_LIGHTING_EFFECTS_PUBLICATION_ATLAS_ROOT}/`) ||
    normalized.includes("..")
  ) {
    throw new Error(`Fireseed lighting ${label} escapes the generated root`);
  }
  return normalized;
}

function asObject(value: unknown): Record<string, any> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, any>
    : {};
}

function sameStringList(value: unknown, expected: readonly string[]): boolean {
  return Array.isArray(value) && value.length === expected.length &&
    value.every((entry, index) => entry === expected[index]);
}

interface HeadquartersInputGatePublicationManifest {
  readonly frameData: { readonly path: string };
  readonly atlases: readonly {
    readonly density: 1 | 2;
    readonly path: string;
    readonly sha256: string;
    readonly size: readonly [number, number];
  }[];
}

function parseHeadquartersInputGatePublicationManifest(
  bytes: Buffer
): HeadquartersInputGatePublicationManifest {
  const value = parseJsonObject(bytes, "HQ input gate manifest");
  if (
    value.schemaVersion !== 1 ||
    value.manifestId !== "v5-hq-material-input-gate-v1" ||
    value.familyId !== "v5-hq-material-input-gate-v1" ||
    value.status !== "ag05-consumable" ||
    value.productionConsumable !== true ||
    value.failClosed !== true ||
    value.visualSource !== "original-clean-room-svg" ||
    value.stableAssetId !== "asset.building.hub.material-input-gate.v5.base" ||
    value.canonicalId !== "building.hub" ||
    value.role !== "identity.material-input-gate" ||
    !sameNumberPair(value.logicalCellSize, [56, 56]) ||
    !value.frameData || typeof value.frameData !== "object" ||
    Array.isArray(value.frameData) ||
    !value.atlas || typeof value.atlas !== "object" || Array.isArray(value.atlas) ||
    !value.rotationContract || typeof value.rotationContract !== "object" ||
    Array.isArray(value.rotationContract)
  ) {
    throw new Error("HQ input gate publication manifest contract is invalid");
  }
  const frameData = value.frameData as Record<string, unknown>;
  const rotation = value.rotationContract as Record<string, unknown>;
  if (
    typeof frameData.path !== "string" ||
    frameData.sha256 !== V5_HEADQUARTERS_INPUT_GATE_PUBLICATION_FRAME_DATA_SHA256 ||
    rotation.baseFacing !== "n" ||
    !sameNumberPair(rotation.centerLogical, [28, 28]) ||
    !sameNumberPair(rotation.anchor, [0.5, 0.5]) ||
    !rotation.clockwiseDegrees || typeof rotation.clockwiseDegrees !== "object" ||
    Array.isArray(rotation.clockwiseDegrees)
  ) {
    throw new Error("HQ input gate publication frame/rotation contract is invalid");
  }
  const degrees = rotation.clockwiseDegrees as Record<string, unknown>;
  if (degrees.n !== 0 || degrees.e !== 90 || degrees.s !== 180 || degrees.w !== 270) {
    throw new Error("HQ input gate publication rotation mapping is invalid");
  }
  const atlasRecord = value.atlas as Record<string, unknown>;
  const atlases = ([1, 2] as const).map((density) => {
    const entry = atlasRecord[`${density}x`];
    const expectedSize: readonly [number, number] = density === 1
      ? [64, 64]
      : [128, 128];
    const expectedRect: readonly [number, number, number, number] = density === 1
      ? [4, 4, 56, 56]
      : [8, 8, 112, 112];
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      throw new Error(`HQ input gate ${density}x atlas is missing`);
    }
    const atlas = entry as Record<string, unknown>;
    if (
      typeof atlas.path !== "string" ||
      !isSha256(atlas.sha256) ||
      !sameNumberPair(atlas.size, expectedSize) ||
      !sameNumberTuple(atlas.frameRect, expectedRect)
    ) {
      throw new Error(`HQ input gate ${density}x atlas contract is invalid`);
    }
    return {
      density,
      path: headquartersInputGateGeneratedPath(atlas.path, `${density}x atlas`),
      sha256: atlas.sha256.toLowerCase(),
      size: expectedSize
    };
  });
  return {
    frameData: {
      path: headquartersInputGateGeneratedPath(frameData.path, "frame data")
    },
    atlases
  };
}

function parseHeadquartersInputGateFrameData(bytes: Buffer): void {
  const value = parseJsonObject(bytes, "HQ input gate frame data");
  if (
    value.schemaVersion !== 1 ||
    value.atlasId !== "atlas.sprite.v5-hq-material-input-gate-v1" ||
    value.familyId !== "v5-hq-material-input-gate-v1" ||
    value.status !== "production-consumable" ||
    value.sourceMasterToDensity !== true ||
    value.upscaleFrom1x !== false ||
    !sameNumberPair(value.logicalCell, [56, 56]) ||
    !Array.isArray(value.stableFrameOrder) ||
    value.stableFrameOrder.length !== 1 ||
    value.stableFrameOrder[0] !== "asset.building.hub.material-input-gate.v5.base" ||
    !value.frame || typeof value.frame !== "object" || Array.isArray(value.frame)
  ) {
    throw new Error("HQ input gate publication frame data is invalid");
  }
  const frame = value.frame as Record<string, unknown>;
  if (
    frame.stableAssetId !== "asset.building.hub.material-input-gate.v5.base" ||
    !sameNumberPair(frame.logicalSize, [56, 56]) ||
    !sameNumberPair(frame.anchor, [0.5, 0.5]) ||
    !frame.atlasRectByDensity || typeof frame.atlasRectByDensity !== "object" ||
    Array.isArray(frame.atlasRectByDensity)
  ) {
    throw new Error("HQ input gate publication frame contract is invalid");
  }
  const rects = frame.atlasRectByDensity as Record<string, unknown>;
  if (
    !sameObjectRect(rects["1x"], [4, 4, 56, 56]) ||
    !sameObjectRect(rects["2x"], [8, 8, 112, 112])
  ) {
    throw new Error("HQ input gate publication frame rectangles are invalid");
  }
}

function headquartersInputGateGeneratedPath(value: string, label: string): string {
  const normalized = value.replace(/^\/+/, "");
  if (
    !normalized.startsWith(`${V5_HEADQUARTERS_INPUT_GATE_PUBLICATION_ATLAS_ROOT}/`) ||
    normalized.includes("..")
  ) {
    throw new Error(`HQ input gate ${label} escapes the approved generated root`);
  }
  return normalized;
}

function sameNumberPair(value: unknown, expected: readonly number[]): boolean {
  return Array.isArray(value) && value.length === 2 &&
    value.every((entry, index) => entry === expected[index]);
}

function sameNumberTuple(value: unknown, expected: readonly number[]): boolean {
  return Array.isArray(value) && value.length === expected.length &&
    value.every((entry, index) => entry === expected[index]);
}

function sameObjectRect(value: unknown, expected: readonly number[]): boolean {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const rect = value as Record<string, unknown>;
  return [rect.x, rect.y, rect.w, rect.h].every(
    (entry, index) => entry === expected[index]
  );
}

/** Publish only the three production cutouts authorized by the V3 save-load manifest. */
export function createV5SaveLoadRuntimePublication(): V5SaveLoadRuntimePublication {
  const repoRoot = findRepositoryRoot();
  const manifestFilePath = resolve(repoRoot, V5_SAVE_LOAD_PUBLICATION_MANIFEST_PATH);
  const manifestBytes = readFile(manifestFilePath, "Save-load UI manifest");
  const manifestHash = sha256(manifestBytes);
  if (manifestHash !== V5_SAVE_LOAD_PUBLICATION_MANIFEST_SHA256) {
    throw new Error(`Save-load UI manifest hash mismatch: expected ${
      V5_SAVE_LOAD_PUBLICATION_MANIFEST_SHA256}, got ${manifestHash}`);
  }
  const manifest = parseJsonObject(manifestBytes, "Save-load UI manifest");
  const requiredFrameIds = [
    "ui.save-load.frame.dialog",
    "ui.save-load.frame.primary-button",
    "ui.save-load.ornament.header-divider"
  ] as const;
  const manifestLocalFrames = manifest.localFrames;
  if (
    manifest.schemaVersion !== 1 ||
    manifest.familyId !== "v5-save-load-ui-v1" ||
    manifest.status !== "ag05-consumable" ||
    manifest.ag05Consumable !== true ||
    manifest.runtimeConsumerMustUseManifest !== true ||
    !Array.isArray(manifestLocalFrames) ||
    manifestLocalFrames.length !== requiredFrameIds.length ||
    !requiredFrameIds.every((id, index) => manifestLocalFrames[index] === id) ||
    !manifest.frameData ||
    typeof manifest.frameData !== "object" ||
    Array.isArray(manifest.frameData) ||
    !manifest.atlas ||
    typeof manifest.atlas !== "object" ||
    Array.isArray(manifest.atlas)
  ) {
    throw new Error("Save-load UI publication manifest is not consumable");
  }
  const frameReference = manifest.frameData as Record<string, unknown>;
  if (
    typeof frameReference.path !== "string" ||
    frameReference.sha256 !== V5_SAVE_LOAD_PUBLICATION_FRAME_DATA_SHA256
  ) {
    throw new Error("Save-load UI frame-data reference is invalid");
  }
  const manifestAsset: V5RuntimePublishedAsset = {
    urlPath: V5_SAVE_LOAD_PUBLICATION_MANIFEST_URL,
    filePath: manifestFilePath,
    bytes: manifestBytes,
    sha256: manifestHash,
    contentType: "application/json; charset=utf-8"
  };
  const atlasRoot = resolve(repoRoot, V5_SAVE_LOAD_PUBLICATION_ATLAS_ROOT);
  const framePath = saveLoadGeneratedPath(frameReference.path, "frame data");
  const frameBytes = readFile(resolve(repoRoot, framePath), "Save-load UI frame data");
  if (sha256(frameBytes) !== V5_SAVE_LOAD_PUBLICATION_FRAME_DATA_SHA256) {
    throw new Error("Save-load UI frame-data hash mismatch");
  }
  const frameData = parseJsonObject(frameBytes, "Save-load UI frame data");
  if (
    frameData.schemaVersion !== 1 ||
    frameData.familyId !== "v5-save-load-ui-v1" ||
    !Array.isArray(frameData.localFrames) ||
    frameData.localFrames.length !== requiredFrameIds.length
  ) {
    throw new Error("Save-load UI frame-data identity is invalid");
  }
  const frameAsset = publishedJsonAsset(repoRoot, atlasRoot, framePath, frameBytes);
  const frameImageAssets = (frameData.localFrames as unknown[]).flatMap((value, index) => {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new Error(`Save-load UI frame ${index} is invalid`);
    }
    const frame = value as Record<string, unknown>;
    if (
      frame.id !== requiredFrameIds[index] ||
      !isPositivePair(frame.logicalSize) ||
      !frame.densities ||
      typeof frame.densities !== "object" ||
      Array.isArray(frame.densities)
    ) {
      throw new Error(`Save-load UI frame ${index} metadata is invalid`);
    }
    const logicalSize = frame.logicalSize;
    return ([1, 2] as const).map((density) => {
      const candidate = (frame.densities as Record<string, unknown>)[`${density}x`];
      if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) {
        throw new Error(`Save-load UI frame ${frame.id} ${density}x is missing`);
      }
      const record = candidate as Record<string, unknown>;
      const expectedSize = [
        logicalSize[0] * density,
        logicalSize[1] * density
      ] as const;
      if (
        typeof record.path !== "string" ||
        !isSha256(record.sha256) ||
        !sameNumberPair(record.pixelSize, expectedSize)
      ) {
        throw new Error(`Save-load UI frame ${frame.id} ${density}x is invalid`);
      }
      const asset = publishedGeneratedAsset(
        repoRoot,
        atlasRoot,
        saveLoadGeneratedPath(record.path, `${frame.id} ${density}x frame`),
        record.sha256,
        `Save-load UI ${frame.id} ${density}x frame`
      );
      assertPngDimensions(asset.bytes, expectedSize, `Save-load UI ${frame.id} ${density}x frame`);
      return asset;
    });
  });
  const atlasRecord = manifest.atlas as Record<string, unknown>;
  const atlasAssets = ([1, 2] as const).map((density) => {
    const candidate = atlasRecord[`${density}x`];
    if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) {
      throw new Error(`Save-load UI ${density}x atlas is missing`);
    }
    const record = candidate as Record<string, unknown>;
    const expectedSize = density === 1 ? [512, 136] as const : [1024, 272] as const;
    if (
      typeof record.path !== "string" ||
      !isSha256(record.sha256) ||
      !sameNumberPair(record.pixelSize, expectedSize)
    ) {
      throw new Error(`Save-load UI ${density}x atlas metadata is invalid`);
    }
    const asset = publishedGeneratedAsset(
      repoRoot,
      atlasRoot,
      saveLoadGeneratedPath(record.path, `${density}x atlas`),
      record.sha256,
      `Save-load UI ${density}x atlas`
    );
    assertPngDimensions(asset.bytes, expectedSize, `Save-load UI ${density}x atlas`);
    return asset;
  });
  return {
    repoRoot,
    manifest: manifestAsset,
    assets: [manifestAsset, frameAsset, ...atlasAssets, ...frameImageAssets]
  };
}

/**
 * Publish the approved eight-card first-entry prologue without deriving any
 * runtime path from filenames. The manifest is the single authority for the
 * exact clean and zh-CN image bytes; story controls and accessible narration
 * remain code-rendered by the eventual Runtime consumer.
 */
export function createV5LoadingPrologueRuntimePublication(): V5LoadingPrologueRuntimePublication {
  const repoRoot = findRepositoryRoot();
  const manifestFilePath = resolve(
    repoRoot,
    V5_LOADING_PROLOGUE_PUBLICATION_MANIFEST_PATH
  );
  const manifestBytes = readFile(
    manifestFilePath,
    "loading prologue publication manifest"
  );
  const manifestHash = sha256(manifestBytes);
  if (manifestHash !== V5_LOADING_PROLOGUE_PUBLICATION_MANIFEST_SHA256) {
    throw new Error(
      `Loading prologue manifest hash mismatch: expected ${
        V5_LOADING_PROLOGUE_PUBLICATION_MANIFEST_SHA256
      }, got ${manifestHash}`
    );
  }
  const manifest = parseJsonObject(
    manifestBytes,
    "loading prologue publication manifest"
  );
  const storyContract = manifest.storyContract;
  const textPolicy = manifest.textPolicy;
  const publicationApproval = manifest.publicationApproval;
  if (
    manifest.manifestVersion !== 1 ||
    manifest.manifestId !== "v5-loading-prologue-severance-comic-v1" ||
    manifest.familyId !== "v5-loading-prologue-severance-comic-v1" ||
    manifest.status !== "runtime-integrated-same-revision-qa-pass" ||
    manifest.integrationStatus !==
      "runtime-integrated-same-revision-qa-pass" ||
    manifest.ag05Consumable !== true ||
    manifest.runtimePublication !== true ||
    manifest.runtimeIntegration !== true ||
    manifest.reviewOnly !== false ||
    manifest.failClosed !== true ||
    manifest.runtimeConsumerMustUseManifest !== true ||
    !sameNumberPair(manifest.pixelSize, [1920, 1080]) ||
    !storyContract ||
    typeof storyContract !== "object" ||
    Array.isArray(storyContract) ||
    !textPolicy ||
    typeof textPolicy !== "object" ||
    Array.isArray(textPolicy) ||
    !publicationApproval ||
    typeof publicationApproval !== "object" ||
    Array.isArray(publicationApproval)
  ) {
    throw new Error("Loading prologue publication manifest is not consumable");
  }
  const story = storyContract as Record<string, unknown>;
  const text = textPolicy as Record<string, unknown>;
  const approval = publicationApproval as Record<string, unknown>;
  if (
    story.firstEntryLoadingPrologue !== true ||
    story.notWorldTutorial !== true ||
    story.orderFixed !== true ||
    story.progressButtonsLogoPageNumbersCodeRendered !== true ||
    text.runtimeDomNarrationRequired !== true ||
    text.englishComposite !== "unavailable-awaiting-approved-localization" ||
    !Array.isArray(text.narrationSafeRectPx) ||
    text.narrationSafeRectPx.length !== 4 ||
    !text.narrationSafeRectPx.every(
      (entry, index) => entry === [120, 720, 1800, 960][index]
    ) ||
    approval.ag02GameplayStoryReview !== "ACCEPT" ||
    approval.commanderVisualHashReview !== "PASS" ||
    approval.pixelBytesChangedDuringPromotion !== false
  ) {
    throw new Error("Loading prologue publication contract is invalid");
  }
  if (!Array.isArray(manifest.cards) || manifest.cards.length !== 8) {
    throw new Error("Loading prologue publication must contain exactly eight cards");
  }

  const manifestAsset: V5RuntimePublishedAsset = {
    urlPath: V5_LOADING_PROLOGUE_PUBLICATION_MANIFEST_URL,
    filePath: manifestFilePath,
    bytes: manifestBytes,
    sha256: manifestHash,
    contentType: "application/json; charset=utf-8"
  };
  const publicationRoot = resolve(repoRoot, V5_LOADING_PROLOGUE_PUBLICATION_ROOT);
  const imageAssets = (manifest.cards as unknown[]).flatMap((value, index) => {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new Error(`Loading prologue card ${index + 1} is invalid`);
    }
    const card = value as Record<string, unknown>;
    const number = String(index + 1).padStart(2, "0");
    const cardId = `P${number}`;
    const stablePrefix = `asset.ui.loading-prologue.severance-comic.p${number}`;
    const localizationPrefix = `ui.loadingPrologue.severance.p${number}`;
    if (
      card.cardId !== cardId ||
      card.order !== index + 1 ||
      card.cleanAssetId !== `${stablePrefix}.clean` ||
      card.zhAssetId !== `${stablePrefix}.zh-cn` ||
      card.narrationKey !== `${localizationPrefix}.narration` ||
      card.altTextKey !== `${localizationPrefix}.alt` ||
      typeof card.cleanPath !== "string" ||
      typeof card.zhPath !== "string" ||
      !isSha256(card.cleanSha256) ||
      !isSha256(card.zhSha256)
    ) {
      throw new Error(`Loading prologue ${cardId} identity is invalid`);
    }
    const cleanPath = loadingPrologueGeneratedPath(
      card.cleanPath,
      "clean",
      `${cardId} clean plate`
    );
    const zhPath = loadingPrologueGeneratedPath(
      card.zhPath,
      "zh-cn",
      `${cardId} zh-CN composite`
    );
    const cleanAsset = publishedGeneratedAsset(
      repoRoot,
      publicationRoot,
      cleanPath,
      card.cleanSha256,
      `${cardId} loading prologue clean plate`
    );
    const zhAsset = publishedGeneratedAsset(
      repoRoot,
      publicationRoot,
      zhPath,
      card.zhSha256,
      `${cardId} loading prologue zh-CN composite`
    );
    assertPngDimensions(cleanAsset.bytes, [1920, 1080], `${cardId} clean plate`);
    assertPngDimensions(zhAsset.bytes, [1920, 1080], `${cardId} zh-CN composite`);
    return [cleanAsset, zhAsset];
  });

  return {
    repoRoot,
    manifest: manifestAsset,
    assets: [manifestAsset, ...imageAssets]
  };
}

function loadingPrologueGeneratedPath(
  value: string,
  roleRoot: "clean" | "zh-cn",
  label: string
): string {
  const normalized = value.replace(/^\/+/, "");
  if (
    !normalized.startsWith(
      `${V5_LOADING_PROLOGUE_PUBLICATION_ROOT}/${roleRoot}/`
    ) ||
    normalized.includes("..") ||
    !normalized.endsWith(".png")
  ) {
    throw new Error(
      `Loading prologue ${label} escapes its approved generated role root`
    );
  }
  return normalized;
}

function saveLoadGeneratedPath(value: string, label: string): string {
  const normalized = value.replace(/^\/+/, "");
  if (
    !normalized.startsWith(`${V5_SAVE_LOAD_PUBLICATION_ATLAS_ROOT}/`) ||
    normalized.includes("..")
  ) {
    throw new Error(`Save-load UI ${label} escapes the approved generated root`);
  }
  return normalized;
}

/** Publish the authorized Asset composable atlas; oracle screenshots remain excluded. */
export function createV5AssetModuleRuntimePublication(): V5AssetModuleRuntimePublication {
  const repoRoot = findRepositoryRoot();
  const manifestFilePath = resolve(repoRoot, V5_ASSET_MODULE_PUBLICATION_MANIFEST_PATH);
  const manifestBytes = readFile(manifestFilePath, "Asset module manifest");
  const manifestHash = sha256(manifestBytes);
  if (manifestHash !== V5_ASSET_MODULE_PUBLICATION_MANIFEST_SHA256) {
    throw new Error(`Asset module manifest hash mismatch: expected ${
      V5_ASSET_MODULE_PUBLICATION_MANIFEST_SHA256}, got ${manifestHash}`);
  }
  const manifest = parseJsonObject(manifestBytes, "Asset module manifest");
  if (
    manifest.schemaVersion !== 1 ||
    manifest.manifestId !== "v5-civilization-chronicle-asset-module-v1" ||
    manifest.familyId !== "v5-civilization-chronicle-asset-module-v1" ||
    manifest.status !== "ag05-runtime-integration-authorized" ||
    manifest.ag05AssetConsumable !== true ||
    manifest.ag05RuntimeIntegrationAuthorized !== true ||
    manifest.runtimeIntegrationBlocker !== null ||
    manifest.failClosed !== true
  ) {
    throw new Error("Asset module publication manifest is not authorized");
  }
  const frameData = manifest.frameData;
  const atlasRecord = manifest.atlas;
  if (!frameData || typeof frameData !== "object" || Array.isArray(frameData) ||
    !atlasRecord || typeof atlasRecord !== "object" || Array.isArray(atlasRecord)) {
    throw new Error("Asset module publication references are invalid");
  }
  const frame = frameData as Record<string, unknown>;
  if (typeof frame.path !== "string" ||
    frame.sha256 !== V5_ASSET_MODULE_PUBLICATION_FRAME_DATA_SHA256) {
    throw new Error("Asset module frame-data reference is invalid");
  }
  const manifestAsset: V5RuntimePublishedAsset = {
    urlPath: V5_ASSET_MODULE_PUBLICATION_MANIFEST_URL,
    filePath: manifestFilePath,
    bytes: manifestBytes,
    sha256: manifestHash,
    contentType: "application/json; charset=utf-8"
  };
  const atlasRoot = resolve(repoRoot, V5_ASSET_MODULE_PUBLICATION_ATLAS_ROOT);
  const framePath = assetModuleGeneratedPath(frame.path, "frame data");
  const frameBytes = readFile(resolve(repoRoot, framePath), "Asset module frame data");
  if (sha256(frameBytes) !== V5_ASSET_MODULE_PUBLICATION_FRAME_DATA_SHA256) {
    throw new Error("Asset module frame-data hash mismatch");
  }
  const frames = parseJsonObject(frameBytes, "Asset module frame data");
  if (frames.schemaVersion !== 1 ||
    frames.familyId !== "v5-civilization-chronicle-asset-module-v1" ||
    !Array.isArray(frames.stableFrameOrder) || frames.stableFrameOrder.length !== 50 ||
    !Array.isArray(frames.frames) || frames.frames.length !== 50) {
    throw new Error("Asset module frame-data identity is invalid");
  }
  const frameAsset = publishedJsonAsset(repoRoot, atlasRoot, framePath, frameBytes);
  const frameImageAssets = (frames.frames as unknown[]).flatMap((value, index) => {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new Error(`Asset module frame ${index} is invalid`);
    }
    const candidate = value as Record<string, unknown>;
    if (typeof candidate.id !== "string" ||
      candidate.id !== (frames.stableFrameOrder as unknown[])[index] ||
      !isPositivePair(candidate.logicalSize) ||
      !candidate.densities || typeof candidate.densities !== "object" ||
      Array.isArray(candidate.densities)) {
      throw new Error(`Asset module frame ${index} metadata is invalid`);
    }
    const logicalSize = candidate.logicalSize as readonly number[];
    return ([1, 2] as const).map((density) => {
      const densityFrame = (candidate.densities as Record<string, unknown>)[`${density}x`];
      if (!densityFrame || typeof densityFrame !== "object" || Array.isArray(densityFrame)) {
        throw new Error(`Asset module frame ${candidate.id} ${density}x is missing`);
      }
      const record = densityFrame as Record<string, unknown>;
      const expectedSize = [
        logicalSize[0]! * density,
        logicalSize[1]! * density
      ] as const;
      if (typeof record.path !== "string" || !isSha256(record.sha256) ||
        !sameNumberPair(record.pixelSize, expectedSize)) {
        throw new Error(`Asset module frame ${candidate.id} ${density}x is invalid`);
      }
      const asset = publishedGeneratedAsset(repoRoot, atlasRoot,
        assetModuleGeneratedPath(record.path, `${candidate.id} ${density}x frame`),
        record.sha256, `Asset module ${candidate.id} ${density}x frame`);
      assertPngDimensions(asset.bytes, expectedSize,
        `Asset module ${candidate.id} ${density}x frame`);
      return asset;
    });
  });
  const atlases = ([1, 2] as const).map((density) => {
    const candidate = (atlasRecord as Record<string, unknown>)[`${density}x`];
    if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) {
      throw new Error(`Asset module ${density}x atlas is missing`);
    }
    const atlas = candidate as Record<string, unknown>;
    const expectedSize = density === 1 ? [1024, 448] as const : [2048, 896] as const;
    if (typeof atlas.path !== "string" || !isSha256(atlas.sha256) ||
      !sameNumberPair(atlas.size, expectedSize)) {
      throw new Error(`Asset module ${density}x atlas metadata is invalid`);
    }
    const asset = publishedGeneratedAsset(repoRoot, atlasRoot,
      assetModuleGeneratedPath(atlas.path, `${density}x atlas`),
      atlas.sha256, `Asset module ${density}x atlas`);
    assertPngDimensions(asset.bytes, expectedSize, `Asset module ${density}x atlas`);
    return asset;
  });
  return { repoRoot, manifest: manifestAsset,
    assets: [manifestAsset, frameAsset, ...atlases, ...frameImageAssets] };
}

function assetModuleGeneratedPath(value: string, label: string): string {
  const normalized = value.replace(/^\/+/, "");
  if (!normalized.startsWith(`${V5_ASSET_MODULE_PUBLICATION_ATLAS_ROOT}/`) ||
    normalized.includes("..")) {
    throw new Error(`Asset module ${label} escapes the approved generated root`);
  }
  return normalized;
}

/** Publish the accepted Technology Tree composable frame family. */
export function createV5TechnologyTreeRuntimePublication(): V5TechnologyTreeRuntimePublication {
  const repoRoot = findRepositoryRoot();
  const manifestFilePath = resolve(
    repoRoot,
    V5_TECHNOLOGY_TREE_PUBLICATION_MANIFEST_PATH
  );
  const manifestBytes = readFile(manifestFilePath, "Technology tree manifest");
  const manifestHash = sha256(manifestBytes);
  if (manifestHash !== V5_TECHNOLOGY_TREE_PUBLICATION_MANIFEST_SHA256) {
    throw new Error(`Technology tree manifest hash mismatch: expected ${
      V5_TECHNOLOGY_TREE_PUBLICATION_MANIFEST_SHA256}, got ${manifestHash}`);
  }
  const manifest = parseJsonObject(manifestBytes, "Technology tree manifest");
  if (manifest.schemaVersion !== 1 ||
    manifest.familyId !== "v5-civilization-chronicle-tech-tree-v1" ||
    manifest.status !== "ag05-consumable" || manifest.ag05Consumable !== true ||
    manifest.bodyOnly !== true || !manifest.frameData ||
    typeof manifest.frameData !== "object" || Array.isArray(manifest.frameData) ||
    !manifest.atlas || typeof manifest.atlas !== "object" ||
    Array.isArray(manifest.atlas) || !Array.isArray(manifest.frames) ||
    manifest.frames.length !== 21) {
    throw new Error("Technology tree publication manifest is not consumable");
  }
  const frameReference = manifest.frameData as Record<string, unknown>;
  if (typeof frameReference.path !== "string" ||
    frameReference.sha256 !== V5_TECHNOLOGY_TREE_PUBLICATION_FRAME_DATA_SHA256) {
    throw new Error("Technology tree frame-data reference is invalid");
  }
  const manifestAsset: V5RuntimePublishedAsset = {
    urlPath: V5_TECHNOLOGY_TREE_PUBLICATION_MANIFEST_URL,
    filePath: manifestFilePath,
    bytes: manifestBytes,
    sha256: manifestHash,
    contentType: "application/json; charset=utf-8"
  };
  const atlasRoot = resolve(repoRoot, V5_TECHNOLOGY_TREE_PUBLICATION_ATLAS_ROOT);
  const framePath = technologyTreeGeneratedPath(
    frameReference.path,
    "frame data"
  );
  const frameBytes = readFile(
    resolve(repoRoot, framePath),
    "Technology tree frame data"
  );
  if (sha256(frameBytes) !== V5_TECHNOLOGY_TREE_PUBLICATION_FRAME_DATA_SHA256) {
    throw new Error("Technology tree frame-data hash mismatch");
  }
  const frameData = parseJsonObject(frameBytes, "Technology tree frame data");
  if (frameData.schemaVersion !== 1 ||
    frameData.familyId !== "v5-civilization-chronicle-tech-tree-v1" ||
    !Array.isArray(frameData.frames) || frameData.frames.length !== 21) {
    throw new Error("Technology tree frame-data identity is invalid");
  }
  const frameAsset = publishedJsonAsset(repoRoot, atlasRoot, framePath, frameBytes);
  const frameImageAssets = (frameData.frames as unknown[]).flatMap((value, index) => {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new Error(`Technology tree frame ${index} is invalid`);
    }
    const candidate = value as Record<string, unknown>;
    if (typeof candidate.id !== "string" ||
      candidate.id !== (manifest.frames as unknown[])[index] ||
      !isPositivePair(candidate.logicalSize) || !candidate.densities ||
      typeof candidate.densities !== "object" || Array.isArray(candidate.densities)) {
      throw new Error(`Technology tree frame ${index} metadata is invalid`);
    }
    const logicalSize = candidate.logicalSize as readonly number[];
    return ([1, 2] as const).map((density) => {
      const selected = (candidate.densities as Record<string, unknown>)[`${density}x`];
      if (!selected || typeof selected !== "object" || Array.isArray(selected)) {
        throw new Error(`Technology tree frame ${candidate.id} ${density}x is missing`);
      }
      const densityFrame = selected as Record<string, unknown>;
      const expectedSize = [logicalSize[0]! * density, logicalSize[1]! * density] as const;
      if (typeof densityFrame.path !== "string" || !isSha256(densityFrame.sha256) ||
        !sameNumberPair(densityFrame.pixelSize, expectedSize)) {
        throw new Error(`Technology tree frame ${candidate.id} ${density}x is invalid`);
      }
      const asset = publishedGeneratedAsset(
        repoRoot,
        atlasRoot,
        technologyTreeGeneratedPath(
          densityFrame.path,
          `${candidate.id} ${density}x frame`
        ),
        densityFrame.sha256,
        `Technology tree ${candidate.id} ${density}x frame`
      );
      assertPngDimensions(
        asset.bytes,
        expectedSize,
        `Technology tree ${candidate.id} ${density}x frame`
      );
      return asset;
    });
  });
  const atlasRecord = manifest.atlas as Record<string, unknown>;
  const atlases = ([1, 2] as const).map((density) => {
    const value = atlasRecord[`${density}x`];
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new Error(`Technology tree ${density}x atlas is missing`);
    }
    const atlas = value as Record<string, unknown>;
    const expectedSize = density === 1 ? [1024, 220] as const : [2048, 440] as const;
    if (typeof atlas.path !== "string" || !isSha256(atlas.sha256)) {
      throw new Error(`Technology tree ${density}x atlas metadata is invalid`);
    }
    const asset = publishedGeneratedAsset(
      repoRoot,
      atlasRoot,
      technologyTreeGeneratedPath(atlas.path, `${density}x atlas`),
      atlas.sha256,
      `Technology tree ${density}x atlas`
    );
    assertPngDimensions(asset.bytes, expectedSize, `Technology tree ${density}x atlas`);
    return asset;
  });
  return {
    repoRoot,
    manifest: manifestAsset,
    assets: [manifestAsset, frameAsset, ...atlases, ...frameImageAssets]
  };
}

function technologyTreeGeneratedPath(value: string, label: string): string {
  const normalized = value.replace(/^\/+/, "");
  if (!normalized.startsWith(`${V5_TECHNOLOGY_TREE_PUBLICATION_ATLAS_ROOT}/`) ||
    normalized.includes("..")) {
    throw new Error(`Technology tree ${label} escapes the approved generated root`);
  }
  return normalized;
}

/** Publish the exact frozen AG-06 handoff and only its Runtime-consumed frames. */
export function createV5AchievementCompletionRuntimePublication():
  V5AchievementCompletionRuntimePublication {
  const repoRoot = findRepositoryRoot();
  const manifestFilePath = resolve(
    repoRoot,
    V5_ACHIEVEMENT_COMPLETION_PUBLICATION_MANIFEST_PATH
  );
  const manifestBytes = readFile(
    manifestFilePath,
    "Achievement completion manifest"
  );
  const manifestHash = sha256(manifestBytes);
  if (manifestHash !== V5_ACHIEVEMENT_COMPLETION_PUBLICATION_MANIFEST_SHA256) {
    throw new Error("Achievement completion manifest hash mismatch");
  }
  const manifest = parseJsonObject(
    manifestBytes,
    "Achievement completion manifest"
  );
  if (
    manifest.schemaVersion !== 1 ||
    manifest.familyId !== "v5-achievement-completion-toast-v1" ||
    manifest.status !== "ag05-consumable-joint-repair-frozen" ||
    manifest.ag05Consumable !== true ||
    manifest.runtimeConsumerMustUseManifest !== true ||
    !manifest.frameData ||
    typeof manifest.frameData !== "object" ||
    Array.isArray(manifest.frameData) ||
    !manifest.atlas ||
    typeof manifest.atlas !== "object" ||
    Array.isArray(manifest.atlas)
  ) {
    throw new Error("Achievement completion manifest is not consumable");
  }
  const frameReference = manifest.frameData as Record<string, unknown>;
  if (
    typeof frameReference.path !== "string" ||
    frameReference.sha256 !==
      V5_ACHIEVEMENT_COMPLETION_PUBLICATION_FRAME_DATA_SHA256
  ) {
    throw new Error("Achievement completion frame-data reference is invalid");
  }
  const manifestAsset: V5RuntimePublishedAsset = {
    urlPath: V5_ACHIEVEMENT_COMPLETION_PUBLICATION_MANIFEST_URL,
    filePath: manifestFilePath,
    bytes: manifestBytes,
    sha256: manifestHash,
    contentType: "application/json; charset=utf-8"
  };
  const atlasRoot = resolve(
    repoRoot,
    V5_ACHIEVEMENT_COMPLETION_PUBLICATION_ATLAS_ROOT
  );
  const handoffBytes = readFile(
    resolve(repoRoot, V5_ACHIEVEMENT_COMPLETION_PUBLICATION_HANDOFF_PATH),
    "Achievement completion AG-05 handoff"
  );
  if (sha256(handoffBytes) !==
    V5_ACHIEVEMENT_COMPLETION_PUBLICATION_HANDOFF_SHA256) {
    throw new Error("Achievement completion AG-05 handoff hash mismatch");
  }
  const handoff = parseJsonObject(
    handoffBytes,
    "Achievement completion AG-05 handoff"
  );
  const handoffAuthority = handoff.runtimeLayoutAuthority;
  const handoffPaths = handoff.consumerPaths;
  if (
    handoff.schemaVersion !== 1 ||
    handoff.familyId !== "v5-achievement-completion-toast-v1" ||
    handoff.status !== "FROZEN_ORIGINAL_FAMILY_JOINT_REPAIRED" ||
    handoff.ag05Consumable !== true ||
    !handoffAuthority || typeof handoffAuthority !== "object" ||
    Array.isArray(handoffAuthority) ||
    (handoffAuthority as Record<string, unknown>).path !==
      V5_ACHIEVEMENT_COMPLETION_PUBLICATION_MANIFEST_PATH ||
    (handoffAuthority as Record<string, unknown>).jsonPointer !==
      "#/runtimeLayoutContract" ||
    (handoffAuthority as Record<string, unknown>).manifestWins !== true ||
    !handoffPaths || typeof handoffPaths !== "object" ||
    Array.isArray(handoffPaths)
  ) {
    throw new Error("Achievement completion AG-05 handoff is not frozen");
  }
  const consumerPaths = handoffPaths as Record<string, unknown>;
  const handoffManifest = consumerPaths.manifest;
  const handoffFrameData = consumerPaths.frameData;
  if (
    !handoffManifest || typeof handoffManifest !== "object" ||
    Array.isArray(handoffManifest) ||
    !handoffFrameData || typeof handoffFrameData !== "object" ||
    Array.isArray(handoffFrameData) ||
    (handoffManifest as Record<string, unknown>).path !==
      V5_ACHIEVEMENT_COMPLETION_PUBLICATION_MANIFEST_PATH ||
    (handoffManifest as Record<string, unknown>).sha256 !== manifestHash ||
    (handoffFrameData as Record<string, unknown>).path !== frameReference.path ||
    (handoffFrameData as Record<string, unknown>).sha256 !==
      V5_ACHIEVEMENT_COMPLETION_PUBLICATION_FRAME_DATA_SHA256
  ) {
    throw new Error("Achievement completion handoff paths are invalid");
  }
  const handoffAsset = publishedJsonAsset(
    repoRoot,
    atlasRoot,
    V5_ACHIEVEMENT_COMPLETION_PUBLICATION_HANDOFF_PATH,
    handoffBytes
  );
  const framePath = achievementCompletionGeneratedPath(
    frameReference.path,
    "frame data"
  );
  const frameBytes = readFile(
    resolve(repoRoot, framePath),
    "Achievement completion frame data"
  );
  if (
    sha256(frameBytes) !==
      V5_ACHIEVEMENT_COMPLETION_PUBLICATION_FRAME_DATA_SHA256
  ) {
    throw new Error("Achievement completion frame-data hash mismatch");
  }
  const frameData = parseJsonObject(
    frameBytes,
    "Achievement completion frame data"
  );
  if (
    frameData.schemaVersion !== 1 ||
    frameData.familyId !== "v5-achievement-completion-toast-v1" ||
    !Array.isArray(frameData.frames) ||
    frameData.frames.length !== 11
  ) {
    throw new Error("Achievement completion frame-data identity is invalid");
  }
  const frameRecords = frameData.frames as unknown[];
  const frameAsset = publishedJsonAsset(
    repoRoot,
    atlasRoot,
    framePath,
    frameBytes
  );
  const runtimeFrameIds = achievementCompletionRuntimeFrameIds(manifest);
  const frameImageAssets = runtimeFrameIds.flatMap((frameId) => {
    const matches = frameRecords.filter((candidate: unknown) =>
      candidate && typeof candidate === "object" &&
      !Array.isArray(candidate) &&
      (candidate as Record<string, unknown>).id === frameId
    );
    if (matches.length !== 1) {
      throw new Error(`Achievement completion frame is ambiguous: ${frameId}`);
    }
    const frame = matches[0] as Record<string, unknown>;
    const densities = frame.densities;
    if (!densities || typeof densities !== "object" || Array.isArray(densities)) {
      throw new Error(`Achievement completion frame densities are invalid: ${frameId}`);
    }
    return ([1, 2] as const).map((density) => {
      const selected = (densities as Record<string, unknown>)[`${density}x`];
      if (!selected || typeof selected !== "object" || Array.isArray(selected)) {
        throw new Error(`Achievement completion ${frameId} ${density}x is invalid`);
      }
      const image = selected as Record<string, unknown>;
      if (
        typeof image.path !== "string" ||
        !isSha256(image.sha256) ||
        !isPositivePair(image.pixelSize)
      ) {
        throw new Error(`Achievement completion ${frameId} ${density}x metadata is invalid`);
      }
      const asset = publishedGeneratedAsset(
        repoRoot,
        atlasRoot,
        achievementCompletionGeneratedPath(
          image.path,
          `${frameId} ${density}x frame`
        ),
        image.sha256,
        `Achievement completion ${frameId} ${density}x frame`
      );
      assertPngDimensions(
        asset.bytes,
        image.pixelSize,
        `Achievement completion ${frameId} ${density}x frame`
      );
      return asset;
    });
  });
  return {
    repoRoot,
    manifest: manifestAsset,
    assets: [
      manifestAsset,
      handoffAsset,
      frameAsset,
      ...frameImageAssets
    ]
  };
}

function achievementCompletionRuntimeFrameIds(
  manifest: Record<string, unknown>
): readonly string[] {
  const contract = manifest.runtimeLayoutContract;
  if (!contract || typeof contract !== "object" || Array.isArray(contract)) {
    throw new Error("Achievement completion runtime layout is missing");
  }
  const layout = contract as Record<string, unknown>;
  if (!Array.isArray(layout.layersBackToFront)) {
    throw new Error("Achievement completion runtime layers are missing");
  }
  const layers = layout.layersBackToFront as unknown[];
  const layer = (role: string): Record<string, unknown> => {
    const matches = layers.filter((candidate: unknown) =>
      candidate && typeof candidate === "object" &&
      !Array.isArray(candidate) &&
      (candidate as Record<string, unknown>).role === role
    );
    if (matches.length !== 1) {
      throw new Error(`Achievement completion runtime layer is ambiguous: ${role}`);
    }
    return matches[0] as Record<string, unknown>;
  };
  const references = [
    [layer("shell"), "frameId"],
    [layer("badge-base"), "frameId"],
    [layer("badge-accent"), "frameId"],
    [layer("completion-halo"), "normalFrameId"],
    [layer("completion-halo"), "reducedMotionFrameId"],
    [layer("completion-halo-accent"), "frameId"],
    [layer("accent-rail"), "frameId"],
    [layer("status-mark"), "frameId"]
  ] as const;
  const ids = references.map(([record, key]) => record[key]);
  if (ids.some((id) => typeof id !== "string" || id.length === 0)) {
    throw new Error("Achievement completion runtime frame IDs are invalid");
  }
  return Object.freeze([...new Set(ids as string[])]);
}

function achievementCompletionGeneratedPath(
  value: string,
  label: string
): string {
  const normalized = value.replace(/^\/+/, "");
  if (
    !normalized.startsWith(
      `${V5_ACHIEVEMENT_COMPLETION_PUBLICATION_ATLAS_ROOT}/`
    ) ||
    normalized.includes("..")
  ) {
    throw new Error(
      `Achievement completion ${label} escapes the approved generated root`
    );
  }
  return normalized;
}

/**
 * Publish only the five AG-06 resource-topbar icon frames. The approved
 * reference screenshot remains review evidence and is deliberately excluded
 * from Runtime; the browser consumes the density atlas and frame data below.
 */
export function createV5ResourceTopbarRuntimePublication(): V5ResourceTopbarRuntimePublication {
  const repoRoot = findRepositoryRoot();
  const manifestFilePath = resolve(
    repoRoot,
    V5_RESOURCE_TOPBAR_PUBLICATION_MANIFEST_PATH
  );
  const manifestBytes = readFile(manifestFilePath, "resource topbar manifest");
  const manifestHash = sha256(manifestBytes);
  if (manifestHash !== V5_RESOURCE_TOPBAR_PUBLICATION_MANIFEST_SHA256) {
    throw new Error(
      `resource topbar manifest hash mismatch: expected ${V5_RESOURCE_TOPBAR_PUBLICATION_MANIFEST_SHA256}, got ${manifestHash}`
    );
  }
  const parsed = parseResourceTopbarPublicationManifest(manifestBytes);
  const manifestAsset: V5RuntimePublishedAsset = {
    urlPath: V5_RESOURCE_TOPBAR_PUBLICATION_MANIFEST_URL,
    filePath: manifestFilePath,
    bytes: manifestBytes,
    sha256: manifestHash,
    contentType: "application/json; charset=utf-8"
  };
  const atlasRoot = resolve(repoRoot, V5_RESOURCE_TOPBAR_PUBLICATION_ATLAS_ROOT);
  const frameDataFilePath = resolve(repoRoot, parsed.frameData.path);
  assertInsideRoot(frameDataFilePath, atlasRoot, parsed.frameData.path);
  const frameDataBytes = readFile(frameDataFilePath, "resource topbar frame data");
  const frameDataHash = sha256(frameDataBytes);
  if (frameDataHash !== V5_RESOURCE_TOPBAR_PUBLICATION_FRAME_DATA_SHA256) {
    throw new Error(
      `resource topbar frame-data hash mismatch: expected ${V5_RESOURCE_TOPBAR_PUBLICATION_FRAME_DATA_SHA256}, got ${frameDataHash}`
    );
  }
  const frameData = parseResourceTopbarFrameData(frameDataBytes, parsed);
  const frameDataAsset = publishedJsonAsset(
    repoRoot,
    atlasRoot,
    parsed.frameData.path,
    frameDataBytes
  );
  const atlases = parsed.atlases.map((atlas) => {
    const asset = publishedGeneratedAsset(
      repoRoot,
      atlasRoot,
      atlas.path,
      atlas.sha256,
      `resource topbar ${atlas.density}x atlas`
    );
    assertPngDimensions(
      asset.bytes,
      atlas.size,
      `resource topbar ${atlas.density}x atlas`
    );
    return asset;
  });
  assertResourceTopbarFramesFitAtlases(frameData, parsed.atlases);
  return {
    repoRoot,
    manifest: manifestAsset,
    assets: [manifestAsset, frameDataAsset, ...atlases]
  };
}

const RESOURCE_TOPBAR_ICON_IDS = [
  "asset.item.wood.icon",
  "asset.item.iron-ore.icon",
  "asset.item.copper-ore.icon",
  "asset.item.coal.icon",
  "asset.item.gold-ore.icon"
] as const;

interface ResourceTopbarPublicationManifest {
  readonly stableFrameOrder: readonly string[];
  readonly frameData: { readonly path: string; readonly sha256: string };
  readonly atlases: readonly {
    readonly density: 1 | 2;
    readonly path: string;
    readonly sha256: string;
    readonly size: readonly [number, number];
  }[];
}

interface ResourceTopbarPublicationFrameData {
  readonly frames: readonly {
    readonly id: string;
    readonly rects: Readonly<Record<1 | 2, readonly [number, number, number, number]>>;
  }[];
}

function parseResourceTopbarPublicationManifest(
  bytes: Buffer
): ResourceTopbarPublicationManifest {
  const value = parseJsonObject(bytes, "resource topbar manifest");
  const runtimeIcons = value.runtimeIcons;
  if (
    value.schemaVersion !== 1 ||
    value.manifestId !== "v5-fireseed-resource-topbar-v1" ||
    value.familyId !== "v5-fireseed-resource-topbar-v1" ||
    value.failClosed !== true ||
    !runtimeIcons || typeof runtimeIcons !== "object" || Array.isArray(runtimeIcons)
  ) {
    throw new Error("resource topbar publication manifest identity is invalid");
  }
  const icons = runtimeIcons as Record<string, unknown>;
  if (
    icons.ag05IconConsumable !== true ||
    icons.bodyOnly !== true ||
    icons.noLowResolutionUpscale !== true ||
    !sameStringOrder(icons.stableFrameOrder, RESOURCE_TOPBAR_ICON_IDS) ||
    !icons.frameData || typeof icons.frameData !== "object" ||
    Array.isArray(icons.frameData) ||
    !icons.atlas || typeof icons.atlas !== "object" || Array.isArray(icons.atlas)
  ) {
    throw new Error("resource topbar publication icon contract is invalid");
  }
  const frameData = icons.frameData as Record<string, unknown>;
  if (
    typeof frameData.path !== "string" ||
    frameData.sha256 !== V5_RESOURCE_TOPBAR_PUBLICATION_FRAME_DATA_SHA256
  ) {
    throw new Error("resource topbar publication frame-data reference is invalid");
  }
  const atlasRecord = icons.atlas as Record<string, unknown>;
  const atlases = ([1, 2] as const).map((density) => {
    const candidate = atlasRecord[`${density}x`];
    if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) {
      throw new Error(`resource topbar publication ${density}x atlas is missing`);
    }
    const atlas = candidate as Record<string, unknown>;
    const expected = density === 1 ? [200, 40] : [400, 80];
    if (
      typeof atlas.path !== "string" ||
      typeof atlas.sha256 !== "string" ||
      !isSha256(atlas.sha256) ||
      !isPositivePair(atlas.size) ||
      atlas.size[0] !== expected[0] ||
      atlas.size[1] !== expected[1]
    ) {
      throw new Error(`resource topbar publication ${density}x atlas is invalid`);
    }
    return {
      density,
      path: resourceTopbarGeneratedPath(atlas.path, `${density}x atlas`),
      sha256: atlas.sha256.toLowerCase(),
      size: [atlas.size[0], atlas.size[1]] as const
    };
  });
  return {
    stableFrameOrder: RESOURCE_TOPBAR_ICON_IDS,
    frameData: {
      path: resourceTopbarGeneratedPath(frameData.path, "frame data"),
      sha256: V5_RESOURCE_TOPBAR_PUBLICATION_FRAME_DATA_SHA256
    },
    atlases
  };
}

function parseResourceTopbarFrameData(
  bytes: Buffer,
  manifest: ResourceTopbarPublicationManifest
): ResourceTopbarPublicationFrameData {
  const value = parseJsonObject(bytes, "resource topbar frame data");
  if (
    value.schemaVersion !== 1 ||
    value.atlasId !== "atlas.sprite.v5-fireseed-resource-topbar-v1.runtime-icons" ||
    !isPositivePair(value.logicalIconSize) ||
    value.logicalIconSize[0] !== 32 || value.logicalIconSize[1] !== 32 ||
    !Array.isArray(value.frames) ||
    value.frames.length !== manifest.stableFrameOrder.length
  ) {
    throw new Error("resource topbar publication frame-data identity is invalid");
  }
  const frames = value.frames.map((entry, index) => {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      throw new Error(`resource topbar publication frame ${index} is invalid`);
    }
    const frame = entry as Record<string, unknown>;
    if (
      frame.stableAssetId !== manifest.stableFrameOrder[index] ||
      !frame.outputs || typeof frame.outputs !== "object" || Array.isArray(frame.outputs)
    ) {
      throw new Error(`resource topbar publication frame ${index} identity is invalid`);
    }
    const outputs = frame.outputs as Record<string, unknown>;
    const rects = Object.fromEntries(([1, 2] as const).map((density) => {
      const candidate = outputs[`${density}x`];
      if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) {
        throw new Error(`resource topbar frame ${index} lacks ${density}x data`);
      }
      const output = candidate as Record<string, unknown>;
      if (
        output.densityScale !== density ||
        !isPositivePair(output.size) ||
        output.size[0] !== 32 * density ||
        output.size[1] !== 32 * density ||
        !isObjectAtlasRect(output.atlasRect)
      ) {
        throw new Error(`resource topbar frame ${index} ${density}x data is invalid`);
      }
      return [
        density,
        [
          output.atlasRect.x,
          output.atlasRect.y,
          output.atlasRect.w,
          output.atlasRect.h
        ] as const
      ];
    })) as unknown as ResourceTopbarPublicationFrameData["frames"][number]["rects"];
    return { id: frame.stableAssetId as string, rects };
  });
  if (new Set(frames.map((frame) => frame.id)).size !== RESOURCE_TOPBAR_ICON_IDS.length) {
    throw new Error("resource topbar publication stable icon IDs are not unique");
  }
  return { frames };
}

function assertResourceTopbarFramesFitAtlases(
  frameData: ResourceTopbarPublicationFrameData,
  atlases: ResourceTopbarPublicationManifest["atlases"]
): void {
  for (const atlas of atlases) {
    for (const frame of frameData.frames) {
      const [x, y, width, height] = frame.rects[atlas.density];
      if (
        width !== 32 * atlas.density ||
        height !== 32 * atlas.density ||
        x + width > atlas.size[0] ||
        y + height > atlas.size[1]
      ) {
        throw new Error(
          `resource topbar frame ${frame.id} escapes the ${atlas.density}x atlas`
        );
      }
    }
  }
}

function resourceTopbarGeneratedPath(value: string, label: string): string {
  const normalized = value.replace(/^\/+/, "");
  if (
    !normalized.startsWith(`${V5_RESOURCE_TOPBAR_PUBLICATION_ATLAS_ROOT}/`) ||
    normalized.includes("..")
  ) {
    throw new Error(`resource topbar ${label} escapes the approved generated root`);
  }
  return normalized;
}

function sameStringOrder(value: unknown, expected: readonly string[]): boolean {
  return Array.isArray(value) && value.length === expected.length &&
    value.every((entry, index) => entry === expected[index]);
}

function isObjectAtlasRect(value: unknown): value is {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
} {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const rect = value as Record<string, unknown>;
  return [rect.x, rect.y, rect.w, rect.h].every((entry, index) =>
    Number.isInteger(entry) && (entry as number) >= (index < 2 ? 0 : 1)
  );
}

/**
 * Publish the accepted civilization chronicle HUD atlas as exact bytes. The
 * browser consumes this manifest as its only authority and crops the declared
 * frames from the selected density atlas; individual generated frame files are
 * intentionally not part of the Runtime seam.
 */
export function createV5ChronicleHudRuntimePublication(): V5ChronicleHudRuntimePublication {
  const repoRoot = findRepositoryRoot();
  const manifestFilePath = resolve(
    repoRoot,
    V5_CHRONICLE_HUD_PUBLICATION_MANIFEST_PATH
  );
  const manifestBytes = readFile(manifestFilePath, "chronicle HUD manifest");
  const manifestHash = sha256(manifestBytes);
  if (manifestHash !== V5_CHRONICLE_HUD_PUBLICATION_MANIFEST_SHA256) {
    throw new Error(
      `chronicle HUD manifest hash mismatch: expected ${V5_CHRONICLE_HUD_PUBLICATION_MANIFEST_SHA256}, got ${manifestHash}`
    );
  }
  const parsed = parseChronicleHudPublicationManifest(manifestBytes);
  const manifestAsset: V5RuntimePublishedAsset = {
    urlPath: V5_CHRONICLE_HUD_PUBLICATION_MANIFEST_URL,
    filePath: manifestFilePath,
    bytes: manifestBytes,
    sha256: manifestHash,
    contentType: "application/json; charset=utf-8"
  };
  const atlasRoot = resolve(repoRoot, V5_CHRONICLE_HUD_PUBLICATION_ATLAS_ROOT);
  const frameDataFilePath = resolve(repoRoot, parsed.frameData.path);
  assertInsideRoot(frameDataFilePath, atlasRoot, parsed.frameData.path);
  const frameDataBytes = readFile(frameDataFilePath, "chronicle HUD frame data");
  const frameDataHash = sha256(frameDataBytes);
  if (frameDataHash !== parsed.frameData.sha256) {
    throw new Error(
      `chronicle HUD frame-data hash mismatch: expected ${parsed.frameData.sha256}, got ${frameDataHash}`
    );
  }
  const frameDataAsset = publishedJsonAsset(
    repoRoot,
    atlasRoot,
    parsed.frameData.path,
    frameDataBytes
  );
  const frameData = parseChronicleHudFrameData(frameDataBytes);
  const atlases = parsed.atlases.map((atlas) => {
    const asset = publishedGeneratedAsset(
      repoRoot,
      atlasRoot,
      atlas.path,
      atlas.sha256,
      `chronicle HUD ${atlas.density}x atlas`
    );
    assertPngDimensions(
      asset.bytes,
      atlas.size,
      `chronicle HUD ${atlas.density}x atlas`
    );
    return asset;
  });
  assertChronicleHudFramesFitAtlases(frameData, parsed.atlases);
  return {
    repoRoot,
    manifest: manifestAsset,
    assets: [manifestAsset, frameDataAsset, ...atlases]
  };
}

interface ChronicleHudPublicationManifest {
  readonly frameData: { readonly path: string; readonly sha256: string };
  readonly atlases: readonly {
    readonly density: 1 | 2;
    readonly path: string;
    readonly sha256: string;
    readonly size: readonly [number, number];
  }[];
}

interface ChronicleHudPublicationFrameData {
  readonly frames: readonly {
    readonly id: string;
    readonly tintable: boolean;
    readonly composition: string;
    readonly logicalSize: readonly [number, number];
    readonly sliceInsets: readonly [number, number, number, number] | null;
    readonly rects: Readonly<Record<1 | 2, readonly [number, number, number, number]>>;
  }[];
}

function parseChronicleHudPublicationManifest(
  bytes: Buffer
): ChronicleHudPublicationManifest {
  const value = parseJsonObject(bytes, "chronicle HUD manifest");
  if (
    value.schemaVersion !== 1 ||
    value.manifestId !== "v5-civilization-chronicle-hud-v1" ||
    value.familyId !== "v5-civilization-chronicle-hud-v1" ||
    value.status !== "ag05-consumable" ||
    value.ag05Consumable !== true ||
    value.failClosed !== true ||
    !value.frameData || typeof value.frameData !== "object" ||
    Array.isArray(value.frameData) ||
    !value.atlas || typeof value.atlas !== "object" || Array.isArray(value.atlas)
  ) {
    throw new Error("chronicle HUD publication manifest identity is invalid");
  }
  const frameData = value.frameData as Record<string, unknown>;
  if (
    typeof frameData.path !== "string" ||
    frameData.sha256 !== V5_CHRONICLE_HUD_PUBLICATION_FRAME_DATA_SHA256
  ) {
    throw new Error("chronicle HUD publication frame-data reference is invalid");
  }
  const atlasRecord = value.atlas as Record<string, unknown>;
  const atlases = ([1, 2] as const).map((density) => {
    const candidate = atlasRecord[`${density}x`];
    if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) {
      throw new Error(`chronicle HUD publication ${density}x atlas is missing`);
    }
    const atlas = candidate as Record<string, unknown>;
    if (
      typeof atlas.path !== "string" ||
      typeof atlas.sha256 !== "string" ||
      !isSha256(atlas.sha256) ||
      !isPositivePair(atlas.size)
    ) {
      throw new Error(`chronicle HUD publication ${density}x atlas is invalid`);
    }
    const expected = density === 1 ? [512, 192] : [1024, 384];
    if (atlas.size[0] !== expected[0] || atlas.size[1] !== expected[1]) {
      throw new Error(`chronicle HUD publication ${density}x atlas size is invalid`);
    }
    return {
      density,
      path: chronicleHudGeneratedPath(atlas.path, `${density}x atlas`),
      sha256: atlas.sha256.toLowerCase(),
      size: [atlas.size[0], atlas.size[1]] as const
    };
  });
  return {
    frameData: {
      path: chronicleHudGeneratedPath(frameData.path, "frame data"),
      sha256: V5_CHRONICLE_HUD_PUBLICATION_FRAME_DATA_SHA256
    },
    atlases
  };
}

function parseChronicleHudFrameData(
  bytes: Buffer
): ChronicleHudPublicationFrameData {
  const value = parseJsonObject(bytes, "chronicle HUD frame data");
  if (
    value.schemaVersion !== 1 ||
    value.familyId !== "v5-civilization-chronicle-hud-v1" ||
    !Array.isArray(value.stableFrameOrder) ||
    value.stableFrameOrder.length !== 23 ||
    !Array.isArray(value.frames) ||
    value.frames.length !== 23
  ) {
    throw new Error("chronicle HUD frame-data identity is invalid");
  }
  const stableFrameOrder = value.stableFrameOrder;
  const frames = value.frames.map((entry, index) => {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      throw new Error(`chronicle HUD frame ${index} is invalid`);
    }
    const frame = entry as Record<string, unknown>;
    if (
      typeof frame.id !== "string" ||
      frame.id !== stableFrameOrder[index] ||
      typeof frame.composition !== "string" ||
      typeof frame.tintable !== "boolean" ||
      !isPositivePair(frame.logicalSize) ||
      !frame.densities || typeof frame.densities !== "object" ||
      Array.isArray(frame.densities)
    ) {
      throw new Error(`chronicle HUD frame ${index} metadata is invalid`);
    }
    const logicalSize = frame.logicalSize;
    const isMask = frame.id.startsWith("ui.chronicle.mask.");
    if (frame.tintable !== isMask || (isMask && frame.composition !== "tintable-mask")) {
      throw new Error(`chronicle HUD frame ${frame.id} violates tint ownership`);
    }
    const sliceInsets = frame.sliceInsets === null
      ? null
      : isNonNegativeQuad(frame.sliceInsets)
        ? frame.sliceInsets
        : null;
    if (frame.composition === "nine-slice" && !sliceInsets) {
      throw new Error(`chronicle HUD frame ${frame.id} lacks nine-slice insets`);
    }
    const densityRecord = frame.densities as Record<string, unknown>;
    const rects = Object.fromEntries(([1, 2] as const).map((density) => {
      const candidate = densityRecord[`${density}x`];
      if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) {
        throw new Error(`chronicle HUD frame ${frame.id} lacks ${density}x data`);
      }
      const densityFrame = candidate as Record<string, unknown>;
      if (!isAtlasRect(densityFrame.atlasRect) || !isPositivePair(densityFrame.pixelSize)) {
        throw new Error(`chronicle HUD frame ${frame.id} ${density}x data is invalid`);
      }
      if (
        densityFrame.pixelSize[0] !== logicalSize[0] * density ||
        densityFrame.pixelSize[1] !== logicalSize[1] * density ||
        densityFrame.atlasRect[2] !== densityFrame.pixelSize[0] ||
        densityFrame.atlasRect[3] !== densityFrame.pixelSize[1]
      ) {
        throw new Error(`chronicle HUD frame ${frame.id} ${density}x size drifts`);
      }
      return [density, densityFrame.atlasRect] as const;
    })) as unknown as ChronicleHudPublicationFrameData["frames"][number]["rects"];
    return {
      id: frame.id,
      tintable: frame.tintable,
      composition: frame.composition,
      logicalSize: [logicalSize[0], logicalSize[1]] as const,
      sliceInsets,
      rects
    };
  });
  if (new Set(frames.map((frame) => frame.id)).size !== 23) {
    throw new Error("chronicle HUD stable frame IDs are not unique");
  }
  return { frames };
}

function assertChronicleHudFramesFitAtlases(
  frameData: ChronicleHudPublicationFrameData,
  atlases: ChronicleHudPublicationManifest["atlases"]
): void {
  for (const atlas of atlases) {
    for (const frame of frameData.frames) {
      const [x, y, width, height] = frame.rects[atlas.density];
      if (x + width > atlas.size[0] || y + height > atlas.size[1]) {
        throw new Error(
          `chronicle HUD frame ${frame.id} escapes the ${atlas.density}x atlas`
        );
      }
    }
  }
}

function chronicleHudGeneratedPath(value: string, label: string): string {
  const normalized = value.replace(/^\/+/, "");
  if (
    !normalized.startsWith(`${V5_CHRONICLE_HUD_PUBLICATION_ATLAS_ROOT}/`) ||
    normalized.includes("..")
  ) {
    throw new Error(`chronicle HUD ${label} escapes the approved generated root`);
  }
  return normalized;
}

function parseJsonObject(bytes: Buffer, label: string): Record<string, unknown> {
  let value: unknown;
  try {
    value = JSON.parse(bytes.toString("utf8"));
  } catch (error) {
    throw new Error(`${label} is not valid JSON`, { cause: error });
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`${label} must be an object`);
  }
  return value as Record<string, unknown>;
}

function isPositivePair(value: unknown): value is readonly [number, number] {
  return Array.isArray(value) && value.length === 2 &&
    value.every((entry) => Number.isInteger(entry) && entry > 0);
}

function isAtlasRect(
  value: unknown
): value is readonly [number, number, number, number] {
  return Array.isArray(value) && value.length === 4 &&
    value.every((entry, index) =>
      Number.isInteger(entry) && entry >= (index < 2 ? 0 : 1)
    );
}

function isNonNegativeQuad(
  value: unknown
): value is readonly [number, number, number, number] {
  return Array.isArray(value) && value.length === 4 &&
    value.every((entry) => Number.isInteger(entry) && entry >= 0);
}

/**
 * Serve the published UI shell atlas through the same exact-byte Vite seam as
 * world art. The source manifest remains a candidate-owned artifact; this
 * adapter only validates its declared PNG paths, hashes and decoded dimensions
 * before exposing them at their public URLs.
 */
export function createV5UiShellRuntimePublication(): V5UiShellRuntimePublication {
  const repoRoot = findRepositoryRoot();
  const manifestFilePath = resolve(
    repoRoot,
    V5_UI_SHELL_PUBLICATION_MANIFEST_PATH
  );
  const manifestBytes = readFile(manifestFilePath, "UI shell manifest");
  const manifest = parseUiShellPublicationManifest(manifestBytes);
  const manifestAsset: V5RuntimePublishedAsset = {
    urlPath: V5_UI_SHELL_PUBLICATION_MANIFEST_URL,
    filePath: manifestFilePath,
    bytes: manifestBytes,
    sha256: sha256(manifestBytes),
    contentType: "application/json; charset=utf-8"
  };
  const atlasRoot = resolve(repoRoot, V5_UI_SHELL_PUBLICATION_ATLAS_ROOT);
  const assets = manifest.atlases.map((atlas, index) => {
    const relativePath = uiShellGeneratedPath(atlas.file, index);
    const asset = publishedGeneratedAsset(
      repoRoot,
      atlasRoot,
      relativePath,
      atlas.sha256,
      `UI shell atlas ${atlas.density}x`
    );
    assertPngDimensions(
      asset.bytes,
      atlas.outputPixels,
      `UI shell atlas ${atlas.density}x`
    );
    return asset;
  });
  return {
    repoRoot,
    manifest: manifestAsset,
    assets
  };
}

interface UiShellPublicationManifest {
  readonly atlases: readonly {
    readonly density: 1 | 2;
    readonly file: string;
    readonly outputPixels: readonly [number, number];
    readonly sha256: string;
  }[];
}

function parseUiShellPublicationManifest(
  bytes: Buffer
): UiShellPublicationManifest {
  let value: unknown;
  try {
    value = JSON.parse(bytes.toString("utf8"));
  } catch (error) {
    throw new Error("UI shell publication manifest is not valid JSON", {
      cause: error
    });
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("UI shell publication manifest must be an object");
  }
  const record = value as Record<string, unknown>;
  if (
    record.schemaVersion !== 1 ||
    record.assetSetId !== "atlas.ui.fullscreen-shell-v1" ||
    !Array.isArray(record.atlases) ||
    record.atlases.length !== 2
  ) {
    throw new Error("UI shell publication manifest identity is invalid");
  }
  const densities = new Set<number>();
  const atlases = record.atlases.map((entry, index) => {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      throw new Error(`UI shell atlas ${index} is invalid`);
    }
    const atlas = entry as Record<string, unknown>;
    const density = atlas.density;
    const file = atlas.file;
    const outputPixels = atlas.outputPixels;
    const hash = atlas.sha256;
    if (
      (density !== 1 && density !== 2) ||
      densities.has(density) ||
      typeof file !== "string" ||
      !Array.isArray(outputPixels) ||
      outputPixels.length !== 2 ||
      typeof outputPixels[0] !== "number" ||
      typeof outputPixels[1] !== "number" ||
      !Number.isInteger(outputPixels[0]) ||
      !Number.isInteger(outputPixels[1]) ||
      outputPixels[0] <= 0 ||
      outputPixels[1] <= 0 ||
      typeof hash !== "string" ||
      !/^[a-f0-9]{64}$/i.test(hash)
    ) {
      throw new Error(`UI shell atlas ${index} metadata is invalid`);
    }
    const validDensity = density as 1 | 2;
    densities.add(density);
    return {
      density: validDensity,
      file,
      outputPixels: [outputPixels[0], outputPixels[1]] as const,
      sha256: hash.toLowerCase()
    };
  });
  return { atlases };
}

function uiShellGeneratedPath(value: string, index: number): string {
  const normalized = value.replace(/^\/+/, "");
  if (
    !normalized.startsWith(`${V5_UI_SHELL_PUBLICATION_ATLAS_ROOT}/`) ||
    normalized.includes("..")
  ) {
    throw new Error(
      `UI shell publication atlas ${index} escapes the approved generated root`
    );
  }
  return normalized;
}

function assertPngDimensions(
  bytes: Buffer,
  expected: readonly [number, number],
  label: string
): void {
  const signature = Buffer.from([
    0x89,
    0x50,
    0x4e,
    0x47,
    0x0d,
    0x0a,
    0x1a,
    0x0a
  ]);
  if (
    bytes.length < 24 ||
    !bytes.subarray(0, 8).equals(signature) ||
    bytes.toString("ascii", 12, 16) !== "IHDR"
  ) {
    throw new Error(`${label} is not a decodable PNG`);
  }
  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);
  if (width !== expected[0] || height !== expected[1]) {
    throw new Error(
      `${label} dimensions mismatch: expected ${expected[0]}x${expected[1]}, got ${width}x${height}`
    );
  }
}

/**
 * Publish the original clean-room SVG conveyor family. Each topology is a
 * vector body whose arms extend through the exact logical-cell boundary; no
 * raster atlas, terrain patch, endpoint cap, arrow, or cargo is accepted here.
 */
export function createV5ConveyorRuntimePublication(): V5ConveyorRuntimePublication {
  const repoRoot = findRepositoryRoot();
  const manifestFilePath = resolve(
    repoRoot,
    V5_CONVEYOR_RUNTIME_PUBLICATION_MANIFEST_PATH
  );
  const manifestBytes = readFile(manifestFilePath, "conveyor manifest");
  const manifestHash = sha256(manifestBytes);
  if (manifestHash !== V5_CONVEYOR_RUNTIME_PUBLICATION_MANIFEST_SHA256) {
    throw new Error(
      `V5 conveyor runtime manifest hash mismatch: expected ${V5_CONVEYOR_RUNTIME_PUBLICATION_MANIFEST_SHA256}, got ${manifestHash}`
    );
  }
  const manifest = parseConveyorPublicationManifest(manifestBytes);
  const manifestAsset: V5RuntimePublishedAsset = {
    urlPath: V5_CONVEYOR_RUNTIME_PUBLICATION_MANIFEST_URL,
    filePath: manifestFilePath,
    bytes: manifestBytes,
    sha256: manifestHash,
    contentType: "application/json; charset=utf-8"
  };
  const assetRoot = resolve(repoRoot, V5_CONVEYOR_RUNTIME_PUBLICATION_ATLAS_ROOT);
  const svgAssets = manifest.stableAssets.map((stableAsset) =>
    publishedSvgAsset(
      repoRoot,
      assetRoot,
      stableAsset.file,
      stableAsset.sha256,
      `conveyor ${stableAsset.edgeMask}`
    )
  );
  return {
    repoRoot,
    manifest: manifestAsset,
    assets: [manifestAsset, ...svgAssets]
  };
}

interface ConveyorPublicationManifest {
  readonly stableAssets: readonly {
    readonly edgeMask: string;
    readonly file: string;
    readonly sha256: string;
  }[];
}

function parseConveyorPublicationManifest(
  bytes: Buffer
): ConveyorPublicationManifest {
  let value: unknown;
  try {
    value = JSON.parse(bytes.toString("utf8"));
  } catch (error) {
    throw new Error("V5 conveyor runtime manifest is not valid JSON", {
      cause: error
    });
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("V5 conveyor runtime manifest must be an object");
  }
  const record = value as Record<string, unknown>;
  if (
    record.schemaVersion !== 1 ||
    record.manifestId !== "v5-fireseed-conveyor-svg-v1" ||
    record.status !== "runtime-approved" ||
    record.runtimeApproved !== true ||
    record.runtimeConsumer !== "apps/web" ||
    record.failClosed !== true ||
    record.visualSource !== "original-clean-room-svg" ||
    record.rasterAtlasFallback !== false ||
    !Array.isArray(record.stableAssets) || record.stableAssets.length !== 15
  ) {
    throw new Error("V5 conveyor runtime manifest is incomplete");
  }
  const stableAssets = record.stableAssets.map((entry, index) => {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      throw new Error(`V5 conveyor stable asset ${index} is invalid`);
    }
    const asset = entry as Record<string, unknown>;
    if (
      typeof asset.edgeMask !== "string" ||
      !/^(?:[nesw]{1,4}|wn)$/.test(asset.edgeMask) ||
      typeof asset.file !== "string" ||
      !asset.file.endsWith(`conveyor-${asset.edgeMask}.svg`) ||
      !isSha256(asset.sha256)
    ) {
      throw new Error(`V5 conveyor stable asset ${index} SVG is incomplete`);
    }
    return {
      edgeMask: asset.edgeMask,
      file: asset.file,
      sha256: asset.sha256.toLowerCase()
    };
  });
  return { stableAssets };
}

/** Publish the complete 0..15 four-neighbour SVG fence topology. */
export function createV5PalisadeFenceRuntimePublication(): V5PalisadeFenceRuntimePublication {
  const repoRoot = findRepositoryRoot();
  const manifestFilePath = resolve(
    repoRoot,
    V5_PALISADE_FENCE_RUNTIME_PUBLICATION_MANIFEST_PATH
  );
  const manifestBytes = readFile(manifestFilePath, "palisade fence manifest");
  const manifestHash = sha256(manifestBytes);
  if (manifestHash !== V5_PALISADE_FENCE_RUNTIME_PUBLICATION_MANIFEST_SHA256) {
    throw new Error(
      `V5 palisade fence runtime manifest hash mismatch: expected ${V5_PALISADE_FENCE_RUNTIME_PUBLICATION_MANIFEST_SHA256}, got ${manifestHash}`
    );
  }
  const manifest = parsePalisadeFencePublicationManifest(manifestBytes);
  const manifestAsset: V5RuntimePublishedAsset = {
    urlPath: V5_PALISADE_FENCE_RUNTIME_PUBLICATION_MANIFEST_URL,
    filePath: manifestFilePath,
    bytes: manifestBytes,
    sha256: manifestHash,
    contentType: "application/json; charset=utf-8"
  };
  const assetRoot = resolve(
    repoRoot,
    V5_PALISADE_FENCE_RUNTIME_PUBLICATION_ASSET_ROOT
  );
  const svgAssets = manifest.stableAssets.map((stableAsset) =>
    publishedSvgAsset(
      repoRoot,
      assetRoot,
      stableAsset.file,
      stableAsset.sha256,
      `palisade fence ${stableAsset.edgeMask}`
    )
  );
  return {
    repoRoot,
    manifest: manifestAsset,
    assets: [manifestAsset, ...svgAssets]
  };
}

interface PalisadeFencePublicationManifest {
  readonly stableAssets: readonly {
    readonly edgeMask: string;
    readonly connectionMask: number;
    readonly file: string;
    readonly sha256: string;
  }[];
}

const PALISADE_FENCE_EDGE_MASKS = new Map<number, string>([
  [0, "none"], [1, "n"], [2, "e"], [3, "ne"],
  [4, "s"], [5, "ns"], [6, "es"], [7, "nes"],
  [8, "w"], [9, "wn"], [10, "ew"], [11, "new"],
  [12, "sw"], [13, "nsw"], [14, "esw"], [15, "nesw"]
]);

function parsePalisadeFencePublicationManifest(
  bytes: Buffer
): PalisadeFencePublicationManifest {
  let value: unknown;
  try {
    value = JSON.parse(bytes.toString("utf8"));
  } catch (error) {
    throw new Error("V5 palisade fence runtime manifest is not valid JSON", {
      cause: error
    });
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("V5 palisade fence runtime manifest must be an object");
  }
  const record = value as Record<string, unknown>;
  if (
    record.schemaVersion !== 1 ||
    record.manifestId !== "v5-fireseed-palisade-fence-svg-v1" ||
    record.status !== "runtime-approved" ||
    record.runtimeApproved !== true ||
    record.runtimePublication !== true ||
    record.runtimeIntegration !== true ||
    record.runtimeConsumer !== "apps/web" ||
    record.failClosed !== true ||
    record.visualSource !== "original-clean-room-svg" ||
    record.rasterAtlasFallback !== false ||
    record.buildingId !== "building.fireseed.palisade-fence" ||
    record.topology !== "four-neighbour-connection-mask" ||
    !Array.isArray(record.stableAssets) ||
    record.stableAssets.length !== PALISADE_FENCE_EDGE_MASKS.size
  ) {
    throw new Error("V5 palisade fence runtime manifest is incomplete");
  }
  const seenMasks = new Set<number>();
  const stableAssets = record.stableAssets.map((entry, index) => {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      throw new Error(`V5 palisade fence stable asset ${index} is invalid`);
    }
    const asset = entry as Record<string, unknown>;
    const connectionMask = asset.connectionMask;
    const expectedEdgeMask = typeof connectionMask === "number"
      ? PALISADE_FENCE_EDGE_MASKS.get(connectionMask)
      : undefined;
    if (
      expectedEdgeMask === undefined ||
      seenMasks.has(connectionMask as number) ||
      asset.edgeMask !== expectedEdgeMask ||
      typeof asset.file !== "string" ||
      !asset.file.endsWith(`palisade-fence-${expectedEdgeMask}.svg`) ||
      !sameNumberPair(asset.renderSize, [60, 60]) ||
      !isSha256(asset.sha256)
    ) {
      throw new Error(`V5 palisade fence stable asset ${index} SVG is incomplete`);
    }
    seenMasks.add(connectionMask as number);
    return {
      edgeMask: expectedEdgeMask,
      connectionMask: connectionMask as number,
      file: asset.file,
      sha256: asset.sha256.toLowerCase()
    };
  });
  if ([...PALISADE_FENCE_EDGE_MASKS].some(([mask]) => !seenMasks.has(mask))) {
    throw new Error("V5 palisade fence runtime topology coverage is incomplete");
  }
  return { stableAssets };
}

function isSha256(value: unknown): value is string {
  return typeof value === "string" && /^[a-f0-9]{64}$/i.test(value);
}

function findRepositoryRoot(): string {
  const candidates = [
    process.cwd(),
    resolve(dirname(new URL(import.meta.url).pathname), "../..")
  ];
  for (const candidate of candidates) {
    if (
      statExists(join(candidate, "package.json")) &&
      statExists(join(candidate, "assets"))
    ) {
      return candidate;
    }
  }
  throw new Error("V5 runtime publication could not locate the repository root");
}

function parseManifest(bytes: Buffer): {
  readonly categoricalAtlases: readonly {
    readonly category: string;
    readonly body: string;
    readonly hashLedger: string;
    readonly body2x?: string;
    readonly frameData2x?: string;
    readonly hashLedger2x?: string;
  }[];
} {
  let value: unknown;
  try {
    value = JSON.parse(bytes.toString("utf8"));
  } catch (error) {
    throw new Error("V5 runtime publication manifest is not valid JSON", {
      cause: error
    });
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("V5 runtime publication manifest must be an object");
  }
  const manifest = value as RawRuntimeManifest;
  if (manifest.assetLibraryId !== V5_RUNTIME_MANIFEST_ID ||
      manifest.status !== "asset-library-current-runtime-freeze") {
    throw new Error("V5 runtime publication manifest is not the approved runtime manifest");
  }
  if (!Array.isArray(manifest.categoricalAtlases) ||
      manifest.categoricalAtlases.length !== 6) {
    throw new Error("V5 runtime publication categorical atlases are missing or incomplete");
  }
  assertTopologyEntries(manifest.entries);
  return {
    categoricalAtlases: manifest.categoricalAtlases.map((value, index) => {
      if (!value || typeof value !== "object" || Array.isArray(value)) {
        throw new Error(`V5 runtime publication category ${index} must be an object`);
      }
      const category = value as RawCategoricalAtlas;
      if (typeof category.category !== "string" ||
          typeof category.body !== "string" ||
          typeof category.hashLedger !== "string") {
        throw new Error(`V5 runtime publication category ${index} is incomplete`);
      }
      return {
        category: category.category,
        body: category.body,
        hashLedger: category.hashLedger,
        ...(typeof category.body2x === "string"
          ? { body2x: category.body2x }
          : {}),
        ...(typeof category.frameData2x === "string"
          ? { frameData2x: category.frameData2x }
          : {}),
        ...(typeof category.hashLedger2x === "string"
          ? { hashLedger2x: category.hashLedger2x }
          : {})
      };
    })
  };
}

function assertTopologyEntries(entries: unknown): void {
  if (!Array.isArray(entries)) {
    throw new Error("V5 runtime publication topology entries are missing");
  }
  const stableAssetIds = new Set(
    entries.flatMap((entry) => {
      if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
        return [];
      }
      const stableAssetId = (entry as Record<string, unknown>).stableAssetId;
      return typeof stableAssetId === "string" ? [stableAssetId] : [];
    })
  );
  for (const stableAssetId of REQUIRED_TOPOLOGY_STABLE_ASSET_IDS) {
    if (!stableAssetIds.has(stableAssetId)) {
      throw new Error(
        `V5 runtime publication topology entry is missing: ${stableAssetId}`
      );
    }
  }
}

function generatedPath(value: string, index: number, label: string): string {
  const normalized = value.replace(/^\/+/, "");
  if (!normalized.startsWith(`${V5_RUNTIME_PUBLICATION_ATLAS_ROOT}/`) ||
      normalized.includes("..")) {
    throw new Error(`V5 runtime publication ${label} ${index} escapes the approved generated root`);
  }
  return normalized;
}

function parseHashLedger(bytes: Buffer, index: number): {
  readonly bodyAtlas: string;
} {
  let value: unknown;
  try {
    value = JSON.parse(bytes.toString("utf8"));
  } catch (error) {
    throw new Error(`V5 runtime publication hash ledger ${index} is not valid JSON`, {
      cause: error
    });
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`V5 runtime publication hash ledger ${index} must be an object`);
  }
  const ledger = value as RawHashLedger;
  if (typeof ledger.bodyAtlas !== "string" ||
      !/^[a-f0-9]{64}$/i.test(ledger.bodyAtlas)) {
    throw new Error(`V5 runtime publication hash ledger ${index} is incomplete`);
  }
  return {
    bodyAtlas: ledger.bodyAtlas.toLowerCase()
  };
}

function publishedGeneratedAsset(
  repoRoot: string,
  atlasRoot: string,
  relativePath: string,
  expectedHash: string,
  label: string
): V5RuntimePublishedAsset {
  const filePath = resolve(repoRoot, relativePath);
  assertInsideRoot(filePath, atlasRoot, relativePath);
  const bytes = readFile(filePath, `${label} ${relativePath}`);
  const actualHash = sha256(bytes);
  if (actualHash !== expectedHash) {
    throw new Error(
      `V5 runtime ${label} hash mismatch for ${relativePath}: expected ${expectedHash}, got ${actualHash}`
    );
  }
  return {
    urlPath: `/${relativePath}`,
    filePath,
    bytes,
    sha256: actualHash,
    contentType: "image/png"
  };
}

function publishedSvgAsset(
  repoRoot: string,
  assetRoot: string,
  relativePath: string,
  expectedHash: string,
  label: string
): V5RuntimePublishedAsset {
  const filePath = resolve(repoRoot, relativePath);
  assertInsideRoot(filePath, assetRoot, relativePath);
  const bytes = readFile(filePath, `${label} ${relativePath}`);
  const actualHash = sha256(bytes);
  const source = bytes.toString("utf8");
  if (actualHash !== expectedHash) {
    throw new Error(
      `V5 runtime ${label} hash mismatch for ${relativePath}: expected ${expectedHash}, got ${actualHash}`
    );
  }
  if (
    !source.includes('viewBox="0 0 56 56"') ||
    /<image\b|<script\b|data:image\//i.test(source)
  ) {
    throw new Error(`V5 runtime ${label} is not an original vector-only SVG`);
  }
  return {
    urlPath: `/${relativePath}`,
    filePath,
    bytes,
    sha256: actualHash,
    contentType: "image/svg+xml; charset=utf-8"
  };
}

function publishedJsonAsset(
  repoRoot: string,
  atlasRoot: string,
  relativePath: string,
  bytes = readFile(resolve(repoRoot, relativePath), `generated report ${relativePath}`)
): V5RuntimePublishedAsset {
  const filePath = resolve(repoRoot, relativePath);
  assertInsideRoot(filePath, atlasRoot, relativePath);
  return {
    urlPath: `/${relativePath}`,
    filePath,
    bytes,
    sha256: sha256(bytes),
    contentType: "application/json; charset=utf-8"
  };
}

/**
 * Keep the source/library evidence untouched while emitting a body-only
 * runtime JSON view. Any contact-shadow metadata, hashes, or paths are
 * intentionally ignored by the current runtime publication.
 */
function normalizeBodyOnlyJson(bytes: Buffer, label: string): Buffer {
  let value: unknown;
  try {
    value = JSON.parse(bytes.toString("utf8"));
  } catch (error) {
    throw new Error(`V5 runtime publication ${label} is not valid JSON`, {
      cause: error
    });
  }
  const normalized = stripShadowFields(value);
  const normalizedBytes = Buffer.from(
    `${JSON.stringify(normalized, null, 2)}\n`,
    "utf8"
  );
  if (/(contact[-_]?shadow|shadowHash|shadowMaster|\bshadow\b)/i.test(normalizedBytes.toString("utf8"))) {
    throw new Error(`V5 runtime publication ${label} still contains contact-shadow metadata`);
  }
  return normalizedBytes;
}

function stripShadowFields(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stripShadowFields);
  if (typeof value === "string") {
    return value
      .replace(/contact[-_]?shadow/gi, "")
      .replace(/\bshadow(?:Hash|Master)?\b/gi, "")
      .replace(/\s{2,}/g, " ")
      .trim();
  }
  if (!value || typeof value !== "object") return value;
  const normalized: Record<string, unknown> = {};
  for (const [key, child] of Object.entries(value)) {
    if (/shadow/i.test(key)) continue;
    normalized[key] = stripShadowFields(child);
  }
  return normalized;
}

function readFile(filePath: string, label: string): Buffer {
  try {
    return readFileSync(filePath);
  } catch (error) {
    throw new Error(`V5 runtime publication ${label} is unreadable at ${filePath}`, {
      cause: error
    });
  }
}

function assertInsideRoot(filePath: string, root: string, relativePath: string): void {
  const relativePathFromRoot = relative(root, filePath);
  if (
    relativePathFromRoot === "" ||
    relativePathFromRoot.startsWith(`..${sep}`) ||
    relativePathFromRoot === ".."
  ) {
    throw new Error(`V5 runtime publication atlas escapes the approved root: ${relativePath}`);
  }
}

function statExists(filePath: string): boolean {
  try {
    statSync(filePath);
    return true;
  } catch {
    return false;
  }
}

function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}
