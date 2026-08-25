import { Container, Sprite, Texture } from "pixi.js";
import { describe, expect, it } from "vitest";
import {
  lightingEffectAnimationFrame,
  LocalLightMaskLayer
} from "../src/presentation/renderer/local-light-mask-layer";
import type {
  RuntimeLightingEmitter,
  RuntimeLightingPresentation
} from "../src/application/lighting-presentation-model";
import type {
  V5FireseedLightingEffectsAssetSet,
  V5FireseedLightingProfileAsset
} from "../src/presentation/renderer/v5-fireseed-lighting-effects-manifest";

const visible = { minX: -10, maxX: 10, minY: -6, maxY: 6 };

describe("local light mask layer", () => {
  it("renders max-blended local carriers and clears removed emitters", () => {
    const layer = new LocalLightMaskLayer(null);
    expect(layer.draw(visible, night([hq(), outpost()]), 0, false)).toBe(true);
    expect(layer.localClarity.children).toHaveLength(0);
    expect(layer.ambient.context.instructions).toHaveLength(0);
    expect(layer.diagnostics()).toEqual({
      emitterCount: 0,
      status: "unavailable"
    });

    expect(layer.draw(visible, night([hq()]), 0.1, false)).toBe(true);
    expect(layer.localClarity.children).toHaveLength(0);

    expect(layer.draw(visible, unavailable(), 0.1, false)).toBe(true);
    expect(layer.localClarity.children).toHaveLength(0);
    expect(layer.ambient.context.instructions).toHaveLength(0);
  });

  it("keeps the seven rendering layers in the accepted bottom-to-top order", () => {
    const world = new Container();
    const terrain = new Container({ label: "terrain-surface" });
    const shadows = new Container({ label: "contact-shadow" });
    const identities = new Container({ label: "identities" });
    const emissive = new Container({ label: "emissive-mask" });
    const layer = new LocalLightMaskLayer(null);
    const functional = new Container({ label: "functional" });
    world.addChild(
      terrain,
      layer.groundContainer,
      shadows,
      identities,
      emissive,
      layer.flameContainer,
      functional
    );
    expect(world.children.map((child) => child.label)).toEqual([
      "terrain-surface",
      "solar-ground-lighting",
      "contact-shadow",
      "identities",
      "emissive-mask",
      "solar-flame",
      "functional"
    ]);
  });

  it("uses a six-frame presentation clock and fixes reduced motion to frame 02", () => {
    expect([0, 0.1, 0.2, 0.5, 0.6].map((seconds) =>
      lightingEffectAnimationFrame(seconds, false)
    )).toEqual([0, 1, 2, 5, 0]);
    expect(lightingEffectAnimationFrame(99, true)).toBe(2);
  });

  it("keeps accepted mask strength once, scales exact ranges, and max-blends overlap", () => {
    const layer = new LocalLightMaskLayer(testAssets());
    expect(layer.draw(visible, night([torch(), campfire()]), 4.1, false))
      .toBe(true);

    expect(layer.localClarity.children).toHaveLength(2);
    const [torchGround, campfireGround] = layer.localClarity.children as Container[];
    const [torchEffects, campfireEffects] = layer.flameContainer.children as Container[];
    const torchMask = childSprite(torchGround!, "local-light-mask");
    const campfireMask = childSprite(campfireGround!, "local-light-mask");
    const torchFlame = childSprite(torchEffects!, "flame");
    const campfireFlame = childSprite(campfireEffects!, "flame");

    expect(torchMask.width).toBe(4 * 56 * 2);
    expect(campfireMask.width).toBe(7 * 56 * 2);
    expect([torchMask.alpha, campfireMask.alpha]).toEqual([1, 1]);
    expect([torchMask.blendMode, campfireMask.blendMode])
      .toEqual(["lighten", "lighten"]);
    expect([torchFlame.width, campfireFlame.width]).toEqual([64, 64]);
    expect([torchFlame.anchor.x, torchFlame.anchor.y]).toEqual([0.5, 0.92]);
    expect([torchMask.anchor.x, torchMask.anchor.y]).toEqual([0.5, 0.5]);
    expect(layer.flameContainer.children.every((effect) =>
      effect.children.every((child) => !child.label.includes("local-light-mask"))
    )).toBe(true);
  });

  it("draws neither local mask nor flame during readable daylight", () => {
    const layer = new LocalLightMaskLayer(testAssets());
    expect(layer.draw(visible, daylight([torch(), campfire()]), 1, false))
      .toBe(true);
    expect(layer.localClarity.children).toHaveLength(0);
    expect(layer.flameContainer.children).toHaveLength(0);
    expect(layer.ambient.context.instructions).toHaveLength(0);
  });

  it("keeps reduced motion lighting active while fixing flame frame 02", () => {
    const layer = new LocalLightMaskLayer(testAssets());
    layer.draw(visible, night([torch()]), 99, true);
    const ground = layer.localClarity.children[0] as Container;
    const effects = layer.flameContainer.children[0] as Container;
    expect(childSprite(ground, "local-light-mask").width).toBe(448);
    expect(childSprite(effects, "flame").label).toContain(":flame:2");
  });

  it("reuses ground masks across ticks, camera cells, and flame frames", () => {
    const layer = new LocalLightMaskLayer(testAssets());
    const initial = night([torch()]);
    expect(layer.draw(visible, initial, 4.1, false)).toBe(true);
    const ground = layer.localClarity.children[0];
    const flame = layer.flameContainer.children[0];

    expect(layer.draw(
      visible,
      { ...initial, simulationTick: 8_001 },
      4.11,
      false
    )).toBe(false);
    expect(layer.localClarity.children[0]).toBe(ground);
    expect(layer.flameContainer.children[0]).toBe(flame);

    expect(layer.draw(
      { ...visible, minX: visible.minX + 1, maxX: visible.maxX + 1 },
      { ...initial, simulationTick: 8_002 },
      4.2,
      false
    )).toBe(true);
    expect(layer.localClarity.children[0]).toBe(ground);
    expect(layer.flameContainer.children[0]).not.toBe(flame);
  });
});

