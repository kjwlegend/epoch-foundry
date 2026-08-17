import type {
  SpriteAssetSetDefinition,
  SpriteCoverageDefinition,
  SpriteDensity,
  SpriteFrameDefinition
} from "./sprite-authoring-model";
import type { PackedSpriteAtlas, PackedSpriteFrame } from "./sprite-atlas-model";
import {
  type ExtractedPackedSpriteFrame,
  type SpriteContactSheetJson,
  type SpritePackedAtlasQaBundle,
  type SpritePackedAtlasQaInput,
  type SpriteQaAlphaEdgeLookup,
  type SpriteQaAtlasMap,
  type SpriteQaAtlasMapFrame,
  type SpriteQaBackground,
  type SpriteQaCardLookup,
  type SpriteQaDensityParity,
  type SpriteQaFrameVariantMetadata,
  type SpriteQaImagePage,
  type SpriteQaMatrixLookup,
  type SpriteQaOutputFile,
  type SpriteQaPagedArtifact,
  type SpriteQaPoint,
  type SpriteQaPreviewView,
  type SpriteQaRect,
  type SpriteQaSampler,
  type SpriteQaScale,
  type SpriteQaSize,
  type SpriteQaStateDirectionAssetSet,
  type SpriteQaTileSeamLookup
} from "./sprite-contact-sheet-model";
import { compareCodePoint } from "./sprite-manifest-value-guards";
import { encodeSrgbStraightAlphaPng } from "./sprite-png-codec";

export * from "./sprite-contact-sheet-model";

const PREVIEW_SCALES = [
  { scale: 0.5, numerator: 1, denominator: 2, sampler: "linear" },
  { scale: 1, numerator: 1, denominator: 1, sampler: "nearest" },
  { scale: 1.8, numerator: 9, denominator: 5, sampler: "linear" }
] as const satisfies readonly {
  readonly scale: SpriteQaScale;
  readonly numerator: number;
  readonly denominator: number;
  readonly sampler: SpriteQaSampler;
}[];

const BACKGROUNDS = ["checker", "light", "dark"] as const;
const DEFAULT_MAX_PAGE_EDGE = 2048;
const PAGE_MARGIN = 8;
const CARD_GAP = 8;
const CARD_PADDING = 8;
const PANEL_GAP = 4;
const MATRIX_CELL_EDGE = 64;
const ALPHA_CELL_EDGE = 72;
const LIGHT = [244, 239, 225, 255] as const;
const DARK = [24, 30, 36, 255] as const;
const CHECKER_A = [205, 209, 207, 255] as const;
const CHECKER_B = [238, 239, 232, 255] as const;
const CARD = [17, 23, 29, 255] as const;
const CYAN = [30, 207, 220, 255] as const;
const ORANGE = [240, 148, 52, 255] as const;
const MAGENTA = [234, 77, 154, 255] as const;
const WHITE = [248, 249, 245, 255] as const;

interface RgbaImage extends SpriteQaSize {
  readonly rgba: Uint8Array;
}

interface IndexedVariant {
  readonly assetSet: SpriteAssetSetDefinition;
  readonly definition: SpriteFrameDefinition;
  readonly coverage: SpriteCoverageDefinition;
  readonly metadata: SpriteQaFrameVariantMetadata;
  readonly atlas: PackedSpriteAtlas;
  readonly packed: PackedSpriteFrame;
  readonly extracted: RgbaImage;
  readonly logicalCanvas: RgbaImage;
}

interface QaIndex {
  readonly assetSets: readonly SpriteAssetSetDefinition[];
  readonly frames: readonly SpriteFrameDefinition[];
  readonly atlases: readonly PackedSpriteAtlas[];
  readonly variants: readonly IndexedVariant[];
  readonly variantByKey: ReadonlyMap<string, IndexedVariant>;
}

interface RenderedContactCard extends RgbaImage {
  readonly variant: IndexedVariant;
  readonly views: readonly SpriteQaPreviewView[];
}

interface RenderedMatrixCard extends RgbaImage {
  readonly assetSetId: string;
  readonly density: SpriteDensity;
  readonly rows: readonly {
    readonly state: string;
    readonly direction: SpriteFrameDefinition["direction"];
    readonly playback: string;
    readonly cells: readonly {
      readonly frame: SpriteFrameDefinition;
      readonly rect: SpriteQaRect;
      readonly isReducedMotionRepresentative: boolean;
    }[];
  }[];
}

interface RenderedAlphaCard extends RgbaImage {
  readonly variant: IndexedVariant;
  readonly checkerRect: SpriteQaRect;
  readonly lightRect: SpriteQaRect;
  readonly darkRect: SpriteQaRect;
  readonly alphaRect: SpriteQaRect;
}

interface RenderedTileCard extends RgbaImage {
  readonly variant: IndexedVariant;
  readonly repeatedPixelsRect: SpriteQaRect;
}

interface CardPlacement<T extends RgbaImage> {
  readonly card: T;
  readonly pageId: string;
  readonly rect: SpriteQaRect;
}

interface PaginatedCards<T extends RgbaImage> {
  readonly artifact: SpriteQaPagedArtifact;
  readonly placements: readonly CardPlacement<T>[];
}

export function createPackedAtlasQa(
  input: SpritePackedAtlasQaInput
): SpritePackedAtlasQaBundle {
  const index = validateAndIndex(input);
  const maxPageWidth = pageEdge(input.options?.maxPageWidth, "maxPageWidth");
  const maxPageHeight = pageEdge(input.options?.maxPageHeight, "maxPageHeight");

  const contact = paginateCards(
    "contact-sheet",
    index.variants.map(renderContactCard),
    maxPageWidth,
    maxPageHeight
  );
  const matrices = paginateCards(
    "state-direction-matrix",
    renderMatrixCards(index),
    maxPageWidth,
    maxPageHeight
  );
  const alphaEdges = paginateCards(
    "alpha-edge-sheet",
    index.variants.map(renderAlphaCard),
    maxPageWidth,
    maxPageHeight
  );
  const atlasMaps = renderAtlasMaps(index, maxPageWidth, maxPageHeight);
  const tileSeams = paginateCards(
    "tile-seam-sheet",
    index.variants.filter(({ assetSet }) => assetSet.kind === "tile").map(renderTileCard),
    maxPageWidth,
    maxPageHeight
  );

  const cards = contact.placements.map(contactLookup);
  const matrixLookups = matrices.placements.map(matrixLookup);
  const alphaLookups = alphaEdges.placements.map(alphaLookup);
  const seamLookups = tileSeams.placements.map(tileLookup);
  const artifacts = [
    contact.artifact,
    matrices.artifact,
    alphaEdges.artifact,
    atlasMaps.artifact,
    tileSeams.artifact
  ] as const;
  const contactSheetJson: SpriteContactSheetJson = {
    schemaVersion: 1,
    generator: "sprite-authoring-v1-packed-atlas-qa",
    sourceSetId: input.manifest.sourceSetId,
    atlasSetId: input.manifest.atlasSetId,
    pixelSource: "packed-atlas-only",
    previewScales: PREVIEW_SCALES.map(({ scale, sampler }) => ({ scale, sampler })),
    backgrounds: [...BACKGROUNDS],
    pages: artifacts.flatMap(({ artifactId, pages }) =>
      pages.map(({ pageId, file, width, height }) => ({
        artifactId,
        pageId,
        file,
        size: { width, height }
      }))
    ),
    cards,
    stateDirectionMapping: stateDirectionMapping(index),
    matrices: matrixLookups,
    densityParity: densityParity(index),
    atlasMaps: atlasMaps.lookups,
    tileSeams: seamLookups,
    alphaEdges: alphaLookups
  };
  return {
    contactSheet: contact.artifact,
    stateDirectionMatrix: matrices.artifact,
    alphaEdgeSheet: alphaEdges.artifact,
    atlasMap: atlasMaps.artifact,
    tileSeamSheet: tileSeams.artifact,
    contactSheetJson
  };
}

