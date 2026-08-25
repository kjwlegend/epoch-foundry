import {
  CONTENT_CATALOG,
  TECHNOLOGY_RESEARCH_CATALOG
} from "@fluxloom/content";
import { TIMED_RESEARCH_SAVE_SCHEMA_VERSION } from "@fluxloom/sim";
import { describe, expect, it } from "vitest";
import {
  MVP_V11_SIMULATION_PROFILE,
  MVP_V12_SIMULATION_PROFILE
} from "../src/application/session/save-exchange";
import { projectCurrentResearchTracker } from
  "../src/application/technology/current-research-tracker-model";

describe("Web timed research Runtime profile", () => {
  it("uses the root-public timed snapshot and V12 production save", () => {
    const simulation = MVP_V12_SIMULATION_PROFILE.createSimulation();
    expect(simulation.executeTechnologyCommand({
      type: "technology.select",
      technologyId: "technology.fireseed.basic-construction"
    })).toMatchObject({ ok: true });
    const snapshot = simulation.technologyResearchSnapshot();
    const basic = snapshot?.nodes.find(
      ({ technologyId }) =>
        technologyId === "technology.fireseed.basic-construction"
    );

    expect(snapshot?.catalogVersion).toBe(TECHNOLOGY_RESEARCH_CATALOG.version);
    expect(snapshot?.activeTechnologyId).toBeTruthy();
    expect(snapshot?.queueTechnologyIds).toEqual([]);
    expect(basic).toMatchObject({
      durationTicks: 1_200,
      elapsedTicks: 0,
      remainingTicks: 1_200,
      progressPermille: 0
    });
    expect(projectCurrentResearchTracker({
      snapshot: snapshot!,
      ticksPerSecond: 20,
      technologies: TECHNOLOGY_RESEARCH_CATALOG.definitions.map((definition) => ({
        technologyId: definition.id,
        name: definition.id,
        branchId: definition.branchId
      })),
      items: CONTENT_CATALOG.items.map((item) => ({
        itemId: item.id,
        name: item.id,
        iconAssetId: item.iconAssetId
      }))
    })).toMatchObject({
      status: "available",
      technologyId: snapshot?.activeTechnologyId
    });

    const serialized = MVP_V12_SIMULATION_PROFILE.serializeSimulation(simulation);
    expect(JSON.parse(serialized)).toMatchObject({
      schemaVersion: TIMED_RESEARCH_SAVE_SCHEMA_VERSION,
      technologyResearchTiming: expect.any(Object)
    });
  });

  it("accepts V11 only through the public V11 to V12 migration", () => {
    const v11 = MVP_V11_SIMULATION_PROFILE.serializeSimulation(
      MVP_V11_SIMULATION_PROFILE.createSimulation()
    );
    const restored = MVP_V12_SIMULATION_PROFILE.simulationFromSerialized(v11);
    const canonical = MVP_V12_SIMULATION_PROFILE.serializeSimulation(restored);

    expect(JSON.parse(canonical).schemaVersion)
      .toBe(TIMED_RESEARCH_SAVE_SCHEMA_VERSION);
    expect(restored.technologyResearchSnapshot()?.nodes)
      .toHaveLength(TECHNOLOGY_RESEARCH_CATALOG.definitions.length);
    expect(restored.protectedImportedSaveRaw()).toBe(v11);
  });
});
