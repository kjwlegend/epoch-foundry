export type SolarCalendarPhaseId =
  | "calendar-phase.dawn"
  | "calendar-phase.daylight"
  | "calendar-phase.dusk"
  | "calendar-phase.night";

export type SolarAmbientTintProfileId =
  | "solar-tint.dawn-warm"
  | "solar-tint.daylight-neutral"
  | "solar-tint.dusk-amber"
  | "solar-tint.night-cool";

export interface SolarCalendarPhaseDefinition {
  readonly id: SolarCalendarPhaseId;
  readonly startTick: number;
  readonly durationTicks: number;
  readonly startClarityPermille: number;
  readonly endClarityPermille: number;
  readonly tintProfileId: SolarAmbientTintProfileId;
}

export interface SolarCalendarDefinition {
  readonly id: "calendar.solar.v1";
  readonly definitionVersion: 1;
  readonly ticksPerDay: 12_000;
  readonly daysPerYear: 120;
  readonly epochMinuteOfDay: 300;
  readonly phases: readonly SolarCalendarPhaseDefinition[];
}

/**
 * Presentation-only calendar authority. It is deliberately outside
 * SimulationContent so adding the read model cannot change save compatibility.
 */
export const SOLAR_CALENDAR_V1 = deepFreeze({
  id: "calendar.solar.v1",
  definitionVersion: 1,
  ticksPerDay: 12_000,
  daysPerYear: 120,
  epochMinuteOfDay: 300,
  phases: [
    {
      id: "calendar-phase.dawn",
      startTick: 0,
      durationTicks: 1_000,
      startClarityPermille: 450,
      endClarityPermille: 1_000,
      tintProfileId: "solar-tint.dawn-warm"
    },
    {
      id: "calendar-phase.daylight",
      startTick: 1_000,
      durationTicks: 6_000,
      startClarityPermille: 1_000,
      endClarityPermille: 1_000,
      tintProfileId: "solar-tint.daylight-neutral"
    },
    {
      id: "calendar-phase.dusk",
      startTick: 7_000,
      durationTicks: 1_000,
      startClarityPermille: 1_000,
      endClarityPermille: 400,
      tintProfileId: "solar-tint.dusk-amber"
    },
    {
      id: "calendar-phase.night",
      startTick: 8_000,
      durationTicks: 4_000,
      startClarityPermille: 400,
      endClarityPermille: 400,
      tintProfileId: "solar-tint.night-cool"
    }
  ]
} satisfies SolarCalendarDefinition);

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