export function encodePackedAtlasQa(bundle: SpritePackedAtlasQaBundle): readonly SpriteQaOutputFile[] {
  const artifacts = [
    bundle.contactSheet,
    bundle.stateDirectionMatrix,
    bundle.alphaEdgeSheet,
    bundle.atlasMap,
    bundle.tileSeamSheet
  ];
  const files = artifacts.flatMap(({ pages }) =>
    pages.map(({ file, width, height, rgba }) => ({
      path: file,
      content: encodeSrgbStraightAlphaPng(width, height, rgba)
    }))
  );
  files.push({
    path: "qa/contact-sheet.json",
    content: Buffer.from(`${JSON.stringify(bundle.contactSheetJson, null, 2)}\n`, "utf8")
  });
  return files.sort((left, right) => compareCodePoint(left.path, right.path));
}

export function extractPackedAtlasFrame(
  atlas: PackedSpriteAtlas,
  frameId: string
): ExtractedPackedSpriteFrame {
  validateAtlas(atlas);
  const matches = atlas.frames.filter((frame) => frame.frameId === frameId);
  if (matches.length === 0) throw new Error(`Missing packed atlas frame ${frameId}`);
  if (matches.length !== 1) throw new Error(`Duplicate packed atlas frame ${frameId}`);
  const frame = required(matches[0], frameId);
  return {
    atlas,
    frame,
    width: frame.width,
    height: frame.height,
    rgba: extractCore(atlas, frame)
  };
}

function validateAndIndex(input: SpritePackedAtlasQaInput): QaIndex {
  const assetSets = [...input.manifest.assetSets].sort((left, right) =>
    compareCodePoint(left.assetSetId, right.assetSetId)
  );
  unique(assetSets.map(({ assetSetId }) => assetSetId), "asset-set ID");
  const assetSetById = new Map(assetSets.map((assetSet) => [assetSet.assetSetId, assetSet]));
  const frames = [...input.manifest.frames].sort((left, right) =>
    compareCodePoint(left.frameId, right.frameId)
  );
  unique(frames.map(({ frameId }) => frameId), "manifest frame ID");

  const expectedCells = new Map<string, SpriteCoverageDefinition>();
  for (const assetSet of assetSets) {
    unique(assetSet.coverage.map(({ state }) => state), `${assetSet.assetSetId} coverage state`);
    for (const coverage of assetSet.coverage) {
      unique(coverage.directions, `${assetSet.assetSetId}/${coverage.state} direction`);
      for (const direction of coverage.directions) {
        for (let index = 0; index < coverage.frameCount; index += 1) {
          expectedCells.set(cellKey(assetSet.assetSetId, coverage.state, direction, index), coverage);
        }
      }
    }
  }
  const actualCells = new Map<string, SpriteFrameDefinition>();
  for (const frame of frames) {
    const assetSet = assetSetById.get(frame.assetSetId);
    if (!assetSet) throw new Error(`Frame ${frame.frameId} references missing asset set`);
    const key = cellKey(frame.assetSetId, frame.state, frame.direction, frame.index);
    if (!expectedCells.has(key)) throw new Error(`Frame ${frame.frameId} is outside declared coverage`);
    if (actualCells.has(key)) throw new Error(`Duplicate state/direction/frame cell ${key}`);
    actualCells.set(key, frame);
  }
  for (const key of expectedCells.keys()) {
    if (!actualCells.has(key)) throw new Error(`Missing state/direction/frame cell ${key}`);
  }

  const atlases = [...input.atlases].sort(compareAtlases);
  unique(atlases.map(({ atlasGroup, density }) => atlasKey(atlasGroup, density)), "atlas group/density");
  for (const atlas of atlases) validateAtlas(atlas);
  const atlasByKey = new Map(atlases.map((atlas) => [atlasKey(atlas.atlasGroup, atlas.density), atlas]));
  const expectedAtlasFrames = new Map<string, Set<string>>();
  for (const frame of frames) {
    const assetSet = required(assetSetById.get(frame.assetSetId), frame.assetSetId);
    for (const density of [1, 2] as const) {
      const key = atlasKey(assetSet.atlasGroup, density);
      const ids = expectedAtlasFrames.get(key) ?? new Set<string>();
      ids.add(frame.frameId);
      expectedAtlasFrames.set(key, ids);
    }
  }
  for (const [key, expected] of expectedAtlasFrames) {
    const atlas = atlasByKey.get(key);
    if (!atlas) throw new Error(`Missing packed atlas ${key}`);
    const actual = new Set(atlas.frames.map(({ frameId }) => frameId));
    if (!sameSet(actual, expected)) throw new Error(`Packed atlas frame coverage mismatch for ${key}`);
  }
  for (const key of atlasByKey.keys()) {
    if (!expectedAtlasFrames.has(key)) throw new Error(`Unexpected packed atlas ${key}`);
  }

  const metadata = [...input.frameVariants].sort(compareVariantMetadata);
  unique(metadata.map(({ frameId, density }) => variantKey(frameId, density)), "QA frame variant");
  const metadataByKey = new Map(metadata.map((value) => [variantKey(value.frameId, value.density), value]));
  const variants: IndexedVariant[] = [];
  for (const definition of frames) {
    const assetSet = required(assetSetById.get(definition.assetSetId), definition.assetSetId);
    const coverage = required(
      assetSet.coverage.find(({ state }) => state === definition.state),
      `${assetSet.assetSetId}/${definition.state}`
    );
    for (const density of [1, 2] as const) {
      const key = variantKey(definition.frameId, density);
      const variantMetadata = metadataByKey.get(key);
      if (!variantMetadata) throw new Error(`Missing QA frame variant ${key}`);
      const atlas = required(atlasByKey.get(atlasKey(assetSet.atlasGroup, density)), key);
      const packed = required(atlas.frames.find(({ frameId }) => frameId === definition.frameId), key);
      validateVariantMetadata(assetSet, variantMetadata, packed);
      const extracted = { width: packed.width, height: packed.height, rgba: extractCore(atlas, packed) };
      variants.push({
        assetSet,
        definition,
        coverage,
        metadata: variantMetadata,
        atlas,
        packed,
        extracted,
        logicalCanvas: restoreLogicalCanvas(extracted, variantMetadata)
      });
    }
  }
  if (metadata.length !== variants.length) throw new Error("Unexpected QA frame variant metadata");
  const sortedVariants = variants.sort(compareVariants);
  return {
    assetSets,
    frames,
    atlases,
    variants: sortedVariants,
    variantByKey: new Map(sortedVariants.map((variant) => [
      variantKey(variant.definition.frameId, variant.atlas.density),
      variant
    ]))
  };
}

