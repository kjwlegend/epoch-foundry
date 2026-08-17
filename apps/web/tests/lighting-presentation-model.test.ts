import {
  CONTENT_CATALOG,
  FIRESEED_LIGHTING_PRESENTATION_V1,
  MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
  MVP_SIMULATION_CONTENT,
  SOLAR_CALENDAR_V1
} from "@fluxloom/content";
import { Simulation } from "@fluxloom/sim";
import { describe, expect, it } from "vitest";
import {
  projectLightingPresentation
} from "../src/application/lighting-presentation-model";
import { projectSolarCalendar } from "../src/application/solar-calendar-view-model";

describe("lighting presentation model", () => {
  it("projects only the resolved HQ carrier at night in a fresh civilization", () => {
    const simulation = new Simulation(
      undefined,
      MVP_SIMULATION_CONTENT,
      MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS
    );
    simulation.tickSteps(8_000);
    const civilization = simulation.civilizationSnapshot()!;
    const view = projectLightingPresentation({
      simulationTick: civilization.tick,
      calendar: projectSolarCalendar(1, civilization.tick, SOLAR_CALENDAR_V1),
      civilization,
      buildings: simulation.snapshot().buildings,
      catalog: CONTENT_CATALOG,
      lighting: FIRESEED_LIGHTING_PRESENTATION_V1
    });
    expect(view.status).toBe("available");
    expect(view.emitters).toHaveLength(1);
    expect(view.emitters[0]).toMatchObject({
      carrierKind: "headquarters",
      carrierId: civilization.headquarters.id,
      position: civilization.headquarters.position
    });
  });

  it("clears all local light during daylight and on revision mismatch", () => {
    const simulation = new Simulation(
      undefined,
      MVP_SIMULATION_CONTENT,
      MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS
    );
    simulation.tickSteps(1_000);
    const civilization = simulation.civilizationSnapshot()!;
    const daylight = projectLightingPresentation({
      simulationTick: civilization.tick,
      calendar: projectSolarCalendar(1, civilization.tick, SOLAR_CALENDAR_V1),
      civilization,
      buildings: simulation.snapshot().buildings,
      catalog: CONTENT_CATALOG,
      lighting: FIRESEED_LIGHTING_PRESENTATION_V1
    });
    expect(daylight.status).toBe("available");
    expect(daylight.emitters).toEqual([]);
    const mismatch = projectLightingPresentation({
      simulationTick: civilization.tick + 1,
      calendar: projectSolarCalendar(1, civilization.tick, SOLAR_CALENDAR_V1),
      civilization,
      buildings: simulation.snapshot().buildings,
      catalog: CONTENT_CATALOG,
      lighting: FIRESEED_LIGHTING_PRESENTATION_V1
    });
    expect(mismatch).toMatchObject({
      status: "unavailable",
      reason: "revision-mismatch",
      ambientClarityPermille: 1_000,
      emitters: []
    });
  });

  it("adds and removes the public established outpost without retaining stale light", () => {
    const simulation = new Simulation(
      undefined,
      MVP_SIMULATION_CONTENT,
      MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS
    );
    simulation.tickSteps(8_000);
    const civilization = simulation.civilizationSnapshot()!;
    const established = {
      ...civilization,
      settlement: {
        ...civilization.settlement,
        established: true,
        stageId: "settlement-stage.outpost" as const
      }
    };
    const calendar = projectSolarCalendar(1, 8_000, SOLAR_CALENDAR_V1);
    const lit = projectLightingPresentation({
      simulationTick: 8_000,
      calendar,
      civilization: established,
      buildings: simulation.snapshot().buildings,
      catalog: CONTENT_CATALOG,
      lighting: FIRESEED_LIGHTING_PRESENTATION_V1
    });
    expect(lit.status).toBe("available");
    expect(lit.emitters.map(({ carrierKind }) => carrierKind)).toEqual([
      "headquarters",
      "settlement"
    ]);
    const removed = projectLightingPresentation({
      simulationTick: 8_000,
      calendar,
      civilization,
      buildings: simulation.snapshot().buildings,
      catalog: CONTENT_CATALOG,
      lighting: FIRESEED_LIGHTING_PRESENTATION_V1
    });
    expect(removed.emitters.map(({ carrierKind }) => carrierKind)).toEqual([
      "headquarters"
    ]);
  });

  it("projects placed torch and campfire carriers from the same building snapshot", () => {
    const simulation = new Simulation(
      undefined,
      MVP_SIMULATION_CONTENT,
      MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS
    );
    simulation.tickSteps(8_000);
    const civilization = simulation.civilizationSnapshot()!;
    const calendar = projectSolarCalendar(1, 8_000, SOLAR_CALENDAR_V1);
    const buildings = [
      {
        buildingId: "building.fireseed.torch",
        kind: "passive",
        position: { x: 4, y: 5 },
        direction: 0
      },
      {
        buildingId: "building.fireseed.campfire",
        kind: "passive",
        position: { x: 8, y: 9 },
        direction: 0
      }
    ] as unknown as ReturnType<Simulation["snapshot"]>["buildings"];
    const lit = projectLightingPresentation({
      simulationTick: 8_000,
      calendar,
      civilization,
      buildings,
      catalog: CONTENT_CATALOG,
      lighting: FIRESEED_LIGHTING_PRESENTATION_V1
    });
    expect(lit.status).toBe("available");
    expect(lit.emitters.filter(({ carrierKind }) => carrierKind === "building"))
      .toMatchObject([
        { carrierId: "building.fireseed.torch@4,5", profileId: "lighting-profile.fireseed-torch" },
        { carrierId: "building.fireseed.campfire@8,9", profileId: "lighting-profile.fireseed-campfire" }
      ]);
    const removed = projectLightingPresentation({
      simulationTick: 8_000,
      calendar,
      civilization,
      buildings: [],
      catalog: CONTENT_CATALOG,
      lighting: FIRESEED_LIGHTING_PRESENTATION_V1
    });
    expect(removed.emitters.some(({ carrierKind }) => carrierKind === "building")).toBe(false);
  });

  it("fails readable-daylight when the presentation catalog is absent", () => {
    const calendar = projectSolarCalendar(1, 8_000, SOLAR_CALENDAR_V1);
    const view = projectLightingPresentation({
      simulationTick: 8_000,
      calendar,
      civilization: null,
      buildings: [],
      catalog: CONTENT_CATALOG,
      lighting: null
    });
    expect(view).toMatchObject({
      status: "unavailable",
      ambientClarityPermille: 1_000,
      tintProfileId: "solar-tint.daylight-neutral",
      emitters: []
    });
  });
});
