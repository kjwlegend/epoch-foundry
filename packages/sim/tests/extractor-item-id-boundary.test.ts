import { describe, expect, it } from "vitest";
import type { ExtractorBuilding } from "../src";
import type {
  ResolvedExtractorRuntimeSource
} from "../src/domain/extractor-source-resolution";
import {
  advanceExtractor
} from "../src/systems/extraction-system";

describe("extractor item ID boundary", () => {
  it("rejects an exhausted ID range before mutating cycle or FIFO", () => {
    const extractor: ExtractorBuilding = {
      buildingId: "building.extractor",
      kind: "extractor",
      position: { x: 4, y: 4 },
      direction: 0,
      sourceStates: [
        { position: { x: 4, y: 4 }, cycleTicks: 0 }
      ],
      outputQueue: []
    };
    const source: ResolvedExtractorRuntimeSource = {
      position: { x: 4, y: 4 },
      state: extractor.sourceStates[0]!,
      resourceNode: {
        id: "resource-node.test",
        outputItemId: "item.test",
        behavior: "source.continuous",
        extractionGroupId: "extraction-group.test",
        extractionProfiles: []
      },
      profile: {
        buildingId: "building.extractor",
        intervalTicks: 1,
        outputAmount: 1
      }
    };

    expect(() =>
      advanceExtractor(
        extractor,
        Number.MAX_SAFE_INTEGER,
        [source],
        3
      )
    ).toThrow("Extractor item ID range is exhausted");
    expect(extractor).toMatchObject({
      sourceStates: [{ cycleTicks: 0 }],
      outputQueue: []
    });
  });
});