function validateAtlas(atlas: PackedSpriteAtlas): void {
  positiveInteger(atlas.width, "atlas width");
  positiveInteger(atlas.height, "atlas height");
  if (atlas.width > 2048 || atlas.height > 2048) throw new Error("Packed atlas exceeds 2048px");
  if (atlas.density !== 1 && atlas.density !== 2) throw new Error("Packed atlas density is invalid");
  if (atlas.padding !== 4 * atlas.density || atlas.extrusion !== 4 * atlas.density) {
    throw new Error("Packed atlas padding/extrusion does not match density");
  }
  if (atlas.rgba.length !== atlas.width * atlas.height * 4) {
    throw new Error("Packed atlas RGBA byte length is invalid");
  }
  if (atlas.atlasGroup.length === 0) throw new Error("Packed atlas group is empty");
  unique(atlas.frames.map(({ frameId }) => frameId), `packed frame ID in ${atlas.atlasGroup}@${atlas.density}x`);
  for (const frame of atlas.frames) validatePackedFrame(atlas, frame);
  for (let leftIndex = 0; leftIndex < atlas.frames.length; leftIndex += 1) {
    const left = required(atlas.frames[leftIndex], "left packed frame");
    for (let rightIndex = leftIndex + 1; rightIndex < atlas.frames.length; rightIndex += 1) {
      const right = required(atlas.frames[rightIndex], "right packed frame");
      if (overlaps(outerRect(left), outerRect(right))) {
        throw new Error(`Packed atlas outer rectangles overlap: ${left.frameId}/${right.frameId}`);
      }
    }
  }
  for (let offset = 0; offset < atlas.rgba.length; offset += 4) {
    if (
      atlas.rgba[offset + 3] === 0 &&
      (atlas.rgba[offset] !== 0 || atlas.rgba[offset + 1] !== 0 || atlas.rgba[offset + 2] !== 0)
    ) {
      throw new Error(`Packed atlas has RGB under transparent alpha at pixel ${offset / 4}`);
    }
  }
}

function validatePackedFrame(atlas: PackedSpriteAtlas, frame: PackedSpriteFrame): void {
  for (const [label, value] of [
    ["x", frame.x], ["y", frame.y], ["width", frame.width], ["height", frame.height],
    ["outerX", frame.outerX], ["outerY", frame.outerY],
    ["outerWidth", frame.outerWidth], ["outerHeight", frame.outerHeight]
  ] as const) {
    if (!Number.isSafeInteger(value) || value < (label.includes("Width") || label.includes("Height") || label === "width" || label === "height" ? 1 : 0)) {
      throw new Error(`Packed frame ${frame.frameId} has invalid ${label}`);
    }
  }
  if (
    frame.x !== frame.outerX + atlas.extrusion ||
    frame.y !== frame.outerY + atlas.extrusion ||
    frame.outerWidth !== frame.width + atlas.extrusion * 2 ||
    frame.outerHeight !== frame.height + atlas.extrusion * 2
  ) throw new Error(`Packed frame ${frame.frameId} has inconsistent extrusion bounds`);
  if (
    frame.x + frame.width > atlas.width || frame.y + frame.height > atlas.height ||
    frame.outerX + frame.outerWidth > atlas.width || frame.outerY + frame.outerHeight > atlas.height
  ) throw new Error(`Packed frame ${frame.frameId} is outside atlas bounds`);
}

function validateVariantMetadata(
  assetSet: SpriteAssetSetDefinition,
  metadata: SpriteQaFrameVariantMetadata,
  packed: PackedSpriteFrame
): void {
  const density = metadata.density;
  const expectedSize = {
    width: assetSet.logicalSize[0] * density,
    height: assetSet.logicalSize[1] * density
  };
  if (!sameSize(metadata.sourceSize, expectedSize)) {
    throw new Error(`QA frame variant ${metadata.frameId}@${density}x sourceSize mismatch`);
  }
  validateRectWithin(metadata.spriteSourceRect, metadata.sourceSize, `${metadata.frameId}@${density}x trim`);
  if (
    metadata.spriteSourceRect.width !== packed.width ||
    metadata.spriteSourceRect.height !== packed.height
  ) throw new Error(`QA frame variant ${metadata.frameId}@${density}x packed/trim size mismatch`);
  if (!assetSet.trim && !sameRect(metadata.spriteSourceRect, { x: 0, y: 0, ...metadata.sourceSize })) {
    throw new Error(`Untrimmed frame ${metadata.frameId}@${density}x must cover sourceSize`);
  }
  if (!Number.isFinite(metadata.pivotWithinTrim.x) || !Number.isFinite(metadata.pivotWithinTrim.y)) {
    throw new Error(`QA frame variant ${metadata.frameId}@${density}x has invalid pivot`);
  }
}

function extractCore(atlas: PackedSpriteAtlas, frame: PackedSpriteFrame): Uint8Array {
  const rgba = new Uint8Array(frame.width * frame.height * 4);
  for (let y = 0; y < frame.height; y += 1) {
    const sourceStart = ((frame.y + y) * atlas.width + frame.x) * 4;
    rgba.set(atlas.rgba.subarray(sourceStart, sourceStart + frame.width * 4), y * frame.width * 4);
  }
  return rgba;
}

function restoreLogicalCanvas(
  extracted: RgbaImage,
  metadata: SpriteQaFrameVariantMetadata
): RgbaImage {
  const rgba = new Uint8Array(metadata.sourceSize.width * metadata.sourceSize.height * 4);
  for (let y = 0; y < extracted.height; y += 1) {
    const targetStart = ((metadata.spriteSourceRect.y + y) * metadata.sourceSize.width + metadata.spriteSourceRect.x) * 4;
    rgba.set(extracted.rgba.subarray(y * extracted.width * 4, (y + 1) * extracted.width * 4), targetStart);
  }
  return { ...metadata.sourceSize, rgba };
}

