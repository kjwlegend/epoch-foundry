import { describe, expect, it } from "vitest";
import {
  CURRENT_SAVE_SCHEMA_VERSION,
  Simulation,
  type BuildingDefinitionId,
  type Direction,
  type SaveGame
} from "../src";
import {
  TEST_PRECISION_SPLITTER_ID,
  precisionSplitterTestContent
} from "./fixtures/test-precision-splitter-content";
import {
  TEST_RAW_ITEM_ID
} from "./fixtures/test-simulation-content";

const ANCHOR = { x: 8, y: 8 };

describe("placement port inspection", () => {
  it.each([
    {
      direction: 0 as Direction,
      ports: [
        ["input.back", 8, 9],
        ["output.left", 7, 8],
        ["output.right", 9, 8]
      ]
    },
    {
      direction: 1 as Direction,
      ports: [
        ["input.back", 7, 8],
        ["output.left", 8, 7],
        ["output.right", 8, 9]
      ]
    },
    {
      direction: 2 as Direction,
      ports: [
        ["input.back", 8, 7],
        ["output.left", 9, 8],
        ["output.right", 7, 8]
      ]
    },
    {
      direction: 3 as Direction,
      ports: [
        ["input.back", 9, 8],
        ["output.left", 8, 9],
        ["output.right", 8, 7]
      ]
    }
  ])(
    "returns stable three-port empty targets for direction $direction",
    ({ direction, ports }) => {
      const simulation = createSimulation();
      expect(
        simulation
          .inspectPlacementPorts(
            TEST_PRECISION_SPLITTER_ID,
            ANCHOR,
            direction
          )
          ?.map(({ portId, position, status }) => [
            portId,
            position.x,
            position.y,
            status
          ])
      ).toEqual(
        ports.map(([portId, x, y]) => [
          portId,
          x,
          y,
          "empty"
        ])
      );
    }
  );

  it("distinguishes connectable, full, wrong-side, unverified, and incompatible output targets", () => {
    const connectable = createSimulation();
    place(connectable, "building.belt", { x: 7, y: 8 }, 0);
    expect(status(connectable, "output.left")).toBe("connectable");

    const full = withFullBeltAt({ x: 7, y: 8 });
    expect(status(full, "output.left")).toBe("full");

    const wrongSide = createSimulation();
    place(
      wrongSide,
      "building.processor.test",
      { x: 7, y: 8 },
      0
    );
    expect(status(wrongSide, "output.left")).toBe(
      "wrong-input-side"
    );

    const unverified = createSimulation();
    place(
      unverified,
      "building.processor.test",
      { x: 7, y: 8 },
      3
    );
    expect(status(unverified, "output.left")).toBe("unverified");

    const incompatible = createSimulation();
    place(
      incompatible,
      "building.extractor",
      { x: -6, y: 0 },
      0
    );
    expect(
      incompatible.inspectPlacementPorts(
        TEST_PRECISION_SPLITTER_ID,
        { x: -5, y: 0 },
        0
      )?.find(({ portId }) => portId === "output.left")?.status
    ).toBe("incompatible");
  });

  it("checks whether an input neighbor really points at the candidate anchor", () => {
    const connected = createSimulation();
    place(connected, "building.belt", { x: 8, y: 9 }, 0);
    expect(status(connected, "input.back")).toBe("connectable");

    const facingAway = createSimulation();
    place(facingAway, "building.belt", { x: 8, y: 9 }, 2);
    expect(status(facingAway, "input.back")).toBe("incompatible");
  });

  it("fails closed for unknown content and unsafe input without mutating the world", () => {
    const simulation = createSimulation();
    const before = simulation.serializeSave();
    expect(
      simulation.inspectPlacementPorts(
        "building.unknown",
        ANCHOR,
        0
      )
    ).toBeNull();
    expect(
      simulation.inspectPlacementPorts(
        TEST_PRECISION_SPLITTER_ID,
        { x: Number.NaN, y: 8 },
        0
      )
    ).toBeNull();
    expect(simulation.serializeSave()).toBe(before);
  });
});

function createSimulation(): Simulation {
  return new Simulation(31, inspectionContent());
}

function place(
  simulation: Simulation,
  buildingId: BuildingDefinitionId,
  position: { readonly x: number; readonly y: number },
  direction: Direction
): void {
  expect(
    simulation.placeBuilding(buildingId, position, direction)
  ).toEqual(expect.objectContaining({ ok: true }));
}

function status(
  simulation: Simulation,
  portId: string
): string | undefined {
  return simulation
    .inspectPlacementPorts(
      TEST_PRECISION_SPLITTER_ID,
      ANCHOR,
      0
    )
    ?.find((port) => port.portId === portId)?.status;
}

function withFullBeltAt(
  position: { readonly x: number; readonly y: number }
): Simulation {
  const content = inspectionContent();
  const empty = new Simulation(31, content);
  place(empty, "building.belt", position, 0);
  const save = empty.toSave();
  const full: SaveGame = {
    ...save,
    schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
    nextItemId: 2,
    buildings: save.buildings.map((building) =>
      building.kind === "belt" &&
      building.position.x === position.x &&
      building.position.y === position.y
        ? {
            ...building,
            item: {
              id: 1,
              itemId: TEST_RAW_ITEM_ID,
              progress: 1_000
            }
          }
        : building
    )
  };
  return Simulation.fromSave(full, content);
}

function inspectionContent() {
  const content = precisionSplitterTestContent();
  return {
    ...content,
    unlocks: content.unlocks.filter(
      (unlock) =>
        !unlock.grantedContentIds.includes(
          "building.processor.test"
        )
    ),
    initiallyUnlockedContentIds: [
      ...content.initiallyUnlockedContentIds,
      "building.processor.test"
    ]
  };
}
