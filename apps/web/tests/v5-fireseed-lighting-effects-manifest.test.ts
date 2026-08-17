import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { Assets, Texture, TextureSource } from "pixi.js";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  loadV5FireseedLightingEffects,
  V5_FIRESEED_LIGHTING_EFFECTS_FRAME_DATA_SHA256,
  V5_FIRESEED_LIGHTING_EFFECTS_MANIFEST_SHA256
} from "../src/presentation/renderer/v5-fireseed-lighting-effects-manifest";

describe("V5 Fireseed lighting effects manifest", () => {
  afterEach(() => vi.restoreAllMocks());

  it("pins the frozen manifest and frame-data bytes", () => {
    expect(hash("assets/manifests/v5-fireseed-lighting-effects-v1.json"))
      .toBe(V5_FIRESEED_LIGHTING_EFFECTS_MANIFEST_SHA256);
    expect(hash(
      "assets/generated/atlases/atlas.sprite.v5-fireseed-lighting-effects-v1/frame-data.json"
    )).toBe(V5_FIRESEED_LIGHTING_EFFECTS_FRAME_DATA_SHA256);
  });

  it.each([1, 2] as const)("loads all four profiles at %sx", async (density) => {
    const width = density === 1 ? 1_600 : 3_200;
    const height = density === 1 ? 80 : 160;
    const standaloneSizes = density === 1
      ? [[144, 72], [272, 136], [864, 72]] as const
      : [[288, 144], [544, 272], [1_728, 144]] as const;
    let atlasLoad = 0;
    vi.spyOn(Assets, "load").mockImplementation(async () => {
      const dimensions = atlasLoad === 0
        ? [width, height] as const
        : standaloneSizes[atlasLoad - 1]!;
      atlasLoad += 1;
      return new Texture({
        source: new TextureSource({ width: dimensions[0], height: dimensions[1] })
      }) as never;
    });
    const fetchImpl = vi.fn(async (input: string | URL | Request) => {
      const path = URL_TO_PATH.get(String(input));
      return path
        ? new Response(copy(readFileSync(path)))
        : new Response(null, { status: 404 });
    });
    const assets = await loadV5FireseedLightingEffects({
      density,
      fetchImpl: fetchImpl as unknown as typeof fetch
    });
    expect([...assets.profiles.keys()]).toEqual([
      "lighting-profile.civilization-hq-hearth",
      "lighting-profile.civilization-outpost-campfire",
      "lighting-profile.fireseed-torch",
      "lighting-profile.fireseed-campfire"
    ]);
    expect([...assets.profiles.values()].map((profile) => ({
      flames: profile.flameFrames.length,
      emissive: profile.emissiveMaskGeometry,
      localMask: profile.localLightMaskGeometry,
      flame: profile.flameGeometry,
      reduced: profile.reducedMotionFrame,
      radius: profile.visualRadiusCells,
      strength: profile.strength,
      kelvin: profile.colorTemperatureKelvin
    }))).toEqual([
      geometryExpectation(72, [0.5, 0.5], 5.5, 0.72, 2_100),
      geometryExpectation(64, [0.5, 0.5], 4.5, 0.68, 2_000),
      geometryExpectation(64, [0.5, 0.92], 4, 0.55, 2_400, 128),
      geometryExpectation(64, [0.5, 0.5], 7, 0.78, 2_000, 128)
    ]);
    expect(fetchImpl).toHaveBeenCalledTimes(8);
  });

  it("fails before following references when manifest bytes drift", async () => {
    const bytes = readFileSync("assets/manifests/v5-fireseed-lighting-effects-v1.json");
    const drifted = new Uint8Array(bytes.byteLength + 1);
    drifted.set(bytes);
    drifted[drifted.length - 1] = 0x20;
    const fetchImpl = vi.fn(async () => new Response(drifted));
    await expect(loadV5FireseedLightingEffects({
      density: 1,
      fetchImpl: fetchImpl as unknown as typeof fetch
    })).rejects.toThrow("manifest hash mismatch");
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });
});

function geometryExpectation(
  effectSize: number,
  effectAnchor: readonly [number, number],
  radius: number,
  strength: number,
  kelvin: number,
  maskSize = effectSize
) {
  return {
    flames: 6,
    emissive: { logicalSize: [effectSize, effectSize], anchor: effectAnchor },
    localMask: { logicalSize: [maskSize, maskSize], anchor: [0.5, 0.5] },
    flame: { logicalSize: [effectSize, effectSize], anchor: effectAnchor },
    reduced: 2,
    radius,
    strength,
    kelvin
  };
}

const ROOT = "assets/generated/atlases/atlas.sprite.v5-fireseed-lighting-effects-v1";
const URL_TO_PATH = new Map<string, string>([
  ["/assets/manifests/v5-fireseed-lighting-effects-v1.json",
    "assets/manifests/v5-fireseed-lighting-effects-v1.json"],
  [`/${ROOT}/frame-data.json`, `${ROOT}/frame-data.json`],
  [`/${ROOT}/body@1x.png`, `${ROOT}/body@1x.png`],
  [`/${ROOT}/body@2x.png`, `${ROOT}/body@2x.png`],
  ["/assets/manifests/v5-fireseed-standalone-lighting-buildings-v1.json",
    "assets/manifests/v5-fireseed-standalone-lighting-buildings-v1.json"],
  ["/assets/generated/atlases/atlas.sprite.v5-fireseed-standalone-lighting-buildings-v1/frame-data.json",
    "assets/generated/atlases/atlas.sprite.v5-fireseed-standalone-lighting-buildings-v1/frame-data.json"],
  ...["emissive-mask", "local-light-mask", "flame"].flatMap((role) => ([1, 2] as const).map((density) => [
    `/assets/generated/atlases/atlas.sprite.v5-fireseed-standalone-lighting-buildings-v1/${role}/body@${density}x.png`,
    `assets/generated/atlases/atlas.sprite.v5-fireseed-standalone-lighting-buildings-v1/${role}/body@${density}x.png`
  ] as const))
]);

function hash(path: string): string {
  return createHash("sha256").update(readFileSync(path)).digest("hex");
}

function copy(bytes: Uint8Array): ArrayBuffer {
  const result = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(result).set(bytes);
  return result;
}
