import type { R7RgbImage } from "./world-surface-r7-corner-model";
import { cropR7Image } from "./world-surface-r7-evidence";
import { grayscaleR7Image } from "./world-surface-r7-mosaic";

/**
 * Places six independent native 8 x 8-cell crops beside their grayscale twins. The three rows
 * follow GOLD_R10_WINDOWS order in pairs, so visual-first review does not need to shrink 64-cell
 * mosaics until the gravel identity disappears.
 */
export function renderGoldR10SixWindowContact(
  composites: readonly R7RgbImage[]
): R7RgbImage {
  if (composites.length !== 6) throw new Error("Gold R10 contact requires all six mosaics");
  const panel = 448;
  const width = panel * 4;
  const height = panel * 3;
  const rgb = new Uint8Array(width * height * 3);
  composites.forEach((composite, index) => {
    const maximumX = composite.width - panel;
    const maximumY = composite.height - panel;
    const crop = cropR7Image(
      composite,
      (index * 337) % (maximumX + 1),
      (index * 521) % (maximumY + 1),
      panel,
      panel
    );
    const pairColumn = index % 2;
    const row = Math.floor(index / 2);
    const x = pairColumn * panel * 2;
    const y = row * panel;
    blit(crop, rgb, width, x, y);
    blit(grayscaleR7Image(crop), rgb, width, x + panel, y);
  });
  return { width, height, rgb };
}

function blit(
  source: R7RgbImage,
  target: Uint8Array,
  targetWidth: number,
  x: number,
  y: number
): void {
  for (let row = 0; row < source.height; row += 1) {
    const sourceStart = row * source.width * 3;
    const targetStart = ((y + row) * targetWidth + x) * 3;
    target.set(source.rgb.subarray(sourceStart, sourceStart + source.width * 3), targetStart);
  }
}
