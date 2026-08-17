import { describe, expect, it } from "vitest";
import { Simulation } from "../src";
import {
  COPPER_ID,
  createExtractionCoverageTestContent,
  DEEP_ID,
  DEEP_RESOURCE_ID,
  FOREST_ID,
  FORESTRY_ID,
  IRON_ID,
  resourcePlacement,
  SURFACE_ID
} from "./fixtures/test-extraction-coverage-content";

const ANCHOR = { x: 10, y: 20 };

describe("extraction coverage placement commands", () => {
  it("places forestry on one non-anchor source and rejects a second source", () => {
    const validContent = createExtractionCoverageTestContent([
      resourcePlacement({ x: 11, y: 21 }, FOREST_ID)
    ]);
    const valid = new Simulation(42, validContent);
    expect(
      valid.checkBuildingPlacement(FORESTRY_ID, ANCHOR, 0)
    ).toMatchObject({ ok: true });
    expect(
      valid.placeBuilding(FORESTRY_ID, ANCHOR, 0)
    ).toMatchObject({ ok: true });
    expect(valid.getBuilding({ x: 11, y: 21 })).toMatchObject({
      buildingId: FORESTRY_ID,
      position: ANCHOR
    });
    const encoded = valid.serializeSave();
    const restored = Simulation.fromSave(
      valid.toSave(),
      validContent
    );
    expect(restored.serializeSave()).toBe(encoded);
    expect(restored.getBuilding({ x: 11, y: 21 })).toMatchObject({
      buildingId: FORESTRY_ID,
      position: ANCHOR
    });
    const rotatedSave = valid.toSave();
    expect(() =>
      Simulation.fromSave(
        {
          ...rotatedSave,
          buildings: rotatedSave.buildings.map((building) => ({
            ...building,
            direction: 1
          }))
        },
        validContent
      )
    ).toThrow(/has no resource node/);
    expect(() => valid.snapshot()).not.toThrow();
    expect(() =>
      valid.buildingSnapshot({ x: 11, y: 21 })
    ).not.toThrow();
    expect(() =>
      valid.worldSnapshot({
        minX: 11,
        minY: 21,
        maxX: 11,
        maxY: 21
      })
    ).not.toThrow();
    expect(() => valid.tickSteps(1)).not.toThrow();

    const excessive = simulationWith([
      resourcePlacement({ x: 10, y: 20 }, FOREST_ID),
      resourcePlacement({ x: 11, y: 21 }, FOREST_ID)
    ]);
    expect(
      excessive.checkBuildingPlacement(FORESTRY_ID, ANCHOR, 0)
    ).toMatchObject({
      ok: false,
      reason: "extractor-needs-single-source",
      details: {
        actualSources: [
          {
            position: { x: 10, y: 20 },
            resourceNodeId: FOREST_ID
          },
          {
            position: { x: 11, y: 21 },
            resourceNodeId: FOREST_ID
          }
        ]
      }
    });
  });

  it("accepts same-node dual surface sources and rejects mixed sources", () => {
    const dual = simulationWith([
      resourcePlacement({ x: 10, y: 20 }, IRON_ID),
      resourcePlacement({ x: 10, y: 21 }, IRON_ID)
    ]);
    expect(
      dual.placeBuilding(SURFACE_ID, ANCHOR, 0)
    ).toMatchObject({ ok: true });
    expect(() => dual.tickSteps(1)).not.toThrow();

    const mixed = simulationWith([
      resourcePlacement({ x: 10, y: 20 }, IRON_ID),
      resourcePlacement({ x: 10, y: 21 }, COPPER_ID)
    ]);
    expect(
      mixed.checkBuildingPlacement(SURFACE_ID, ANCHOR, 0)
    ).toMatchObject({
      ok: false,
      reason: "extractor-mixed-resources"
    });
  });

  it("distinguishes wrong surface/deep resources", () => {
    const surfaceOnDeep = simulationWith([
      resourcePlacement(ANCHOR, DEEP_RESOURCE_ID)
    ]);
    expect(
      surfaceOnDeep.checkBuildingPlacement(
        SURFACE_ID,
        ANCHOR,
        0
      )
    ).toMatchObject({
      ok: false,
      reason: "extractor-wrong-resource"
    });

    const deepOnSurface = simulationWith([
      resourcePlacement({ x: 11, y: 21 }, IRON_ID)
    ]);
    expect(
      deepOnSurface.checkBuildingPlacement(DEEP_ID, ANCHOR, 0)
    ).toMatchObject({
      ok: false,
      reason: "extractor-wrong-resource"
    });
  });

  it("rejects rotation when the new footprint loses its source without mutation", () => {
    const simulation = simulationWith([
      resourcePlacement({ x: 10, y: 21 }, IRON_ID)
    ]);
    expect(
      simulation.placeBuilding(SURFACE_ID, ANCHOR, 0)
    ).toMatchObject({ ok: true });
    simulation.drainEvents();
    const before = simulation.serializeSave();

    expect(
      simulation.checkBuildingRotation({ x: 10, y: 21 }, 1)
    ).toMatchObject({
      ok: false,
      reason: "extractor-needs-resource"
    });
    expect(simulation.setDirection({ x: 10, y: 21 }, 1)).toBe(
      false
    );
    expect(simulation.serializeSave()).toBe(before);
    expect(simulation.drainEvents()).toEqual([]);
    expect(simulation.getBuilding({ x: 10, y: 21 })).toMatchObject({
      direction: 0,
      position: ANCHOR
    });
  });
});

function simulationWith(
  placements: Parameters<
    typeof createExtractionCoverageTestContent
  >[0]
): Simulation {
  return new Simulation(
    42,
    createExtractionCoverageTestContent(placements)
  );
}
