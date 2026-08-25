import { describe, expect, it } from "vitest";
import {
  MVP_CIVILIZATION_DEFINITION,
  MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION,
  MVP_SCENARIO,
  MVP_SIMULATION_CONTENT,
  SIMULATION_CONTENT
} from "../src";

describe("MVP civilization bridge definition profile", () => {
  it("exports exactly two canonical bindings from the existing MVP sources", () => {
    expect(MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION).toMatchObject({
      contentVersion: MVP_CIVILIZATION_DEFINITION.contentVersion,
      rulesetVersion: MVP_CIVILIZATION_DEFINITION.rulesetVersion,
      scenarioId: MVP_CIVILIZATION_DEFINITION.scenarioId,
      scenarioVersion: MVP_CIVILIZATION_DEFINITION.scenarioVersion,
      receiverBindings: [
        {
          receiverDefinitionId:
            MVP_CIVILIZATION_DEFINITION.headquarters.buildingId,
          anchor: MVP_SCENARIO.hub.position,
          inputPortId: "input.all",
          targetId: MVP_CIVILIZATION_DEFINITION.headquarters.project.targetId,
          acceptedItemIds: [
            "item.wood",
            "item.fireseed.fiber-grass",
            "item.fireseed.river-clay",
            "item.fireseed.flint",
            "item.fireseed.moss-gel",
            "item.fireseed.salt-crystal"
          ]
        },
        {
          receiverDefinitionId: MVP_CIVILIZATION_DEFINITION.settlement.id,
          anchor: MVP_SCENARIO.outpost.anchor,
          inputPortId: MVP_SCENARIO.outpost.inputPortId,
          targetId: MVP_CIVILIZATION_DEFINITION.settlement.project.targetId,
          acceptedItemIds: ["item.wood-plank"]
        }
      ]
    });
    expect(
      MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION.receiverBindings
    ).toHaveLength(2);
    expect(MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION.headquarters).toBe(
      MVP_CIVILIZATION_DEFINITION.headquarters
    );
    expect(MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION.settlement).toBe(
      MVP_CIVILIZATION_DEFINITION.settlement
    );
    expect(MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION.transition).toBe(
      MVP_CIVILIZATION_DEFINITION.transition
    );
    expect(MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION.worldBounds).toBe(
      MVP_CIVILIZATION_DEFINITION.worldBounds
    );
  });

  it("reuses the one current catalog without creating a second authority", () => {
    expect(SIMULATION_CONTENT.contentVersion).toBe(
      "materials.8.4.0-fireseed-frontier-steam-electric-automation-planetary-starseed-headquarters-awakening"
    );
    expect(SIMULATION_CONTENT.rulesetVersion).toBe(
      "materials.8.4.0-fireseed-frontier-steam-electric-automation-planetary-starseed-headquarters-awakening"
    );
    expect(MVP_SIMULATION_CONTENT.contentVersion).toBe(
      MVP_CIVILIZATION_DEFINITION.contentVersion
    );
    expect(MVP_SIMULATION_CONTENT.rulesetVersion).toBe(
      MVP_CIVILIZATION_DEFINITION.rulesetVersion
    );
    expect(MVP_SIMULATION_CONTENT.itemIds).toBe(SIMULATION_CONTENT.itemIds);
    expect(MVP_SIMULATION_CONTENT.resourceNodes).toBe(
      SIMULATION_CONTENT.resourceNodes
    );
    expect(MVP_SIMULATION_CONTENT.resourceDistribution).toBe(
      SIMULATION_CONTENT.resourceDistribution
    );
    expect(MVP_SIMULATION_CONTENT.buildings).toBe(SIMULATION_CONTENT.buildings);
    expect(MVP_SIMULATION_CONTENT.recipes).toBe(SIMULATION_CONTENT.recipes);
    expect(MVP_SIMULATION_CONTENT.objectives).toBe(SIMULATION_CONTENT.objectives);
    expect(MVP_SIMULATION_CONTENT.unlocks).toBe(SIMULATION_CONTENT.unlocks);
    expect(MVP_SIMULATION_CONTENT.initiallyUnlockedContentIds).toBe(
      SIMULATION_CONTENT.initiallyUnlockedContentIds
    );
    expect(MVP_SIMULATION_CONTENT.tutorialSteps).toBe(
      SIMULATION_CONTENT.tutorialSteps
    );
  });

  it("keeps the settlement construction and sustained sources on one target/item", () => {
    const settlement = MVP_CIVILIZATION_DEFINITION.settlement;
    expect(settlement.project.targetId).toBe(settlement.sustainedSupply.targetId);
    expect(settlement.project.cost).toEqual([
      { itemId: settlement.sustainedSupply.itemId, amount: 6 }
    ]);
    expect(
      MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION.receiverBindings[1]
    ).toMatchObject({
      targetId: settlement.project.targetId,
      acceptedItemIds: [settlement.sustainedSupply.itemId]
    });
  });
});
