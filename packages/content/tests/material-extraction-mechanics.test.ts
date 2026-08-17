import { describe, expect, it } from "vitest";
import { Simulation } from "@fluxloom/sim";
import {
  MVP_SCENARIO,
  MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
  MVP_SIMULATION_CONTENT
} from "../src";
import {
  BATCH_TRANSFER_REPRESENTATIVES,
  DUAL_SURFACE_CASES,
  MATERIAL_PROFILE_CASES,
  extractionRuntimeContent
} from "./fixtures/material-runtime-cases";

describe("production extraction mechanism matrix", () => {
  it("maps all active profiles to batch groups with 1/2/3 representatives", () => {
    expect(
      MATERIAL_PROFILE_CASES.map(({ key, mechanism }) => ({
        key,
        mechanism
      }))
    ).toHaveLength(9);
    expect(
      new Set(
        BATCH_TRANSFER_REPRESENTATIVES.map(
          ({ outputAmount }) => outputAmount
        )
      )
    ).toEqual(new Set([1, 2, 3]));
  });

  it.each(BATCH_TRANSFER_REPRESENTATIVES)(
    "$mechanism uses same-tick head transfer for batch $outputAmount",
    (entry) => {
      const position = hqAdjacentPosition();
      const simulation = new Simulation(
        9988,
        hqDeliveryContent({
          position,
          resourceNodeId: entry.resourceNodeId
        }),
        MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS
      );
      expect(
        simulation.placeBuilding(
          entry.buildingId,
          position,
          1
        )
      ).toMatchObject({ ok: true });
      simulation.drainEvents();

      simulation.tickSteps(entry.intervalTicks);

      expect(simulation.delivered).toBe(1);
      const extractor = requiredExtractor(simulation, position);
      expect(extractor.outputQueue).toHaveLength(
        entry.outputAmount - 1
      );
      expect(
        simulation.drainEvents().map(({ event }) => event.type)
      ).toEqual([
        ...Array(entry.outputAmount).fill("item.extracted"),
        "item.delivered"
      ]);
    }
  );

  it("freezes a complete coal batch until all three slots recover", () => {
    const coal = BATCH_TRANSFER_REPRESENTATIVES[2];
    const position = hqAdjacentPosition();
    const simulation = new Simulation(
      9988,
      hqDeliveryContent({
        position,
        resourceNodeId: coal.resourceNodeId
      }),
      MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS
    );
    simulation.placeBuilding(coal.buildingId, position, 1);
    simulation.tickSteps(coal.intervalTicks);

    expect(requiredExtractor(simulation, position)).toMatchObject({
      sourceStates: [{ cycleTicks: 0 }],
      outputQueue: [{ id: 2 }, { id: 3 }]
    });
    simulation.tickSteps(1);
    expect(requiredExtractor(simulation, position)).toMatchObject({
      sourceStates: [{ cycleTicks: 0 }],
      outputQueue: [{ id: 3 }]
    });
    simulation.tickSteps(1);
    expect(requiredExtractor(simulation, position)).toMatchObject({
      sourceStates: [{ cycleTicks: 0 }],
      outputQueue: []
    });
    simulation.tickSteps(1);
    expect(requiredExtractor(simulation, position)).toMatchObject({
      sourceStates: [{ cycleTicks: 1 }],
      outputQueue: []
    });
  });

  it.each(DUAL_SURFACE_CASES)(
    "$key binds two production sources in y-x FIFO order",
    (entry) => {
      const simulation = new Simulation(
        9988,
        extractionRuntimeContent()
      );
      expect(
        simulation.placeBuilding(
          "building.extractor.surface-mine",
          entry.position,
          entry.direction
        )
      ).toMatchObject({ ok: true });

      simulation.tickSteps(entry.intervalTicks - 1);
      expect(
        requiredExtractor(simulation, entry.position)
          .sourceStates
      ).toEqual(
        entry.sources.map((position) => ({
          position,
          cycleTicks: entry.intervalTicks - 1
        }))
      );
      simulation.tickSteps(1);

      const extractor = requiredExtractor(
        simulation,
        entry.position
      );
      const produced = Math.min(
        3,
        entry.outputAmount * entry.sources.length
      );
      expect(extractor.outputQueue).toEqual(
        Array.from({ length: produced }, (_, index) => ({
          id: index + 1,
          itemId: entry.itemId,
          progress: 1_000
        }))
      );
      expect(extractor.sourceStates).toEqual(
        entry.sources.map((position, index) => ({
          position,
          cycleTicks:
            entry.outputAmount === 3 && index === 1
              ? entry.intervalTicks - 1
              : 0
        }))
      );
      expect(
        simulation.buildingSnapshot(entry.position)?.diagnostic
          .theoreticalRatePerMinute
      ).toBeCloseTo(
        (1_200 * entry.outputAmount * 2) /
          entry.intervalTicks
      );
    }
  );

  it("drops the 400-tick enqueue rate after a full queue freezes", () => {
    const position = { x: 0, y: 9 };
    const simulation = new Simulation(
      9988,
      extractionRuntimeContent()
    );
    simulation.placeBuilding(
      "building.extractor",
      position,
      1
    );
    simulation.tickSteps(100);
    expect(
      simulation.buildingSnapshot(position)?.diagnostic
    ).toMatchObject({
      state: "disconnected-output",
      currentRatePerMinute: 9
    });

    simulation.tickSteps(400);
    expect(
      simulation.buildingSnapshot(position)?.diagnostic
        .currentRatePerMinute
    ).toBe(0);
    expect(requiredExtractor(simulation, position)).toMatchObject({
      sourceStates: [{ cycleTicks: 0 }],
      outputQueue: [{ id: 1 }, { id: 2 }, { id: 3 }]
    });
  });

  it("keeps a mixed production layout identical at 1x/2x/4x chunks", () => {
    const single = deterministicScenario();
    const double = deterministicScenario();
    const quadruple = deterministicScenario();
    quadruple.advance(0);

    for (let tick = 0; tick < 2_000; tick += 1) {
      single.tickSteps(1);
    }
    for (let tick = 0; tick < 1_000; tick += 1) {
      double.tickSteps(2);
    }
    for (let tick = 0; tick < 500; tick += 1) {
      quadruple.tickSteps(4);
    }

    expect(double.serializeSave()).toBe(single.serializeSave());
    expect(quadruple.serializeSave()).toBe(
      single.serializeSave()
    );
    const singleEvents = single.drainEvents();
    expect(double.drainEvents()).toEqual(singleEvents);
    expect(quadruple.drainEvents()).toEqual(singleEvents);
  });
});

