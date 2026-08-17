import { describe, expect, it } from "vitest";
import type {
  SpriteAssetSetDefinition,
  SpriteAuthoringManifest,
  SpriteDensity,
  SpriteFrameDefinition
} from "../sprite-authoring-v1/sprite-authoring-model";
import type { PackedSpriteAtlas, SpriteRaster } from "../sprite-authoring-v1/sprite-atlas-model";
import { packSpriteAtlas } from "../sprite-authoring-v1/sprite-atlas-packer";
import {
  createPackedAtlasQa,
  encodePackedAtlasQa,
  extractPackedAtlasFrame,
  type SpritePackedAtlasQaInput,
  type SpriteQaFrameVariantMetadata,
  type SpriteQaImagePage
} from "../sprite-authoring-v1/sprite-contact-sheet";
import { decodeSrgbStraightAlphaPng } from "../sprite-authoring-v1/sprite-png-codec";

describe("sprite-authoring-v1 packed-atlas QA", () => {
  it("extracts strict packed frames from atlas pixels and fails closed on bounds or IDs", () => {
    const fixture = makeFixture();
    const atlas = required(fixture.input.atlases.find((candidate) =>
      candidate.atlasGroup === "machine-core" && candidate.density === 1
    ));
    const frameId = "building.test.active.east.0000";
    const extracted = extractPackedAtlasFrame(atlas, frameId);
    expect([extracted.width, extracted.height]).toEqual([2, 2]);
    expect([...extracted.rgba]).toEqual([...fixture.loosePixels.get(`${frameId}@1x`)!]);

    fixture.loosePixels.get(`${frameId}@1x`)?.fill(0);
    expect([...extractPackedAtlasFrame(atlas, frameId).rgba]).not.toEqual(
      [...fixture.loosePixels.get(`${frameId}@1x`)!]
    );
    expect(() => extractPackedAtlasFrame(atlas, "missing.frame")).toThrow(/Missing packed atlas frame/);

    const first = required(atlas.frames[0]);
    const duplicate: PackedSpriteAtlas = { ...atlas, frames: [...atlas.frames, first] };
    expect(() => extractPackedAtlasFrame(duplicate, first.frameId)).toThrow(/Duplicate packed frame ID/);

    const outside: PackedSpriteAtlas = {
      ...atlas,
      frames: atlas.frames.map((frame, index) => index === 0 ? {
        ...frame,
        x: atlas.width - 1,
        outerX: atlas.width - 1 - atlas.extrusion
      } : frame)
    };
    expect(() => extractPackedAtlasFrame(outside, first.frameId)).toThrow(/outside atlas bounds/);
  });

  it("creates all five paged QA images plus complete reverse-lookup JSON", () => {
    const fixture = makeFixture();
    const bundle = createPackedAtlasQa(fixture.input);

    expect(bundle.contactSheet.pages.length).toBeGreaterThan(1);
    expect(bundle.stateDirectionMatrix.pages.length).toBeGreaterThan(0);
    expect(bundle.alphaEdgeSheet.pages.length).toBeGreaterThan(0);
    expect(bundle.atlasMap.pages).toHaveLength(4);
    expect(bundle.tileSeamSheet.pages.length).toBeGreaterThan(0);

    const json = bundle.contactSheetJson;
    expect(json.pixelSource).toBe("packed-atlas-only");
    expect(json.previewScales).toEqual([
      { scale: 0.5, sampler: "linear" },
      { scale: 1, sampler: "nearest" },
      { scale: 1.8, sampler: "linear" }
    ]);
    expect(json.backgrounds).toEqual(["checker", "light", "dark"]);
    expect(json.cards).toHaveLength(fixture.input.manifest.frames.length * 2);
    expect(json.cards.every((card) => card.views.length === 9)).toBe(true);

    const card = required(json.cards.find(({ frameId, density }) =>
      frameId === "building.test.active.east.0000" && density === 1
    ));
    expect(card).toMatchObject({
      assetSetId: "building.test",
      state: "active",
      direction: "east",
      frameIndex: 0,
      density: 1,
      atlasGroup: "machine-core",
      sourceSize: { width: 4, height: 4 },
      spriteSourceRect: { x: 1, y: 1, width: 2, height: 2 },
      trim: true,
      pivotWithinTrim: { x: 1, y: 1 }
    });
    expect(card.packedRect.width).toBe(2);

    const machineMapping = required(json.stateDirectionMapping.find(({ assetSetId }) => assetSetId === "building.test"));
    expect(machineMapping.rows.map(({ state, direction, frames }) =>
      [state, direction, frames.map(({ index }) => index)]
    )).toEqual([
      ["active", "east", [0, 1, 2]],
      ["active", "north", [0, 1, 2]]
    ]);
    expect(machineMapping.rows.every(({ frames }) =>
      frames.filter(({ isReducedMotionRepresentative }) => isReducedMotionRepresentative).length === 1
    )).toBe(true);
    expect(json.matrices).toHaveLength(4);
    expect(json.alphaEdges).toHaveLength(fixture.input.manifest.frames.length * 2);
    expect(json.atlasMaps.flatMap(({ frames }) => frames)).toHaveLength(fixture.input.manifest.frames.length * 2);
    expect(json.densityParity.every(({ status }) => status === "exact")).toBe(true);
    expect(json.densityParity.every(({ sourceSizeExactDouble, trimRectExactDouble, pivotExactDouble }) =>
      sourceSizeExactDouble && trimRectExactDouble && pivotExactDouble
    )).toBe(true);

    const encoded = encodePackedAtlasQa(bundle);
    expect(encoded.some(({ path }) => path === "qa/contact-sheet.png")).toBe(true);
    expect(encoded.some(({ path }) => path === "qa/contact-sheet.json")).toBe(true);
    expect(encoded.some(({ path }) => path === "qa/state-direction-matrix.png")).toBe(true);
    expect(encoded.some(({ path }) => path === "qa/alpha-edge-sheet.png")).toBe(true);
    expect(encoded.some(({ path }) => path === "qa/atlas-map.png")).toBe(true);
    expect(encoded.some(({ path }) => path === "qa/tile-seam-sheet.png")).toBe(true);
    for (const file of encoded.filter(({ path }) => path.endsWith(".png"))) {
      const decoded = decodeSrgbStraightAlphaPng(file.content);
      expect(decoded.colorSpace).toBe("sRGB");
      expect(decoded.alphaMode).toBe("straight");
    }
  });

  it("renders a genuine 3x3 wrap from packed tile pixels without clamp or gaps", () => {
    const fixture = makeFixture();
    const bundle = createPackedAtlasQa(fixture.input);
    const seam = required(bundle.contactSheetJson.tileSeams.find(({ frameId, density }) =>
      frameId === "tile.test.idle.fixed.0000" && density === 2
    ));
    const page = required(bundle.tileSeamSheet.pages.find(({ pageId }) => pageId === seam.pageId));
    const atlas = required(fixture.input.atlases.find(({ atlasGroup, density }) =>
      atlasGroup === "terrain" && density === 2
    ));
    const source = extractPackedAtlasFrame(atlas, seam.frameId);
    expect(seam.repeat).toEqual([3, 3]);
    expect(seam.tileSize).toEqual({ width: 4, height: 4 });

    for (let repeatY = 0; repeatY < 3; repeatY += 1) {
      for (let repeatX = 0; repeatX < 3; repeatX += 1) {
        for (let y = 1; y < 3; y += 1) {
          for (let x = 1; x < 3; x += 1) {
            expect(pagePixel(
              page,
              seam.repeatedPixelsRect.x + repeatX * source.width + x,
              seam.repeatedPixelsRect.y + repeatY * source.height + y
            )).toEqual(imagePixel(source.rgba, source.width, x, y));
          }
        }
      }
    }
    expect(pagePixel(page, seam.repeatedPixelsRect.x + 3, seam.repeatedPixelsRect.y + 2)).toEqual(
      imagePixel(source.rgba, source.width, 3, 2)
    );
    expect(pagePixel(page, seam.repeatedPixelsRect.x + 4, seam.repeatedPixelsRect.y + 2)).toEqual(
      imagePixel(source.rgba, source.width, 0, 2)
    );
  });

  it("changes QA pixels when packed-atlas pixels change", () => {
    const fixture = makeFixture();
    const first = createPackedAtlasQa(fixture.input);
    const atlasIndex = fixture.input.atlases.findIndex(({ atlasGroup, density }) =>
      atlasGroup === "machine-core" && density === 1
    );
    const atlas = required(fixture.input.atlases[atlasIndex]);
    const packed = required(atlas.frames.find(({ frameId }) => frameId === "building.test.active.east.0000"));
    const rgba = new Uint8Array(atlas.rgba);
    const offset = (packed.y * atlas.width + packed.x) * 4;
    rgba[offset] = ((rgba[offset] ?? 0) + 73) % 256;
    const changedAtlases = fixture.input.atlases.map((candidate, index) =>
      index === atlasIndex ? { ...candidate, rgba } : candidate
    );
    const second = createPackedAtlasQa({ ...fixture.input, atlases: changedAtlases });
    expect(Buffer.from(first.alphaEdgeSheet.pages[0]!.rgba).equals(
      Buffer.from(second.alphaEdgeSheet.pages[0]!.rgba)
    )).toBe(false);
  });

  it("is byte-identical under manifest, atlas, frame and metadata reordering", () => {
    const fixture = makeFixture();
    const first = encodePackedAtlasQa(createPackedAtlasQa(fixture.input));
    const reordered: SpritePackedAtlasQaInput = {
      ...fixture.input,
      manifest: {
        ...fixture.input.manifest,
        assetSets: [...fixture.input.manifest.assetSets].reverse().map((assetSet) => ({
          ...assetSet,
          coverage: [...assetSet.coverage].reverse().map((coverage) => ({
            ...coverage,
            directions: [...coverage.directions].reverse()
          }))
        })),
        frames: [...fixture.input.manifest.frames].reverse()
      },
      atlases: [...fixture.input.atlases].reverse().map((atlas) => ({
        ...atlas,
        frames: [...atlas.frames].reverse()
      })),
      frameVariants: [...fixture.input.frameVariants].reverse()
    };
    const second = encodePackedAtlasQa(createPackedAtlasQa(reordered));
    expect(first.map(({ path }) => path)).toEqual(second.map(({ path }) => path));
    expect(first.every((file, index) => file.content.equals(second[index]!.content))).toBe(true);
  });

  it("fails closed on missing coverage, metadata, atlases, and duplicate IDs", () => {
    const fixture = makeFixture();
    const frames = fixture.input.manifest.frames;
    const firstFrame = required(frames[0]);
    expect(() => createPackedAtlasQa({
      ...fixture.input,
      manifest: { ...fixture.input.manifest, frames: frames.filter(({ frameId }) => frameId !== firstFrame.frameId) }
    })).toThrow(/Missing state\/direction\/frame cell/);

    expect(() => createPackedAtlasQa({
      ...fixture.input,
      frameVariants: fixture.input.frameVariants.slice(1)
    })).toThrow(/Missing QA frame variant/);

    expect(() => createPackedAtlasQa({
      ...fixture.input,
      atlases: fixture.input.atlases.slice(1)
    })).toThrow(/Missing packed atlas/);

    expect(() => createPackedAtlasQa({
      ...fixture.input,
      manifest: { ...fixture.input.manifest, frames: [...frames, firstFrame] }
    })).toThrow(/Duplicate manifest frame ID/);

    expect(() => createPackedAtlasQa({
      ...fixture.input,
      frameVariants: [...fixture.input.frameVariants, required(fixture.input.frameVariants[0])]
    })).toThrow(/Duplicate QA frame variant/);
  });
});

