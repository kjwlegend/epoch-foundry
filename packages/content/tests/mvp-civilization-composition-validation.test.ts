import { describe, expect, it } from "vitest";
import {
  createCivilizationLogisticsBridgeComposition,
  type CivilizationLogisticsBridgeComposition,
  type CivilizationLogisticsBridgeDefinitionPort,
  type SimulationCivilizationBridgeOptions,
  type SimulationContent
} from "@fluxloom/sim";
import {
  MVP_CIVILIZATION_LOGISTICS_BRIDGE_COMPOSITION,
  MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION,
  MVP_OBJECTIVE_TECHNOLOGY_MAPPING,
  MVP_SCENARIO,
  MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
  MVP_SIMULATION_CONTENT,
  validateMvpCivilizationComposition
} from "../src";

describe("MVP civilization composition cross-validator", () => {
  it("accepts the single canonical mapping, composition, and options", () => {
    expect(
      validateMvpCivilizationComposition(
        MVP_SIMULATION_CONTENT,
        MVP_SCENARIO,
        MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION,
        MVP_CIVILIZATION_LOGISTICS_BRIDGE_COMPOSITION,
        MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS
      )
    ).toBe(MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS);
    expect(MVP_OBJECTIVE_TECHNOLOGY_MAPPING.mappings).toHaveLength(1);
  });

  it.each([
    ["content undefined", 0, undefined],
    ["scenario undefined", 1, undefined],
    ["definition undefined", 2, undefined],
    ["composition undefined", 3, undefined],
    ["options undefined", 4, undefined],
    ["content null", 0, null],
    ["scenario null", 1, null],
    ["definition null", 2, null],
    ["composition null", 3, null],
    ["options null", 4, null],
    ["content wrong shape", 0, {}],
    ["scenario wrong shape", 1, {}],
    ["definition wrong shape", 2, {}],
    ["composition wrong shape", 3, {}],
    ["options wrong shape", 4, {}]
  ])("rejects %s before dereference", (_label, index, invalidValue) => {
    const args: unknown[] = [
      MVP_SIMULATION_CONTENT,
      MVP_SCENARIO,
      MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION,
      MVP_CIVILIZATION_LOGISTICS_BRIDGE_COMPOSITION,
      MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS
    ];
    args[index] = invalidValue;
    expect(() =>
      validateMvpCivilizationComposition(
        ...(args as Parameters<typeof validateMvpCivilizationComposition>)
      )
    ).toThrow();
  });

  it.each([
    ["swapped physical positions", () =>
      createCivilizationLogisticsBridgeComposition(
        MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION,
        [
          {
            receiverDefinitionId:
              MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION.headquarters.buildingId,
            position: MVP_SCENARIO.outpost.inputPortPosition
          },
          {
            receiverDefinitionId:
              MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION.settlement.definitionId,
            position: MVP_SCENARIO.hub.position
          }
        ]
      )],
    ["outpost anchor used as physical input", () =>
      createCivilizationLogisticsBridgeComposition(
        MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION,
        [
          {
            receiverDefinitionId:
              MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION.headquarters.buildingId,
            position: MVP_SCENARIO.hub.inputPortPosition
          },
          {
            receiverDefinitionId:
              MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION.settlement.definitionId,
            position: MVP_SCENARIO.outpost.anchor
          }
        ]
      )]
  ])("rejects %s", (_label, createComposition) => {
    const composition = createComposition();
    expect(() =>
      validateMvpCivilizationComposition(
        MVP_SIMULATION_CONTENT,
        MVP_SCENARIO,
        MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION,
        composition,
        {
          composition,
          objectiveTechnologyMapping: MVP_OBJECTIVE_TECHNOLOGY_MAPPING
        }
      )
    ).toThrow();
  });

  it.each([
    ["missing receiver", (copy: any) => { copy.receivers.pop(); }],
    ["duplicate receiver", (copy: any) => { copy.receivers[1] = copy.receivers[0]; }],
    ["extra receiver", (copy: any) => { copy.receivers.push(copy.receivers[0]); }],
    ["wrong receiver", (copy: any) => { copy.receivers[0].endpoint.receiverDefinitionId = "building.belt"; }],
    ["endpoint anchor drift", (copy: any) => { copy.receivers[1].endpoint.anchor = { x: 11, y: 8 }; }],
    ["endpoint port drift", (copy: any) => { copy.receivers[1].endpoint.inputPortId = "input.all"; }]
  ])("rejects %s", (_label, mutate) => {
    const composition = frozenClone(
      MVP_CIVILIZATION_LOGISTICS_BRIDGE_COMPOSITION,
      mutate
    );
    expect(() =>
      validateMvpCivilizationComposition(
        MVP_SIMULATION_CONTENT,
        MVP_SCENARIO,
        MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION,
        composition,
        frozenClone(MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS, (copy: any) => {
          copy.composition = composition;
        })
      )
    ).toThrow();
  });

  it.each([
    ["missing mapping", undefined],
    ["wrong objective", { mappings: [{ objectiveId: "objective.alias", technologyId: "technology.fireseed.basic-construction" }] }],
    ["wrong technology", { mappings: [{ objectiveId: "objective.research.wood", technologyId: "technology.alias" }] }],
    ["duplicate mapping", { mappings: [{ objectiveId: "objective.research.wood", technologyId: "technology.fireseed.basic-construction" }, { objectiveId: "objective.research.wood", technologyId: "technology.fireseed.basic-construction" }] }],
    ["extra mapping", { mappings: [{ objectiveId: "objective.research.wood", technologyId: "technology.fireseed.basic-construction" }, { objectiveId: "objective.research.iron", technologyId: "technology.alias" }] }]
  ])("rejects %s", (_label, mapping) => {
    const options = frozenClone(
      MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
      (copy: any) => {
        copy.objectiveTechnologyMapping = mapping;
      }
    ) as SimulationCivilizationBridgeOptions;
    expect(() =>
      validateMvpCivilizationComposition(
        MVP_SIMULATION_CONTENT,
        MVP_SCENARIO,
        MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION,
        MVP_CIVILIZATION_LOGISTICS_BRIDGE_COMPOSITION,
        options
      )
    ).toThrow();
  });

  it.each([
    ["definition content version", (copy: any) => { copy.contentVersion = "materials.alias"; }],
    ["definition ruleset version", (copy: any) => { copy.rulesetVersion = "ruleset.alias"; }],
    ["synchronized world generation version", (copy: any) => { copy.worldGenerationVersion = 5; }],
    ["scenario version", (copy: any) => { copy.scenarioVersion = 2; }],
    ["scenario ID alias", (copy: any) => { copy.scenarioId = "scenario.mvp.fireseed-frontier-alias"; }]
  ])("rejects %s", (_label, mutate) => {
    const definition = cloneValue(MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION) as any;
    const scenario = cloneValue(MVP_SCENARIO) as any;
    mutate(definition);
    if (_label === "synchronized world generation version") {
      scenario.worldGenerationVersion = definition.worldGenerationVersion;
    }
    if (_label === "scenario ID alias") scenario.id = definition.scenarioId;
    expect(() =>
      validateMvpCivilizationComposition(
        MVP_SIMULATION_CONTENT,
        scenario,
        definition,
        MVP_CIVILIZATION_LOGISTICS_BRIDGE_COMPOSITION,
        MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS
      )
    ).toThrow();
  });

  it("rejects duplicate or missing injected Content objective identity", () => {
    const duplicateContent = cloneValue(MVP_SIMULATION_CONTENT) as any;
    duplicateContent.objectives.push(duplicateContent.objectives[0]);
    expect(() =>
      validateMvpCivilizationComposition(
        duplicateContent as SimulationContent,
        MVP_SCENARIO,
        MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION,
        MVP_CIVILIZATION_LOGISTICS_BRIDGE_COMPOSITION,
        MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS
      )
    ).toThrow();

    const missingContent = cloneValue(MVP_SIMULATION_CONTENT) as any;
    missingContent.objectives = missingContent.objectives.filter(
      (objective: { readonly id: string }) =>
        objective.id !== MVP_OBJECTIVE_TECHNOLOGY_MAPPING.mappings[0]?.objectiveId
    );
    expect(() =>
      validateMvpCivilizationComposition(
        missingContent as SimulationContent,
        MVP_SCENARIO,
        MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION,
        MVP_CIVILIZATION_LOGISTICS_BRIDGE_COMPOSITION,
        MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS
      )
    ).toThrow();
  });

  it("keeps factory outputs deeply owned and isolated from caller mutation", () => {
    const definition = cloneValue(
      MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION
    ) as CivilizationLogisticsBridgeDefinitionPort;
    const positions = [
      {
        receiverDefinitionId: definition.headquarters.buildingId,
            position: { ...MVP_SCENARIO.hub.inputPortPosition }
      },
      {
        receiverDefinitionId: definition.settlement.definitionId,
        position: { ...MVP_SCENARIO.outpost.inputPortPosition }
      }
    ];
    const composition = createCivilizationLogisticsBridgeComposition(
      definition,
      positions
    );

    (definition.headquarters.position as { x: number; y: number }).x = 99;
    positions[0]!.position.x = 99;
    expect(composition.receivers[0]?.position).toEqual({ x: 0, y: 0 });
    expect(composition.definition.headquarters.position).toEqual({ x: 0, y: 0 });
    expect(Object.isFrozen(composition)).toBe(true);
    expect(Object.isFrozen(composition.definition.headquarters.position)).toBe(true);
    expect(composition.definition).not.toBe(definition);
    expect(composition.receivers[0]?.position).not.toBe(positions[0]?.position);
  });
});

function cloneValue<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function frozenClone<T>(value: T, mutate: (copy: any) => void): T {
  const copy = cloneValue(value) as any;
  mutate(copy);
  return freezeDeep(copy) as T;
}

function freezeDeep<T>(value: T): T {
  if (!value || typeof value !== "object" || Object.isFrozen(value)) return value;
  Object.freeze(value);
  for (const child of Object.values(value as Record<string, unknown>)) {
    freezeDeep(child);
  }
  return value;
}
