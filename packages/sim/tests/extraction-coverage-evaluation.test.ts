import { describe, expect, it } from "vitest";
import {
  compileSimulationContent,
  evaluateExtractionCoverage,
  resolveBuildingSpatialLayout,
  type BuildingDefinitionId,
  type Direction,
  type GridPosition,
  type SimulationContent
} from "../src";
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

describe("extraction coverage evaluation", () => {
  it("uses only the anchor for an anchor-scoped extractor", () => {
    const content = createExtractionCoverageTestContent([
      resourcePlacement({ x: 10, y: 21 }, FOREST_ID)
    ]);
    expect(evaluate(content, "building.extractor", ANCHOR)).toMatchObject({
      ok: false,
      reason: "extractor-needs-resource",
      actualSources: []
    });
  });

  it.each([
    { x: 10, y: 20 },
    { x: 11, y: 20 },
    { x: 10, y: 21 },
    { x: 11, y: 21 }
  ])("accepts one forestry source at footprint cell $x,$y", (source) => {
    const content = createExtractionCoverageTestContent([
      resourcePlacement(source, FOREST_ID)
    ]);
    expect(evaluate(content, FORESTRY_ID, ANCHOR)).toEqual({
      ok: true,
      sources: [
        {
          position: source,
          resourceNodeId: FOREST_ID
        }
      ],
      supportedResourceNodeIds: [FOREST_ID]
    });
  });

  it("rejects too many forestry sources before compatibility checks", () => {
    const content = createExtractionCoverageTestContent([
      resourcePlacement({ x: 11, y: 21 }, IRON_ID),
      resourcePlacement({ x: 10, y: 20 }, FOREST_ID)
    ]);
    expect(evaluate(content, FORESTRY_ID, ANCHOR)).toMatchObject({
      ok: false,
      reason: "extractor-needs-single-source",
      actualSources: [
        {
          position: { x: 10, y: 20 },
          resourceNodeId: FOREST_ID
        },
        {
          position: { x: 11, y: 21 },
          resourceNodeId: IRON_ID
        }
      ]
    });
  });

  it("accepts one or two same-node surface sources in stable order", () => {
    const single = createExtractionCoverageTestContent([
      resourcePlacement({ x: 10, y: 21 }, IRON_ID)
    ]);
    expect(evaluate(single, SURFACE_ID, ANCHOR)).toMatchObject({
      ok: true,
      sources: [
        {
          position: { x: 10, y: 21 },
          resourceNodeId: IRON_ID
        }
      ]
    });

    const dual = createExtractionCoverageTestContent([
      resourcePlacement({ x: 10, y: 21 }, IRON_ID),
      resourcePlacement({ x: 10, y: 20 }, IRON_ID)
    ]);
    expect(evaluate(dual, SURFACE_ID, ANCHOR)).toMatchObject({
      ok: true,
      sources: [
        {
          position: { x: 10, y: 20 },
          resourceNodeId: IRON_ID
        },
        {
          position: { x: 10, y: 21 },
          resourceNodeId: IRON_ID
        }
      ],
      supportedResourceNodeIds: [COPPER_ID, IRON_ID]
    });
  });

  it("distinguishes mixed supported nodes from an unsupported node", () => {
    const mixed = createExtractionCoverageTestContent([
      resourcePlacement({ x: 10, y: 20 }, IRON_ID),
      resourcePlacement({ x: 10, y: 21 }, COPPER_ID)
    ]);
    expect(evaluate(mixed, SURFACE_ID, ANCHOR)).toMatchObject({
      ok: false,
      reason: "extractor-mixed-resources"
    });
    const wrong = createExtractionCoverageTestContent([
      resourcePlacement({ x: 10, y: 20 }, DEEP_RESOURCE_ID)
    ]);
    expect(evaluate(wrong, SURFACE_ID, ANCHOR)).toMatchObject({
      ok: false,
      reason: "extractor-wrong-resource",
      actualSources: [
        {
          position: ANCHOR,
          resourceNodeId: DEEP_RESOURCE_ID
        }
      ]
    });
  });

  it("accepts deep coverage at a non-anchor cell and rejects surface input", () => {
    const valid = createExtractionCoverageTestContent([
      resourcePlacement({ x: 11, y: 21 }, DEEP_RESOURCE_ID)
    ]);
    expect(evaluate(valid, DEEP_ID, ANCHOR)).toMatchObject({
      ok: true,
      sources: [
        {
          position: { x: 11, y: 21 },
          resourceNodeId: DEEP_RESOURCE_ID
        }
      ]
    });
    const wrong = createExtractionCoverageTestContent([
      resourcePlacement({ x: 11, y: 21 }, IRON_ID)
    ]);
    expect(evaluate(wrong, DEEP_ID, ANCHOR)).toMatchObject({
      ok: false,
      reason: "extractor-wrong-resource"
    });
  });

  it("uses rotated footprint cells and enforces minSources", () => {
    const rotated = createExtractionCoverageTestContent([
      resourcePlacement({ x: 9, y: 20 }, IRON_ID)
    ]);
    expect(evaluate(rotated, SURFACE_ID, ANCHOR, 1)).toMatchObject({
      ok: true,
      sources: [
        {
          position: { x: 9, y: 20 },
          resourceNodeId: IRON_ID
        }
      ]
    });

    const requiresTwo = createExtractionCoverageTestContent(
      [resourcePlacement({ x: 10, y: 20 }, IRON_ID)],
      2
    );
    expect(evaluate(requiresTwo, SURFACE_ID, ANCHOR)).toMatchObject({
      ok: false,
      reason: "extractor-needs-resource"
    });
  });

  it("returns an empty success for non-extractor definitions", () => {
    const content = createExtractionCoverageTestContent([]);
    expect(evaluate(content, "building.belt", ANCHOR)).toEqual({
      ok: true,
      sources: [],
      supportedResourceNodeIds: []
    });
  });
});

function evaluate(
  content: SimulationContent,
  buildingId: BuildingDefinitionId,
  anchor: GridPosition,
  direction: Direction = 0
) {
  const compiled = compileSimulationContent(content);
  const definition = compiled.buildingDefinitionById.get(buildingId);
  if (!definition) throw new Error(`Missing ${buildingId}`);
  const layout = resolveBuildingSpatialLayout(
    definition,
    anchor,
    direction
  );
  if (!layout.ok) throw new Error("Test layout is unsafe");
  return evaluateExtractionCoverage(
    definition,
    layout.layout,
    42,
    content,
    compiled
  );
}
