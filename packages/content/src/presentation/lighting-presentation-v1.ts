import {
  CURRENT_PLAYER_CIVILIZATION_DEFINITION as MVP_CIVILIZATION_DEFINITION
} from "../runtime/current-player-content";
import type { SolarCalendarPhaseId } from "./solar-calendar-v1";

export type LightingProfileId =
  | "lighting-profile.civilization-hq-hearth"
  | "lighting-profile.civilization-outpost-campfire"
  | "lighting-profile.fireseed-torch"
  | "lighting-profile.fireseed-campfire";

export interface LightingProfileDefinition {
  readonly id: LightingProfileId;
  readonly shape: "radial";
  readonly rangeCells: number;
  readonly clarityPermille: number;
  readonly colorTemperatureKelvin: number;
  readonly coneAngleMilliDegrees: null;
  readonly falloffId: "lighting-falloff.fireseed-soft-v1";
  readonly activePhaseIds: readonly SolarCalendarPhaseId[];
  readonly visualNoiseProfileId: "lighting-noise.none";
  readonly authorityMode: "presentation-only";
}

export type LightingCarrierDefinition =
  | {
      readonly kind: "headquarters";
      readonly definitionId: string;
    }
  | {
      readonly kind: "settlement";
      readonly definitionId: string;
      readonly requiredStageId: string;
    }
  | {
      readonly kind: "building";
      readonly definitionId:
        | "building.fireseed.torch"
        | "building.fireseed.campfire";
    };

export interface LightingEmitterBindingDefinition {
  readonly id: string;
  readonly carrier: LightingCarrierDefinition;
  readonly profileId: LightingProfileId;
  readonly anchorPolicy: "resolved-footprint-center";
  readonly directionPolicy: "none";
  readonly activationPolicy: "calendar-phase";
  readonly requiredRuntimeCapability: null;
}

export interface LightingPresentationCatalog {
  readonly id: "lighting-presentation.fireseed-v1";
  readonly definitionVersion: 1;
  readonly profiles: readonly LightingProfileDefinition[];
  readonly bindings: readonly LightingEmitterBindingDefinition[];
}

const ACTIVE_FIRELIGHT_PHASES = Object.freeze([
  "calendar-phase.dusk",
  "calendar-phase.night"
] as const);

/**
 * All bindings remain presentation-only; placeable carriers publish identity
 * and profile but no fuel, power, switch, or authoritative tick behavior.
 */
export const FIRESEED_LIGHTING_PRESENTATION_V1 = deepFreeze({
  id: "lighting-presentation.fireseed-v1",
  definitionVersion: 1,
  profiles: [
    {
      id: "lighting-profile.civilization-hq-hearth",
      shape: "radial",
      rangeCells: 5.5,
      clarityPermille: 720,
      colorTemperatureKelvin: 2_100,
      coneAngleMilliDegrees: null,
      falloffId: "lighting-falloff.fireseed-soft-v1",
      activePhaseIds: ACTIVE_FIRELIGHT_PHASES,
      visualNoiseProfileId: "lighting-noise.none",
      authorityMode: "presentation-only"
    },
    {
      id: "lighting-profile.civilization-outpost-campfire",
      shape: "radial",
      rangeCells: 4.5,
      clarityPermille: 680,
      colorTemperatureKelvin: 2_000,
      coneAngleMilliDegrees: null,
      falloffId: "lighting-falloff.fireseed-soft-v1",
      activePhaseIds: ACTIVE_FIRELIGHT_PHASES,
      visualNoiseProfileId: "lighting-noise.none",
      authorityMode: "presentation-only"
    },
    {
      id: "lighting-profile.fireseed-torch",
      shape: "radial",
      rangeCells: 4,
      clarityPermille: 550,
      colorTemperatureKelvin: 2_400,
      coneAngleMilliDegrees: null,
      falloffId: "lighting-falloff.fireseed-soft-v1",
      activePhaseIds: ACTIVE_FIRELIGHT_PHASES,
      visualNoiseProfileId: "lighting-noise.none",
      authorityMode: "presentation-only"
    },
    {
      id: "lighting-profile.fireseed-campfire",
      shape: "radial",
      rangeCells: 7,
      clarityPermille: 780,
      colorTemperatureKelvin: 2_000,
      coneAngleMilliDegrees: null,
      falloffId: "lighting-falloff.fireseed-soft-v1",
      activePhaseIds: ACTIVE_FIRELIGHT_PHASES,
      visualNoiseProfileId: "lighting-noise.none",
      authorityMode: "presentation-only"
    }
  ],
  bindings: [
    {
      id: "lighting-emitter-binding.civilization-hq-hearth",
      carrier: {
        kind: "headquarters",
        definitionId: MVP_CIVILIZATION_DEFINITION.headquarters.buildingId
      },
      profileId: "lighting-profile.civilization-hq-hearth",
      anchorPolicy: "resolved-footprint-center",
      directionPolicy: "none",
      activationPolicy: "calendar-phase",
      requiredRuntimeCapability: null
    },
    {
      id: "lighting-emitter-binding.civilization-outpost-campfire",
      carrier: {
        kind: "settlement",
        definitionId: MVP_CIVILIZATION_DEFINITION.settlement.definitionId,
        requiredStageId: MVP_CIVILIZATION_DEFINITION.settlement.outpostStageId
      },
      profileId: "lighting-profile.civilization-outpost-campfire",
      anchorPolicy: "resolved-footprint-center",
      directionPolicy: "none",
      activationPolicy: "calendar-phase",
      requiredRuntimeCapability: null
    },
    {
      id: "lighting-emitter-binding.fireseed-torch",
      carrier: {
        kind: "building",
        definitionId: "building.fireseed.torch"
      },
      profileId: "lighting-profile.fireseed-torch",
      anchorPolicy: "resolved-footprint-center",
      directionPolicy: "none",
      activationPolicy: "calendar-phase",
      requiredRuntimeCapability: null
    },
    {
      id: "lighting-emitter-binding.fireseed-campfire",
      carrier: {
        kind: "building",
        definitionId: "building.fireseed.campfire"
      },
      profileId: "lighting-profile.fireseed-campfire",
      anchorPolicy: "resolved-footprint-center",
      directionPolicy: "none",
      activationPolicy: "calendar-phase",
      requiredRuntimeCapability: null
    }
  ]
} satisfies LightingPresentationCatalog);

function deepFreeze<T>(value: T): T {
  if (!value || typeof value !== "object" || Object.isFrozen(value)) {
    return value;
  }
  Object.freeze(value);
  for (const child of Object.values(value as Record<string, unknown>)) {
    deepFreeze(child);
  }
  return value;
}
