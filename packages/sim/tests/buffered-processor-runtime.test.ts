import { describe, expect, it } from "vitest";
import {
  bufferedTunerAccepts,
  bufferedTunerHasCompleteInput,
  type BufferedTunerBuilding
} from "../src/domain/buffered-processor-state";
import type { CompiledSimRecipeDefinition } from "../src/domain/compiled-simulation-content";
import { advanceBufferedTuner } from "../src/systems/processing-system";

const RECIPE: CompiledSimRecipeDefinition = {
  id: "recipe.test.buffered",
  processorBuildingIds: ["building.test.buffered-processor"],
  input: [
    { itemId: "item.test.a", amount: 2 },
    { itemId: "item.test.b", amount: 1 }
  ],
  output: [{ itemId: "item.test.product", amount: 2 }],
  inputItemId: "item.test.a",
  outputItemId: "item.test.product",
  durationTicks: 2
};

describe("deterministic buffered processor runtime", () => {
  it("accepts each declared input only to its stack limit", () => {
    const building = buffered();
    expect(bufferedTunerAccepts(building, "item.test.a", RECIPE)).toBe(true);
    expect(bufferedTunerAccepts(building, "item.test.unknown", RECIPE)).toBe(false);
    building.inputBuffer.push(item(2, "item.test.a"), item(1, "item.test.a"));
    expect(bufferedTunerAccepts(building, "item.test.a", RECIPE)).toBe(false);
    expect(bufferedTunerHasCompleteInput(building, RECIPE)).toBe(false);
    building.inputBuffer.push(item(3, "item.test.b"));
    expect(bufferedTunerHasCompleteInput(building, RECIPE)).toBe(true);
  });

  it("consumes multi-item input and preserves the lowest stable identities for output", () => {
    const building = buffered();
    building.inputBuffer.push(
      item(3, "item.test.b"),
      item(2, "item.test.a"),
      item(1, "item.test.a")
    );
    expect(advanceBufferedTuner(building, RECIPE, null)).toMatchObject({
      started: true,
      completed: false,
      recipe: RECIPE
    });
    expect(building.activeRecipeId).toBe(RECIPE.id);
    expect(building.inputBuffer).toEqual([]);
    expect(building.activeInputItems.map(({ id }) => id)).toEqual([2, 1, 3]);

    expect(advanceBufferedTuner(building, RECIPE, RECIPE)).toMatchObject({
      started: false,
      completed: true,
      recipe: RECIPE
    });
    expect(building.activeRecipeId).toBeNull();
    expect(building.activeInputItems).toEqual([]);
    expect(building.outputQueue).toEqual([
      { id: 1, itemId: "item.test.product", progress: 1000 },
      { id: 2, itemId: "item.test.product", progress: 1000 }
    ]);
  });

  it("does not start another batch while completed output is blocked", () => {
    const building = buffered();
    building.outputQueue.push(item(1, "item.test.product", 1000));
    building.inputBuffer.push(
      item(2, "item.test.a"),
      item(3, "item.test.a"),
      item(4, "item.test.b")
    );
    expect(advanceBufferedTuner(building, RECIPE, null)).toEqual({
      started: false,
      completed: false,
      recipe: null
    });
    expect(building.inputBuffer).toHaveLength(3);
  });
});

function buffered(): BufferedTunerBuilding {
  return {
    buildingId: "building.test.buffered-processor",
    kind: "tuner",
    position: { x: 0, y: 0 },
    direction: 0,
    item: null,
    processingTicks: 0,
    selectedRecipeId: RECIPE.id,
    activeRecipeId: null,
    inputBuffer: [],
    activeInputItems: [],
    outputQueue: []
  };
}

function item(
  id: number,
  itemId: `item.${string}`,
  progress = 0
) {
  return { id, itemId, progress };
}
