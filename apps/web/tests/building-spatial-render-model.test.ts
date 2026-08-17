import { describe, expect, it } from "vitest";
import { CONTENT_CATALOG } from "@fluxloom/content";
import type { BuildingSnapshot } from "@fluxloom/sim";
import {
  buildingSpatialRenderModel,
  isSpecializedExtractor,
  maximumBuildingAnchorReach
} from "../src/presentation/renderer/building-spatial-render-model";

describe("building spatial render model", () => {
  it("projects the complete rotated specialist footprint from content", () => {
    const building = extractorSnapshot(
      "building.extractor.surface-mine",
      { x: 5, y: 0 },
      3,
      [
        { x: 5, y: 0 },
        { x: 6, y: 0 }
      ]
    );

    expect(
      buildingSpatialRenderModel(building, CONTENT_CATALOG)
    ).toMatchObject({
      anchor: { x: 5, y: 0 },
      footprint: [
        { x: 5, y: 0 },
        { x: 6, y: 0 }
      ],
      outputTarget: { x: 4, y: 0 },
      sourcePositions: [
        { x: 5, y: 0 },
        { x: 6, y: 0 }
      ]
    });
  });

  it("classifies only the two current non-basic extractor bodies", () => {
    expect(
      isSpecializedExtractor(
        extractorSnapshot(
          "building.extractor.forestry",
          { x: 0, y: 0 },
          1,
          [{ x: 0, y: 0 }]
        )
      )
    ).toBe(true);
    expect(
      isSpecializedExtractor(
        extractorSnapshot(
          "building.extractor.surface-mine",
          { x: 0, y: 0 },
          1,
          [{ x: 0, y: 0 }]
        )
      )
    ).toBe(true);
    expect(
      isSpecializedExtractor(
        extractorSnapshot(
          "building.extractor",
          { x: 0, y: 0 },
          1,
          [{ x: 0, y: 0 }]
        )
      )
    ).toBe(false);
    expect(
      isSpecializedExtractor(
        extractorSnapshot(
          "building.extractor.future-specialist",
          { x: 0, y: 0 },
          1,
          [{ x: 0, y: 0 }]
        )
      )
    ).toBe(false);
    expect(
      maximumBuildingAnchorReach(CONTENT_CATALOG)
    ).toBe(1);
  });
});

function extractorSnapshot(
  buildingId: BuildingSnapshot["buildingId"],
  position: BuildingSnapshot["position"],
  direction: BuildingSnapshot["direction"],
  sources: readonly BuildingSnapshot["position"][]
): BuildingSnapshot {
  return {
    buildingId,
    kind: "extractor",
    position,
    direction,
    sourceStates: sources.map((source) => ({
      position: source,
      cycleTicks: 0
    })),
    outputQueue: [],
    diagnostic: {
      state: "collecting",
      reason: null,
      stateSinceTick: 0,
      stateDurationTicks: 0,
      blockedTicks: 0,
      lastRejection: null,
      recipeId: null,
      theoreticalRatePerMinute: 0,
      currentRatePerMinute: 0,
      progressPermille: 0,
      remainingTicks: 0
    }
  };
}
