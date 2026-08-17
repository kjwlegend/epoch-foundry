import { describe, expect, it } from "vitest";
import { Simulation } from "../src";
import {
  SPATIAL_ONE_BY_TWO_ID,
  TEST_SPATIAL_BUILDING_CONTENT
} from "./fixtures/test-spatial-building-content";

describe("building event isolation", () => {
  it("does not expose the authoritative anchor through placed events", () => {
    const simulation = new Simulation(
      42,
      TEST_SPATIAL_BUILDING_CONTENT
    );
    const anchor = { x: 10, y: 20 };
    expect(
      simulation.placeBuilding(
        SPATIAL_ONE_BY_TWO_ID,
        anchor,
        0
      )
    ).toMatchObject({ ok: true });

    const placed = simulation
      .drainEvents()
      .find(({ event }) => event.type === "building.placed");
    if (!placed || placed.event.type !== "building.placed") {
      throw new Error("Missing building.placed event");
    }
    const exposedPosition = placed.event.position as {
      x: number;
      y: number;
    };
    exposedPosition.x = 999;
    exposedPosition.y = 999;

    expect(simulation.getBuilding(anchor)).toMatchObject({
      position: anchor
    });
    expect(simulation.getBuilding({ x: 10, y: 21 })).toMatchObject({
      position: anchor
    });
    expect(simulation.toSave().buildings[0]?.position).toEqual(
      anchor
    );
    expect(
      simulation.removeBuilding({ x: 10, y: 21 })
    ).toBe(true);
  });
});
