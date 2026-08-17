import { describe, expect, it } from "vitest";
import { Simulation } from "@fluxloom/sim";
import {
  MVP_CIVILIZATION_DEFINITION,
  MVP_SCENARIO,
  MVP_SIMULATION_ACHIEVEMENT_OPTIONS,
  MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
  MVP_SIMULATION_CONTENT,
  MVP_SIMULATION_TECHNOLOGY_OPTIONS
} from "../src";
import {
  advanceUntil,
  completeFireseedCurrentTechnologies,
  completeTechnologyFromHeadquarters,
  placeWhenAffordable
} from "./fixtures/fireseed-research-journey";

describe("Fireseed-to-Frontier public Runtime flow", () => {
  it("researches, confirms Frontier, extracts iron, processes it, and round trips V12", () => {
    const simulation = createSimulation();
    completeFireseedCurrentTechnologies(simulation);

    expect(simulation.authorizeCivilizationConstruction(
      MVP_CIVILIZATION_DEFINITION.headquarters.project.projectId
    )?.ok).toBe(true);
    advanceUntil(
      simulation,
      () => simulation.civilizationSnapshot()?.headquarters.levelId ===
        "headquarters-level.fireseed-awakened",
      "HQ awakening"
    );

    expect(simulation.authorizeCivilizationConstruction(
      MVP_CIVILIZATION_DEFINITION.settlement.project.projectId
    )?.ok).toBe(true);
    removeLineWhenEmpty(simulation, [
      { x: 6, y: 0 },
      { x: 5, y: 0 },
      { x: 4, y: 0 },
      { x: 3, y: 0 },
      { x: 2, y: 0 }
    ]);
    placeHeadquartersDispatchRoute(simulation);
    expect(simulation.executeHeadquartersDispatchCommand({
      type: "headquarters.dispatch-create",
      targetId: MVP_CIVILIZATION_DEFINITION.settlement.project.targetId,
      items: [{ itemId: "item.wood-plank", amount: 30 }]
    })).toMatchObject({ ok: true });
    advanceUntil(
      simulation,
      () => simulation.civilizationRequirements()?.ready === true,
      "four Frontier transition facts",
      4_000
    );
    const transition = simulation.authorizeFrontierTransition();
    expect(transition).toMatchObject({
      ok: true,
      snapshot: { activeEraId: "era.frontier", readyEraId: null }
    });
    expect(simulation.technologyResearchSnapshot()?.activeTechnologyId).toBe(
      "technology.frontier.gather.01-surface-prospecting"
    );
    expect(simulation.getResourceNode({ x: 16, y: -4 })).toBeNull();

    completeTechnologyFromHeadquarters(
      simulation,
      "technology.frontier.gather.01-surface-prospecting"
    );
    expect(simulation.getResourceNode({ x: 16, y: -4 })).toMatchObject({
      resourceNodeId: "resource-node.iron-surface",
      extractionUnlocked: true
    });
    expect(simulation.isContentUnlocked("item.iron-ore")).toBe(true);
    expect(simulation.isContentUnlocked("building.extractor.surface-mine"))
      .toBe(true);

    placeFrontierIronHeadquartersRoute(simulation);

    completeTechnologyFromHeadquarters(
      simulation,
      "technology.frontier.research.01-ore-refining"
    );
    removeBuildingWhenEmpty(simulation, { x: 16, y: -5 });
    placeWhenAffordable(
      simulation,
      "building.frontier.ore-smelter",
      { x: 16, y: -10 },
      0
    );
    for (let y = -5; y >= -8; y -= 1) {
      placeWhenAffordable(simulation, "building.belt", { x: 16, y }, 0);
    }
    advanceUntil(
      simulation,
      () => {
        const snapshot = simulation.buildingSnapshot({ x: 16, y: -9 });
        return snapshot?.kind === "tuner" && snapshot.outputQueue?.some(
          ({ itemId }) => itemId === "item.frontier.iron-plate"
        ) === true;
      },
      "buffered iron-plate output",
      1_000
    );
    expect(simulation.buildingSnapshot({ x: 16, y: -9 })).toMatchObject({
      buildingId: "building.frontier.ore-smelter",
      selectedRecipeId: "recipe.frontier.iron-plate",
      activeRecipeId: null,
      inputBuffer: [],
      outputQueue: [expect.objectContaining({
        itemId: "item.frontier.iron-plate",
        progress: 1000
      })],
      diagnostic: {
        recipeId: "recipe.frontier.iron-plate",
        state: "disconnected-output",
        reason: "no-receiver"
      }
    });

    const frontierTechnologyNodes = simulation.technologyResearchSnapshot()
      ?.nodes.filter(({ technologyId }) =>
        technologyId.startsWith("technology.frontier.")
      );
    expect(frontierTechnologyNodes?.filter(({ durationTicks }) => durationTicks !== null))
      .toHaveLength(21);
    expect(frontierTechnologyNodes?.filter(
      ({ blockedReason }) => blockedReason === "hold"
    )).toHaveLength(7);

    const raw = simulation.serializeSaveGameV12();
    const restored = Simulation.fromSaveGameV12(
      raw!,
      MVP_SIMULATION_CONTENT,
      MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
      MVP_SIMULATION_TECHNOLOGY_OPTIONS,
      MVP_SIMULATION_ACHIEVEMENT_OPTIONS
    );
    expect(restored.serializeSaveGameV12()).toBe(raw);
    expect(restored.civilizationSnapshot()?.activeEraId).toBe("era.frontier");
    expect(restored.buildingSnapshot({ x: 16, y: -9 })).toMatchObject({
      selectedRecipeId: "recipe.frontier.iron-plate",
      outputQueue: [expect.objectContaining({
        itemId: "item.frontier.iron-plate"
      })]
    });
  }, 600_000);

  it("fails closed on the superseded Fireseed-six version and preserves exact raw bytes", () => {
    const save = JSON.parse(createSimulation().serializeSaveGameV9()!);
    save.contentVersion = "materials.2.0.0-fireseed-six";
    save.rulesetVersion = "materials.2.0.0-fireseed-six";
    save.scenarioVersion = 2;
    save.worldGenerationVersion = 5;
    const raw = JSON.stringify(save);
    expect(() => Simulation.fromSaveGameV9(
      raw,
      MVP_SIMULATION_CONTENT,
      MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
      MVP_SIMULATION_TECHNOLOGY_OPTIONS
    )).toThrowError(expect.objectContaining({ rawBytes: raw }));

    const oldV8 = JSON.parse(createSimulation().serializeSaveGameV8()!);
    oldV8.contentVersion = "materials.2.0.0-fireseed-six";
    oldV8.rulesetVersion = "materials.2.0.0-fireseed-six";
    oldV8.scenarioVersion = 2;
    oldV8.worldGenerationVersion = 5;
    const oldV8Raw = JSON.stringify(oldV8);
    expect(() => Simulation.fromSaveGameV9(
      oldV8Raw,
      MVP_SIMULATION_CONTENT,
      MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
      MVP_SIMULATION_TECHNOLOGY_OPTIONS
    )).toThrowError(expect.objectContaining({ rawBytes: oldV8Raw }));

    const wrongCatalog = JSON.parse(createSimulation().serializeSaveGameV9()!);
    wrongCatalog.technologyCatalogVersion =
      "technology-path.current-executable.fireseed-v2";
    const wrongCatalogRaw = JSON.stringify(wrongCatalog);
    expect(() => Simulation.fromSaveGameV9(
      wrongCatalogRaw,
      MVP_SIMULATION_CONTENT,
      MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
      MVP_SIMULATION_TECHNOLOGY_OPTIONS
    )).toThrowError(expect.objectContaining({ rawBytes: wrongCatalogRaw }));
  });
});

