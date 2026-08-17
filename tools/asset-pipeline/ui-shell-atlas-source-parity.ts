import type { Page } from "@playwright/test";
import { renderUiShellAtlasRasters } from "./render-ui-shell-atlas-assets";
import type { UiShellQaManifest } from "./ui-shell-atlas-contact-sheet-model";
import { extractAtlasAsset } from "./ui-shell-atlas-contact-sheet-metrics";
import { sha256 } from "./ui-shell-atlas-contact-sheet-output";
import type { DecodedUiShellPng } from "./ui-shell-atlas-png";
import { readValidatedUiShellSourceSet } from "./ui-shell-atlas-source";

export async function verifyUiShellSourceRasterParity(
  page: Page,
  manifest: UiShellQaManifest,
  atlasPixels: ReadonlyMap<1 | 2, DecodedUiShellPng>
) {
  const sourceSet = await readValidatedUiShellSourceSet();
  const rasters = await renderUiShellAtlasRasters(page, sourceSet.assets);
  return rasters.map((raster) => {
    const asset = requiredValue(
      manifest.assets.find((candidate) => candidate.assetId === raster.assetId),
      raster.assetId
    );
    const extracted = extractAtlasAsset(
      requiredValue(atlasPixels.get(raster.density), "decoded atlas"),
      asset,
      raster.density
    );
    return {
      assetId: raster.assetId,
      density: raster.density,
      mismatchPixels: countMismatchPixels(raster.rgba, extracted.rgba),
      sourceRasterSha256: sha256(raster.rgba),
      atlasCropSha256: sha256(extracted.rgba)
    };
  });
}

function requiredValue<T>(value: T | undefined, label: string): T {
  if (value === undefined) throw new Error(`Missing ${label}`);
  return value;
}

function countMismatchPixels(left: Uint8Array, right: Uint8Array): number {
  if (left.length !== right.length) return Number.POSITIVE_INFINITY;
  let mismatches = 0;
  for (let offset = 0; offset < left.length; offset += 4) {
    if (
      [0, 1, 2, 3].some(
        (channel) => left[offset + channel] !== right[offset + channel]
      )
    ) {
      mismatches += 1;
    }
  }
  return mismatches;
}