interface Fixture {
  readonly input: SpritePackedAtlasQaInput;
  readonly loosePixels: Map<string, Uint8Array>;
}

function makeFixture(): Fixture {
  const machine: SpriteAssetSetDefinition = {
    assetSetId: "building.test",
    family: "building",
    kind: "world-sprite",
    atlasGroup: "machine-core",
    logicalSize: [4, 4],
    footprint: [1, 1],
    anchor: [0.5, 0.5],
    pivot: [2, 2],
    trim: true,
    edgeMode: "clamp",
    coverage: [{
      state: "active",
      directions: ["north", "east"],
      frameCount: 3,
      playback: "loop",
      reducedMotionFrame: 1
    }]
  };
  const tile: SpriteAssetSetDefinition = {
    assetSetId: "tile.test",
    family: "tile",
    kind: "tile",
    atlasGroup: "terrain",
    logicalSize: [2, 2],
    footprint: [1, 1],
    anchor: [0.5, 0.5],
    pivot: [1, 1],
    trim: false,
    edgeMode: "wrap",
    coverage: [{
      state: "idle",
      directions: ["fixed"],
      frameCount: 1,
      playback: "hold",
      reducedMotionFrame: 0
    }]
  };
  const frames: SpriteFrameDefinition[] = [];
  for (const direction of ["north", "east"] as const) {
    for (let index = 0; index < 3; index += 1) {
      frames.push(frame(`building.test.active.${direction}.${String(index).padStart(4, "0")}`, "building.test", "active", direction, index));
    }
  }
  frames.push(frame("tile.test.idle.fixed.0000", "tile.test", "idle", "fixed", 0));
  const manifest: SpriteAuthoringManifest = {
    schemaVersion: 1,
    sourceSetId: "source.qa-fixture",
    atlasSetId: "atlas.qa-fixture",
    status: "source-candidate",
    sourceScale: 4,
    licenseRef: "license.qa-fixture",
    provenanceRef: "provenance.md",
    rendering: {
      colorSpace: "sRGB",
      alphaMode: "straight",
      outputDensities: [1, 2],
      maxAtlasEdge: 2048,
      rotation: false,
      paddingLogicalPixels: 4,
      extrusionLogicalPixels: 4,
      mipmaps: false
    },
    assetSets: [machine, tile],
    frames
  };

  const rasters = new Map<string, SpriteRaster[]>();
  const metadata: SpriteQaFrameVariantMetadata[] = [];
  const loosePixels = new Map<string, Uint8Array>();
  for (const definition of frames) {
    const assetSet = definition.assetSetId === machine.assetSetId ? machine : tile;
    for (const density of [1, 2] as const) {
      const raster = assetSet.kind === "tile"
        ? tileRaster(definition.frameId, density)
        : machineRaster(definition.frameId, density, definition.index + (definition.direction === "east" ? 3 : 0));
      const groupRasters = rasters.get(`${assetSet.atlasGroup}@${density}x`) ?? [];
      groupRasters.push(raster);
      rasters.set(`${assetSet.atlasGroup}@${density}x`, groupRasters);
      loosePixels.set(`${definition.frameId}@${density}x`, raster.rgba);
      metadata.push(assetSet.kind === "tile"
        ? {
            frameId: definition.frameId,
            density,
            sourceSize: { width: 2 * density, height: 2 * density },
            spriteSourceRect: { x: 0, y: 0, width: 2 * density, height: 2 * density },
            pivotWithinTrim: { x: density, y: density }
          }
        : {
            frameId: definition.frameId,
            density,
            sourceSize: { width: 4 * density, height: 4 * density },
            spriteSourceRect: { x: density, y: density, width: 2 * density, height: 2 * density },
            pivotWithinTrim: { x: density, y: density }
          });
    }
  }
  const atlases = [...rasters.entries()].map(([key, group]) => {
    const density = key.endsWith("@1x") ? 1 : 2;
    return packSpriteAtlas(group, density as SpriteDensity);
  });
  return {
    input: {
      manifest,
      atlases,
      frameVariants: metadata,
      options: { maxPageWidth: 400, maxPageHeight: 180 }
    },
    loosePixels
  };
}

