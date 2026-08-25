import { describe, expect, it } from "vitest";
import {
  MVP_CIVILIZATION_DEFINITION,
  MVP_CIVILIZATION_LOGISTICS_BRIDGE_COMPOSITION,
  MVP_DECLARED_STABLE_IDS,
  MVP_FRONTIER_ERA_METADATA,
  MVP_FRONTIER_FACTS,
  MVP_OBJECTIVE_TECHNOLOGY_MAPPING,
  MVP_SCENARIO,
  MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
  MVP_SIMULATION_CONTENT,
  MVP_TECHNOLOGY,
  FIRESEED_CURRENT_TECHNOLOGY_IDS,
  SIMULATION_CONTENT,
  validateMvpCivilizationComposition,
  validateMvpContentAndScenario
} from "../src";

describe("MVP civilization Content public API", () => {
  it("exposes the canonical definition without deep imports", () => {
    expect(MVP_CIVILIZATION_DEFINITION.scenarioId).toBe(
      "scenario.mvp.fireseed-frontier-steam-electric-automation-planetary-starseed-100x100"
    );
    expect(MVP_TECHNOLOGY.cost).toEqual([
      { itemId: "item.wood", amount: 180 }
    ]);
    expect(MVP_CIVILIZATION_DEFINITION.headquarters.project).toMatchObject({
      targetId: "supply-target.headquarters.mvp-core-01",
      cost: [
        { itemId: "item.wood", amount: 1_000 },
        { itemId: "item.fireseed.fiber-grass", amount: 1_000 },
        { itemId: "item.fireseed.river-clay", amount: 1_000 },
        { itemId: "item.fireseed.flint", amount: 1_000 },
        { itemId: "item.fireseed.moss-gel", amount: 1_000 },
        { itemId: "item.fireseed.salt-crystal", amount: 1_000 }
      ],
      completionTicks: 60
    });
    expect(MVP_CIVILIZATION_DEFINITION.settlement.project).toMatchObject({
      targetId: "supply-target.settlement.mvp-outpost-01",
      cost: [{ itemId: "item.wood-plank", amount: 6 }],
      completionTicks: 60
    });
    expect(MVP_CIVILIZATION_DEFINITION.settlement.sustainedSupply).toEqual({
      targetId: "supply-target.settlement.mvp-outpost-01",
      itemId: "item.wood-plank",
      targetRatePerMinute: 18,
      measurementWindowTicks: 400,
      qualificationTicks: 200,
      graceTicks: 80
    });
    expect(MVP_CIVILIZATION_DEFINITION.transition.requiredTechnologyIds)
      .toEqual(FIRESEED_CURRENT_TECHNOLOGY_IDS);
    expect(MVP_FRONTIER_FACTS).toEqual(
      FIRESEED_CURRENT_TECHNOLOGY_IDS.map((technologyId) => ({
        kind: "technology.completed",
        technologyId
      }))
    );
    expect(MVP_FRONTIER_ERA_METADATA.requiresPlayerConfirmation).toBe(true);
    expect(MVP_DECLARED_STABLE_IDS).toContain(
      "capability.frontier.outpost-operations"
    );
    expect(MVP_SCENARIO.playableBounds).toEqual({
      minX: -50,
      maxX: 49,
      minY: -50,
      maxY: 49
    });
  });

  it("validates the bounded seed and returns frozen clearance evidence", () => {
    const evidence = validateMvpContentAndScenario(
      MVP_CIVILIZATION_DEFINITION,
      MVP_SCENARIO,
      SIMULATION_CONTENT
    );
    expect(evidence).toMatchObject({
      scenarioId: "scenario.mvp.fireseed-frontier-steam-electric-automation-planetary-starseed-100x100",
      seed: 0,
      cellCount: 10_000,
      hubPosition: { x: 0, y: 0 },
      hubInputPortPosition: { x: 0, y: 0 },
      outpostAnchor: { x: 12, y: 8 },
      outpostInputPortPosition: { x: 11, y: 8 },
      woodSourcePosition: { x: -6, y: 0 }
    });
    expect(Object.isFrozen(evidence)).toBe(true);
    expect(Object.isFrozen(evidence.woodRoute)).toBe(true);
  });

  it("rejects a drifted canonical wood-to-plank recipe", () => {
    const driftedSimulationContent = {
      ...SIMULATION_CONTENT,
      recipes: SIMULATION_CONTENT.recipes.map((recipe) =>
        recipe.id === "recipe.saw-wood-plank"
          ? { ...recipe, outputItemId: "item.wood" as const }
          : recipe
      )
    };
    expect(() =>
      validateMvpContentAndScenario(
        MVP_CIVILIZATION_DEFINITION,
        MVP_SCENARIO,
        driftedSimulationContent
      )
    ).toThrow(
      "recipe.saw-wood-plank must map item.wood to item.wood-plank"
    );
  });

  it("exposes one frozen mapping, factory-owned composition, options, and validator", () => {
    expect(MVP_OBJECTIVE_TECHNOLOGY_MAPPING).toEqual({
      mappings: [{
        objectiveId: "objective.research.wood",
        technologyId: "technology.fireseed.basic-construction"
      }]
    });
    expect(MVP_OBJECTIVE_TECHNOLOGY_MAPPING.mappings).toHaveLength(1);
    expect(MVP_CIVILIZATION_LOGISTICS_BRIDGE_COMPOSITION.receivers).toEqual([
      {
        endpoint: {
          receiverDefinitionId: "building.hub",
          anchor: { x: 0, y: 0 },
          inputPortId: "input.all"
        },
        position: { x: 0, y: 0 }
      },
      {
        endpoint: {
          receiverDefinitionId: "settlement.mvp.outpost-01",
          anchor: { x: 12, y: 8 },
          inputPortId: "input.primary"
        },
        position: { x: 11, y: 8 }
      }
    ]);
    expect(MVP_CIVILIZATION_LOGISTICS_BRIDGE_COMPOSITION.definition).not.toBe(
      MVP_CIVILIZATION_DEFINITION
    );
    expect(
      MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS.composition
    ).toBe(MVP_CIVILIZATION_LOGISTICS_BRIDGE_COMPOSITION);
    expect(
      MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS.objectiveTechnologyMapping
    ).toBe(MVP_OBJECTIVE_TECHNOLOGY_MAPPING);
    expect(
      validateMvpCivilizationComposition(
        MVP_SIMULATION_CONTENT,
        MVP_SCENARIO,
        MVP_CIVILIZATION_LOGISTICS_BRIDGE_COMPOSITION.definition,
        MVP_CIVILIZATION_LOGISTICS_BRIDGE_COMPOSITION,
        MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS
      )
    ).toBe(MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS);

    expect(Object.isFrozen(MVP_OBJECTIVE_TECHNOLOGY_MAPPING)).toBe(true);
    expect(Object.isFrozen(MVP_OBJECTIVE_TECHNOLOGY_MAPPING.mappings)).toBe(true);
    expect(Object.isFrozen(MVP_OBJECTIVE_TECHNOLOGY_MAPPING.mappings[0])).toBe(true);
    expect(Object.isFrozen(MVP_CIVILIZATION_LOGISTICS_BRIDGE_COMPOSITION)).toBe(true);
    expect(Object.isFrozen(MVP_CIVILIZATION_LOGISTICS_BRIDGE_COMPOSITION.definition)).toBe(true);
    expect(Object.isFrozen(MVP_CIVILIZATION_LOGISTICS_BRIDGE_COMPOSITION.receivers)).toBe(true);
    expect(Object.isFrozen(MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS)).toBe(true);
  });

  it("rejects missing, wrong, and ambiguous production-chain inputs", () => {
    const recipe = SIMULATION_CONTENT.recipes.find(
      (candidate) => candidate.id === "recipe.saw-wood-plank"
    );
    const processor = SIMULATION_CONTENT.buildings.find(
      (building) => building.id === "building.processor.material-converter"
    );
    if (!recipe || !processor) {
      throw new Error("MVP test fixture is missing its canonical recipe or processor");
    }

    expect(() =>
      validateMvpContentAndScenario(
        MVP_CIVILIZATION_DEFINITION,
        MVP_SCENARIO,
        {
          ...SIMULATION_CONTENT,
          recipes: SIMULATION_CONTENT.recipes.filter(
            (candidate) => candidate.id !== recipe.id
          )
        }
      )
    ).toThrow("SimulationContent is missing recipe.saw-wood-plank");

    expect(() =>
      validateMvpContentAndScenario(
        MVP_CIVILIZATION_DEFINITION,
        MVP_SCENARIO,
        {
          ...SIMULATION_CONTENT,
          recipes: [...SIMULATION_CONTENT.recipes, recipe]
        }
      )
    ).toThrow("SimulationContent must contain exactly one recipe.saw-wood-plank");

    expect(() =>
      validateMvpContentAndScenario(
        MVP_CIVILIZATION_DEFINITION,
        MVP_SCENARIO,
        {
          ...SIMULATION_CONTENT,
          recipes: SIMULATION_CONTENT.recipes.map((candidate) =>
            candidate.id === recipe.id
              ? { ...candidate, inputItemId: "item.wood-plank" as const }
              : candidate
          )
        }
      )
    ).toThrow("recipe.saw-wood-plank must map item.wood to item.wood-plank");

    expect(() =>
      validateMvpContentAndScenario(
        MVP_CIVILIZATION_DEFINITION,
        MVP_SCENARIO,
        {
          ...SIMULATION_CONTENT,
          recipes: SIMULATION_CONTENT.recipes.map((candidate) =>
            candidate.id === recipe.id
              ? { ...candidate, durationTicks: 39 }
              : candidate
          )
        }
      )
    ).toThrow("recipe.saw-wood-plank must map item.wood to item.wood-plank");

    expect(() =>
      validateMvpContentAndScenario(
        MVP_CIVILIZATION_DEFINITION,
        MVP_SCENARIO,
        {
          ...SIMULATION_CONTENT,
          buildings: SIMULATION_CONTENT.buildings.filter(
            (building) => building.id !== processor.id
          )
        }
      )
    ).toThrow("must contain exactly one building.processor.material-converter");

    expect(() =>
      validateMvpContentAndScenario(
        MVP_CIVILIZATION_DEFINITION,
        MVP_SCENARIO,
        {
          ...SIMULATION_CONTENT,
          buildings: [...SIMULATION_CONTENT.buildings, processor]
        }
      )
    ).toThrow("must contain exactly one building.processor.material-converter");
  });

  it("rejects scenario version and frozen-seed identity drift", () => {
    expect(() =>
      validateMvpContentAndScenario(
        MVP_CIVILIZATION_DEFINITION,
        { ...MVP_SCENARIO, version: 2 },
        SIMULATION_CONTENT
      )
    ).toThrow("scenario version fields do not match");

    expect(() =>
      validateMvpContentAndScenario(
        { ...MVP_CIVILIZATION_DEFINITION, scenarioVersion: 2 },
        MVP_SCENARIO,
        SIMULATION_CONTENT
      )
    ).toThrow("scenario version fields do not match");

    expect(() =>
      validateMvpContentAndScenario(
        MVP_CIVILIZATION_DEFINITION,
        { ...MVP_SCENARIO, seed: 1 },
        SIMULATION_CONTENT
      )
    ).toThrow("scenario.seed must remain the approved frozen seed 0");
  });
});
