import { describe, expect, it } from "vitest";
import {
  FIRESEED_LIGHTING_PRESENTATION_V1,
  SOLAR_CALENDAR_V1,
  validateSolarLightingPresentation
} from "../src";

describe("solar calendar and lighting presentation content", () => {
  it("publishes one complete calendar and exactly two presentation carriers", () => {
    expect(() =>
      validateSolarLightingPresentation(
        SOLAR_CALENDAR_V1,
        FIRESEED_LIGHTING_PRESENTATION_V1
      )
    ).not.toThrow();
    expect(SOLAR_CALENDAR_V1.phases.map((phase) => [
      phase.id,
      phase.startTick,
      phase.durationTicks
    ])).toEqual([
      ["calendar-phase.dawn", 0, 1_000],
      ["calendar-phase.daylight", 1_000, 6_000],
      ["calendar-phase.dusk", 7_000, 1_000],
      ["calendar-phase.night", 8_000, 4_000]
    ]);
    expect(
      FIRESEED_LIGHTING_PRESENTATION_V1.bindings.map(
        (binding) => binding.carrier.kind
      )
    ).toEqual(["headquarters", "settlement", "building", "building"]);
    expect(Object.isFrozen(SOLAR_CALENDAR_V1)).toBe(true);
    expect(Object.isFrozen(FIRESEED_LIGHTING_PRESENTATION_V1)).toBe(true);
  });

  it("rejects a dark floor or an unmodeled runtime capability", () => {
    expect(() =>
      validateSolarLightingPresentation(
        {
          ...SOLAR_CALENDAR_V1,
          phases: SOLAR_CALENDAR_V1.phases.map((phase) =>
            phase.id === "calendar-phase.night"
              ? { ...phase, startClarityPermille: 399 }
              : phase
          )
        },
        FIRESEED_LIGHTING_PRESENTATION_V1
      )
    ).toThrow("invalid solar phase");
    expect(() =>
      validateSolarLightingPresentation(
        SOLAR_CALENDAR_V1,
        {
          ...FIRESEED_LIGHTING_PRESENTATION_V1,
          bindings: FIRESEED_LIGHTING_PRESENTATION_V1.bindings.map(
            (binding, index) => index === 0
              ? { ...binding, requiredRuntimeCapability: "fuel" as never }
              : binding
          )
        }
      )
    ).toThrow("invalid lighting binding");
  });
});
