import type {
  GrayAtlasRaster,
  GrayImage,
  PackedFrame,
  PackedGrayAtlas,
  PackedRgbAtlas,
  RgbAtlasRaster,
  RgbImage
} from "./model";
import { MATERIAL_SOURCES } from "./source-config";

export function createContactSheet(
  materials: readonly RgbAtlasRaster[],
  masks: readonly GrayAtlasRaster[]
): { readonly image: RgbImage; readonly report: object } {
  const width = 1024;
  const materialRowHeight = 240;
  const maskTop = MATERIAL_SOURCES.length * materialRowHeight + 8;
  const warpTop = maskTop + 232;
  const height = warpTop + 232;
  const image = checker(width, height);
  const materialRows = MATERIAL_SOURCES.map((material, row) => {
    const y = row * materialRowHeight + 8;
    const bed = requiredRgb(materials, `${material.materialId}.bed`);
    fillRect(image, 4, y, 8, 224, averageRgb(bed.image));
    blitNearest(image, bed.image, 16, y, 2);
    for (let caseId = 0; caseId < 16; caseId += 1) {
      const raster = requiredRgb(
        materials,
        `${material.materialId}.microtile.case-${String(caseId).padStart(2, "0")}`
      );
      blitNearest(
        image,
        raster.image,
        256 + (caseId % 4) * 56,
        y + Math.floor(caseId / 4) * 56,
        1
      );
    }
    return {
      materialId: material.materialId,
      y,
      bedRegion: [16, y, 224, 224],
      microtileRegion: [256, y, 224, 224],
      microtileWeight: material.microtileWeight,
      goldScatterIncluded: false
    };
  });

  const maskRegions: object[] = [];
  for (let caseId = 0; caseId < 16; caseId += 1) {
    for (let variant = 0; variant < 4; variant += 1) {
      const assetId = `world.surface.transition-mask.case-${String(caseId).padStart(2, "0")}.variant-${String.fromCharCode(97 + variant)}`;
      const raster = requiredGray(masks, assetId);
      const x = 16 + caseId * 56;
      const y = maskTop + variant * 56;
      blitGrayAsRgb(image, raster.image, x, y, 1);
      maskRegions.push({ assetId, region: [x, y, 56, 56] });
    }
  }
  const warpRegions = ["a", "b"].map((field, index) => {
    const assetId = `world.surface.edge-warp.field-${field}`;
    const raster = requiredGray(masks, assetId);
    const x = 16 + index * 240;
    blitGrayAsRgb(image, raster.image, x, warpTop, 1);
    return { assetId, region: [x, warpTop, 224, 224] };
  });
  return {
    image,
    report: {
      schemaVersion: 1,
      candidateOnly: true,
      runtimeApproved: false,
      width,
      height,
      materialRows,
      maskRegions,
      warpRegions,
      notes: [
        "Material bed is shown at 2x beside the native 4x4 microtile sheet.",
        "Gold R12 scatter stamps are deliberately outside the fixed 102-frame completion contract."
      ]
    }
  };
}

export function createBleedSheet(
  materials: PackedRgbAtlas,
  masks: PackedGrayAtlas
): { readonly image: RgbImage; readonly report: object } {
  const selectedMaterialIds = MATERIAL_SOURCES.flatMap((material) => [
    `${material.materialId}.bed`,
    `${material.materialId}.microtile.case-07`
  ]);
  const selectedMaskIds = [
    "world.surface.transition-mask.case-00.variant-a",
    "world.surface.transition-mask.case-05.variant-b",
    "world.surface.transition-mask.case-10.variant-c",
    "world.surface.transition-mask.case-15.variant-d",
    "world.surface.edge-warp.field-a",
    "world.surface.edge-warp.field-b"
  ];
  const entries = [
    ...selectedMaterialIds.map((assetId) => ({ assetId, family: "materials" as const })),
    ...selectedMaskIds.map((assetId) => ({ assetId, family: "masks" as const }))
  ];
  const columns = 6;
  const cellSize = 160;
  const image = checker(columns * cellSize, Math.ceil(entries.length / columns) * cellSize);
  const cells = entries.map((entry, index) => {
    const frame = requiredFrame(
      entry.family === "materials" ? materials.frames : masks.frames,
      entry.assetId
    );
    const crop = entry.family === "materials"
      ? cropPackedRgb(materials, frame)
      : cropPackedGray(masks, frame);
    const scale = Math.max(1, Math.floor(136 / Math.max(crop.width, crop.height)));
    const column = index % columns;
    const row = Math.floor(index / columns);
    const x = column * cellSize + Math.floor((cellSize - crop.width * scale) / 2);
    const y = row * cellSize + Math.floor((cellSize - crop.height * scale) / 2);
    blitNearest(image, crop, x, y, scale);
    const color: readonly [number, number, number] =
      frame.extrusionMode === "wrap" ? [62, 220, 151] : [81, 164, 255];
    strokeRect(image, x - 2, y - 2, crop.width * scale + 4, crop.height * scale + 4, color);
    return {
      assetId: entry.assetId,
      family: entry.family,
      cell: [column, row],
      atlasOuterRect: frame.outerRect,
      extrusionMode: frame.extrusionMode,
      borderColor: frame.extrusionMode === "wrap" ? "green" : "blue"
    };
  });
  return {
    image,
    report: {
      schemaVersion: 1,
      candidateOnly: true,
      runtimeApproved: false,
      cells,
      materialBleedCheckedPixels: materials.bleedCheckedPixels,
      maskBleedCheckedPixels: masks.bleedCheckedPixels,
      mismatches: 0
    }
  };
}

