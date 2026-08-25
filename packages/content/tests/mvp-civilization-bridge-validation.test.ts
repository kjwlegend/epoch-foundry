import { describe, expect, it } from "vitest";
import {
  validateCivilizationLogisticsBridgeDefinition,
  type CivilizationLogisticsBridgeDefinitionPort,
  type CivilizationReceiverBindingDefinition,
  type SimulationContent
} from "@fluxloom/sim";
import {
  MVP_CIVILIZATION_DEFINITION,
  MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION,
  MVP_SCENARIO,
  MVP_SIMULATION_CONTENT,
  SIMULATION_CONTENT,
  validateMvpCivilizationLogisticsBridge
} from "../src";
type SimulationContentMutation = (hub: SimulationContent["buildings"][number], content: SimulationContent) => SimulationContent;
const INJECTED_SIMULATION_CONTENT_CASES: readonly [
  string,
  SimulationContentMutation
][] = [
  ["duplicate building.hub", (hub, content) => ({ ...content, buildings: [...content.buildings, hub] })],
  ["bound input.all side drift", (hub, content) => ({
    ...content,
    buildings: replaceBuilding(content, hub.id, {
      ports: hub.ports.map((port) => port.id === "input.all" ? { ...port, side: "front" as const } : port)
    })
  })],
  ["duplicate bound input.all", (hub, content) => ({
    ...content,
    buildings: replaceBuilding(content, hub.id, {
      ports: [...hub.ports, hub.ports.find((port) => port.id === "input.all")!]
    })
  })],
  ["extra input/all port", (hub, content) => ({
    ...content,
    buildings: replaceBuilding(content, hub.id, {
      ports: [...hub.ports, { id: "input.secondary", kind: "input" as const, side: "all" as const, offset: { right: 0, back: 0 } }]
    })
  })],
  ["duplicate item.wood-plank", (_hub, content) => ({
    ...content,
    itemIds: [...content.itemIds, "item.wood-plank"]
  })]
];
describe("MVP civilization bridge Content validator", () => {
  it("passes the Sim root validator and the Content composition entry", () => {
    expect([MVP_CIVILIZATION_DEFINITION.contentVersion, MVP_CIVILIZATION_DEFINITION.rulesetVersion, MVP_CIVILIZATION_DEFINITION.scenarioVersion, MVP_SCENARIO.version]).toEqual(["materials.8.4.0-fireseed-frontier-steam-electric-automation-planetary-starseed-headquarters-awakening", "materials.8.4.0-fireseed-frontier-steam-electric-automation-planetary-starseed-headquarters-awakening", 9, 9]);
    expect(
      validateCivilizationLogisticsBridgeDefinition(
        MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION,
        MVP_SIMULATION_CONTENT
      )
    ).toBe(MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION);
    expect(
      validateMvpCivilizationLogisticsBridge(
        MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION,
        MVP_SCENARIO,
        MVP_SIMULATION_CONTENT
      )
    ).toBe(MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION);
  });
  it("rejects legacy content and direct definition/content/ruleset drift", () => {
    expect(() =>
      validateCivilizationLogisticsBridgeDefinition(
        MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION,
        {
          ...SIMULATION_CONTENT,
          contentVersion: "materials.2.0.0-fireseed-six",
          rulesetVersion: "materials.2.0.0-fireseed-six"
        }
      )
    ).toThrow("content version drift");
    expect(() =>
      validateMvpCivilizationLogisticsBridge(
        {
          ...MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION,
          contentVersion: "materials.drift"
        } as unknown as CivilizationLogisticsBridgeDefinitionPort,
        MVP_SCENARIO,
        MVP_SIMULATION_CONTENT
      )
    ).toThrow("content version drift");
    expect(() =>
      validateMvpCivilizationLogisticsBridge(
        {
          ...MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION,
          rulesetVersion: "ruleset.drift"
        } as unknown as CivilizationLogisticsBridgeDefinitionPort,
        MVP_SCENARIO,
        MVP_SIMULATION_CONTENT
      )
    ).toThrow("ruleset version drift");
  });
  it("rejects simulationContent contentVersion and rulesetVersion drift", () => {
    expect(() =>
      validateMvpCivilizationLogisticsBridge(
        MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION,
        MVP_SCENARIO,
        {
          ...MVP_SIMULATION_CONTENT,
          contentVersion: "materials.drift"
        } as unknown as SimulationContent
      )
    ).toThrow("content version drift");
    expect(() =>
      validateMvpCivilizationLogisticsBridge(
        MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION,
        MVP_SCENARIO,
        {
          ...MVP_SIMULATION_CONTENT,
          rulesetVersion: "ruleset.drift"
        } as unknown as SimulationContent
      )
    ).toThrow("ruleset version drift");
  });
  it("rejects a synchronized but unapproved MVP version profile", () => {
    const unapprovedVersion = "materials.1.4.0-mvp.2";
    const definition = { ...MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION, contentVersion: unapprovedVersion, rulesetVersion: unapprovedVersion, scenarioVersion: 2 } as unknown as CivilizationLogisticsBridgeDefinitionPort;
    const scenario = { ...MVP_SCENARIO, version: 2, contentVersion: unapprovedVersion, rulesetVersion: unapprovedVersion } as unknown as typeof MVP_SCENARIO;
    const simulationContent = { ...MVP_SIMULATION_CONTENT, contentVersion: unapprovedVersion, rulesetVersion: unapprovedVersion } as unknown as SimulationContent;
    expect(() =>
      validateMvpCivilizationLogisticsBridge(
        definition,
        scenario,
        simulationContent
      )
    ).toThrow("approved MVP version profile");
    expect(() => validateMvpCivilizationLogisticsBridge(
      { ...MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION, worldGenerationVersion: 5 } as unknown as CivilizationLogisticsBridgeDefinitionPort,
      { ...MVP_SCENARIO, worldGenerationVersion: 5 } as unknown as typeof MVP_SCENARIO,
      MVP_SIMULATION_CONTENT
    )).toThrow("approved MVP version profile");
  });
  it.each(INJECTED_SIMULATION_CONTENT_CASES)("rejects injected SimulationContent identity ambiguity: %s", (_label, mutate) => {
    expect(() =>
      validateMvpCivilizationLogisticsBridge(
        MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION,
        MVP_SCENARIO,
        withHubBuilding(mutate)
      )
    ).toThrow();
  });
  it("rejects scenario.version and definition.scenarioVersion drift", () => {
    expect(() =>
      validateMvpCivilizationLogisticsBridge(
        MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION,
        {
          ...MVP_SCENARIO,
          version: 2
        } as unknown as typeof MVP_SCENARIO,
        MVP_SIMULATION_CONTENT
      )
    ).toThrow("civilization bridge version profile");
    expect(() =>
      validateMvpCivilizationLogisticsBridge(
        {
          ...MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION,
          scenarioVersion: 2
        } as unknown as CivilizationLogisticsBridgeDefinitionPort,
        MVP_SCENARIO,
        MVP_SIMULATION_CONTENT
      )
    ).toThrow("civilization bridge version profile");
  });
  it("rejects missing, duplicate, and extra receiver bindings", () => {
    const bindings = MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION.receiverBindings;
    expect(() =>
      validateMvpCivilizationLogisticsBridge(
        withBindings(bindings.slice(1)),
        MVP_SCENARIO,
        MVP_SIMULATION_CONTENT
      )
    ).toThrow("exactly HQ and settlement bindings");
    expect(() =>
      validateMvpCivilizationLogisticsBridge(
        withBindings([bindings[0]!, bindings[0]!]),
        MVP_SCENARIO,
        MVP_SIMULATION_CONTENT
      )
    ).toThrow("missing or extra receiver bindings");
    expect(() =>
      validateMvpCivilizationLogisticsBridge(
        withBindings([...bindings, bindings[1]!]),
        MVP_SCENARIO,
        MVP_SIMULATION_CONTENT
      )
    ).toThrow("exactly HQ and settlement bindings");
  });
  it("rejects receiver, anchor, port, target, and item drift for both bindings", () => {
    const cases: readonly [string, CivilizationLogisticsBridgeDefinitionPort][] = [
      ["HQ receiver", withBinding(0, { receiverDefinitionId: "building.belt" })],
      ["HQ anchor", withBinding(0, { anchor: { x: 1, y: 0 } })],
      ["HQ port", withBinding(0, { inputPortId: "output.front" })],
      [
        "HQ target",
        withBinding(0, {
          targetId: MVP_CIVILIZATION_DEFINITION.settlement.project.targetId
        })
      ],
      ["HQ item", withBinding(0, { acceptedItemIds: ["item.wood"] })],
      [
        "settlement receiver",
        withBinding(1, { receiverDefinitionId: "building.belt" })
      ],
      ["settlement anchor", withBinding(1, { anchor: { x: 12, y: 9 } })],
      ["settlement port", withBinding(1, { inputPortId: "input.all" })],
      [
        "settlement target",
        withBinding(1, {
          targetId: MVP_CIVILIZATION_DEFINITION.headquarters.project.targetId
        })
      ],
      ["settlement item", withBinding(1, { acceptedItemIds: ["item.wood"] })]
    ];
    for (const [label, drifted] of cases) {
      expect(() =>
        validateMvpCivilizationLogisticsBridge(
          drifted,
          MVP_SCENARIO,
          MVP_SIMULATION_CONTENT
        )
      ).toThrow();
      expect(label).toBeTypeOf("string");
    }
  });
  it("proves settlement input.primary is scenario-owned, not hub input.all", () => {
    expect(
      MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION.receiverBindings[1]
        ?.inputPortId
    ).toBe(MVP_SCENARIO.outpost.inputPortId);
    expect(MVP_SCENARIO.outpost.inputPortId).toBe("input.primary");
    const driftedScenario = {
      ...MVP_SCENARIO,
      outpost: { ...MVP_SCENARIO.outpost, inputPortId: "input.all" }
    } as unknown as typeof MVP_SCENARIO;
    expect(() =>
      validateMvpCivilizationLogisticsBridge(
        MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION,
        driftedScenario,
        MVP_SIMULATION_CONTENT
      )
    ).toThrow("scenario.outpost.inputPortPosition must be the Content-owned input.primary port");
    expect(() =>
      validateMvpCivilizationLogisticsBridge(
        withBinding(1, { inputPortId: "input.all" }),
        MVP_SCENARIO,
        MVP_SIMULATION_CONTENT
      )
    ).toThrow("settlement input port must reuse MVP_SCENARIO.outpost.inputPortId");
  });
  it("rejects a settlement target or phase item source that drifts", () => {
    expect(() =>
      validateMvpCivilizationLogisticsBridge(
        {
          ...MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION,
          settlement: {
            ...MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION.settlement,
            sustainedSupply: {
              ...MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION.settlement
                .sustainedSupply,
              targetId: "supply-target.headquarters.mvp-core-01"
            }
          }
        },
        MVP_SCENARIO,
        MVP_SIMULATION_CONTENT
      )
    ).toThrow();
  });
});
function withBindings(
  receiverBindings: readonly CivilizationReceiverBindingDefinition[]
): CivilizationLogisticsBridgeDefinitionPort {
  return { ...MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION, receiverBindings };
}
function withBinding(
  index: number,
  patch: Partial<CivilizationReceiverBindingDefinition>
): CivilizationLogisticsBridgeDefinitionPort {
  const receiverBindings =
    MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION.receiverBindings.map(
      (binding, bindingIndex) =>
        bindingIndex === index ? { ...binding, ...patch } : binding
    );
  return withBindings(receiverBindings);
}
function withHubBuilding(mutate: SimulationContentMutation): SimulationContent {
  const hub = MVP_SIMULATION_CONTENT.buildings.find((building) => building.id === MVP_CIVILIZATION_DEFINITION.headquarters.buildingId);
  if (!hub) throw new Error("MVP test fixture is missing building.hub");
  return mutate(hub, MVP_SIMULATION_CONTENT);
}
function replaceBuilding(
  content: SimulationContent,
  buildingId: string,
  patch: Partial<SimulationContent["buildings"][number]>
): SimulationContent["buildings"] {
  return content.buildings.map((building) =>
    building.id === buildingId ? { ...building, ...patch } : building
  );
}
