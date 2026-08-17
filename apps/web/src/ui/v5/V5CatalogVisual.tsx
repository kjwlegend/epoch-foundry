import type { ComponentChildren } from "preact";
import { useEffect, useState } from "preact/hooks";
import {
  loadCurrentBuildCatalogAssets,
  type CurrentBuildCatalogAssets
} from "../../application/assets/current-build-catalog-assets";

const DEFAULT_CATALOG_DISPLAY_SIZE = 84;

interface V5CatalogVisualProps {
  readonly assetSetId: string | null;
  readonly children?: ComponentChildren;
  readonly displaySize?: number;
}

type CatalogState =
  | { readonly status: "loading" }
  | { readonly status: "ready"; readonly assets: CurrentBuildCatalogAssets }
  | { readonly status: "error" };

let catalogPromise: Promise<CurrentBuildCatalogAssets> | null = null;

/**
 * Renders only the current build-catalog card publication selected through the
 * shared player-visual registry. Published current content fails closed with
 * an explicit diagnostic; no world sprite or semantic catalog glyph is used
 * as a compatibility fallback.
 */
export function V5CatalogVisual({
  assetSetId,
  displaySize
}: V5CatalogVisualProps) {
  const [state, setState] = useState<CatalogState>({ status: "loading" });
  useEffect(() => {
    let mounted = true;
    if (!catalogPromise) catalogPromise = loadCurrentBuildCatalogAssets();
    catalogPromise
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

  const frame = state.status === "ready"
    ? assetSetId
      ? state.assets.framesByContentAssetSetId.get(assetSetId)
      : undefined
    : undefined;
  if (!assetSetId) {
    return <span class="v5-catalog-visual-unavailable"
      data-catalog-asset-status="unavailable">!</span>;
  }
  if (state.status !== "ready" || !frame) {
    return (
      <span
        class="v5-catalog-visual-unavailable"
        aria-label="Published build catalog art unavailable"
        data-catalog-asset-status={
          state.status === "loading" ? "loading" : "error"
        }
        data-catalog-asset-set-id={assetSetId}
      >
        !
      </span>
    );
  }
  const rect = frame.rectByDensity[state.assets.density];
  const frameAtlasUrl = frame.atlasUrl ?? state.assets.atlasUrl;
  const frameAtlasSize = frame.atlasSize ?? state.assets.atlasSize;
  const targetSize = displaySize && displaySize > 0
    ? displaySize
    : DEFAULT_CATALOG_DISPLAY_SIZE;
  const scale = targetSize / rect[2];
  return (
    <span
      class="v5-catalog-visual-sprite"
      aria-hidden="true"
      data-visual-asset-id={frame.catalogAssetId}
      data-visual-density={`${state.assets.density}x`}
      data-visual-registry-id={state.assets.registryId}
      style={{
        width: `${targetSize}px`,
        height: `${targetSize}px`,
        backgroundImage: `url("${frameAtlasUrl}")`,
        backgroundPosition: `${-rect[0] * scale}px ${-rect[1] * scale}px`,
        backgroundSize: `${frameAtlasSize[0] * scale}px ${frameAtlasSize[1] * scale}px`
      }}
    />
  );
}
