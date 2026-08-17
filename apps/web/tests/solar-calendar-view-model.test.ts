import { SOLAR_CALENDAR_V1 } from "@fluxloom/content";
import { describe, expect, it } from "vitest";
import {
  projectSolarCalendar
} from "../src/application/solar-calendar-view-model";

describe("solar calendar view model", () => {
  it.each([
    [0, "calendar-phase.dawn", 1, 1, 300],
    [999, "calendar-phase.dawn", 1, 1, 419],
    [1_000, "calendar-phase.daylight", 1, 1, 420],
    [6_999, "calendar-phase.daylight", 1, 1, 1_139],
    [7_000, "calendar-phase.dusk", 1, 1, 1_140],
    [7_999, "calendar-phase.dusk", 1, 1, 1_259],
    [8_000, "calendar-phase.night", 1, 1, 1_260],
    [11_999, "calendar-phase.night", 1, 1, 299],
    [12_000, "calendar-phase.dawn", 2, 2, 300],
    [12_000 * 120, "calendar-phase.dawn", 121, 1, 300]
  ])("projects boundary tick %i", (tick, phaseId, absoluteDay, dayOfYear, minute) => {
    const view = projectSolarCalendar(1, tick, SOLAR_CALENDAR_V1);
    expect(view.status).toBe("available");
    if (view.status !== "available") return;
    expect(view.phase.phaseId).toBe(phaseId);
    expect(view.absoluteDay).toBe(absoluteDay);
    expect(view.dayOfYear).toBe(dayOfYear);
    expect(view.solarMinuteOfDay).toBe(minute);
    expect(view.ambient.clarityPermille).toBeGreaterThanOrEqual(400);
  });

  it("projects day 120 to year 1 and day 121 to year 2", () => {
    const lastTickYearOne = 12_000 * 120 - 1;
    const firstTickYearTwo = 12_000 * 120;
    const last = projectSolarCalendar(1, lastTickYearOne, SOLAR_CALENDAR_V1);
    const first = projectSolarCalendar(1, firstTickYearTwo, SOLAR_CALENDAR_V1);
    expect(last.status === "available" && [last.year, last.dayOfYear]).toEqual([1, 120]);
    expect(first.status === "available" && [first.year, first.dayOfYear]).toEqual([2, 1]);
  });

  it("supports a large safe integer tick without precision-unsafe multiplication", () => {
    const tick = Number.MAX_SAFE_INTEGER - 11_999;
    const view = projectSolarCalendar(7, tick, SOLAR_CALENDAR_V1);
    expect(view.status).toBe("available");
    if (view.status !== "available") return;
    expect(Number.isSafeInteger(view.absoluteDay)).toBe(true);
    expect(view.tickInDay).toBeGreaterThanOrEqual(0);
    expect(view.tickInDay).toBeLessThan(12_000);
  });

  it("does not move while authoritative tick is unchanged and follows only actual tick deltas", () => {
    const pausedFrames = Array.from({ length: 200 }, () =>
      projectSolarCalendar(1, 700, SOLAR_CALENDAR_V1)
    );
    expect(new Set(pausedFrames.map((view) => JSON.stringify(view)))).toHaveLength(1);
    for (const delta of [20, 40, 80]) {
      const view = projectSolarCalendar(1, 700 + delta, SOLAR_CALENDAR_V1);
      expect(view.status === "available" && view.solarTick).toBe(700 + delta);
    }
  });

  it("fails closed without a canonical definition or tick", () => {
    expect(projectSolarCalendar(1, 0, null)).toEqual({
      status: "unavailable",
      reason: "calendar-definition-unavailable"
    });
    expect(projectSolarCalendar(1, -1, SOLAR_CALENDAR_V1)).toEqual({
      status: "unavailable",
      reason: "invalid-simulation-tick"
    });
  });
});
