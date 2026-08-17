import type { VisualSceneId } from "./visual-scenarios";

export type VisionDeficiency =
  | "none"
  | "achromatopsia"
  | "protanopia"
  | "deuteranopia"
  | "tritanopia";

export type ContrastPreference = "no-preference" | "more";

export interface AccessibilityProfile {
  readonly id:
    | "default"
    | "achromatopsia"
    | "protanopia"
    | "deuteranopia"
    | "tritanopia"
    | "contrast-more";
  readonly label: string;
  readonly visionDeficiency: VisionDeficiency;
  readonly prefersContrast: ContrastPreference;
}

export interface AccessibilitySceneVariant {
  readonly id:
    | "extraction-zoom-100"
    | "extractor-states-zoom-100"
    | "extractor-states-zoom-050";
  readonly sceneId: Extract<
    VisualSceneId,
    "extraction" | "extractor-states"
  >;
  readonly zoom: "default" | "min";
  readonly expectedZoom: 1 | 0.5;
}

export interface AccessibilityCapturePlan {
  readonly id: string;
  readonly filename: string;
  readonly profile: AccessibilityProfile;
  readonly sceneVariant: AccessibilitySceneVariant;
}

export const ACCESSIBILITY_CAPTURE_ENVIRONMENT = {
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 2,
  locale: "zh-CN",
  colorScheme: "dark" as const,
  reducedMotion: "reduce" as const,
  machineArt: "candidate-v0" as const,
  extractorArt: "turntable-v2" as const
};

export const ACCESSIBILITY_PROFILES: readonly AccessibilityProfile[] = [
  {
    id: "default",
    label: "Default vision",
    visionDeficiency: "none",
    prefersContrast: "no-preference"
  },
  {
    id: "achromatopsia",
    label: "Achromatopsia",
    visionDeficiency: "achromatopsia",
    prefersContrast: "no-preference"
  },
  {
    id: "protanopia",
    label: "Protanopia",
    visionDeficiency: "protanopia",
    prefersContrast: "no-preference"
  },
  {
    id: "deuteranopia",
    label: "Deuteranopia",
    visionDeficiency: "deuteranopia",
    prefersContrast: "no-preference"
  },
  {
    id: "tritanopia",
    label: "Tritanopia",
    visionDeficiency: "tritanopia",
    prefersContrast: "no-preference"
  },
  {
    id: "contrast-more",
    label: "Prefers contrast: more",
    visionDeficiency: "none",
    prefersContrast: "more"
  }
];

export const ACCESSIBILITY_SCENE_VARIANTS:
  readonly AccessibilitySceneVariant[] = [
    {
      id: "extraction-zoom-100",
      sceneId: "extraction",
      zoom: "default",
      expectedZoom: 1
    },
    {
      id: "extractor-states-zoom-100",
      sceneId: "extractor-states",
      zoom: "default",
      expectedZoom: 1
    },
    {
      id: "extractor-states-zoom-050",
      sceneId: "extractor-states",
      zoom: "min",
      expectedZoom: 0.5
    }
  ];

export function createAccessibilityCapturePlans():
  readonly AccessibilityCapturePlan[] {
  return ACCESSIBILITY_SCENE_VARIANTS.flatMap((sceneVariant) =>
    ACCESSIBILITY_PROFILES.map((profile) => ({
      id: `${sceneVariant.id}--${profile.id}`,
      filename: `${sceneVariant.id}--${profile.id}.png`,
      sceneVariant,
      profile
    }))
  );
}

export function noOpAccessibilityProfiles(
  captures: readonly {
    readonly sceneVariantId: string;
    readonly sha256: string;
    readonly profile: { readonly id: string };
  }[]
): readonly string[] {
  const failures: string[] = [];
  for (const variant of ACCESSIBILITY_SCENE_VARIANTS) {
    const group = captures.filter(
      ({ sceneVariantId }) => sceneVariantId === variant.id
    );
    const defaultHash = group.find(
      ({ profile }) => profile.id === "default"
    )?.sha256;
    if (!defaultHash) {
      failures.push(`${variant.id}:missing-default`);
      continue;
    }
    for (const profile of ACCESSIBILITY_PROFILES) {
      if (profile.id === "default") continue;
      const hash = group.find(
        (capture) => capture.profile.id === profile.id
      )?.sha256;
      if (!hash) {
        failures.push(`${variant.id}:${profile.id}:missing`);
      } else if (hash === defaultHash) {
        failures.push(`${variant.id}:${profile.id}:no-op`);
      }
    }
  }
  return failures;
}
