import { SIMULATION_CONTENT } from "@fluxloom/content";
import {
  DIRECTION_VECTORS,
  Simulation,
  type BuildingDefinitionId,
  type Direction,
  type GridPosition,
  type SimulationContent
} from "@fluxloom/sim";
import { describe, expect, it } from "vitest";
import {
  buildingSelection
} from "../src/application/controllers/build-catalog";
import { BuildController } from "../src/application/controllers/build-controller";
import {
  operationSelection
} from "../src/application/controllers/build-tool-model";

const SPECIALISTS = [
  {
    buildingId: "building.extractor.forestry",
    anchor: { x: -6, y: 0 },
    footprintSize: 4
  },
  {
    buildingId: "building.extractor.surface-mine",
    anchor: { x: 5, y: 0 },
    footprintSize: 2
  }
] as const;

const DIRECTIONS = [0, 1, 2, 3] as const;

describe("specialist build preview spatial projection", () => {
  it.each(
    SPECIALISTS.flatMap((specialist) =>
      DIRECTIONS.map((direction) => ({
        ...specialist,
        direction
      }))
    )
  )(
    "projects $buildingId direction $direction with its full footprint",
    ({ buildingId, anchor, footprintSize, direction }) => {
      const simulation = specialistSimulation();
      const controller = new BuildController(() => simulation);
      controller.selectTool(buildingSelection(buildingId));
      rotateTo(controller, direction);

      const preview = controller.previewAt(anchor);
      expect(preview).toMatchObject({
        mode: "place",
        allowed: true,
        reason: null,
        buildingId,
        spatial: {
          anchor,
          outputTarget: outputTarget(anchor, direction),
          conflictPosition: null
        }
      });
      expect(preview?.spatial.footprint).toHaveLength(
        footprintSize
      );
      expect(preview?.spatial.footprint).toContainEqual(anchor);
      expect(preview?.spatial.sourcePositions).toContainEqual(
        anchor
      );
    }
  );

  it("uses selected direction for the authoritative placement check", () => {
    const simulation = specialistSimulation();
    expect(
      simulation.placeBuilding(
        "building.belt",
        { x: 4, y: 0 },
        1
      )
    ).toMatchObject({ ok: true });
    const controller = new BuildController(() => simulation);
    controller.selectTool(
      buildingSelection("building.extractor.surface-mine")
    );
    rotateTo(controller, 3);

    expect(controller.previewAt({ x: 5, y: 0 })).toMatchObject({
      mode: "place",
      allowed: true,
      spatial: {
        anchor: { x: 5, y: 0 },
        footprint: [
          { x: 5, y: 0 },
          { x: 6, y: 0 }
        ],
        sourcePositions: [
          { x: 5, y: 0 },
          { x: 6, y: 0 }
        ],
        portTargets: [
          expect.objectContaining({
            portId: "output.front",
            kind: "output",
            status: "connectable",
            position: { x: 4, y: 0 }
          })
        ],
        outputTarget: { x: 4, y: 0 },
        conflictPosition: null
      }
    });
    expect(controller.useTool({ x: 5, y: 0 })).toMatchObject({
      changed: true
    });
  });

  it("projects the first authoritative footprint conflict", () => {
    const simulation = specialistSimulation();
    expect(
      simulation.placeBuilding(
        "building.belt",
        { x: 6, y: 0 },
        1
      )
    ).toMatchObject({ ok: true });
    const controller = new BuildController(() => simulation);
    controller.selectTool(
      buildingSelection("building.extractor.surface-mine")
    );
    rotateTo(controller, 3);

    expect(controller.previewAt({ x: 5, y: 0 })).toMatchObject({
      mode: "place",
      allowed: false,
      reason: "occupied",
      spatial: {
        anchor: { x: 5, y: 0 },
        footprint: [
          { x: 5, y: 0 },
          { x: 6, y: 0 }
        ],
        sourcePositions: [
          { x: 5, y: 0 },
          { x: 6, y: 0 }
        ],
        portTargets: [
          expect.objectContaining({
            portId: "output.front",
            kind: "output",
            position: { x: 4, y: 0 }
          })
        ],
        outputTarget: { x: 4, y: 0 },
        conflictPosition: { x: 6, y: 0 }
      }
    });
  });

  it("resolves demolition from a secondary occupied cell", () => {
    const simulation = specialistSimulation();
    expect(
      simulation.placeBuilding(
        "building.extractor.surface-mine",
        { x: 5, y: 0 },
        3
      )
    ).toMatchObject({ ok: true });
    const controller = new BuildController(() => simulation);
    controller.selectTool(operationSelection("demolish"));

    expect(controller.previewAt({ x: 6, y: 0 })).toEqual({
      mode: "demolish",
      allowed: true,
      reason: null,
      buildingId: "building.extractor.surface-mine",
      runtimeKind: "extractor",
      spatial: {
        anchor: { x: 5, y: 0 },
        footprint: [
          { x: 5, y: 0 },
          { x: 6, y: 0 }
        ],
        sourcePositions: [
          { x: 5, y: 0 },
          { x: 6, y: 0 }
        ],
        portTargets: [
          {
            portId: "output.front",
            kind: "output",
            side: "front",
            position: { x: 4, y: 0 },
            status: "empty",
            neighbor: {
              kind: "empty",
              position: { x: 4, y: 0 }
            }
          }
        ],
        outputTarget: { x: 4, y: 0 },
        conflictPosition: null
      }
    });
    expect(controller.useTool({ x: 6, y: 0 })).toMatchObject({
      changed: true
    });
    expect(simulation.getBuilding({ x: 5, y: 0 })).toBeNull();
  });

  it("keeps an explicit one-cell footprint for empty demolition", () => {
    const simulation = specialistSimulation();
    const controller = new BuildController(() => simulation);
    controller.selectTool(operationSelection("demolish"));

    expect(controller.previewAt({ x: 8, y: 8 })).toMatchObject({
      mode: "demolish",
      allowed: false,
      reason: "nothing-to-demolish",
      spatial: {
        anchor: { x: 8, y: 8 },
        footprint: [{ x: 8, y: 8 }],
        sourcePositions: [],
        portTargets: [],
        outputTarget: null,
        conflictPosition: null
      }
    });
  });
});

function specialistSimulation(): Simulation {
  return new Simulation(9988, specialistContent());
}

function specialistContent(): SimulationContent {
  const specialistIds = new Set<BuildingDefinitionId>(
    SPECIALISTS.map(({ buildingId }) => buildingId)
  );
  return {
    ...SIMULATION_CONTENT,
    initiallyUnlockedContentIds: [
      ...SIMULATION_CONTENT.initiallyUnlockedContentIds,
      ...specialistIds
    ],
    unlocks: SIMULATION_CONTENT.unlocks.filter((unlock) =>
      unlock.grantedContentIds.every(
        (contentId) => !specialistIds.has(
          contentId as BuildingDefinitionId
        )
      )
    )
  };
}

function rotateTo(
  controller: BuildController,
  direction: Direction
): void {
  while (controller.selectedDirection !== direction) {
    controller.rotateSelection(null);
  }
}

function outputTarget(
  anchor: GridPosition,
  direction: Direction
): GridPosition {
  const vector = DIRECTION_VECTORS[direction];
  return {
    x: anchor.x + vector.x,
    y: anchor.y + vector.y
  };
}
