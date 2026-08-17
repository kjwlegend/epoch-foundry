import { describe, expect, it } from "vitest";
import {
  resolveBuildingPortTargets,
  validateBuildingSpatialContract,
  type Direction,
  type SimBuildingDefinition
} from "../src";
import { cloneBuilding } from "../src/domain/building-state";
import { createPlacedBuilding } from "../src/domain/building-placement";

const SPLITTER_DEFINITION: SimBuildingDefinition = {
  id: "building.test.precision-splitter",
  runtimeKind: "splitter",
  behavior: "transport.round-robin-splitter-v1",
  placeable: true,
  footprint: [{ right: 0, back: 0 }],
  ports: [
    {
      id: "input.back",
      kind: "input",
      side: "back",
      offset: { right: 0, back: 1 }
    },
    {
      id: "output.left",
      kind: "output",
      side: "left",
      offset: { right: -1, back: 0 }
    },
    {
      id: "output.right",
      kind: "output",
      side: "right",
      offset: { right: 1, back: 0 }
    }
  ],
  stats: {}
};

describe("precision splitter S1 port targets", () => {
  it("accepts the exact inactive one-back-input/two-side-output contract", () => {
    expect(() =>
      validateBuildingSpatialContract(
        SPLITTER_DEFINITION,
        SPLITTER_DEFINITION.id
      )
    ).not.toThrow();
  });

  it("constructs and clones an explicit splitter state with a local left cursor", () => {
    const placed = createPlacedBuilding(
      SPLITTER_DEFINITION,
      { x: 0, y: 0 },
      0
    );
    expect(placed).toEqual({
      buildingId: "building.test.precision-splitter",
      kind: "splitter",
      position: { x: 0, y: 0 },
      direction: 0,
      item: null,
      nextOutputPortId: "output.left"
    });

    if (placed.kind !== "splitter") {
      throw new Error("Expected splitter state");
    }
    placed.item = {
      id: 7,
      itemId: "item.raw-material",
      progress: 445
    };
    placed.nextOutputPortId = "output.right";
    const cloned = cloneBuilding(placed);
    expect(cloned).toEqual(placed);
    expect(cloned).not.toBe(placed);
    if (cloned.kind !== "splitter") {
      throw new Error("Expected cloned splitter state");
    }
    expect(cloned.item).not.toBe(placed.item);
  });

  it.each([
    {
      direction: 0 as Direction,
      targets: [
        ["input.back", 10, 21],
        ["output.left", 9, 20],
        ["output.right", 11, 20]
      ]
    },
    {
      direction: 1 as Direction,
      targets: [
        ["input.back", 9, 20],
        ["output.left", 10, 19],
        ["output.right", 10, 21]
      ]
    },
    {
      direction: 2 as Direction,
      targets: [
        ["input.back", 10, 19],
        ["output.left", 11, 20],
        ["output.right", 9, 20]
      ]
    },
    {
      direction: 3 as Direction,
      targets: [
        ["input.back", 11, 20],
        ["output.left", 10, 21],
        ["output.right", 10, 19]
      ]
    }
  ])(
    "resolves exact input/left/right targets for direction $direction",
    ({ direction, targets }) => {
      expect(
        resolveBuildingPortTargets(
          SPLITTER_DEFINITION,
          { x: 10, y: 20 },
          direction
        ).map((target) => [
          target.portId,
          target.position.x,
          target.position.y
        ])
      ).toEqual(targets);
    }
  );
});
