import type {
  SolarCalendarDefinition,
  SolarCalendarPhaseId,
  SolarAmbientTintProfileId
} from "@fluxloom/content";

export type RuntimeSolarCalendarViewModel =
  | {
      readonly status: "unavailable";
      readonly reason: "calendar-definition-unavailable" | "invalid-simulation-tick";
    }
  | {
      readonly status: "available";
      readonly reason: null;
      readonly revision: {
        readonly sessionRevision: number;
        readonly simulationTick: number;
        readonly calendarId: "calendar.solar.v1";
        readonly calendarDefinitionVersion: 1;
      };
      readonly solarTick: number;
      readonly tickInDay: number;
      readonly dayFraction: {
        readonly numerator: number;
        readonly denominator: 12_000;
      };
      readonly dayProgressPermille: number;
      readonly absoluteDay: number;
      readonly year: number;
      readonly dayOfYear: number;
      readonly solarMinuteOfDay: number;
      readonly phase: {
        readonly phaseId: SolarCalendarPhaseId;
        readonly startTick: number;
        readonly durationTicks: number;
        readonly tickInPhase: number;
        readonly progressPermille: number;
      };
      readonly ambient: {
        readonly clarityPermille: number;
        readonly tintProfileId: SolarAmbientTintProfileId;
      };
    };

export function projectSolarCalendar(
  sessionRevision: number,
  simulationTick: number,
  definition: SolarCalendarDefinition | null | undefined
): RuntimeSolarCalendarViewModel {
  if (!definition || !isCanonicalDefinition(definition)) {
    return {
      status: "unavailable",
      reason: "calendar-definition-unavailable"
    };
  }
  if (
    !Number.isSafeInteger(sessionRevision) ||
    sessionRevision < 1 ||
    !Number.isSafeInteger(simulationTick) ||
    simulationTick < 0
  ) {
    return {
      status: "unavailable",
      reason: "invalid-simulation-tick"
    };
  }

  const tickInDay = simulationTick % definition.ticksPerDay;
  const absoluteDay = Math.floor(simulationTick / definition.ticksPerDay) + 1;
  const phase = definition.phases.find(
    (candidate) =>
      tickInDay >= candidate.startTick &&
      tickInDay < candidate.startTick + candidate.durationTicks
  );
  if (!phase) {
    return {
      status: "unavailable",
      reason: "calendar-definition-unavailable"
    };
  }
  const tickInPhase = tickInDay - phase.startTick;
  const clarityDelta =
    phase.endClarityPermille - phase.startClarityPermille;
  const clarityPermille = phase.startClarityPermille + Math.trunc(
    clarityDelta * tickInPhase / phase.durationTicks
  );

  return {
    status: "available",
    reason: null,
    revision: {
      sessionRevision,
      simulationTick,
      calendarId: definition.id,
      calendarDefinitionVersion: definition.definitionVersion
    },
    solarTick: simulationTick,
    tickInDay,
    dayFraction: {
      numerator: tickInDay,
      denominator: definition.ticksPerDay
    },
    dayProgressPermille: Math.floor(
      tickInDay * 1_000 / definition.ticksPerDay
    ),
    absoluteDay,
    year: Math.floor((absoluteDay - 1) / definition.daysPerYear) + 1,
    dayOfYear: ((absoluteDay - 1) % definition.daysPerYear) + 1,
    solarMinuteOfDay: Math.floor(
      tickInDay * 1_440 / definition.ticksPerDay +
        definition.epochMinuteOfDay
    ) % 1_440,
    phase: {
      phaseId: phase.id,
      startTick: phase.startTick,
      durationTicks: phase.durationTicks,
      tickInPhase,
      progressPermille: Math.floor(
        tickInPhase * 1_000 / phase.durationTicks
      )
    },
    ambient: {
      clarityPermille,
      tintProfileId: phase.tintProfileId
    }
  };
}

function isCanonicalDefinition(
  definition: SolarCalendarDefinition
): boolean {
  if (
    definition.id !== "calendar.solar.v1" ||
    definition.definitionVersion !== 1 ||
    definition.ticksPerDay !== 12_000 ||
    definition.daysPerYear !== 120 ||
    definition.epochMinuteOfDay !== 300 ||
    definition.phases.length !== 4
  ) {
    return false;
  }
  let nextStart = 0;
  for (const phase of definition.phases) {
    if (
      phase.startTick !== nextStart ||
      !Number.isSafeInteger(phase.durationTicks) ||
      phase.durationTicks <= 0 ||
      phase.startClarityPermille < 400 ||
      phase.startClarityPermille > 1_000 ||
      phase.endClarityPermille < 400 ||
      phase.endClarityPermille > 1_000
    ) {
      return false;
    }
    nextStart += phase.durationTicks;
  }
  return nextStart === definition.ticksPerDay;
}