function hqAdjacentPosition() {
  return {
    x: MVP_SCENARIO.hub.position.x - MVP_SCENARIO.hub.clearanceRadius,
    y: MVP_SCENARIO.hub.position.y
  };
}

function hqDeliveryContent(
  fixedResource: Parameters<typeof extractionRuntimeContent>[0]
) {
  return {
    ...extractionRuntimeContent(fixedResource),
    contentVersion: MVP_SIMULATION_CONTENT.contentVersion,
    rulesetVersion: MVP_SIMULATION_CONTENT.rulesetVersion
  };
}

function deterministicScenario(): Simulation {
  const simulation = new Simulation(
    9988,
    extractionRuntimeContent()
  );
  const commands = [
    ["building.extractor.forestry", -6, 0, 1],
    ["building.extractor.surface-mine", 5, 0, 3],
    ["building.extractor.surface-mine", 0, -9, 2],
    ["building.extractor.surface-mine", 0, 9, 0],
    ["building.extractor", 13, 0, 3]
  ] as const;
  for (const [buildingId, x, y, direction] of commands) {
    const placed = simulation.placeBuilding(
      buildingId,
      { x, y },
      direction
    );
    if (!placed.ok) throw new Error(`${buildingId}: ${placed.reason}`);
  }
  simulation.drainEvents();
  return simulation;
}

function requiredExtractor(
  simulation: Simulation,
  position: { readonly x: number; readonly y: number }
) {
  const building = simulation.getBuilding(position);
  if (!building || building.kind !== "extractor") {
    throw new Error("Expected extractor");
  }
  return building;
}
