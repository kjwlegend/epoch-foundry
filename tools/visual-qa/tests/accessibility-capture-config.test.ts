import { describe, expect, it } from "vitest";
import {
  ACCESSIBILITY_CAPTURE_ENVIRONMENT,
  ACCESSIBILITY_PROFILES,
  ACCESSIBILITY_SCENE_VARIANTS,
  createAccessibilityCapturePlans,
  noOpAccessibilityProfiles
} from "../accessibility-capture-config";

describe("extractor accessibility capture matrix", () => {
  it("builds the accepted 18-capture gate", () => {
    const plans = createAccessibilityCapturePlans();

    expect(plans).toHaveLength(18);
    expect(new Set(plans.map(({ id }) => id)).size).toBe(18);
    expect(new Set(plans.map(({ filename }) => filename)).size).toBe(
      18
    );
    expect(ACCESSIBILITY_PROFILES.map(({ id }) => id)).toEqual([
      "default",
      "achromatopsia",
      "protanopia",
      "deuteranopia",
      "tritanopia",
      "contrast-more"
    ]);
  });

  it("covers extraction at 1x and extractor states at 1x and 0.5x", () => {
    expect(ACCESSIBILITY_SCENE_VARIANTS).toEqual([
      expect.objectContaining({
        sceneId: "extraction",
        expectedZoom: 1
      }),
      expect.objectContaining({
        sceneId: "extractor-states",
        expectedZoom: 1
      }),
      expect.objectContaining({
        sceneId: "extractor-states",
        expectedZoom: 0.5
      })
    ]);
  });

  it("fixes the production capture environment and candidate v2", () => {
    expect(ACCESSIBILITY_CAPTURE_ENVIRONMENT).toEqual({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 2,
      locale: "zh-CN",
      colorScheme: "dark",
      reducedMotion: "reduce",
      machineArt: "candidate-v0",
      extractorArt: "turntable-v2"
    });
  });

  it("rejects profiles that are missing or visually identical to default", () => {
    const captures = createAccessibilityCapturePlans().map(
      ({ sceneVariant, profile }, index) => ({
        sceneVariantId: sceneVariant.id,
        profile: { id: profile.id },
        sha256:
          profile.id === "contrast-more"
            ? `default-${sceneVariant.id}`
            : `${profile.id}-${index}`
      })
    );
    for (const variant of ACCESSIBILITY_SCENE_VARIANTS) {
      const record = captures.find(
        ({ sceneVariantId, profile }) =>
          sceneVariantId === variant.id &&
          profile.id === "default"
      );
      if (record) record.sha256 = `default-${variant.id}`;
    }

    expect(noOpAccessibilityProfiles(captures)).toEqual(
      ACCESSIBILITY_SCENE_VARIANTS.map(
        ({ id }) => `${id}:contrast-more:no-op`
      )
    );
  });
});