function renderContactCard(variant: IndexedVariant): RenderedContactCard {
  const targetSizes = PREVIEW_SCALES.map((preview) => previewSize(variant, preview));
  const panelWidth = Math.max(...targetSizes.map(({ width }) => width)) + 8;
  const panelHeight = Math.max(...targetSizes.map(({ height }) => height)) + 8;
  const width = CARD_PADDING * 2 + BACKGROUNDS.length * panelWidth + (BACKGROUNDS.length - 1) * PANEL_GAP;
  const height = CARD_PADDING * 2 + PREVIEW_SCALES.length * panelHeight + (PREVIEW_SCALES.length - 1) * PANEL_GAP;
  const rgba = opaqueImage(width, height, CARD).rgba;
  strokeRect(rgba, width, { x: 0, y: 0, width, height }, CYAN);
  const views: SpriteQaPreviewView[] = [];
  for (let row = 0; row < PREVIEW_SCALES.length; row += 1) {
    const preview = required(PREVIEW_SCALES[row], "preview scale");
    const scaled = scaleImage(variant.logicalCanvas, previewSize(variant, preview), preview.sampler);
    for (let column = 0; column < BACKGROUNDS.length; column += 1) {
      const background = required(BACKGROUNDS[column], "preview background");
      const panel = {
        x: CARD_PADDING + column * (panelWidth + PANEL_GAP),
        y: CARD_PADDING + row * (panelHeight + PANEL_GAP),
        width: panelWidth,
        height: panelHeight
      };
      fillBackground(rgba, width, panel, background);
      const rect = {
        x: panel.x + Math.floor((panel.width - scaled.width) / 2),
        y: panel.y + Math.floor((panel.height - scaled.height) / 2),
        width: scaled.width,
        height: scaled.height
      };
      drawLogicalGrid(rgba, width, rect, preview.scale);
      compositeImage(rgba, width, scaled, rect.x, rect.y);
      strokeRect(rgba, width, rect, CYAN);
      const trimRect = scaledSubRect(variant.metadata.spriteSourceRect, variant.atlas.density, preview, rect);
      strokeRect(rgba, width, trimRect, ORANGE);
      const anchor = {
        x: rect.x + Math.round(variant.assetSet.anchor[0] * rect.width),
        y: rect.y + Math.round(variant.assetSet.anchor[1] * rect.height)
      };
      const pivotSource = {
        x: variant.metadata.spriteSourceRect.x + variant.metadata.pivotWithinTrim.x,
        y: variant.metadata.spriteSourceRect.y + variant.metadata.pivotWithinTrim.y
      };
      const pivot = {
        x: rect.x + Math.round((pivotSource.x / variant.metadata.sourceSize.width) * rect.width),
        y: rect.y + Math.round((pivotSource.y / variant.metadata.sourceSize.height) * rect.height)
      };
      drawCross(rgba, width, anchor, MAGENTA, 4);
      drawCross(rgba, width, pivot, WHITE, 2);
      views.push({ background, scale: preview.scale, sampler: preview.sampler, rect, trimRect, anchor, pivot });
    }
  }
  return { width, height, rgba, variant, views };
}

function renderMatrixCards(index: QaIndex): readonly RenderedMatrixCard[] {
  const cards: RenderedMatrixCard[] = [];
  for (const assetSet of index.assetSets) {
    const coverageRows = assetSet.coverage
      .flatMap((coverage) => coverage.directions.map((direction) => ({ coverage, direction })))
      .sort((left, right) =>
        compareCodePoint(left.coverage.state, right.coverage.state) || compareCodePoint(left.direction, right.direction)
      );
    const maximumFrames = Math.max(...coverageRows.map(({ coverage }) => coverage.frameCount));
    for (const density of [1, 2] as const) {
      const width = CARD_PADDING * 2 + maximumFrames * MATRIX_CELL_EDGE + Math.max(0, maximumFrames - 1) * PANEL_GAP;
      const height = CARD_PADDING * 2 + coverageRows.length * MATRIX_CELL_EDGE + Math.max(0, coverageRows.length - 1) * PANEL_GAP;
      const rgba = opaqueImage(width, height, CARD).rgba;
      strokeRect(rgba, width, { x: 0, y: 0, width, height }, CYAN);
      const rows = coverageRows.map(({ coverage, direction }, rowIndex) => {
        const cells = Array.from({ length: coverage.frameCount }, (_, frameIndex) => {
          const definition = required(
            index.frames.find((frame) =>
              frame.assetSetId === assetSet.assetSetId && frame.state === coverage.state &&
              frame.direction === direction && frame.index === frameIndex
            ),
            `${assetSet.assetSetId}/${coverage.state}/${direction}/${frameIndex}`
          );
          const variant = required(index.variantByKey.get(variantKey(definition.frameId, density)), definition.frameId);
          const rect = {
            x: CARD_PADDING + frameIndex * (MATRIX_CELL_EDGE + PANEL_GAP),
            y: CARD_PADDING + rowIndex * (MATRIX_CELL_EDGE + PANEL_GAP),
            width: MATRIX_CELL_EDGE,
            height: MATRIX_CELL_EDGE
          };
          fillBackground(rgba, width, rect, "checker");
          const fitted = fitImage(variant.logicalCanvas, MATRIX_CELL_EDGE - 8, MATRIX_CELL_EDGE - 8, "linear");
          compositeImage(
            rgba,
            width,
            fitted,
            rect.x + Math.floor((rect.width - fitted.width) / 2),
            rect.y + Math.floor((rect.height - fitted.height) / 2)
          );
          strokeRect(rgba, width, rect, frameIndex === coverage.reducedMotionFrame ? MAGENTA : ORANGE);
          return {
            frame: definition,
            rect,
            isReducedMotionRepresentative: frameIndex === coverage.reducedMotionFrame
          };
        });
        return { state: coverage.state, direction, playback: coverage.playback, cells };
      });
      cards.push({ width, height, rgba, assetSetId: assetSet.assetSetId, density, rows });
    }
  }
  return cards;
}

function renderAlphaCard(variant: IndexedVariant): RenderedAlphaCard {
  const fitted = fitImage(variant.logicalCanvas, ALPHA_CELL_EDGE - 8, ALPHA_CELL_EDGE - 8, "linear");
  const width = CARD_PADDING * 2 + ALPHA_CELL_EDGE * 4 + PANEL_GAP * 3;
  const height = CARD_PADDING * 2 + ALPHA_CELL_EDGE;
  const rgba = opaqueImage(width, height, CARD).rgba;
  strokeRect(rgba, width, { x: 0, y: 0, width, height }, CYAN);
  const rects = Array.from({ length: 4 }, (_, index) => ({
    x: CARD_PADDING + index * (ALPHA_CELL_EDGE + PANEL_GAP),
    y: CARD_PADDING,
    width: ALPHA_CELL_EDGE,
    height: ALPHA_CELL_EDGE
  }));
  const checkerRect = required(rects[0], "checker rect");
  const lightRect = required(rects[1], "light rect");
  const darkRect = required(rects[2], "dark rect");
  const alphaRect = required(rects[3], "alpha rect");
  for (const [rect, background] of [
    [checkerRect, "checker"], [lightRect, "light"], [darkRect, "dark"]
  ] as const) {
    fillBackground(rgba, width, rect, background);
    compositeImage(rgba, width, fitted, rect.x + Math.floor((rect.width - fitted.width) / 2), rect.y + Math.floor((rect.height - fitted.height) / 2));
    strokeRect(rgba, width, rect, ORANGE);
  }
  fillRect(rgba, width, alphaRect, [0, 0, 0, 255]);
  const alphaImage = alphaVisualization(fitted);
  blitOpaque(rgba, width, alphaImage, alphaRect.x + Math.floor((alphaRect.width - fitted.width) / 2), alphaRect.y + Math.floor((alphaRect.height - fitted.height) / 2));
  strokeRect(rgba, width, alphaRect, MAGENTA);
  return { width, height, rgba, variant, checkerRect, lightRect, darkRect, alphaRect };
}

function renderTileCard(variant: IndexedVariant): RenderedTileCard {
  if (variant.assetSet.edgeMode !== "wrap" || variant.assetSet.trim) {
    throw new Error(`Tile ${variant.assetSet.assetSetId} must be untrimmed wrap art`);
  }
  const repeated = repeatImage(variant.extracted, 3, 3);
  const width = repeated.width + CARD_PADDING * 2;
  const height = repeated.height + CARD_PADDING * 2;
  const rgba = opaqueImage(width, height, CARD).rgba;
  const repeatedPixelsRect = { x: CARD_PADDING, y: CARD_PADDING, width: repeated.width, height: repeated.height };
  compositeImage(rgba, width, repeated, repeatedPixelsRect.x, repeatedPixelsRect.y);
  strokeRect(rgba, width, repeatedPixelsRect, CYAN);
  return { width, height, rgba, variant, repeatedPixelsRect };
}

