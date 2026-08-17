import type {
  TechnologyId,
  TechnologyRateEffectDefinition,
  TechnologyRateModifiers,
  TechnologyResearchCatalog
} from "./technology-model";

export const BASE_TECHNOLOGY_RATE_MULTIPLIER_PERMILLE = 1_000;

export function validateTechnologyRateEffects(
  catalog: TechnologyResearchCatalog,
  effects: readonly TechnologyRateEffectDefinition[]
): void {
  const definitions = new Map(
    catalog.definitions.map((definition) => [definition.id, definition])
  );
  const keys = new Set<string>();
  for (const effect of effects) {
    const definition = definitions.get(effect.technologyId);
    if (
      !definition ||
      definition.authorityTier !== "CURRENT-EXECUTABLE" ||
      !definition.runtimePublicationAllowed
    ) {
      throw new Error(
        `Technology rate effect ${effect.technologyId}/${effect.kind} requires a CURRENT executable technology`
      );
    }
    if (
      !Number.isSafeInteger(effect.multiplierPermille) ||
      effect.multiplierPermille <= BASE_TECHNOLOGY_RATE_MULTIPLIER_PERMILLE
    ) {
      throw new Error(
        `Technology rate effect ${effect.technologyId}/${effect.kind} requires an upgrade multiplier above 1000 permille`
      );
    }
    const key = `${effect.technologyId}:${effect.kind}`;
    if (keys.has(key)) {
      throw new Error(`Duplicate technology rate effect ${key}`);
    }
    keys.add(key);
  }
}

export function resolveTechnologyRateModifiers(
  completedTechnologyIds: readonly TechnologyId[],
  effects: readonly TechnologyRateEffectDefinition[]
): TechnologyRateModifiers {
  const completed = new Set(completedTechnologyIds);
  let extractionSpeedMultiplierPermille =
    BASE_TECHNOLOGY_RATE_MULTIPLIER_PERMILLE;
  let beltSpeedMultiplierPermille =
    BASE_TECHNOLOGY_RATE_MULTIPLIER_PERMILLE;
  for (const effect of effects) {
    if (!completed.has(effect.technologyId)) continue;
    if (effect.kind === "extraction-speed") {
      extractionSpeedMultiplierPermille = Math.max(
        extractionSpeedMultiplierPermille,
        effect.multiplierPermille
      );
    } else {
      beltSpeedMultiplierPermille = Math.max(
        beltSpeedMultiplierPermille,
        effect.multiplierPermille
      );
    }
  }
  return Object.freeze({
    extractionSpeedMultiplierPermille,
    beltSpeedMultiplierPermille
  });
}

export function effectiveExtractionIntervalTicks(
  baseIntervalTicks: number,
  multiplierPermille: number
): number {
  validateRateInputs(baseIntervalTicks, multiplierPermille);
  return Math.max(
    1,
    Math.ceil(
      (baseIntervalTicks * BASE_TECHNOLOGY_RATE_MULTIPLIER_PERMILLE) /
        multiplierPermille
    )
  );
}

export function effectiveBeltProgressPerTick(
  baseProgressPerTick: number,
  multiplierPermille: number
): number {
  validateRateInputs(baseProgressPerTick, multiplierPermille);
  if (multiplierPermille === BASE_TECHNOLOGY_RATE_MULTIPLIER_PERMILLE) {
    return baseProgressPerTick;
  }
  return Math.max(
    baseProgressPerTick + 1,
    Math.ceil(
      (baseProgressPerTick * multiplierPermille) /
        BASE_TECHNOLOGY_RATE_MULTIPLIER_PERMILLE
    )
  );
}

function validateRateInputs(
  baseValue: number,
  multiplierPermille: number
): void {
  if (!Number.isSafeInteger(baseValue) || baseValue < 1) {
    throw new Error("Technology rate base value must be a positive safe integer");
  }
  if (
    !Number.isSafeInteger(multiplierPermille) ||
    multiplierPermille < BASE_TECHNOLOGY_RATE_MULTIPLIER_PERMILLE
  ) {
    throw new Error(
      "Technology rate multiplier must be a safe integer of at least 1000 permille"
    );
  }
}