function hq() {
  return {
    bindingId: "binding.hq",
    carrierKind: "headquarters" as const,
    carrierId: "headquarters.mvp.core-01",
    profileId: "lighting-profile.civilization-hq-hearth" as const,
    position: { x: 0, y: 0 },
    rangeCells: 5.5,
    clarityPermille: 720,
    colorTemperatureKelvin: 2_100
  };
}

function outpost() {
  return {
    bindingId: "binding.outpost",
    carrierKind: "settlement" as const,
    carrierId: "settlement.mvp.outpost-01",
    profileId: "lighting-profile.civilization-outpost-campfire" as const,
    position: { x: 12, y: 8 },
    rangeCells: 4.5,
    clarityPermille: 680,
    colorTemperatureKelvin: 2_000
  };
}

function night(
  emitters: readonly RuntimeLightingEmitter[]
): RuntimeLightingPresentation {
  return {
    status: "available",
    reason: null,
    simulationTick: 8_000,
    ambientClarityPermille: 400,
    tintProfileId: "solar-tint.night-cool",
    emitters
  };
}

function daylight(
  emitters: readonly RuntimeLightingEmitter[]
): RuntimeLightingPresentation {
  return {
    status: "available",
    reason: null,
    simulationTick: 1_000,
    ambientClarityPermille: 1_000,
    tintProfileId: "solar-tint.daylight-neutral",
    emitters
  };
}

function torch(): RuntimeLightingEmitter {
  return {
    bindingId: "binding.torch",
    carrierKind: "building",
    carrierId: "building.fireseed.torch@2,2",
    profileId: "lighting-profile.fireseed-torch",
    position: { x: 2, y: 2 },
    rangeCells: 4,
    clarityPermille: 550,
    colorTemperatureKelvin: 2_400
  };
}

function campfire(): RuntimeLightingEmitter {
  return {
    bindingId: "binding.campfire",
    carrierKind: "building",
    carrierId: "building.fireseed.campfire@4,2",
    profileId: "lighting-profile.fireseed-campfire",
    position: { x: 4.5, y: 2.5 },
    rangeCells: 7,
    clarityPermille: 780,
    colorTemperatureKelvin: 2_000
  };
}

function testAssets(): V5FireseedLightingEffectsAssetSet {
  return {
    density: 2,
    profiles: new Map([
      ["lighting-profile.fireseed-torch", profile(
        "lighting-profile.fireseed-torch", 4, 0.55, 2_400
      )],
      ["lighting-profile.fireseed-campfire", profile(
        "lighting-profile.fireseed-campfire", 7, 0.78, 2_000
      )]
    ])
  };
}

function profile(
  profileId: V5FireseedLightingProfileAsset["profileId"],
  visualRadiusCells: number,
  strength: number,
  colorTemperatureKelvin: number
): V5FireseedLightingProfileAsset {
  const effectAnchor = profileId === "lighting-profile.fireseed-torch"
    ? [0.5, 0.92] as const
    : [0.5, 0.5] as const;
  return {
    profileId,
    identity: null,
    contactShadow: null,
    emissiveMask: Texture.WHITE,
    localLightMask: Texture.WHITE,
    flameFrames: Array.from({ length: 6 }, () => Texture.WHITE),
    emissiveMaskGeometry: { logicalSize: [64, 64], anchor: effectAnchor },
    localLightMaskGeometry: { logicalSize: [128, 128], anchor: [0.5, 0.5] },
    flameGeometry: { logicalSize: [64, 64], anchor: effectAnchor },
    frameDurationMs: 100,
    reducedMotionFrame: 2,
    visualRadiusCells,
    strength,
    colorTemperatureKelvin
  };
}

function childSprite(container: Container, labelPart: string): Sprite {
  const child = container.children.find((candidate) =>
    candidate.label.includes(labelPart)
  );
  expect(child).toBeInstanceOf(Sprite);
  return child as Sprite;
}

function unavailable(): RuntimeLightingPresentation {
  return {
    status: "unavailable",
    reason: "revision-mismatch",
    simulationTick: 8_000,
    ambientClarityPermille: 1_000,
    tintProfileId: "solar-tint.daylight-neutral",
    emitters: []
  };
}