function renderAtlasMaps(
  index: QaIndex,
  maxPageWidth: number,
  maxPageHeight: number
): { readonly artifact: SpriteQaPagedArtifact; readonly lookups: readonly SpriteQaAtlasMap[] } {
  const pages: SpriteQaImagePage[] = [];
  const lookups: SpriteQaAtlasMap[] = [];
  for (let atlasIndex = 0; atlasIndex < index.atlases.length; atlasIndex += 1) {
    const atlas = required(index.atlases[atlasIndex], "atlas map input");
    const availableWidth = maxPageWidth - PAGE_MARGIN * 2;
    const availableHeight = maxPageHeight - PAGE_MARGIN * 2;
    if (availableWidth <= 0 || availableHeight <= 0) throw new Error("Atlas-map page is too small");
    const scale = Math.min(1, availableWidth / atlas.width, availableHeight / atlas.height);
    const mapSize = {
      width: Math.max(1, Math.floor(atlas.width * scale)),
      height: Math.max(1, Math.floor(atlas.height * scale))
    };
    const sampler: SpriteQaSampler = scale === 1 ? "nearest" : "linear";
    const scaled = scaleImage({ width: atlas.width, height: atlas.height, rgba: atlas.rgba }, mapSize, sampler);
    const width = mapSize.width + PAGE_MARGIN * 2;
    const height = mapSize.height + PAGE_MARGIN * 2;
    const rgba = opaqueImage(width, height, DARK).rgba;
    const mapRect = { x: PAGE_MARGIN, y: PAGE_MARGIN, ...mapSize };
    fillBackground(rgba, width, mapRect, "checker");
    compositeImage(rgba, width, scaled, mapRect.x, mapRect.y);
    const frames: SpriteQaAtlasMapFrame[] = [...atlas.frames]
      .sort((left, right) => compareCodePoint(left.frameId, right.frameId))
      .map((packed) => {
        const variant = required(index.variantByKey.get(variantKey(packed.frameId, atlas.density)), packed.frameId);
        const mapPackedRect = mapRectFromAtlas(packedRect(packed), atlas, mapRect);
        const mapOuterRect = mapRectFromAtlas(outerRect(packed), atlas, mapRect);
        strokeRect(rgba, width, mapOuterRect, ORANGE);
        strokeRect(rgba, width, mapPackedRect, CYAN);
        return {
          assetSetId: variant.assetSet.assetSetId,
          frameId: packed.frameId,
          packedRect: packedRect(packed),
          outerRect: outerRect(packed),
          mapPackedRect,
          mapOuterRect
        };
      });
    const pageId = pageIdFor("atlas-map", atlasIndex);
    pages.push({ pageId, file: pageFile("atlas-map", atlasIndex), width, height, rgba });
    lookups.push({
      pageId,
      atlasGroup: atlas.atlasGroup,
      density: atlas.density,
      atlasSize: { width: atlas.width, height: atlas.height },
      mapRect,
      sampler,
      frames
    });
  }
  if (pages.length === 0) pages.push(emptyPage("atlas-map"));
  return { artifact: { artifactId: "atlas-map", pages }, lookups };
}

function paginateCards<T extends RgbaImage>(
  artifactId: SpriteQaPagedArtifact["artifactId"],
  cards: readonly T[],
  maxPageWidth: number,
  maxPageHeight: number
): PaginatedCards<T> {
  if (cards.length === 0) return { artifact: { artifactId, pages: [emptyPage(artifactId)] }, placements: [] };
  const layouts: { cards: { card: T; x: number; y: number }[]; usedWidth: number; usedHeight: number }[] = [];
  let current = { cards: [] as { card: T; x: number; y: number }[], usedWidth: PAGE_MARGIN, usedHeight: PAGE_MARGIN };
  let x = PAGE_MARGIN;
  let y = PAGE_MARGIN;
  let shelfHeight = 0;
  for (const card of cards) {
    if (card.width + PAGE_MARGIN * 2 > maxPageWidth || card.height + PAGE_MARGIN * 2 > maxPageHeight) {
      throw new Error(`${artifactId} card exceeds page bounds`);
    }
    if (x + card.width + PAGE_MARGIN > maxPageWidth) {
      x = PAGE_MARGIN;
      y += shelfHeight + CARD_GAP;
      shelfHeight = 0;
    }
    if (y + card.height + PAGE_MARGIN > maxPageHeight) {
      if (current.cards.length === 0) throw new Error(`${artifactId} card cannot be paginated`);
      layouts.push(current);
      current = { cards: [], usedWidth: PAGE_MARGIN, usedHeight: PAGE_MARGIN };
      x = PAGE_MARGIN;
      y = PAGE_MARGIN;
      shelfHeight = 0;
    }
    current.cards.push({ card, x, y });
    current.usedWidth = Math.max(current.usedWidth, x + card.width + PAGE_MARGIN);
    current.usedHeight = Math.max(current.usedHeight, y + card.height + PAGE_MARGIN);
    x += card.width + CARD_GAP;
    shelfHeight = Math.max(shelfHeight, card.height);
  }
  if (current.cards.length > 0) layouts.push(current);
  const pages: SpriteQaImagePage[] = [];
  const placements: CardPlacement<T>[] = [];
  for (let index = 0; index < layouts.length; index += 1) {
    const layout = required(layouts[index], "page layout");
    const rgba = opaqueImage(layout.usedWidth, layout.usedHeight, DARK).rgba;
    const pageId = pageIdFor(artifactId, index);
    for (const { card, x: cardX, y: cardY } of layout.cards) {
      blitOpaque(rgba, layout.usedWidth, card, cardX, cardY);
      placements.push({
        card,
        pageId,
        rect: { x: cardX, y: cardY, width: card.width, height: card.height }
      });
    }
    pages.push({
      pageId,
      file: pageFile(artifactId, index),
      width: layout.usedWidth,
      height: layout.usedHeight,
      rgba
    });
  }
  return { artifact: { artifactId, pages }, placements };
}

function contactLookup({ card, pageId, rect }: CardPlacement<RenderedContactCard>): SpriteQaCardLookup {
  const { variant } = card;
  return {
    cardId: `${variant.assetSet.assetSetId}/${variant.definition.frameId}@${variant.atlas.density}x`,
    pageId,
    rect,
    assetSetId: variant.assetSet.assetSetId,
    frameId: variant.definition.frameId,
    state: variant.definition.state,
    direction: variant.definition.direction,
    frameIndex: variant.definition.index,
    density: variant.atlas.density,
    atlasGroup: variant.atlas.atlasGroup,
    packedRect: packedRect(variant.packed),
    sourceSize: variant.metadata.sourceSize,
    spriteSourceRect: variant.metadata.spriteSourceRect,
    trim: variant.assetSet.trim,
    pivotWithinTrim: variant.metadata.pivotWithinTrim,
    views: card.views.map((view) => translateView(view, rect.x, rect.y))
  };
}

