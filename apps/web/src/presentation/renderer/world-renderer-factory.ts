import { CONTENT_CATALOG } from "@fluxloom/content";
import { WorldRenderer } from "./world-renderer";
import type { WorldRenderSurface } from "./world-render-surface";
import type { BuildingRenderCatalog } from "./building-spatial-render-model";
import type { BeltRenderMode } from "./belt-topology";
import {
  loadV5RuntimeVisualAssets
} from "./v5-runtime-visual-manifest";
import {
  loadV5ConveyorRuntimeAssets
} from "./v5-conveyor-runtime-manifest";
import {
  loadV5HeadquartersInputGateAsset
} from "./v5-headquarters-input-gate-manifest";
import {
  createPublishedMaterialItemWorldAssets
} from "./material-item-loader";
import { loadCurrentPlayerVisualAssets } from "./v5-current-player-visuals";
import { loadV5FireseedLightingEffects } from "./v5-fireseed-lighting-effects-manifest";

export async function createWorldRenderer(
  host: HTMLElement,
  catalog: BuildingRenderCatalog = CONTENT_CATALOG,
  beltRenderMode: BeltRenderMode = "continuous-v1"
): Promise<WorldRenderSurface> {
  document.documentElement.dataset.worldRenderer = "pixi";
  document.documentElement.dataset.beltRenderMode = beltRenderMode;
  const dataset = document.documentElement.dataset;
  dataset.v5VisualManifest = "loading";
  dataset.v5ConveyorManifest = "loading";
  dataset.v5HeadquartersInputGateManifest = "loading";
  dataset.v5CurrentPlayerVisuals = "loading";
  dataset.v5FireseedLightingEffects = "loading";
  delete dataset.v5FireseedLightingEffectsError;
  delete dataset.v5VisualManifestError;
  try {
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
    const [v5VisualAssets, conveyorAssets, headquartersInputGate, currentPlayerVisuals, lightingEffects] =
      await Promise.all([
        loadV5RuntimeVisualAssets(),
        loadV5ConveyorRuntimeAssets(),
        loadV5HeadquartersInputGateAsset(),
        loadCurrentPlayerVisualAssets(),
        lightingEffectsPromise
      ]);
    const materialItemAssets =
      createPublishedMaterialItemWorldAssets(currentPlayerVisuals, v5VisualAssets);
    if (!materialItemAssets) {
      throw new Error("published material world-item frames are incomplete");
    }
    dataset.v5VisualManifest = "ready";
    dataset.v5ConveyorManifest = "ready";
    dataset.v5HeadquartersInputGateManifest = "ready";
    dataset.v5CurrentPlayerVisuals = "ready";
    delete dataset.v5VisualManifestError;
    return WorldRenderer.create(
      host,
      v5VisualAssets,
      headquartersInputGate,
      currentPlayerVisuals,
      catalog,
      beltRenderMode,
      materialItemAssets,
      conveyorAssets,
      lightingEffects
    );
  } catch (error) {
    dataset.v5VisualManifest = "error";
    dataset.v5ConveyorManifest = "error";
    dataset.v5HeadquartersInputGateManifest = "error";
    dataset.v5CurrentPlayerVisuals = "error";
    dataset.v5VisualManifestError =
      error instanceof Error ? error.message : String(error);
    throw error;
  }
}
