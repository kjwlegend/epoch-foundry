import {
  MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
  MVP_SIMULATION_CONTENT,
  SIMULATION_CONTENT
} from "@fluxloom/content";
import { Simulation } from "@fluxloom/sim";
import { describe, expect, it, vi } from "vitest";
import { InspectionController } from "../src/application/controllers/inspection-controller";
import {
  projectLocalFlowDiagnostic
} from "../src/application/inspection/local-flow-diagnostic";

describe("InspectionController", () => {
  it("records the concrete ID for every inspected building", () => {
    const simulation = new Simulation(
      9988,
      SIMULATION_CONTENT
    );
    expect(
      simulation.placeBuilding(
        "building.belt",
        { x: 2, y: 2 },
        1
      )
    ).toMatchObject({ ok: true });
    expect(
      simulation.placeBuilding(
        "building.extractor",
        { x: -6, y: 0 },
        1
      )
    ).toMatchObject({ ok: true });
    const record = vi.spyOn(
      simulation,
      "recordTutorialAction"
    );
    const controller = new InspectionController();

    controller.inspect(simulation, { x: 2, y: 2 });
    controller.inspect(simulation, { x: -6, y: 0 });

    expect(record).toHaveBeenCalledWith({
      type: "building.inspected",
      buildingId: "building.belt"
    });
    expect(record).toHaveBeenCalledWith({
      type: "building.inspected",
      buildingId: "building.extractor"
    });
  });

  it("records a recipe only when the inspected diagnostic has one", () => {
    const simulation = new Simulation(9988, SIMULATION_CONTENT);
    expect(
      simulation.placeBuilding(
        "building.processor.material-converter",
        { x: 3, y: 3 },
        1
      )
    ).toMatchObject({ ok: true });
    const record = vi.spyOn(
      simulation,
      "recordTutorialAction"
    );

    new InspectionController().inspect(simulation, {
      x: 3,
      y: 3
    });

    expect(record).toHaveBeenCalledWith({
      type: "building.inspected",
      buildingId: "building.processor.material-converter"
    });
    expect(record).toHaveBeenCalledWith({
      type: "recipe.inspected",
      recipeId: "recipe.saw-wood-plank"
    });
  });

  it("normalizes every occupied cell of a multi-cell building to its anchor", () => {
    const simulation = new Simulation(
      9988,
      contentWithInitiallyUnlocked(
        "building.logistics.four-phase-splitter"
      )
    );
    expect(
      simulation.placeBuilding(
        "building.logistics.four-phase-splitter",
        { x: 5, y: 0 },
        0
      )
    ).toMatchObject({ ok: true });
    const controller = new InspectionController();

    controller.inspect(simulation, { x: 6, y: 0 });

    expect(controller.selectedPosition).toEqual({
      x: 5,
      y: 0
    });
    controller.handleWorldChanged(simulation);
    expect(controller.selectedPosition).toEqual({
      x: 5,
      y: 0
    });

    expect(
      simulation.removeBuilding({ x: 6, y: 0 })
    ).toBe(true);
    controller.handleWorldChanged(simulation);
    expect(controller.selectedPosition).toBeNull();
  });

  it("selects the authoritative outpost position and retains it across world changes", () => {
    const simulation = new Simulation(
      9988,
      MVP_SIMULATION_CONTENT,
      MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS
    );
    const outpostPosition = simulation.civilizationSnapshot()!.settlement.position;
    const controller = new InspectionController();

    expect(controller.inspect(simulation, outpostPosition)).toEqual({
      key: "notice.inspect.outpost"
    });
    expect(controller.selectedPosition).toEqual(outpostPosition);

    controller.handleWorldChanged(simulation);
    expect(controller.selectedPosition).toEqual(outpostPosition);

    expect(
      controller.inspect(simulation, {
        x: outpostPosition.x + 1,
        y: outpostPosition.y + 1
      })
    ).toEqual({ key: "notice.inspect.empty" });
    expect(controller.selectedPosition).toBeNull();
  });

  it("selects a visible resource node and retains it across world changes", () => {
    const simulation = new Simulation(
      9988,
      MVP_SIMULATION_CONTENT,
      MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS
    );
    const controller = new InspectionController();
    const forestPosition = { x: -6, y: 0 };

    expect(simulation.getResourceNode(forestPosition)).toMatchObject({
      resourceNodeId: "resource-node.forest",
      extractionUnlocked: true
    });
    expect(controller.inspect(simulation, forestPosition)).toEqual({
      key: "notice.inspect.resource-node"
    });
    expect(controller.selectedPosition).toEqual(forestPosition);

    controller.handleWorldChanged(simulation);
    expect(controller.selectedPosition).toEqual(forestPosition);
  });

  it("validates a presentation hit and resolves selection to the resource anchor", () => {
    const simulation = new Simulation(
      9988,
      MVP_SIMULATION_CONTENT,
      MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS
    );
    const controller = new InspectionController();
    const forestPosition = { x: -6, y: 0 };
    const outOfBoundsRawCell = { x: 50, y: 50 };

    expect(simulation.getResourceNode(outOfBoundsRawCell)).toBeNull();
    expect(
      controller.inspect(
        simulation,
        outOfBoundsRawCell,
        forestPosition
      )
    ).toEqual({ key: "notice.inspect.resource-node" });
    expect(controller.selectedPosition).toEqual(forestPosition);
  });

  it("rejects a stale or hidden presentation resource hit", () => {
    const simulation = new Simulation(
      9988,
      MVP_SIMULATION_CONTENT,
      MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS
    );
    const controller = new InspectionController();

    expect(
      controller.inspect(
        simulation,
        { x: 50, y: 50 },
        { x: -1, y: 8 }
      )
    ).toEqual({ key: "notice.inspect.empty" });
    expect(controller.selectedPosition).toBeNull();
  });

  it("does not expose a resource node hidden behind a reveal technology", () => {
    const simulation = new Simulation(
      9988,
      MVP_SIMULATION_CONTENT,
      MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS
    );
    const controller = new InspectionController();

    expect(simulation.getResourceNode({ x: -1, y: 8 })).toBeNull();
    expect(controller.inspect(simulation, { x: -1, y: 8 })).toEqual({
      key: "notice.inspect.empty"
    });
    expect(controller.selectedPosition).toBeNull();
  });

  it("focuses only positioned cells in the current local flow", () => {
    const simulation = new Simulation(
      9988,
      SIMULATION_CONTENT
    );
    expect(
      simulation.placeBuilding(
        "building.belt",
        { x: 2, y: 2 },
        1
      )
    ).toMatchObject({ ok: true });
    const controller = new InspectionController();
    controller.inspect(simulation, { x: 2, y: 2 });
    const diagnostic = projectLocalFlowDiagnostic(
      simulation,
      controller.selectedPosition
    );

    controller.focus({ x: 3, y: 2 }, diagnostic);
    expect(controller.focusedPosition).toEqual({
      x: 3,
      y: 2
    });

    controller.focus({ x: 99, y: 99 }, diagnostic);
    expect(controller.focusedPosition).toBeNull();
    controller.focus(null, diagnostic);
    expect(controller.focusedPosition).toBeNull();
  });

  it("clears focus on inspection changes and world changes", () => {
    const simulation = new Simulation(
      9988,
      SIMULATION_CONTENT
    );
    for (const position of [
      { x: 2, y: 2 },
      { x: 4, y: 2 }
    ]) {
      expect(
        simulation.placeBuilding(
          "building.belt",
          position,
          1
        )
      ).toMatchObject({ ok: true });
    }
    const controller = new InspectionController();
    controller.inspect(simulation, { x: 2, y: 2 });
    controller.focus(
      { x: 2, y: 2 },
      projectLocalFlowDiagnostic(
        simulation,
        controller.selectedPosition
      )
    );

    controller.inspect(simulation, { x: 4, y: 2 });
    expect(controller.focusedPosition).toBeNull();
    controller.focus(
      { x: 4, y: 2 },
      projectLocalFlowDiagnostic(
        simulation,
        controller.selectedPosition
      )
    );
    controller.handleWorldChanged(simulation);
    expect(controller.focusedPosition).toBeNull();
    expect(controller.selectedPosition).toEqual({
      x: 4,
      y: 2
    });

    expect(
      simulation.removeBuilding({ x: 4, y: 2 })
    ).toBe(true);
    controller.handleWorldChanged(simulation);
    expect(controller.selectedPosition).toBeNull();
  });
});

function contentWithInitiallyUnlocked(
  contentId: string
): typeof SIMULATION_CONTENT {
  return {
    ...SIMULATION_CONTENT,
    initiallyUnlockedContentIds: [
      ...SIMULATION_CONTENT.initiallyUnlockedContentIds,
      contentId
    ],
    unlocks: SIMULATION_CONTENT.unlocks
      .map((unlock) => ({
        ...unlock,
        grantedContentIds: unlock.grantedContentIds.filter(
          (candidate) => candidate !== contentId
        )
      }))
      .filter((unlock) => unlock.grantedContentIds.length > 0)
  };
}