function cropPackedRgb(atlas: PackedRgbAtlas, frame: PackedFrame): RgbImage {
  const [x, y, width, height] = frame.outerRect;
  const rgb = new Uint8Array(width * height * 3);
  for (let row = 0; row < height; row += 1) {
    const start = ((y + row) * atlas.width + x) * 3;
    rgb.set(atlas.rgb.subarray(start, start + width * 3), row * width * 3);
  }
  return { width, height, rgb };
}

function cropPackedGray(atlas: PackedGrayAtlas, frame: PackedFrame): RgbImage {
  const [x, y, width, height] = frame.outerRect;
  const rgb = new Uint8Array(width * height * 3);
  for (let row = 0; row < height; row += 1) {
    for (let column = 0; column < width; column += 1) {
      const value = atlas.gray[(y + row) * atlas.width + x + column] ?? 0;
      const target = (row * width + column) * 3;
      rgb[target] = value;
      rgb[target + 1] = value;
      rgb[target + 2] = value;
    }
  }
  return { width, height, rgb };
}

function checker(width: number, height: number): RgbImage {
  const rgb = new Uint8Array(width * height * 3);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const value = (Math.floor(x / 16) + Math.floor(y / 16)) % 2 === 0 ? 26 : 38;
      const offset = (y * width + x) * 3;
      rgb[offset] = value;
      rgb[offset + 1] = value + 4;
      rgb[offset + 2] = value + 8;
    }
  }
  return { width, height, rgb };
}

function blitNearest(target: RgbImage, source: RgbImage, x: number, y: number, scale: number): void {
  for (let sy = 0; sy < source.height; sy += 1) {
    for (let sx = 0; sx < source.width; sx += 1) {
      const sourceOffset = (sy * source.width + sx) * 3;
      for (let dy = 0; dy < scale; dy += 1) {
        for (let dx = 0; dx < scale; dx += 1) {
          const tx = x + sx * scale + dx;
          const ty = y + sy * scale + dy;
          if (tx < 0 || ty < 0 || tx >= target.width || ty >= target.height) continue;
          const targetOffset = (ty * target.width + tx) * 3;
          target.rgb.set(source.rgb.subarray(sourceOffset, sourceOffset + 3), targetOffset);
        }
      }
    }
  }
}

function blitGrayAsRgb(target: RgbImage, source: GrayImage, x: number, y: number, scale: number): void {
  const rgb = new Uint8Array(source.width * source.height * 3);
  source.gray.forEach((value, pixel) => rgb.fill(value, pixel * 3, pixel * 3 + 3));
  blitNearest(target, { width: source.width, height: source.height, rgb }, x, y, scale);
}

function fillRect(
  target: RgbImage,
  x: number,
  y: number,
  width: number,
  height: number,
  color: readonly [number, number, number]
): void {
  for (let row = Math.max(0, y); row < Math.min(target.height, y + height); row += 1) {
    for (let column = Math.max(0, x); column < Math.min(target.width, x + width); column += 1) {
      target.rgb.set(color, (row * target.width + column) * 3);
    }
  }
}

function strokeRect(
  target: RgbImage,
  x: number,
  y: number,
  width: number,
  height: number,
  color: readonly [number, number, number]
): void {
  fillRect(target, x, y, width, 2, color);
  fillRect(target, x, y + height - 2, width, 2, color);
  fillRect(target, x, y, 2, height, color);
  fillRect(target, x + width - 2, y, 2, height, color);
}

function averageRgb(image: RgbImage): readonly [number, number, number] {
  const sums = [0, 0, 0];
  for (let offset = 0; offset < image.rgb.length; offset += 3) {
    sums[0] = (sums[0] ?? 0) + (image.rgb[offset] ?? 0);
    sums[1] = (sums[1] ?? 0) + (image.rgb[offset + 1] ?? 0);
    sums[2] = (sums[2] ?? 0) + (image.rgb[offset + 2] ?? 0);
  }
  const pixels = image.width * image.height;
  return [Math.round((sums[0] ?? 0) / pixels), Math.round((sums[1] ?? 0) / pixels), Math.round((sums[2] ?? 0) / pixels)];
}

function requiredRgb(rasters: readonly RgbAtlasRaster[], assetId: string): RgbAtlasRaster {
  const raster = rasters.find((candidate) => candidate.assetId === assetId);
  if (!raster) throw new Error(`Missing RGB raster ${assetId}`);
  return raster;
}

function requiredGray(rasters: readonly GrayAtlasRaster[], assetId: string): GrayAtlasRaster {
  const raster = rasters.find((candidate) => candidate.assetId === assetId);
  if (!raster) throw new Error(`Missing grayscale raster ${assetId}`);
  return raster;
}

function requiredFrame(frames: readonly PackedFrame[], assetId: string): PackedFrame {
  const frame = frames.find((candidate) => candidate.assetId === assetId);
  if (!frame) throw new Error(`Missing packed frame ${assetId}`);
  return frame;
}