function matrixLookup({ card, pageId, rect }: CardPlacement<RenderedMatrixCard>): SpriteQaMatrixLookup {
  return {
    matrixId: `${card.assetSetId}@${card.density}x`,
    pageId,
    rect,
    assetSetId: card.assetSetId,
    density: card.density,
    rows: card.rows.map((row) => ({
      state: row.state,
      direction: row.direction,
      playback: row.playback,
      cells: row.cells.map(({ frame, rect: cellRect, isReducedMotionRepresentative }) => ({
        frameId: frame.frameId,
        frameIndex: frame.index,
        rect: translateRect(cellRect, rect.x, rect.y),
        isReducedMotionRepresentative,
        eventIds: [...frame.events].sort(compareEvents).map(({ eventId }) => eventId)
      }))
    }))
  };
}

function alphaLookup({ card, pageId, rect }: CardPlacement<RenderedAlphaCard>): SpriteQaAlphaEdgeLookup {
  const variant = card.variant;
  return {
    alphaEdgeId: `${variant.definition.frameId}@${variant.atlas.density}x`,
    pageId,
    rect,
    assetSetId: variant.assetSet.assetSetId,
    frameId: variant.definition.frameId,
    density: variant.atlas.density,
    checkerRect: translateRect(card.checkerRect, rect.x, rect.y),
    lightRect: translateRect(card.lightRect, rect.x, rect.y),
    darkRect: translateRect(card.darkRect, rect.x, rect.y),
    alphaRect: translateRect(card.alphaRect, rect.x, rect.y)
  };
}

function tileLookup({ card, pageId, rect }: CardPlacement<RenderedTileCard>): SpriteQaTileSeamLookup {
  const variant = card.variant;
  return {
    seamId: `${variant.definition.frameId}@${variant.atlas.density}x`,
    pageId,
    rect,
    repeatedPixelsRect: translateRect(card.repeatedPixelsRect, rect.x, rect.y),
    assetSetId: variant.assetSet.assetSetId,
    frameId: variant.definition.frameId,
    density: variant.atlas.density,
    tileSize: { width: variant.extracted.width, height: variant.extracted.height },
    repeat: [3, 3]
  };
}

function stateDirectionMapping(index: QaIndex): readonly SpriteQaStateDirectionAssetSet[] {
  return index.assetSets.map((assetSet) => ({
    assetSetId: assetSet.assetSetId,
    rows: assetSet.coverage
      .flatMap((coverage) => coverage.directions.map((direction) => ({ coverage, direction })))
      .sort((left, right) =>
        compareCodePoint(left.coverage.state, right.coverage.state) || compareCodePoint(left.direction, right.direction)
      )
      .map(({ coverage, direction }) => ({
        state: coverage.state,
        direction,
        playback: coverage.playback,
        frames: index.frames
          .filter((frame) => frame.assetSetId === assetSet.assetSetId && frame.state === coverage.state && frame.direction === direction)
          .sort((left, right) => left.index - right.index)
          .map((frame) => ({
            frameId: frame.frameId,
            index: frame.index,
            durationMs: frame.durationMs,
            eventIds: [...frame.events].sort(compareEvents).map(({ eventId }) => eventId),
            isReducedMotionRepresentative: frame.index === coverage.reducedMotionFrame
          }))
      }))
  }));
}

function densityParity(index: QaIndex): readonly SpriteQaDensityParity[] {
  return index.frames.map((frame) => {
    const one = required(index.variantByKey.get(variantKey(frame.frameId, 1)), `${frame.frameId}@1x`);
    const two = required(index.variantByKey.get(variantKey(frame.frameId, 2)), `${frame.frameId}@2x`);
    const sourceSizeExactDouble = doubleSize(one.metadata.sourceSize, two.metadata.sourceSize);
    const trimRectExactDouble = doubleRect(one.metadata.spriteSourceRect, two.metadata.spriteSourceRect);
    const pivotExactDouble = doublePoint(one.metadata.pivotWithinTrim, two.metadata.pivotWithinTrim);
    return {
      frameId: frame.frameId,
      assetSetId: frame.assetSetId,
      oneX: parityVariant(one),
      twoX: parityVariant(two),
      sourceSizeExactDouble,
      trimRectExactDouble,
      pivotExactDouble,
      status: sourceSizeExactDouble && trimRectExactDouble && pivotExactDouble ? "exact" : "review"
    };
  });
}

function parityVariant(variant: IndexedVariant) {
  return {
    atlasGroup: variant.atlas.atlasGroup,
    packedRect: packedRect(variant.packed),
    sourceSize: variant.metadata.sourceSize,
    spriteSourceRect: variant.metadata.spriteSourceRect,
    pivotWithinTrim: variant.metadata.pivotWithinTrim
  };
}

function previewSize(
  variant: IndexedVariant,
  preview: (typeof PREVIEW_SCALES)[number]
): SpriteQaSize {
  const logicalWidth = variant.metadata.sourceSize.width / variant.atlas.density;
  const logicalHeight = variant.metadata.sourceSize.height / variant.atlas.density;
  return {
    width: Math.max(1, divideRound(logicalWidth * preview.numerator, preview.denominator)),
    height: Math.max(1, divideRound(logicalHeight * preview.numerator, preview.denominator))
  };
}

function scaleImage(source: RgbaImage, size: SpriteQaSize, sampler: SpriteQaSampler): RgbaImage {
  if (source.width === size.width && source.height === size.height) {
    return { ...size, rgba: new Uint8Array(source.rgba) };
  }
  const rgba = new Uint8Array(size.width * size.height * 4);
  for (let y = 0; y < size.height; y += 1) {
    for (let x = 0; x < size.width; x += 1) {
      const targetOffset = (y * size.width + x) * 4;
      const pixel = sampler === "nearest"
        ? nearestPixel(source, x, y, size)
        : linearPixel(source, x, y, size);
      rgba.set(pixel, targetOffset);
    }
  }
  return { ...size, rgba };
}

function nearestPixel(source: RgbaImage, x: number, y: number, target: SpriteQaSize): Uint8Array {
  const sourceX = Math.min(source.width - 1, Math.floor(((x * 2 + 1) * source.width) / (target.width * 2)));
  const sourceY = Math.min(source.height - 1, Math.floor(((y * 2 + 1) * source.height) / (target.height * 2)));
  const offset = (sourceY * source.width + sourceX) * 4;
  return source.rgba.slice(offset, offset + 4);
}

function linearPixel(source: RgbaImage, x: number, y: number, target: SpriteQaSize): Uint8Array {
  const xFixed = Math.floor((((x * 2 + 1) * source.width * 32768) / target.width) - 32768);
  const yFixed = Math.floor((((y * 2 + 1) * source.height * 32768) / target.height) - 32768);
  const x0Unclamped = Math.floor(xFixed / 65536);
  const y0Unclamped = Math.floor(yFixed / 65536);
  const fractionX = ((xFixed % 65536) + 65536) % 65536;
  const fractionY = ((yFixed % 65536) + 65536) % 65536;
  const x0 = clamp(x0Unclamped, 0, source.width - 1);
  const y0 = clamp(y0Unclamped, 0, source.height - 1);
  const x1 = clamp(x0Unclamped + 1, 0, source.width - 1);
  const y1 = clamp(y0Unclamped + 1, 0, source.height - 1);
  const weights = [
    (65536 - fractionX) * (65536 - fractionY),
    fractionX * (65536 - fractionY),
    (65536 - fractionX) * fractionY,
    fractionX * fractionY
  ];
  const coordinates = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]] as const;
  let alphaWeighted = 0;
  const rgbPremultiplied = [0, 0, 0];
  for (let index = 0; index < coordinates.length; index += 1) {
    const [sampleX, sampleY] = required(coordinates[index], "linear sample");
    const weight = required(weights[index], "linear weight");
    const offset = (sampleY * source.width + sampleX) * 4;
    const alpha = source.rgba[offset + 3] ?? 0;
    alphaWeighted += alpha * weight;
    for (let channel = 0; channel < 3; channel += 1) {
      rgbPremultiplied[channel] = (rgbPremultiplied[channel] ?? 0) + (source.rgba[offset + channel] ?? 0) * alpha * weight;
    }
  }
  const divisor = 65536 * 65536;
  const alpha = Math.round(alphaWeighted / divisor);
  if (alpha === 0 || alphaWeighted === 0) return Uint8Array.of(0, 0, 0, 0);
  return Uint8Array.of(
    Math.round((rgbPremultiplied[0] ?? 0) / alphaWeighted),
    Math.round((rgbPremultiplied[1] ?? 0) / alphaWeighted),
    Math.round((rgbPremultiplied[2] ?? 0) / alphaWeighted),
    alpha
  );
}

