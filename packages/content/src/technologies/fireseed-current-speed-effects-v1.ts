import type { TechnologyRateEffectDefinition } from "@fluxloom/sim";

export const FIRESEED_CURRENT_SPEED_EFFECTS_V1_SHA256 =
  "7950db58e25faa6ba789e8e42746d19a8b4fa1e5fce413ba41c2e47d3f362fb9";

export const FIRESEED_CURRENT_SPEED_EFFECTS_CATALOG_VERSION =
  "technology-path.current-executable.seven-era-taxonomy-v3-fireseed-cost-progression-speed-effects-v1";

export interface FireseedCurrentSpeedEffectDefinition
  extends TechnologyRateEffectDefinition {
  readonly sourceCapabilityId: `capability.${string}`;
  readonly derivedCapabilityId: `capability.${string}`;
}

/**
 * Temporary CURRENT bindings. The target 28-node Fireseed catalog will replace
 * these bindings atomically with standalone technology IDs; effects never
 * stack across the replacement boundary.
 */
export const FIRESEED_CURRENT_SPEED_EFFECTS = Object.freeze([
  Object.freeze({
    technologyId: "technology.fireseed.gather.05-resource-marking",
    sourceCapabilityId: "capability.fireseed.gather.05",
    derivedCapabilityId:
      "capability.gathering.extraction-speed.level-01",
    kind: "extraction-speed",
    multiplierPermille: 1_250
  }),
  Object.freeze({
    technologyId:
      "technology.fireseed.build.02-single-line-transport",
    sourceCapabilityId: "capability.fireseed.build.02",
    derivedCapabilityId: "capability.logistics.belt-speed.level-01",
    kind: "belt-speed",
    multiplierPermille: 1_250
  })
] as const satisfies readonly FireseedCurrentSpeedEffectDefinition[]);
