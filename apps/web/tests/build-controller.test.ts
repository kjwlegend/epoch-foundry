import { SIMULATION_CONTENT } from "@fluxloom/content";
import {
  Simulation,
  type SaveGame,
  type SimulationContent
} from "@fluxloom/sim";
import { describe, expect, it } from "vitest";
import { BuildController } from "../src/application/controllers/build-controller";
import {
  buildingSelection
} from "../src/application/controllers/build-catalog";
import {
  operationSelection
} from "../src/application/controllers/build-tool-model";

describe("BuildController", () => {
  it("keeps tool selection, placement, and belt extension in application state", () => {
    const simulation = new Simulation(9988, SIMULATION_CONTENT);
    const controller = new BuildController(() => simulation);

    controller.selectTool(buildingSelection("building.extractor"));
    expect(controller.useTool({ x: -6, y: 0 })).toMatchObject({
      changed: true
    });

    controller.selectTool(buildingSelection("building.belt"));
    expect(controller.useTool({ x: -5, y: 0 })).toMatchObject({
      changed: true
    });
    const extension = controller.extendContinuousPlacement(
      { x: -5, y: 0 },
      { x: -1, y: 0 }
    );

    expect(extension).toMatchObject({
      changed: true,
      lastCell: { x: -2, y: 0 }
    });
    expect(
      simulation.snapshot().buildings.filter(
        (building) => building.kind === "belt"
      )
    ).toHaveLength(4);
    expect(
      simulation
        .toSave()
        .progression.tutorialFacts
        .map((fact) => fact.type)
    ).toContain("belt.dragged");

    controller.rotateSelection({ x: -2, y: 0 });
    expect(
      simulation.toSave().progression.tutorialFacts
    ).toContainEqual({
      type: "building.rotated",
      buildingId: "building.belt"
    });
  });

  it("keeps a locked building selected while the simulation remains placement authority", () => {
    const simulation = new Simulation(
      undefined,
      SIMULATION_CONTENT
    );
    const controller = new BuildController(() => simulation);

    const message = controller.selectTool(
      buildingSelection("building.fireseed.extractor-river-clay")
    );

    expect(controller.selectedTool).toEqual({
      type: "building",
      buildingId: "building.fireseed.extractor-river-clay"
    });
    expect(message).toEqual({
      key: "notice.tool.building-locked",
      values: {
        building: "content.building.fireseed.extractor-river-clay.name"
      }
    });
    expect(controller.previewAt({ x: 3, y: 3 })).toMatchObject({
      mode: "place",
      allowed: false,
      reason: "locked",
      buildingId: "building.fireseed.extractor-river-clay",
      runtimeKind: "extractor"
    });
  });

  it("stops continuous placement at the first authoritative stock shortage", () => {
    const simulation = new Simulation(9988, SIMULATION_CONTENT);
    const controller = new BuildController(() => simulation);
    controller.selectTool(buildingSelection("building.belt"));
    for (let x = -10; x <= -3; x += 1) {
      expect(controller.useTool({ x, y: 5 }).changed).toBe(true);
    }

    const result = controller.extendContinuousPlacement(
      { x: -3, y: 5 },
      { x: 2, y: 5 }
    );

    expect(result).toMatchObject({
      changed: true,
      lastCell: { x: -3, y: 5 },
      message: { key: "notice.placement.insufficient-stock" }
    });
    expect(simulation.getBuilding({ x: -2, y: 5 })).toBeNull();
  });

  it("drag-places an orthogonal palisade line without turning it into transport", () => {
    const simulation = new Simulation(
      9988,
      contentWithUnlockedFence()
    );
    const controller = new BuildController(() => simulation);
    controller.selectTool(
      buildingSelection("building.fireseed.palisade-fence")
    );

    expect(controller.useTool({ x: 2, y: 2 })).toMatchObject({
      changed: true
    });
    expect(controller.isContinuousPlacementSelection()).toBe(true);
    expect(
      controller.isContinuousPlacementBuilding({ x: 2, y: 2 })
    ).toBe(true);

    expect(
      controller.extendContinuousPlacement(
        { x: 2, y: 2 },
        { x: 5, y: 2 }
      )
    ).toEqual({
      lastCell: { x: 5, y: 2 },
      changed: true,
      message: { key: "notice.fence.extended" }
    });
    const fences = simulation.snapshot().buildings.filter(
      ({ buildingId }) =>
        buildingId === "building.fireseed.palisade-fence"
    );
    expect(fences).toHaveLength(4);
    expect(fences.every(({ kind }) => kind === "passive")).toBe(true);
  });

  it("projects placement, reorientation, and demolition without mutating the simulation", () => {
    const simulation = new Simulation(9988, SIMULATION_CONTENT);
    const controller = new BuildController(() => simulation);
    const resource = { x: -6, y: 0 };
    const empty = { x: -5, y: 0 };
    const ground = { x: 8, y: 8 };

    controller.selectTool(buildingSelection("building.extractor"));
    expect(controller.previewAt(resource)).toMatchObject({
      mode: "place",
      allowed: true,
      reason: null,
      buildingId: "building.extractor",
      runtimeKind: "extractor"
    });
    expect(controller.previewAt(ground)).toMatchObject({
      mode: "place",
      allowed: false,
      reason: "extractor-wrong-resource",
      buildingId: "building.extractor",
      runtimeKind: "extractor"
    });
    expect(controller.previewAt({ x: 0, y: 0 })).toMatchObject({
      mode: "place",
      allowed: false,
      reason: "hub",
      buildingId: "building.extractor",
      runtimeKind: "extractor"
    });

    controller.selectTool(buildingSelection("building.belt"));
    const beforePreview = simulation.toSave();
    expect(controller.previewAt(empty)).toMatchObject({
      mode: "place",
      allowed: true,
      reason: null,
      buildingId: "building.belt",
      runtimeKind: "belt"
    });
    expect(simulation.toSave()).toEqual(beforePreview);
    expect(controller.useTool(empty).changed).toBe(true);
    expect(controller.previewAt(empty)).toMatchObject({
      mode: "reorient",
      allowed: true,
      reason: null,
      buildingId: "building.belt",
      runtimeKind: "belt"
    });

    controller.selectTool(buildingSelection("building.extractor"));
    const occupied = controller.previewAt(empty);
    expect(occupied).toMatchObject({
      mode: "place",
      allowed: false,
      reason: "occupied",
      buildingId: "building.extractor",
      runtimeKind: "extractor"
    });
    expect(controller.useTool(empty)).toEqual({
      changed: false,
      message: { key: "notice.placement.occupied" }
    });

    controller.selectTool(operationSelection("demolish"));
    expect(controller.previewAt(empty)).toMatchObject({
      mode: "demolish",
      allowed: true,
      reason: null,
      buildingId: "building.belt",
      runtimeKind: "belt"
    });
    expect(controller.previewAt(ground)).toMatchObject({
      mode: "demolish",
      allowed: false,
      reason: "nothing-to-demolish",
      buildingId: null,
      runtimeKind: null
    });
    expect(controller.useTool(ground)).toEqual({
      changed: false,
      message: { key: "notice.preview.demolish-empty" }
    });
  });

  it("uses the simulation unlock result as the preview authority", () => {
    const simulation = new Simulation(
      undefined,
      SIMULATION_CONTENT
    );

    expect(
      simulation.checkBuildingPlacement(
        "building.fireseed.extractor-river-clay",
        { x: 3, y: 3 }
      )
    ).toEqual({
      ok: false,
      reason: "locked"
    });
  });

  it("previews and removes every building intersecting a dragged area once", () => {
    const simulation = new Simulation(9988, SIMULATION_CONTENT);
    const controller = new BuildController(() => simulation);

    expect(
      simulation.placeBuilding("building.belt", { x: 4, y: 4 }, 1)
    ).toMatchObject({ ok: true });
    expect(
      simulation.placeBuilding("building.belt", { x: 5, y: 4 }, 1)
    ).toMatchObject({ ok: true });
    expect(
      simulation.placeBuilding("building.belt", { x: 8, y: 4 }, 1)
    ).toMatchObject({ ok: true });

    controller.selectTool(operationSelection("demolish"));
    expect(
      controller.previewDemolishArea(
        { x: 6, y: 5 },
        { x: 3, y: 3 }
      )?.targets
    ).toHaveLength(2);

    expect(
      controller.demolishArea(
        { x: 6, y: 5 },
        { x: 3, y: 3 }
      )
    ).toEqual({
      changed: true,
      message: {
        key: "notice.build.demolished-many",
        values: { count: 2 }
      },
      removedCount: 2
    });
    expect(simulation.getBuilding({ x: 4, y: 4 })).toBeNull();
    expect(simulation.getBuilding({ x: 5, y: 4 })).toBeNull();
    expect(simulation.getBuilding({ x: 8, y: 4 })).not.toBeNull();
    expect(
      controller.demolishArea(
        { x: 6, y: 5 },
        { x: 3, y: 3 }
      )
    ).toEqual({
      changed: false,
      message: { key: "notice.preview.demolish-empty" },
      removedCount: 0
    });
  });

  it("does not let a locked belt selection reorient or partially extend an existing belt", () => {
    const unlocked = new Simulation(9988, SIMULATION_CONTENT);
    expect(
      unlocked.placeBuilding(
        "building.belt",
        { x: 2, y: 2 },
        1
      )
    ).toMatchObject({ ok: true });
    const lockedContent = contentWithLockedBelt();
    const lockedSave: SaveGame = {
      ...unlocked.toSave(),
      progression: {
        ...unlocked.toSave().progression,
        unlockedContentIds:
          unlocked.toSave().progression.unlockedContentIds.filter(
            (contentId) => contentId !== "building.belt"
          )
      }
    };
    const simulation = Simulation.fromSave(
      lockedSave,
      lockedContent
    );
    const controller = new BuildController(() => simulation);
    controller.selectTool(buildingSelection("building.belt"));
    const before = simulation.toSave();

    expect(controller.previewAt({ x: 2, y: 2 })).toMatchObject({
      mode: "place",
      allowed: false,
      reason: "locked",
      buildingId: "building.belt",
      runtimeKind: "belt"
    });
    expect(controller.useTool({ x: 2, y: 2 })).toEqual({
      changed: false,
      message: { key: "notice.placement.locked" }
    });
    expect(
      controller.extendContinuousPlacement(
        { x: 2, y: 2 },
        { x: 5, y: 2 }
      )
    ).toEqual({
      lastCell: { x: 2, y: 2 },
      changed: false,
      message: { key: "notice.placement.locked" }
    });
    expect(simulation.toSave()).toEqual(before);
  });
});

function contentWithLockedBelt(): SimulationContent {
  return {
    ...SIMULATION_CONTENT,
    initiallyUnlockedContentIds:
      SIMULATION_CONTENT.initiallyUnlockedContentIds.filter(
        (contentId) => contentId !== "building.belt"
      ),
    unlocks: SIMULATION_CONTENT.unlocks.map((unlock) =>
      unlock.id === "unlock.batch-storage"
        ? {
            ...unlock,
            grantedContentIds: [
              ...unlock.grantedContentIds,
              "building.belt"
            ]
          }
        : unlock
    )
  };
}

function contentWithUnlockedFence(): SimulationContent {
  return {
    ...SIMULATION_CONTENT,
    buildings: SIMULATION_CONTENT.buildings.map((building) =>
      building.id === "building.fireseed.palisade-fence"
        ? withoutBuildCost(building)
        : building
    ),
    initiallyUnlockedContentIds: [
      ...SIMULATION_CONTENT.initiallyUnlockedContentIds,
      "building.fireseed.palisade-fence"
    ]
  };
}

function withoutBuildCost(
  building: SimulationContent["buildings"][number]
): SimulationContent["buildings"][number] {
  const { buildCost: _buildCost, ...definition } = building;
  return definition;
}
