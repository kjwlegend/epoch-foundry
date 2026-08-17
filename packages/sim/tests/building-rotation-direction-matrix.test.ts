import { describe, expect, it } from "vitest";
import {
  resolveBuildingSpatialLayout,
  Simulation,
  type Direction
} from "../src";
import {
  SPATIAL_TWO_BY_TWO_ID,
  TEST_SPATIAL_BUILDING_CONTENT
} from "./fixtures/test-spatial-building-content";

const ANCHOR = { x: 30, y: 30 };
const DIRECTIONS = [0, 1, 2, 3] as const;
const DEFINITION = requiredDefinition();

describe("multi-cell rotation direction matrix", () => {
  it.each(
    DIRECTIONS.map((from) => ({
      from,
      to: ((from + 1) % 4) as Direction
    }))
  )(
    "rotates complete footprint and output from $from to $to",
    ({ from, to }) => {
      const simulation = new Simulation(
        42,
        TEST_SPATIAL_BUILDING_CONTENT
      );
      const before = requiredLayout(from);
      const after = requiredLayout(to);
      expect(
        simulation.placeBuilding(
          SPATIAL_TWO_BY_TWO_ID,
          ANCHOR,
          from
        )
      ).toMatchObject({ ok: true });
      simulation.drainEvents();
      const commandCell =
        before.footprint[before.footprint.length - 1];
      if (!commandCell) throw new Error("Missing command cell");

      expect(
        simulation.checkBuildingRotation(commandCell, to)
      ).toEqual({
        ok: true,
        buildingId: SPATIAL_TWO_BY_TWO_ID,
        position: ANCHOR,
        from,
        to
      });
      expect(simulation.setDirection(commandCell, to)).toBe(true);

      for (const cell of after.footprint) {
        expect(simulation.getBuilding(cell)).toMatchObject({
          position: ANCHOR,
          direction: to
        });
      }
      for (const cell of before.footprint.filter(
        (candidate) =>
          !after.footprint.some(
            (occupied) =>
              occupied.x === candidate.x &&
              occupied.y === candidate.y
          )
      )) {
        expect(simulation.getBuilding(cell)).toBeNull();
      }
      expect(
        simulation.inspectOutputEdge(
          after.footprint[after.footprint.length - 1] ?? ANCHOR
        )
      ).toMatchObject({
        sourcePosition: ANCHOR,
        target: {
          kind: "empty",
          position: after.outputTarget
        }
      });
      expect(simulation.snapshot().buildingCounts).toMatchObject({
        [SPATIAL_TWO_BY_TWO_ID]: 1
      });
      expect(
        simulation.drainEvents().map(({ event }) => event)
      ).toEqual([
        {
          type: "building.rotated",
          buildingId: SPATIAL_TWO_BY_TWO_ID,
          position: ANCHOR,
          from,
          to
        }
      ]);
    }
  );
});

function requiredLayout(direction: Direction) {
  const result = resolveBuildingSpatialLayout(
    DEFINITION,
    ANCHOR,
    direction
  );
  if (!result.ok) throw new Error("Test layout is unsafe");
  return result.layout;
}

function requiredDefinition() {
  const definition =
    TEST_SPATIAL_BUILDING_CONTENT.buildings.find(
      ({ id }) => id === SPATIAL_TWO_BY_TWO_ID
    );
  if (!definition) {
    throw new Error(`Missing ${SPATIAL_TWO_BY_TWO_ID}`);
  }
  return definition;
}