function fitImage(source: RgbaImage, maximumWidth: number, maximumHeight: number, sampler: SpriteQaSampler): RgbaImage {
  const scale = Math.min(1, maximumWidth / source.width, maximumHeight / source.height);
  return scaleImage(source, {
    width: Math.max(1, Math.floor(source.width * scale)),
    height: Math.max(1, Math.floor(source.height * scale))
  }, sampler);
}

function repeatImage(source: RgbaImage, columns: number, rows: number): RgbaImage {
  const width = source.width * columns;
  const height = source.height * rows;
  const rgba = new Uint8Array(width * height * 4);
  for (let tileY = 0; tileY < rows; tileY += 1) {
    for (let tileX = 0; tileX < columns; tileX += 1) {
      for (let y = 0; y < source.height; y += 1) {
        const targetStart = (((tileY * source.height + y) * width) + tileX * source.width) * 4;
        rgba.set(source.rgba.subarray(y * source.width * 4, (y + 1) * source.width * 4), targetStart);
      }
    }
  }
  return { width, height, rgba };
}

function alphaVisualization(source: RgbaImage): RgbaImage {
  const rgba = new Uint8Array(source.rgba.length);
  for (let offset = 0; offset < rgba.length; offset += 4) {
    const alpha = source.rgba[offset + 3] ?? 0;
    rgba[offset] = alpha;
    rgba[offset + 1] = alpha;
    rgba[offset + 2] = alpha;
    rgba[offset + 3] = 255;
  }
  return { width: source.width, height: source.height, rgba };
}

function opaqueImage(width: number, height: number, color: readonly [number, number, number, number]): RgbaImage {
  const rgba = new Uint8Array(width * height * 4);
  for (let offset = 0; offset < rgba.length; offset += 4) rgba.set(color, offset);
  return { width, height, rgba };
}

function fillBackground(
  target: Uint8Array,
  targetWidth: number,
  rect: SpriteQaRect,
  background: SpriteQaBackground
): void {
  if (background === "light") return fillRect(target, targetWidth, rect, LIGHT);
  if (background === "dark") return fillRect(target, targetWidth, rect, DARK);
  for (let y = rect.y; y < rect.y + rect.height; y += 1) {
    for (let x = rect.x; x < rect.x + rect.width; x += 1) {
      setPixel(target, targetWidth, x, y, ((Math.floor(x / 8) + Math.floor(y / 8)) % 2 === 0) ? CHECKER_A : CHECKER_B);
    }
  }
}

function fillRect(target: Uint8Array, targetWidth: number, rect: SpriteQaRect, color: readonly [number, number, number, number]): void {
  for (let y = rect.y; y < rect.y + rect.height; y += 1) {
    for (let x = rect.x; x < rect.x + rect.width; x += 1) setPixel(target, targetWidth, x, y, color);
  }
}

function compositeImage(target: Uint8Array, targetWidth: number, source: RgbaImage, targetX: number, targetY: number): void {
  for (let y = 0; y < source.height; y += 1) {
    for (let x = 0; x < source.width; x += 1) {
      const sourceOffset = (y * source.width + x) * 4;
      const targetOffset = ((targetY + y) * targetWidth + targetX + x) * 4;
      const sourceAlpha = source.rgba[sourceOffset + 3] ?? 0;
      if (sourceAlpha === 0) continue;
      if (sourceAlpha === 255) {
        target.set(source.rgba.subarray(sourceOffset, sourceOffset + 4), targetOffset);
        continue;
      }
      const inverse = 255 - sourceAlpha;
      for (let channel = 0; channel < 3; channel += 1) {
        target[targetOffset + channel] = Math.round(((source.rgba[sourceOffset + channel] ?? 0) * sourceAlpha + (target[targetOffset + channel] ?? 0) * inverse) / 255);
      }
      target[targetOffset + 3] = 255;
    }
  }
}

function blitOpaque(target: Uint8Array, targetWidth: number, source: RgbaImage, targetX: number, targetY: number): void {
  for (let y = 0; y < source.height; y += 1) {
    const targetStart = ((targetY + y) * targetWidth + targetX) * 4;
    target.set(source.rgba.subarray(y * source.width * 4, (y + 1) * source.width * 4), targetStart);
  }
}

function strokeRect(target: Uint8Array, targetWidth: number, rect: SpriteQaRect, color: readonly [number, number, number, number]): void {
  if (rect.width <= 0 || rect.height <= 0) return;
  for (let x = rect.x; x < rect.x + rect.width; x += 1) {
    setPixelSafe(target, targetWidth, x, rect.y, color);
    setPixelSafe(target, targetWidth, x, rect.y + rect.height - 1, color);
  }
  for (let y = rect.y; y < rect.y + rect.height; y += 1) {
    setPixelSafe(target, targetWidth, rect.x, y, color);
    setPixelSafe(target, targetWidth, rect.x + rect.width - 1, y, color);
  }
}

function drawCross(target: Uint8Array, targetWidth: number, point: SpriteQaPoint, color: readonly [number, number, number, number], radius: number): void {
  for (let delta = -radius; delta <= radius; delta += 1) {
    setPixelSafe(target, targetWidth, point.x + delta, point.y, color);
    setPixelSafe(target, targetWidth, point.x, point.y + delta, color);
  }
}

function drawLogicalGrid(target: Uint8Array, targetWidth: number, rect: SpriteQaRect, scale: SpriteQaScale): void {
  const spacing = Math.max(1, Math.round(56 * scale));
  const color = [105, 123, 132, 255] as const;
  for (let x = rect.x + spacing; x < rect.x + rect.width; x += spacing) {
    for (let y = rect.y; y < rect.y + rect.height; y += 2) setPixelSafe(target, targetWidth, x, y, color);
  }
  for (let y = rect.y + spacing; y < rect.y + rect.height; y += spacing) {
    for (let x = rect.x; x < rect.x + rect.width; x += 2) setPixelSafe(target, targetWidth, x, y, color);
  }
}

function setPixel(target: Uint8Array, width: number, x: number, y: number, color: readonly [number, number, number, number]): void {
  target.set(color, (y * width + x) * 4);
}

