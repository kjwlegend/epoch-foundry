import { describe, expect, it } from "vitest";
import {
  CURRENT_RESEARCH_DURATION_TICKS,
  RESEARCH_TIME_SAVE_SEMANTICS_CURRENT_V1_SHA256,
  TECHNOLOGY_RESEARCH_CATALOG
} from "../src";

describe("current timed research Content authority", () => {
  it("publishes all 29 exact CURRENT durations and no executable gap", () => {
    expect(RESEARCH_TIME_SAVE_SEMANTICS_CURRENT_V1_SHA256).toBe(
      "d533f5b147d87e6eba3b1f1f31fa0578ac84e32ae867f4e0a4148df784c7fb6a"
    );
    expect(Object.keys(CURRENT_RESEARCH_DURATION_TICKS)).toHaveLength(29);
    const current = TECHNOLOGY_RESEARCH_CATALOG.definitions.filter(
      ({ authorityTier, eraId }) =>
        authorityTier === "CURRENT-EXECUTABLE" &&
        (eraId === "era.fireseed" || eraId === "era.frontier")
    );
    expect(current).toHaveLength(29);
    for (const definition of current) {
      expect(definition.durationTicks).toBe(
        CURRENT_RESEARCH_DURATION_TICKS[
          definition.id as keyof typeof CURRENT_RESEARCH_DURATION_TICKS
        ]
      );
      expect(Number.isSafeInteger(definition.durationTicks)).toBe(true);
      expect(definition.durationTicks).toBeGreaterThan(0);
    }
    const laterCurrent = TECHNOLOGY_RESEARCH_CATALOG.definitions.filter(
      ({ authorityTier, eraId }) =>
        authorityTier === "CURRENT-EXECUTABLE" &&
        eraId !== "era.fireseed" && eraId !== "era.frontier"
    );
    expect(laterCurrent).toHaveLength(95);
    expect(laterCurrent.every(({ durationTicks }) =>
      Number.isSafeInteger(durationTicks) && (durationTicks ?? 0) > 0
    )).toBe(true);
    expect(TECHNOLOGY_RESEARCH_CATALOG.definitions
      .filter(({ authorityTier }) => authorityTier !== "CURRENT-EXECUTABLE")
      .every(({ durationTicks }) => durationTicks === null)).toBe(true);
  });
});
