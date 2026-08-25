import { CONTENT_CATALOG } from "@fluxloom/content";
import { WorldRenderer } from "./world-renderer";
import type { WorldRenderSurface } from "./world-render-surface";
import type { BuildingRenderCatalog } from "./building-spatial-render-model";
import type { BeltRenderMode } from "./belt-topology";
import {
  loadV5RuntimeVisualAssets,
  type V5RuntimeVisualAssetSet
} from "./v5-runtime-visual-manifest";
import {
  loadV5ConveyorRuntimeAssets,
  type V5ConveyorRuntimeAssetSet
} from "./v5-conveyor-runtime-manifest";
import {
  loadV5PalisadeFenceRuntimeAssets,
  type V5PalisadeFenceRuntimeAssetSet
} from "./v5-palisade-fence-runtime-manifest";
import {
  loadV5HeadquartersInputGateAsset,
  type V5HeadquartersInputGateAsset
} from "./v5-headquarters-input-gate-manifest";
import {
  createPublishedMaterialItemWorldAssets
} from "./material-item-loader";
import {
  loadCurrentPlayerVisualAssets,
  resetCurrentPlayerVisualAssetsCache,
  type CurrentPlayerVisualAssets
} from "./v5-current-player-visuals";
import {
  loadV5FireseedLightingEffects,
  type V5FireseedLightingEffectsAssetSet
} from "./v5-fireseed-lighting-effects-manifest";
import { disposeWorldRendererTextureRoots } from "./world-renderer-asset-lifetime";

interface WorldRendererAssetBundle {
  readonly v5VisualAssets: V5RuntimeVisualAssetSet;
  readonly conveyorAssets: V5ConveyorRuntimeAssetSet;
  readonly palisadeFenceAssets: V5PalisadeFenceRuntimeAssetSet;
  readonly headquartersInputGate: V5HeadquartersInputGateAsset;
  readonly currentPlayerVisuals: CurrentPlayerVisualAssets;
  readonly lightingEffects: V5FireseedLightingEffectsAssetSet | null;
}

export interface WorldRendererLoadingProgress {
  readonly completedWeight: number;
  readonly totalWeight: 100;
  readonly completedTaskId: string | null;
}

export type WorldRendererLoadingProgressListener = (
  progress: WorldRendererLoadingProgress
) => void;

let rendererAssetBundlePromise: Promise<WorldRendererAssetBundle> | null = null;
let rendererAssetBundleReferences = 0;
let rendererAssetBundleCompletedWeight = 0;
const rendererAssetBundleProgressListeners = new Set<
  WorldRendererLoadingProgressListener
>();

export async function createWorldRenderer(
  host: HTMLElement,
  catalog: BuildingRenderCatalog = CONTENT_CATALOG,
  beltRenderMode: BeltRenderMode = "continuous-v1",
  onProgress?: WorldRendererLoadingProgressListener
): Promise<WorldRenderSurface> {
  document.documentElement.dataset.worldRenderer = "pixi";
  document.documentElement.dataset.beltRenderMode = beltRenderMode;
  const dataset = document.documentElement.dataset;
  dataset.v5VisualManifest = "loading";
  dataset.v5ConveyorManifest = "loading";
  dataset.v5PalisadeFenceManifest = "loading";
  dataset.v5HeadquartersInputGateManifest = "loading";
  dataset.v5CurrentPlayerVisuals = "loading";
  dataset.v5FireseedLightingEffects = "loading";
  delete dataset.v5FireseedLightingEffectsError;
  delete dataset.v5VisualManifestError;
  try {
    const bundle = await acquireWorldRendererAssetBundle(dataset, onProgress);
    const materialItemAssets = createPublishedMaterialItemWorldAssets(
      bundle.currentPlayerVisuals,
      bundle.v5VisualAssets
    );
    if (!materialItemAssets) {
      releaseWorldRendererAssetBundle(bundle);
      throw new Error("published material world-item frames are incomplete");
    }
    dataset.v5VisualManifest = "ready";
    dataset.v5ConveyorManifest = "ready";
    dataset.v5PalisadeFenceManifest = "ready";
    dataset.v5HeadquartersInputGateManifest = "ready";
    dataset.v5CurrentPlayerVisuals = "ready";
    delete dataset.v5VisualManifestError;
    try {
      return await WorldRenderer.create(
        host,
        bundle.v5VisualAssets,
        bundle.headquartersInputGate,
        bundle.currentPlayerVisuals,
        bundle.palisadeFenceAssets,
        catalog,
        beltRenderMode,
        materialItemAssets,
        bundle.conveyorAssets,
        bundle.lightingEffects,
        () => releaseWorldRendererAssetBundle(bundle)
      );
    } catch (error) {
      releaseWorldRendererAssetBundle(bundle);
      throw error;
    }
  } catch (error) {
    dataset.v5VisualManifest = "error";
    dataset.v5ConveyorManifest = "error";
    dataset.v5PalisadeFenceManifest = "error";
    dataset.v5HeadquartersInputGateManifest = "error";
    dataset.v5CurrentPlayerVisuals = "error";
    dataset.v5VisualManifestError =
      error instanceof Error ? error.message : String(error);
    throw error;
  }
}

