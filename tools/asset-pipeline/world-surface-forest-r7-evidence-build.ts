import {
  compareAndRenderR7Overlap,
  cropR7Image,
  renderR7CaseFrequencySheet,
  renderR7EdgeDiagnostic,
  renderR7IdentityContact
} from "./world-surface-r7-evidence";
import {
  grayscaleR7Image,
  renderR7CompositeWindow,
  renderR7MicrotileWindow,
  repeatR7Image,
  type R7Window
} from "./world-surface-r7-mosaic";
import { measureR7CellLuminanceAutocorrelation } from "./world-surface-r7-qa";
import type { R7RgbImage } from "./world-surface-r7-corner-model";
import type { R7SourceWriter } from "./world-surface-r7-source-writer";
import { FOREST_R7_WINDOWS } from "./world-surface-forest-r7-build-config";

export async function writeForestR7Evidence(
  writer: R7SourceWriter,
  bedLogical: R7RgbImage,
  microtiles: readonly R7RgbImage[]
) {
  await writer.writeImage(
    "qa/world.surface.forest-rootmat.bed.r7.3x3@1x.png",
    repeatR7Image(bedLogical, 3, 3)
  );
  const autocorrelation = [];
  let primaryComposite: R7RgbImage | null = null;
  for (const window of FOREST_R7_WINDOWS) {
    console.log(`[forest-r7] rendering ${window.id}`);
    const composite = renderR7CompositeWindow(bedLogical, microtiles, window);
    await writer.writeImage(`qa/mosaics/${window.id}--64x64-composite@1x.png`, composite);
    autocorrelation.push({
      id: window.id,
      ...measureR7CellLuminanceAutocorrelation(composite, 64, 64)
    });
    if (window === FOREST_R7_WINDOWS[0]) primaryComposite = composite;
  }
  if (!primaryComposite) throw new Error("R7 primary composite was not rendered");

  const microtileOnly = renderR7MicrotileWindow(microtiles, {
    seed: 0x4f524553,
    originCellX: 0,
    originCellY: 0,
    widthCells: 16,
    heightCells: 16
  });
  const primaryDetail = cropR7Image(primaryComposite, 0, 0, 896, 896);
  await writer.writeImage(
    "qa/world.surface.forest-rootmat.microtile-only.seed-4f524553.16x16@1x.png",
    microtileOnly
  );
  await writer.writeImage(
    "qa/world.surface.forest-rootmat.composite.seed-4f524553.origin.grayscale.64x64@1x.png",
    grayscaleR7Image(primaryComposite)
  );
  await writer.writeImage(
    "qa/world.surface.forest-rootmat.composite.seed-4f524553.origin.edge.16x16@1x.png",
    renderR7EdgeDiagnostic(primaryDetail)
  );
  await writer.writeImage(
    "qa/world.surface.forest-rootmat.case-frequency.two-seed-three-window@4px-per-cell.png",
    renderR7CaseFrequencySheet(FOREST_R7_WINDOWS)
  );
  await writer.writeImage(
    "qa/world.surface.forest-rootmat.material-identity@1x.png",
    renderR7IdentityContact(bedLogical, microtileOnly, primaryComposite)
  );

  const overlapReports = [];
  for (const [seedId, seed] of [
    ["4f524553", 0x4f524553],
    ["524f4f54", 0x524f4f54]
  ] as const) {
    const firstWindow: R7Window = {
      seed,
      originCellX: -9,
      originCellY: -11,
      widthCells: 16,
      heightCells: 16
    };
    const secondWindow: R7Window = {
      seed,
      originCellX: -1,
      originCellY: -6,
      widthCells: 16,
      heightCells: 16
    };
    const first = renderR7CompositeWindow(bedLogical, microtiles, firstWindow);
    const second = renderR7CompositeWindow(bedLogical, microtiles, secondWindow);
    const overlap = compareAndRenderR7Overlap(first, second, firstWindow, secondWindow);
    await writer.writeImage(
      `qa/overlap/seed-${seedId}--negative-adjacent-overlap-a-b-diff@1x.png`,
      overlap.evidence
    );
    overlapReports.push({
      seed: `0x${seedId}`,
      firstWindow,
      secondWindow,
      overlapCells: [8, 11],
      mismatchPixels: overlap.mismatchPixels,
      passed: overlap.mismatchPixels === 0
    });
  }
  return { primaryComposite, autocorrelation, overlapReports };
}