function setPixelSafe(target: Uint8Array, width: number, x: number, y: number, color: readonly [number, number, number, number]): void {
  const height = target.length / 4 / width;
  if (x < 0 || y < 0 || x >= width || y >= height) return;
  setPixel(target, width, x, y, color);
}

function mapRectFromAtlas(rect: SpriteQaRect, atlas: PackedSpriteAtlas, mapRect: SpriteQaRect): SpriteQaRect {
  const startX = mapRect.x + Math.floor((rect.x * mapRect.width) / atlas.width);
  const startY = mapRect.y + Math.floor((rect.y * mapRect.height) / atlas.height);
  const endX = mapRect.x + Math.ceil(((rect.x + rect.width) * mapRect.width) / atlas.width);
  const endY = mapRect.y + Math.ceil(((rect.y + rect.height) * mapRect.height) / atlas.height);
  return { x: startX, y: startY, width: Math.max(1, endX - startX), height: Math.max(1, endY - startY) };
}

function scaledSubRect(
  sourceRect: SpriteQaRect,
  density: SpriteDensity,
  preview: (typeof PREVIEW_SCALES)[number],
  targetRect: SpriteQaRect
): SpriteQaRect {
  const x = divideRound((sourceRect.x / density) * preview.numerator, preview.denominator);
  const y = divideRound((sourceRect.y / density) * preview.numerator, preview.denominator);
  const endX = divideRound(((sourceRect.x + sourceRect.width) / density) * preview.numerator, preview.denominator);
  const endY = divideRound(((sourceRect.y + sourceRect.height) / density) * preview.numerator, preview.denominator);
  return {
    x: targetRect.x + x,
    y: targetRect.y + y,
    width: Math.max(1, endX - x),
    height: Math.max(1, endY - y)
  };
}

function translateView(view: SpriteQaPreviewView, x: number, y: number): SpriteQaPreviewView {
  return {
    ...view,
    rect: translateRect(view.rect, x, y),
    trimRect: translateRect(view.trimRect, x, y),
    anchor: { x: view.anchor.x + x, y: view.anchor.y + y },
    pivot: { x: view.pivot.x + x, y: view.pivot.y + y }
  };
}

function translateRect(rect: SpriteQaRect, x: number, y: number): SpriteQaRect {
  return { ...rect, x: rect.x + x, y: rect.y + y };
}

function packedRect(frame: PackedSpriteFrame): SpriteQaRect {
  return { x: frame.x, y: frame.y, width: frame.width, height: frame.height };
}

function outerRect(frame: PackedSpriteFrame): SpriteQaRect {
  return { x: frame.outerX, y: frame.outerY, width: frame.outerWidth, height: frame.outerHeight };
}

function emptyPage(artifactId: SpriteQaPagedArtifact["artifactId"]): SpriteQaImagePage {
  const image = opaqueImage(32, 32, DARK);
  return { pageId: pageIdFor(artifactId, 0), file: pageFile(artifactId, 0), ...image };
}

function pageIdFor(artifactId: string, index: number): string {
  return `${artifactId}-page-${String(index + 1).padStart(4, "0")}`;
}

function pageFile(artifactId: string, index: number): string {
  return index === 0
    ? `qa/${artifactId}.png`
    : `qa/${artifactId}-page-${String(index + 1).padStart(4, "0")}.png`;
}

function pageEdge(candidate: number | undefined, label: string): number {
  const value = candidate ?? DEFAULT_MAX_PAGE_EDGE;
  if (!Number.isSafeInteger(value) || value < 64 || value > 8192) {
    throw new Error(`${label} must be an integer from 64 to 8192`);
  }
  return value;
}

function cellKey(assetSetId: string, state: string, direction: string, index: number): string {
  return `${assetSetId}\u0000${state}\u0000${direction}\u0000${index}`;
}

function atlasKey(atlasGroup: string, density: SpriteDensity): string {
  return `${atlasGroup}@${density}x`;
}

function variantKey(frameId: string, density: SpriteDensity): string {
  return `${frameId}@${density}x`;
}

function compareAtlases(left: PackedSpriteAtlas, right: PackedSpriteAtlas): number {
  return compareCodePoint(left.atlasGroup, right.atlasGroup) || left.density - right.density;
}

function compareVariantMetadata(left: SpriteQaFrameVariantMetadata, right: SpriteQaFrameVariantMetadata): number {
  return compareCodePoint(left.frameId, right.frameId) || left.density - right.density;
}

function compareVariants(left: IndexedVariant, right: IndexedVariant): number {
  return compareCodePoint(left.assetSet.assetSetId, right.assetSet.assetSetId) ||
    compareCodePoint(left.definition.state, right.definition.state) ||
    compareCodePoint(left.definition.direction, right.definition.direction) ||
    left.definition.index - right.definition.index || left.atlas.density - right.atlas.density ||
    compareCodePoint(left.definition.frameId, right.definition.frameId);
}

function compareEvents(left: { readonly eventId: string; readonly offsetMs: number }, right: { readonly eventId: string; readonly offsetMs: number }): number {
  return left.offsetMs - right.offsetMs || compareCodePoint(left.eventId, right.eventId);
}

function unique(values: readonly string[], context: string): void {
  if (new Set(values).size !== values.length) throw new Error(`Duplicate ${context}`);
}

function required<T>(value: T | undefined, context: string): T {
  if (value === undefined) throw new Error(`Missing ${context}`);
  return value;
}

function positiveInteger(value: number, context: string): void {
  if (!Number.isSafeInteger(value) || value <= 0) throw new Error(`${context} must be a positive integer`);
}

function validateRectWithin(rect: SpriteQaRect, size: SpriteQaSize, context: string): void {
  for (const [label, value, minimum] of [
    ["x", rect.x, 0], ["y", rect.y, 0], ["width", rect.width, 1], ["height", rect.height, 1]
  ] as const) {
    if (!Number.isSafeInteger(value) || value < minimum) throw new Error(`${context} has invalid ${label}`);
  }
  if (rect.x + rect.width > size.width || rect.y + rect.height > size.height) {
    throw new Error(`${context} is outside source bounds`);
  }
}

function overlaps(left: SpriteQaRect, right: SpriteQaRect): boolean {
  return left.x < right.x + right.width && left.x + left.width > right.x &&
    left.y < right.y + right.height && left.y + left.height > right.y;
}

function sameSet(left: ReadonlySet<string>, right: ReadonlySet<string>): boolean {
  return left.size === right.size && [...left].every((value) => right.has(value));
}

function sameSize(left: SpriteQaSize, right: SpriteQaSize): boolean {
  return left.width === right.width && left.height === right.height;
}

function sameRect(left: SpriteQaRect, right: SpriteQaRect): boolean {
  return left.x === right.x && left.y === right.y && sameSize(left, right);
}

function doubleSize(one: SpriteQaSize, two: SpriteQaSize): boolean {
  return two.width === one.width * 2 && two.height === one.height * 2;
}

function doubleRect(one: SpriteQaRect, two: SpriteQaRect): boolean {
  return two.x === one.x * 2 && two.y === one.y * 2 && doubleSize(one, two);
}

function doublePoint(one: SpriteQaPoint, two: SpriteQaPoint): boolean {
  return two.x === one.x * 2 && two.y === one.y * 2;
}

function divideRound(numerator: number, denominator: number): number {
  return Math.floor(numerator / denominator + 0.5);
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.max(minimum, Math.min(maximum, value));
}
