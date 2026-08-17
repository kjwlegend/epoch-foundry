import { describe, expect, it } from "vitest";
import { Simulation } from "@fluxloom/sim";
import {
  MVP_OBJECTIVE_TECHNOLOGY_MAPPING,
  MVP_SCENARIO,
  MVP_SIMULATION_ACHIEVEMENT_OPTIONS,
  MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
  MVP_SIMULATION_CONTENT,
  MVP_SIMULATION_TECHNOLOGY_OPTIONS,
  SIMULATION_CONTENT
} from "../src";

const WOOD_MAPPING = MVP_OBJECTIVE_TECHNOLOGY_MAPPING.mappings[0];
if (!WOOD_MAPPING) throw new Error("MVP integration fixture is missing wood mapping");
const BRIDGE_DEFINITION =
  MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS.composition.definition;
const HQ_BINDING = BRIDGE_DEFINITION.receiverBindings.find(
  (binding) =>
    binding.receiverDefinitionId === BRIDGE_DEFINITION.headquarters.buildingId
);
if (!HQ_BINDING) throw new Error("MVP integration fixture is missing HQ binding");

describe("MVP Content to Sim civilization port", () => {
  it("treats the HQ as a centered 3x3 authority and rejects overlapping restores", () => {
    const simulation = new Simulation(
      MVP_SCENARIO.seed,
      MVP_SIMULATION_CONTENT,
      MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
      MVP_SIMULATION_TECHNOLOGY_OPTIONS,
      MVP_SIMULATION_ACHIEVEMENT_OPTIONS
    );
    const hqCells = [
      { x: -1, y: -1 }, { x: 0, y: -1 }, { x: 1, y: -1 },
      { x: -1, y: 0 }, { x: 0, y: 0 }, { x: 1, y: 0 },
      { x: -1, y: 1 }, { x: 0, y: 1 }, { x: 1, y: 1 }
    ];
    for (const position of hqCells) {
      expect(
        simulation.checkBuildingPlacement("building.belt", position, 1)
      ).toMatchObject({ ok: false, reason: "hub" });
    }
    expect(
      simulation.checkBuildingPlacement("building.belt", { x: -3, y: 0 }, 1)
    ).toMatchObject({ ok: true });
    expect(MVP_SCENARIO.hub.inputPortPosition).toEqual({ x: 0, y: 0 });

    expect(simulation.placeBuilding("building.belt", { x: -3, y: 0 }, 1).ok).toBe(true);
    const save = simulation.toSave();
    const tampered = {
      ...save,
      buildings: save.buildings.map((building) => ({
        ...building,
        position: { x: -1, y: 0 }
      })),
      buildingRuntime: save.buildingRuntime.map((runtime) => ({
        ...runtime,
        position: { x: -1, y: 0 }
      }))
    };
    expect(() => Simulation.fromSave(tampered, MVP_SIMULATION_CONTENT)).toThrow(
      /hub/
    );
  });

  it("runs the existing physical wood-to-converter route before HQ authorization", () => {
    const simulation = new Simulation(
      MVP_SCENARIO.seed,
      MVP_SIMULATION_CONTENT,
      MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
      MVP_SIMULATION_TECHNOLOGY_OPTIONS,
      MVP_SIMULATION_ACHIEVEMENT_OPTIONS
    );

    place(simulation, "building.extractor", { x: -6, y: 0 }, 1);
    for (let x = -5; x <= -2; x += 1) {
      place(simulation, "building.belt", { x, y: 0 }, 1);
    }
    advanceUntil(
      simulation,
      () => simulation.isTechnologyCompleted(WOOD_MAPPING.technologyId),
      "timed wood research",
      3_000
    );

    const woodObjective = simulation.snapshot().progression.completedObjectiveIds;
    expect(woodObjective).toContain(WOOD_MAPPING.objectiveId);
    expect(simulation.civilizationSnapshot()?.completedTechnologyIds).toContain(
      WOOD_MAPPING.technologyId
    );

    const technologyEvents = simulation.drainCivilizationEvents();
    expect(technologyEvents).toHaveLength(1);
    expect(technologyEvents[0]).toMatchObject({
      event: {
        type: "technology.completed",
        technologyId: WOOD_MAPPING.technologyId
      }
    });

    const serialized = simulation.serializeSaveGameV12();
    expect(serialized).toBeTruthy();
    const restored = Simulation.fromSaveGameV12(
      serialized!,
      MVP_SIMULATION_CONTENT,
      MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
      MVP_SIMULATION_TECHNOLOGY_OPTIONS,
      MVP_SIMULATION_ACHIEVEMENT_OPTIONS
    );
    expect(restored.snapshot()).toEqual(simulation.snapshot());
    expect(restored.civilizationSnapshot()).toEqual(
      simulation.civilizationSnapshot()
    );
    expect(restored.drainCivilizationEvents()).toEqual([]);

    removeWhenEmpty(restored, { x: -4, y: 0 });
    place(restored, "building.processor.material-converter", { x: -4, y: 0 }, 1);

    const headquartersProject = BRIDGE_DEFINITION.headquarters.project;
    expect(
      restored.authorizeCivilizationConstruction(headquartersProject.projectId)
    ).toMatchObject({ ok: true });

    advanceUntil(
      restored,
      () =>
        restored.civilizationSnapshot()?.headquarters.levelId ===
        BRIDGE_DEFINITION.headquarters.awakenedLevelId,
      "physical plank construction"
    );

    expect(restored.civilizationSnapshot()?.headquarters.levelId).toBe(
      BRIDGE_DEFINITION.headquarters.awakenedLevelId
    );
    expect(restored.civilizationBridgeDiagnostics().some((diagnostic) =>
      diagnostic.itemId === HQ_BINDING.acceptedItemIds[0] &&
      diagnostic.receiver?.receiverDefinitionId ===
        BRIDGE_DEFINITION.headquarters.buildingId
    )).toBe(true);
    expect(SIMULATION_CONTENT.itemIds).toContain(HQ_BINDING.acceptedItemIds[0]);
  });
});

function advanceUntil(
  simulation: Pick<Simulation, "tick" | "tickSteps">,
  predicate: () => boolean,
  label: string,
  maxTicks = 2_000
): void {
  for (let index = 0; index <= maxTicks; index += 1) {
    if (predicate()) return;
    simulation.tickSteps(1);
  }
  throw new Error(`MVP integration did not reach ${label}`);
}

function place(
  simulation: Pick<Simulation, "placeBuilding">,
  buildingId: "building.extractor" | "building.belt" | "building.processor.material-converter",
  position: { readonly x: number; readonly y: number },
  direction: 0 | 1 | 2 | 3
): void {
  const result = simulation.placeBuilding(buildingId, position, direction);
  if (!result.ok) throw new Error(`MVP route placement failed: ${JSON.stringify(result)}`);
}

function removeWhenEmpty(
  simulation: Simulation,
  position: { readonly x: number; readonly y: number }
): void {
  for (let tick = 0; tick < 500; tick += 1) {
    const result = simulation.removeBuildingWithResult(position);
    if (result.ok) return;
    if (result.reason !== "building-not-empty") {
      throw new Error(`MVP route removal failed: ${JSON.stringify(result)}`);
    }
    simulation.tickSteps(1);
  }
  throw new Error("MVP route building did not drain before removal");
}
