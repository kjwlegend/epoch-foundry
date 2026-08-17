import type {
  LightingPresentationCatalog
} from "../presentation/lighting-presentation-v1";
import type {
  SolarCalendarDefinition
} from "../presentation/solar-calendar-v1";

export function validateSolarLightingPresentation(
  calendar: SolarCalendarDefinition,
  lighting: LightingPresentationCatalog
): void {
  if (
    calendar.id !== "calendar.solar.v1" ||
    calendar.definitionVersion !== 1 ||
    calendar.ticksPerDay !== 12_000 ||
    calendar.daysPerYear !== 120 ||
    calendar.epochMinuteOfDay !== 300
  ) {
    throw new Error("calendar.solar.v1 header is invalid");
  }
  if (calendar.phases.length !== 4) {
    throw new Error("calendar.solar.v1 requires four phases");
  }
  let nextTick = 0;
  const phaseIds = new Set<string>();
  for (const phase of calendar.phases) {
    if (
      phase.startTick !== nextTick ||
      !Number.isSafeInteger(phase.durationTicks) ||
      phase.durationTicks <= 0 ||
      phase.startClarityPermille < 400 ||
      phase.startClarityPermille > 1_000 ||
      phase.endClarityPermille < 400 ||
      phase.endClarityPermille > 1_000 ||
      phaseIds.has(phase.id)
    ) {
      throw new Error(`invalid solar phase ${phase.id}`);
    }
    phaseIds.add(phase.id);
    nextTick += phase.durationTicks;
  }
  if (nextTick !== calendar.ticksPerDay) {
    throw new Error("solar phases must exactly cover one day");
  }

  if (
    lighting.id !== "lighting-presentation.fireseed-v1" ||
    lighting.definitionVersion !== 1 ||
    lighting.profiles.length !== 4 ||
    lighting.bindings.length !== 4
  ) {
    throw new Error("first lighting presentation slice is invalid");
  }
  const profiles = new Map(lighting.profiles.map((profile) => [profile.id, profile]));
  for (const profile of lighting.profiles) {
    if (
      profile.authorityMode !== "presentation-only" ||
      profile.shape !== "radial" ||
      profile.rangeCells <= 0 ||
      profile.clarityPermille < 400 ||
      profile.clarityPermille > 1_000 ||
      profile.activePhaseIds.some((phaseId) => !phaseIds.has(phaseId))
    ) {
      throw new Error(`invalid lighting profile ${profile.id}`);
    }
  }
  const carrierIds = new Set<string>();
  for (const binding of lighting.bindings) {
    if (
      carrierIds.has(`${binding.carrier.kind}:${binding.carrier.definitionId}`) ||
      !profiles.has(binding.profileId) ||
      binding.anchorPolicy !== "resolved-footprint-center" ||
      binding.directionPolicy !== "none" ||
      binding.activationPolicy !== "calendar-phase" ||
      binding.requiredRuntimeCapability !== null
    ) {
      throw new Error(`invalid lighting binding ${binding.id}`);
    }
    carrierIds.add(`${binding.carrier.kind}:${binding.carrier.definitionId}`);
  }
  if (
    !carrierIds.has("headquarters:building.hub") ||
    !carrierIds.has("settlement:settlement.mvp.outpost-01") ||
    !carrierIds.has("building:building.fireseed.torch") ||
    !carrierIds.has("building:building.fireseed.campfire")
  ) {
    throw new Error("lighting requires civilization and placeable bindings");
  }
}
