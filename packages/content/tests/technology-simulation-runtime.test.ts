import { describe, expect, it } from "vitest";
import { Simulation } from "@fluxloom/sim";
import {
  MVP_SCENARIO,
  MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
  MVP_SIMULATION_CONTENT,
  MVP_SIMULATION_TECHNOLOGY_OPTIONS,
  TECHNOLOGY_RESEARCH_CATALOG
} from "../src";

describe("published technology catalog to Simulation runtime", () => {
  it("injects all 189 retained nodes while keeping non-current tiers fail-closed", () => {
    const simulation = new Simulation(
      MVP_SCENARIO.seed,
      MVP_SIMULATION_CONTENT,
      MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
      MVP_SIMULATION_TECHNOLOGY_OPTIONS
    );
    const snapshot = simulation.technologyResearchSnapshot();
    expect(snapshot?.nodes).toHaveLength(189);
    expect(snapshot?.activeTechnologyId).toBe(
      "technology.fireseed.basic-construction"
    );

    const roadmap = TECHNOLOGY_RESEARCH_CATALOG.definitions.find(
      ({ authorityTier }) => authorityTier === "ROADMAP-VISIBLE"
    );
    if (!roadmap) throw new Error("Published catalog lacks a roadmap node");
    expect(simulation.executeTechnologyCommand({
      type: "technology.select",
      technologyId: roadmap.id
    })).toMatchObject({
      ok: false,
      reason: "technology-not-executable"
    });

    const rawV9 = simulation.serializeSaveGameV9();
    expect(JSON.parse(rawV9!).schemaVersion).toBe(9);
    expect(Simulation.fromSaveGameV9(
      rawV9!,
      MVP_SIMULATION_CONTENT,
      MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
      MVP_SIMULATION_TECHNOLOGY_OPTIONS
    ).technologyResearchSnapshot()).toEqual(snapshot);
  });
});
