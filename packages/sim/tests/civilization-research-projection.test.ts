import { describe, expect, it } from "vitest";
import { createCivilizationLogisticsBridgeComposition } from "../src";
import { CivilizationSimulation } from "../src/systems/civilization-simulation";
import {
  projectCompletedObjectivesToTechnology,
  validateObjectiveTechnologyMappingPort
} from "../src/domain/civilization-research-projection";
import { cloneCivilizationState, type MutableCivilizationState } from "../src/systems/civilization-state";
import {
  BRIDGE_OBJECTIVE_ID,
  BRIDGE_SIMULATION_CONTENT,
  CIVILIZATION_BRIDGE_DEFINITION,
  CONTROLLED_OBJECTIVE_TECHNOLOGY_MAPPING
} from "./fixtures/civilization-bridge-definition";

describe("declared objective to technology projection", () => {
  it("projects only a completed objective through the readonly controlled port", () => {
    const civ = new CivilizationSimulation(CIVILIZATION_BRIDGE_DEFINITION, 42);
    const state = cloneCivilizationState(civ.state()) as MutableCivilizationState;
    const mapping = validateObjectiveTechnologyMappingPort(
      CONTROLLED_OBJECTIVE_TECHNOLOGY_MAPPING,
      BRIDGE_SIMULATION_CONTENT,
      CIVILIZATION_BRIDGE_DEFINITION
    );
    const events = [] as Parameters<typeof projectCompletedObjectivesToTechnology>[3];
    projectCompletedObjectivesToTechnology(
      { completedObjectiveIds: new Set([BRIDGE_OBJECTIVE_ID]) },
      state,
      mapping,
      events
    );
    expect(state.completedTechnologyIds).toEqual([
      CIVILIZATION_BRIDGE_DEFINITION.transition.requiredTechnologyId
    ]);
    expect(events).toEqual([
      {
        type: "technology.completed",
        technologyId: CIVILIZATION_BRIDGE_DEFINITION.transition.requiredTechnologyId
      }
    ]);
  });

  it("closes validation when a mapping references an undeclared objective", () => {
    expect(() => validateObjectiveTechnologyMappingPort(
      { mappings: [{ objectiveId: "objective.missing", technologyId: CIVILIZATION_BRIDGE_DEFINITION.transition.requiredTechnologyId }] },
      BRIDGE_SIMULATION_CONTENT,
      CIVILIZATION_BRIDGE_DEFINITION
    )).toThrow("unknown objective");
  });

  it("fails closed on exact fields, duplicate objectives, duplicate technologies, and unknown technologies", () => {
    const requiredTechnologyId = CIVILIZATION_BRIDGE_DEFINITION.transition.requiredTechnologyId;
    const validEntry = { objectiveId: BRIDGE_OBJECTIVE_ID, technologyId: requiredTechnologyId };
    expect(() => validateObjectiveTechnologyMappingPort(
      { mappings: [{ ...validEntry, extra: true }] } as never,
      BRIDGE_SIMULATION_CONTENT,
      CIVILIZATION_BRIDGE_DEFINITION
    )).toThrow("invalid");
    expect(() => validateObjectiveTechnologyMappingPort(
      { mappings: [{ objectiveId: BRIDGE_OBJECTIVE_ID }] } as never,
      BRIDGE_SIMULATION_CONTENT,
      CIVILIZATION_BRIDGE_DEFINITION
    )).toThrow("invalid");
    expect(() => validateObjectiveTechnologyMappingPort(
      { mappings: [validEntry, validEntry] },
      BRIDGE_SIMULATION_CONTENT,
      CIVILIZATION_BRIDGE_DEFINITION
    )).toThrow("repeats objective");
    expect(() => validateObjectiveTechnologyMappingPort(
      { mappings: [
        validEntry,
        { objectiveId: "objective.chapter-01.raw-delivery", technologyId: requiredTechnologyId }
      ] },
      BRIDGE_SIMULATION_CONTENT,
      CIVILIZATION_BRIDGE_DEFINITION
    )).toThrow("repeats technology");
    expect(() => validateObjectiveTechnologyMappingPort(
      { mappings: [{ objectiveId: BRIDGE_OBJECTIVE_ID, technologyId: "technology.unknown" }] },
      BRIDGE_SIMULATION_CONTENT,
      CIVILIZATION_BRIDGE_DEFINITION
    )).toThrow("undeclared technology");
    expect(() => validateObjectiveTechnologyMappingPort(
      { mappings: [validEntry], extra: true } as never,
      BRIDGE_SIMULATION_CONTENT,
      CIVILIZATION_BRIDGE_DEFINITION
    )).toThrow("requires mappings");
  });

  it("keeps an empty mapping inert and projection monotonic, idempotent, and ASCII-stable", () => {
    const empty = validateObjectiveTechnologyMappingPort(
      { mappings: [] },
      BRIDGE_SIMULATION_CONTENT,
      CIVILIZATION_BRIDGE_DEFINITION
    );
    const civ = new CivilizationSimulation(CIVILIZATION_BRIDGE_DEFINITION, 42);
    const emptyState = cloneCivilizationState(civ.state()) as MutableCivilizationState;
    const emptyEvents = [] as Parameters<typeof projectCompletedObjectivesToTechnology>[3];
    projectCompletedObjectivesToTechnology(
      { completedObjectiveIds: new Set([BRIDGE_OBJECTIVE_ID]) },
      emptyState,
      empty,
      emptyEvents
    );
    expect(emptyState.completedTechnologyIds).toEqual([]);
    expect(emptyEvents).toEqual([]);

    const mapping = validateObjectiveTechnologyMappingPort(
      CONTROLLED_OBJECTIVE_TECHNOLOGY_MAPPING,
      BRIDGE_SIMULATION_CONTENT,
      CIVILIZATION_BRIDGE_DEFINITION
    );
    const state = cloneCivilizationState(civ.state()) as MutableCivilizationState;
    const firstEvents = [] as Parameters<typeof projectCompletedObjectivesToTechnology>[3];
    const first = projectCompletedObjectivesToTechnology(
      { completedObjectiveIds: new Set([BRIDGE_OBJECTIVE_ID]) },
      state,
      mapping,
      firstEvents
    );
    const secondEvents = [] as Parameters<typeof projectCompletedObjectivesToTechnology>[3];
    const second = projectCompletedObjectivesToTechnology(
      { completedObjectiveIds: new Set([BRIDGE_OBJECTIVE_ID]) },
      state,
      mapping,
      secondEvents
    );
    expect(first.projectedTechnologyIds).toEqual([CIVILIZATION_BRIDGE_DEFINITION.transition.requiredTechnologyId]);
    expect(second.projectedTechnologyIds).toEqual([]);
    expect(firstEvents).toHaveLength(1);
    expect(secondEvents).toEqual([]);
    expect(Object.isFrozen(mapping)).toBe(true);
    expect(Object.isFrozen(mapping.mappings)).toBe(true);
    expect(Object.isFrozen(mapping.mappings[0])).toBe(true);
    expect(mapping.mappings.map((entry) => entry.objectiveId)).toEqual([BRIDGE_OBJECTIVE_ID]);
  });

  it("keeps the mapping Base-objective-only and independent from caller mutation", () => {
    const mutable: { mappings: Array<{ objectiveId: string; technologyId: string }> } = {
      mappings: [{
        objectiveId: BRIDGE_OBJECTIVE_ID,
        technologyId: CIVILIZATION_BRIDGE_DEFINITION.transition.requiredTechnologyId
      }]
    };
    const validated = validateObjectiveTechnologyMappingPort(
      mutable as never,
      BRIDGE_SIMULATION_CONTENT,
      CIVILIZATION_BRIDGE_DEFINITION
    );
    mutable.mappings[0]!.objectiveId = "objective.chapter-01.raw-delivery";
    expect(validated.mappings[0]?.objectiveId).toBe(BRIDGE_OBJECTIVE_ID);
    const state = cloneCivilizationState(
      new CivilizationSimulation(CIVILIZATION_BRIDGE_DEFINITION, 42).state()
    ) as MutableCivilizationState;
    const events = [] as Parameters<typeof projectCompletedObjectivesToTechnology>[3];
    projectCompletedObjectivesToTechnology(
      { completedObjectiveIds: new Set(["objective.chapter-01.raw-delivery"]) },
      state,
      validated,
      events
    );
    expect(state.completedTechnologyIds).toEqual([]);
    expect(events).toEqual([]);
    expect(createCivilizationLogisticsBridgeComposition(
      CIVILIZATION_BRIDGE_DEFINITION,
      [
        { receiverDefinitionId: CIVILIZATION_BRIDGE_DEFINITION.headquarters.buildingId, position: { x: 0, y: 0 } },
        { receiverDefinitionId: CIVILIZATION_BRIDGE_DEFINITION.settlement.definitionId, position: { x: 11, y: 8 } }
      ]
    ).receivers[1]?.position).toEqual({ x: 11, y: 8 });
  });
});