async function acquireWorldRendererAssetBundle(
  dataset: DOMStringMap,
  onProgress?: WorldRendererLoadingProgressListener
): Promise<WorldRendererAssetBundle> {
  if (onProgress) {
    rendererAssetBundleProgressListeners.add(onProgress);
    onProgress({
      completedWeight: rendererAssetBundleCompletedWeight,
      totalWeight: 100,
      completedTaskId: null
    });
  }
  if (!rendererAssetBundlePromise) {
    rendererAssetBundleCompletedWeight = 0;
    rendererAssetBundlePromise = loadWorldRendererAssetBundle(dataset).catch((error) => {
      rendererAssetBundlePromise = null;
      rendererAssetBundleCompletedWeight = 0;
      throw error;
    });
  }
  try {
    const bundle = await rendererAssetBundlePromise;
    rendererAssetBundleReferences += 1;
    return bundle;
  } finally {
    if (onProgress) rendererAssetBundleProgressListeners.delete(onProgress);
  }
}

async function loadWorldRendererAssetBundle(
  dataset: DOMStringMap
): Promise<WorldRendererAssetBundle> {
  const lightingEffectsPromise = loadV5FireseedLightingEffects().then(
    (assets) => {
      dataset.v5FireseedLightingEffects = "ready";
      return assets;
    },
    (error: unknown) => {
      dataset.v5FireseedLightingEffects = "error";
      dataset.v5FireseedLightingEffectsError =
        error instanceof Error ? error.message : String(error);
      return null;
    }
  );
  const [v5VisualAssets, conveyorBundle, headquartersInputGate, currentPlayerVisuals, lightingEffects] =
    await Promise.all([
      trackRendererAssetTask(
        "world-foundation",
        10,
        loadV5RuntimeVisualAssets()
      ),
      trackRendererAssetTask(
        "conveyor-network",
        5,
        Promise.all([
          loadV5ConveyorRuntimeAssets(),
          loadV5PalisadeFenceRuntimeAssets()
        ])
      ),
      trackRendererAssetTask(
        "headquarters-gate",
        5,
        loadV5HeadquartersInputGateAsset()
      ),
      trackRendererAssetTask(
        "seven-era-visuals",
        75,
        loadCurrentPlayerVisualAssets()
      ),
      trackRendererAssetTask(
        "lighting-effects",
        5,
        lightingEffectsPromise
      )
    ]);
  return {
    v5VisualAssets,
    conveyorAssets: conveyorBundle[0],
    palisadeFenceAssets: conveyorBundle[1],
    headquartersInputGate,
    currentPlayerVisuals,
    lightingEffects
  };
}

async function trackRendererAssetTask<T>(
  taskId: string,
  weight: number,
  task: Promise<T>
): Promise<T> {
  const result = await task;
  rendererAssetBundleCompletedWeight = Math.min(
    100,
    rendererAssetBundleCompletedWeight + weight
  );
  const progress = {
    completedWeight: rendererAssetBundleCompletedWeight,
    totalWeight: 100 as const,
    completedTaskId: taskId
  };
  for (const listener of rendererAssetBundleProgressListeners) {
    listener(progress);
  }
  return result;
}

function releaseWorldRendererAssetBundle(bundle: WorldRendererAssetBundle): void {
  rendererAssetBundleReferences = Math.max(0, rendererAssetBundleReferences - 1);
  if (rendererAssetBundleReferences !== 0 || !rendererAssetBundlePromise) return;
  disposeWorldRendererTextureRoots({
    visualLibrary: bundle.v5VisualAssets,
    conveyors: bundle.conveyorAssets,
    palisadeFences: bundle.palisadeFenceAssets,
    headquartersGate: bundle.headquartersInputGate,
    currentPlayer: bundle.currentPlayerVisuals,
    lighting: bundle.lightingEffects
  });
  resetCurrentPlayerVisualAssetsCache();
  rendererAssetBundlePromise = null;
  rendererAssetBundleCompletedWeight = 0;
}