function createSimulation(): Simulation {
  return new Simulation(
    MVP_SCENARIO.seed,
    MVP_SIMULATION_CONTENT,
    MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
    MVP_SIMULATION_TECHNOLOGY_OPTIONS,
    MVP_SIMULATION_ACHIEVEMENT_OPTIONS
  );
}

function placeHeadquartersDispatchRoute(
  simulation: Simulation
): void {
  for (let x = 2; x <= 9; x += 1) {
    placeWhenAffordable(simulation, "building.belt", { x, y: 0 }, 1);
  }
  placeWhenAffordable(
    simulation,
    "building.logistics.three-phase-splitter",
    { x: 10, y: 0 },
    1
  );
  for (let y = 1; y <= 7; y += 1) {
    placeWhenAffordable(simulation, "building.belt", { x: 10, y }, 2);
  }
  placeWhenAffordable(
    simulation,
    "building.logistics.three-phase-splitter",
    { x: 10, y: 8 },
    2
  );
}

function placeFrontierIronHeadquartersRoute(
  simulation: Simulation,
): void {
  placeWhenAffordable(
    simulation,
    "building.extractor.surface-mine",
    { x: 16, y: -4 },
    0
  );
  placeWhenAffordable(
    simulation,
    "building.logistics.three-phase-splitter",
    { x: 16, y: -5 },
    0
  );
  for (let x = 15; x >= 3; x -= 1) {
    placeWhenAffordable(simulation, "building.belt", { x, y: -5 }, 3);
  }
  placeWhenAffordable(
    simulation,
    "building.logistics.three-phase-splitter",
    { x: 2, y: -5 },
    3
  );
  for (let y = -4; y <= -2; y += 1) {
    placeWhenAffordable(simulation, "building.belt", { x: 2, y }, 2);
  }
  placeWhenAffordable(
    simulation,
    "building.logistics.three-phase-splitter",
    { x: 2, y: -1 },
    2
  );
}

function removeLineWhenEmpty(
  simulation: Simulation,
  positions: readonly { readonly x: number; readonly y: number }[]
): void {
  for (const position of positions) {
    removeBuildingWhenEmpty(simulation, position);
  }
}

function removeBuildingWhenEmpty(
  simulation: Simulation,
  position: { readonly x: number; readonly y: number }
): void {
  for (let tick = 0; tick < 500; tick += 1) {
    const result = simulation.removeBuildingWithResult(position);
    if (result.ok) return;
    if (result.reason !== "building-not-empty") {
      throw new Error(
        `Could not remove building at ${position.x},${position.y}: ${JSON.stringify(result)}`
      );
    }
    simulation.tickSteps(1);
  }
  throw new Error(
    `Building at ${position.x},${position.y} did not drain before removal`
  );
}
