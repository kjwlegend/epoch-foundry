import { describe, expect, it } from "vitest";
import type { ValidatedSpriteSourceSet } from "../sprite-authoring-v1/sprite-authoring-model";
import { encodeSrgbStraightAlphaPng } from "../sprite-authoring-v1/sprite-png-codec";
import {
  assertSecureSpriteSvg,
  decodeSpritePngMaster,
  rasterizeValidatedSpriteSourceSet
} from "../sprite-authoring-v1/sprite-rasterizer";

describe("sprite-authoring-v1 source rasterization", () => {
  it("creates 1x and 2x rasters directly from one validated 4x PNG master", async () => {
    const source = solidRgba(8, 8, [48, 128, 224, 255]);
    const bytes = encodeSrgbStraightAlphaPng(8, 8, source);
    const result = await rasterizeValidatedSpriteSourceSet(sourceSet(bytes));

    expect(result.rasters.map(({ density, width, height }) => [density, width, height])).toEqual([
      [1, 2, 2],
      [2, 4, 4]
    ]);
    expect(result.rasters[0]?.rgba.slice(0, 4)).toEqual(
      new Uint8Array([48, 128, 224, 255])
    );
    expect(result.records).toEqual([
      expect.objectContaining({
        frameId: "asset.item.fixture.idle.fixed.0000",
        renderer: "pngjs-rgba8-srgb",
        sourceWidth: 8,
        sourceHeight: 8
      })
    ]);
  });

  it("cleans hidden RGB and rejects dimensionally false PNG masters", () => {
    const rgba = solidRgba(4, 4, [255, 0, 255, 0]);
    rgba.set([20, 40, 60, 255], 0);
    const bytes = encodeSrgbStraightAlphaPng(4, 4, cleanForEncoding(rgba));
    const decoded = decodeSpritePngMaster(bytes, [4, 4]);
    expect(decoded.image.rgba.slice(0, 4)).toEqual(new Uint8Array([20, 40, 60, 255]));
    expect(() => decodeSpritePngMaster(bytes, [8, 8])).toThrow(/must be 8x8/);
  });

  it("fails closed on PNGs without an explicit sRGB chunk", () => {
    const valid = encodeSrgbStraightAlphaPng(4, 4, solidRgba(4, 4, [1, 2, 3, 255]));
    const withoutSrgb = removeChunk(valid, "sRGB");
    expect(() => decodeSpritePngMaster(withoutSrgb, [4, 4])).toThrow(/explicit sRGB/);
  });

  it("allows local SVG references and rejects active or external SVG content", () => {
    expect(() =>
      assertSecureSpriteSvg(
        '<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8" viewBox="0 0 8 8"><defs><linearGradient id="g"/></defs><rect fill="url(#g)" width="8" height="8"/></svg>'
      )
    ).not.toThrow();
    expect(() =>
      assertSecureSpriteSvg('<svg xmlns="http://www.w3.org/2000/svg"><script/></svg>')
    ).toThrow(/not allowed/);
    expect(() =>
      assertSecureSpriteSvg(
        '<svg xmlns="http://www.w3.org/2000/svg"><image href="https://example.com/a.png"/></svg>'
      )
    ).toThrow(/not allowed/);
  });

  it("rejects CSS, text, embedded media, entities and escaped URL attempts", () => {
    const root = (content: string) =>
      `<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8" viewBox="0 0 8 8">${content}</svg>`;
    expect(() => assertSecureSpriteSvg(root("<style>rect{fill:red}</style>"))).toThrow();
    expect(() => assertSecureSpriteSvg(root('<text font-family="system-ui">A</text>'))).toThrow();
    expect(() => assertSecureSpriteSvg(root('<image href="data:image/png;base64,AA=="/>'))).toThrow();
    expect(() => assertSecureSpriteSvg(root('<rect fill="u\\72l(https://example.com/x)"/>'))).toThrow();
    expect(() => assertSecureSpriteSvg(root('<rect aria-label="&#65;"/>'))).toThrow();
  });
});

function sourceSet(bytes: Buffer): ValidatedSpriteSourceSet {
  return {
    sourceRoot: "/fixture",
    manifestPath: "/fixture/authoring-manifest.json",
    manifestSha256: "1".repeat(64),
    manifest: {
      schemaVersion: 1,
      sourceSetId: "source.sprite.fixture",
      atlasSetId: "atlas.sprite.fixture",
      status: "source-candidate",
      sourceScale: 4,
      licenseRef: "license.fixture",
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
      assetSets: [
        {
          assetSetId: "asset.item.fixture",
          family: "item",
          kind: "world-sprite",
          atlasGroup: "fixture-items",
          logicalSize: [2, 2],
          footprint: [1, 1],
          anchor: [0.5, 0.5],
          pivot: [1, 1],
          trim: false,
          edgeMode: "clamp",
          coverage: [
            {
              state: "idle",
              directions: ["fixed"],
              frameCount: 1,
              playback: "hold",
              reducedMotionFrame: 0
            }
          ]
        }
      ],
      frames: [
        {
          frameId: "asset.item.fixture.idle.fixed.0000",
          assetSetId: "asset.item.fixture",
          state: "idle",
          direction: "fixed",
          index: 0,
          durationMs: 100,
          source: { file: "masters/fixture.png", sha256: "2".repeat(64) },
          events: []
        }
      ]
    },
    frames: [
      {
        definition: {
          frameId: "asset.item.fixture.idle.fixed.0000",
          assetSetId: "asset.item.fixture",
          state: "idle",
          direction: "fixed",
          index: 0,
          durationMs: 100,
          source: { file: "masters/fixture.png", sha256: "2".repeat(64) },
          events: []
        },
        absolutePath: "/fixture/masters/fixture.png",
        bytes
      }
    ]
  };
}

function solidRgba(
  width: number,
  height: number,
  color: readonly [number, number, number, number]
): Uint8Array {
  const rgba = new Uint8Array(width * height * 4);
  for (let offset = 0; offset < rgba.length; offset += 4) rgba.set(color, offset);
  return rgba;
}

function cleanForEncoding(rgba: Uint8Array): Uint8Array {
  const result = new Uint8Array(rgba);
  for (let offset = 0; offset < result.length; offset += 4) {
    if (result[offset + 3] === 0) result.set([0, 0, 0], offset);
  }
  return result;
}

function removeChunk(bytes: Buffer, wantedType: string): Buffer {
  const chunks = [bytes.subarray(0, 8)];
  let offset = 8;
  while (offset < bytes.length) {
    const length = bytes.readUInt32BE(offset);
    const type = bytes.toString("ascii", offset + 4, offset + 8);
    const end = offset + 12 + length;
    if (type !== wantedType) chunks.push(bytes.subarray(offset, end));
    offset = end;
  }
  return Buffer.concat(chunks);
}
