import type { BuildingSnapshot } from "@fluxloom/sim";
import { describe, expect, it } from "vitest";
import { currentBuildingOutput } from "../src/application/building-output-item";
import { building } from "./local-flow-test-fixtures";

describe("current building output", () => {
  it("projects the extractor FIFO head without mutating the queue", () => {
    const extractor = building(
      { x: -6, y: 0 },
      1,
      {
        runtimeKind: "extractor",
        itemId: "item.wood"
      }
    );
    if (extractor.kind !== "extractor") {
      throw new Error("Expected extractor fixture");
    }
    extractor.outputQueue.push({
      id: 2,
      itemId: "item.iron-ore",
      progress: 1_000
    });
    const before = JSON.stringify(extractor.outputQueue);

    expect(currentBuildingOutput(extractor)).toEqual({
      id: 1,
      itemId: "item.wood",
      progress: 1_000
    });
    expect(JSON.stringify(extractor.outputQueue)).toBe(before);
  });

  it.each([
    ["belt", "item.copper-ore"],
    ["tuner", "item.wood-plank"]
  ] as const)(
    "keeps the existing %s output slot projection",
    (kind, itemId) => {
      const snapshot = building(
        { x: 1, y: 1 },
        1,
        {
          runtimeKind: kind,
          itemId
        }
      ) as BuildingSnapshot;

      expect(currentBuildingOutput(snapshot)?.itemId).toBe(
        itemId
      );
    }
  );
});