function frame(
  frameId: string,
  assetSetId: string,
  state: string,
  direction: SpriteFrameDefinition["direction"],
  index: number
): SpriteFrameDefinition {
  return {
    frameId,
    assetSetId,
    state,
    direction,
    index,
    durationMs: 100 + index * 10,
    source: { file: `masters/${frameId}.png`, sha256: "a".repeat(64) },
    events: index === 1 ? [{ eventId: "cycle-pulse", offsetMs: 20 }] : []
  };
}

function machineRaster(frameId: string, density: SpriteDensity, variant: number): SpriteRaster {
  const width = 2 * density;
  const height = 2 * density;
  const rgba = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const offset = (y * width + x) * 4;
      rgba.set([40 + variant * 20, 90 + x * 5, 130 + y * 5, 255], offset);
    }
  }
  return { frameId, atlasGroup: "machine-core", density, width, height, edgeMode: "clamp", rgba };
}

function tileRaster(frameId: string, density: SpriteDensity): SpriteRaster {
  const width = 2 * density;
  const height = 2 * density;
  const rgba = new Uint8Array(width * height * 4);
  const colors = [
    [210, 70, 40, 255], [40, 180, 90, 255],
    [50, 100, 210, 255], [235, 190, 40, 255]
  ] as const;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const logicalX = Math.floor(x / density);
      const logicalY = Math.floor(y / density);
      rgba.set(required(colors[logicalY * 2 + logicalX]), (y * width + x) * 4);
    }
  }
  return { frameId, atlasGroup: "terrain", density, width, height, edgeMode: "wrap", rgba };
}

function pagePixel(page: SpriteQaImagePage, x: number, y: number): readonly number[] {
  return imagePixel(page.rgba, page.width, x, y);
}

function imagePixel(rgba: Uint8Array, width: number, x: number, y: number): readonly number[] {
  const offset = (y * width + x) * 4;
  return [...rgba.subarray(offset, offset + 4)];
}

function required<T>(value: T | undefined): T {
  if (value === undefined) throw new Error("Missing test fixture value");
  return value;
}
