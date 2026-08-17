import {
  WORLD_SURFACE_MASK_CASE_COUNT,
  WORLD_SURFACE_MASK_VARIANTS,
  renderWorldSurfaceMaskFrame
} from "./world-surface-transition-mask-model";

const GLYPHS: Readonly<Record<string, readonly string[]>> = {
  "0": ["111", "101", "101", "101", "111"],
  "1": ["010", "110", "010", "010", "111"],
  "2": ["111", "001", "111", "100", "111"],
  "3": ["111", "001", "111", "001", "111"],
  "4": ["101", "101", "111", "001", "001"],
  "5": ["111", "100", "111", "001", "111"],
  "6": ["111", "100", "111", "101", "111"],
  "7": ["111", "001", "010", "010", "010"],
  "8": ["111", "101", "111", "101", "111"],
  "9": ["111", "101", "111", "001", "111"],
  A: ["010", "101", "111", "101", "101"],
  B: ["110", "101", "110", "101", "110"],
  C: ["111", "100", "100", "100", "111"],
  D: ["110", "101", "101", "101", "110"]
};

export const WORLD_SURFACE_MASK_SEAM_PATTERNS = [
  {
    id: "a-organic-island",
    vertices: ["00000", "00100", "01110", "00100", "00000"]
  },
  {
    id: "b-diagonal-front",
    vertices: ["11000", "11100", "01110", "00111", "00011"]
  },
  {
    id: "c-saddle-stress",
    vertices: ["10101", "01010", "10101", "01010", "10101"]
  },
  {
    id: "d-neck-and-cove",
    vertices: ["00000", "01110", "01010", "01110", "00000"]
  }
] as const;

export function renderWorldSurfaceMaskContactSheet(frameSize = 56): {
  readonly width: number;
  readonly height: number;
  readonly pixels: Uint8Array;
} {
  if (frameSize !== 56 && frameSize !== 112) {
    throw new Error(`Contact-sheet frame size must be 56 or 112; received ${frameSize}`);
  }
  const columnWidth = frameSize + 8;
  const rowHeight = frameSize + 14;
  const width = columnWidth * WORLD_SURFACE_MASK_CASE_COUNT;
  const height = rowHeight * WORLD_SURFACE_MASK_VARIANTS.length;
  const pixels = new Uint8Array(width * height);
  pixels.fill(22);

  for (let caseId = 0; caseId < WORLD_SURFACE_MASK_CASE_COUNT; caseId += 1) {
    for (const [variantIndex, variant] of WORLD_SURFACE_MASK_VARIANTS.entries()) {
      const frame = renderWorldSurfaceMaskFrame(caseId, variant, frameSize);
      const cellX = caseId * columnWidth;
      const cellY = variantIndex * rowHeight;
      fillRect(
        pixels,
        width,
        cellX + 2,
        cellY + 2,
        frameSize + 4,
        frameSize + 10,
        38
      );
      drawLabel(
        pixels,
        width,
        cellX + 5,
        cellY + 4,
        `${caseId.toString().padStart(2, "0")}${variant.toUpperCase()}`
      );
      blit(
        pixels,
        width,
        frame.pixels,
        frameSize,
        cellX + 4,
        cellY + 12
      );
    }
  }
  return { width, height, pixels };
}

export function renderWorldSurfaceMaskSeamSheet(frameSize = 56): {
  readonly width: number;
  readonly height: number;
  readonly pixels: Uint8Array;
} {
  if (frameSize !== 56 && frameSize !== 112) {
    throw new Error(`Seam-sheet frame size must be 56 or 112; received ${frameSize}`);
  }
  const patchSize = frameSize * 4;
  const slotWidth = patchSize + 12;
  const slotHeight = patchSize + 22;
  const width = slotWidth * 2;
  const height = slotHeight * 2;
  const pixels = new Uint8Array(width * height);
  pixels.fill(22);

  for (const [patternIndex, pattern] of WORLD_SURFACE_MASK_SEAM_PATTERNS.entries()) {
    const slotX = (patternIndex % 2) * slotWidth;
    const slotY = Math.floor(patternIndex / 2) * slotHeight;
    fillRect(
      pixels,
      width,
      slotX + 4,
      slotY + 4,
      patchSize + 4,
      patchSize + 14,
      38
    );
    drawLabel(
      pixels,
      width,
      slotX + 7,
      slotY + 7,
      pattern.id[0]?.toUpperCase() ?? "A"
    );
    for (let cellY = 0; cellY < 4; cellY += 1) {
      for (let cellX = 0; cellX < 4; cellX += 1) {
        const caseId = caseFromVertices(pattern.vertices, cellX, cellY);
        const variant =
          WORLD_SURFACE_MASK_VARIANTS[
            (patternIndex + cellX + cellY * 3) %
              WORLD_SURFACE_MASK_VARIANTS.length
          ];
        if (!variant) throw new Error("Missing deterministic seam-sheet variant");
        const frame = renderWorldSurfaceMaskFrame(caseId, variant, frameSize);
        blit(
          pixels,
          width,
          frame.pixels,
          frameSize,
          slotX + 6 + cellX * frameSize,
          slotY + 16 + cellY * frameSize
        );
      }
    }
  }
  return { width, height, pixels };
}

function fillRect(
  target: Uint8Array,
  targetWidth: number,
  x: number,
  y: number,
  width: number,
  height: number,
  value: number
): void {
  for (let row = y; row < y + height; row += 1) {
    target.fill(value, row * targetWidth + x, row * targetWidth + x + width);
  }
}

function blit(
  target: Uint8Array,
  targetWidth: number,
  source: Uint8Array,
  sourceWidth: number,
  targetX: number,
  targetY: number
): void {
  const sourceHeight = source.length / sourceWidth;
  for (let y = 0; y < sourceHeight; y += 1) {
    target.set(
      source.subarray(y * sourceWidth, (y + 1) * sourceWidth),
      (targetY + y) * targetWidth + targetX
    );
  }
}

function drawLabel(
  target: Uint8Array,
  targetWidth: number,
  x: number,
  y: number,
  text: string
): void {
  let cursorX = x;
  for (const character of text) {
    const glyph = GLYPHS[character];
    if (!glyph) continue;
    for (let row = 0; row < glyph.length; row += 1) {
      const pattern = glyph[row] ?? "";
      for (let column = 0; column < pattern.length; column += 1) {
        if (pattern[column] === "1") {
          target[(y + row) * targetWidth + cursorX + column] = 210;
        }
      }
    }
    cursorX += 4;
  }
}

function caseFromVertices(
  vertices: readonly string[],
  x: number,
  y: number
): number {
  return (
    vertex(vertices, x, y) |
    (vertex(vertices, x + 1, y) << 1) |
    (vertex(vertices, x + 1, y + 1) << 2) |
    (vertex(vertices, x, y + 1) << 3)
  );
}

function vertex(
  vertices: readonly string[],
  x: number,
  y: number
): 0 | 1 {
  return vertices[y]?.[x] === "1" ? 1 : 0;
}
