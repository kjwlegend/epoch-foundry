import { describe, expect, it } from "vitest";
import {
  Simulation
} from "../src";
import {
  IRON_ID,
  resourcePlacement,
  SURFACE_ID
} from "./fixtures/test-extraction-coverage-content";
import {
  completedItem,
  extractedEvents,
  extractorAt,
  FAR_EXTRACTOR_ANCHOR as FAR_ANCHOR,
  singleExtractorContent,
  singleExtractorSimulation,
  startedSimulation,
  surfaceContent
} from "./fixtures/extractor-runtime-fixtures";

describe("extractor per-source cycles and finite FIFO", () => {
  it("creates only a complete batch on the interval tick", () => {
    const simulation = singleExtractorSimulation({
      anchor: FAR_ANCHOR,
      intervalTicks: 4,
      outputAmount: 3
    });
    simulation.drainEvents();

    simulation.tickSteps(3);
    expect(extractorAt(simulation, FAR_ANCHOR)).toMatchObject({
      sourceStates: [
        { position: FAR_ANCHOR, cycleTicks: 3 }
      ],
      outputQueue: []
    });

    simulation.tickSteps(1);
    const extractor = extractorAt(simulation, FAR_ANCHOR);
    expect(extractor.sourceStates[0]?.cycleTicks).toBe(0);
    expect(extractor.outputQueue).toEqual([
      completedItem(1),
      completedItem(2),
      completedItem(3)
    ]);
    expect(extractedEvents(simulation)).toHaveLength(3);
  });

  it("lets one newly enqueued head item transfer in the same tick", () => {
    const anchor = { x: -1, y: 0 };
    const simulation = singleExtractorSimulation({
      anchor,
      direction: 1,
      intervalTicks: 2,
      outputAmount: 3
    });
    simulation.drainEvents();

    simulation.tickSteps(2);

    expect(simulation.delivered).toBe(1);
    expect(extractorAt(simulation, anchor).outputQueue).toEqual([
      completedItem(2),
      completedItem(3)
    ]);
    expect(
      simulation.drainEvents().map(({ event }) => event.type)
    ).toEqual([
      "item.extracted",
      "item.extracted",
      "item.extracted",
      "item.delivered"
    ]);
  });

  it("freezes a source until its whole next batch fits", () => {
    const simulation = singleExtractorSimulation({
      anchor: FAR_ANCHOR,
      intervalTicks: 2,
      outputAmount: 2
    });
    simulation.drainEvents();
    simulation.tickSteps(4);

    expect(extractorAt(simulation, FAR_ANCHOR)).toMatchObject({
      sourceStates: [{ cycleTicks: 0 }],
      outputQueue: [completedItem(1), completedItem(2)]
    });
    expect(
      simulation.placeBuilding(
        "building.belt",
        { x: 10, y: 19 },
        0
      )
    ).toMatchObject({ ok: true });
    simulation.drainEvents();

    simulation.tickSteps(1);
    expect(extractorAt(simulation, FAR_ANCHOR)).toMatchObject({
      sourceStates: [{ cycleTicks: 0 }],
      outputQueue: [completedItem(2)]
    });
    simulation.tickSteps(1);
    expect(
      extractorAt(simulation, FAR_ANCHOR).sourceStates[0]
        ?.cycleTicks
    ).toBe(1);
    simulation.tickSteps(1);
    expect(extractorAt(simulation, FAR_ANCHOR)).toMatchObject({
      sourceStates: [{ cycleTicks: 0 }],
      outputQueue: [
        completedItem(2),
        completedItem(3),
        completedItem(4)
      ]
    });
  });

  it("orders dual sources by y-x and gives each item a stable ID", () => {
    const content = surfaceContent(
      [
        resourcePlacement({ x: 10, y: 21 }, IRON_ID),
        resourcePlacement({ x: 10, y: 20 }, IRON_ID)
      ],
      1,
      1
    );
    const simulation = new Simulation(42, content);
    expect(
      simulation.placeBuilding(SURFACE_ID, FAR_ANCHOR, 0)
    ).toMatchObject({ ok: true });
    simulation.drainEvents();

    simulation.tickSteps(1);
    expect(extractorAt(simulation, FAR_ANCHOR)).toMatchObject({
      sourceStates: [
        { position: { x: 10, y: 20 }, cycleTicks: 0 },
        { position: { x: 10, y: 21 }, cycleTicks: 0 }
      ],
      outputQueue: [completedItem(1), completedItem(2)]
    });
    expect(extractedEvents(simulation)).toHaveLength(2);

    simulation.tickSteps(1);
    expect(
      extractorAt(simulation, FAR_ANCHOR).outputQueue
    ).toEqual([
      completedItem(1),
      completedItem(2),
      completedItem(3)
    ]);
    expect(extractedEvents(simulation)).toHaveLength(1);
  });

  it("preserves retained source progress and FIFO across rotation", () => {
    const content = surfaceContent(
      [resourcePlacement(FAR_ANCHOR, IRON_ID)],
      4,
      1
    );
    const simulation = new Simulation(42, content);
    simulation.placeBuilding(SURFACE_ID, FAR_ANCHOR, 0);
    simulation.tickSteps(6);
    const before = extractorAt(simulation, FAR_ANCHOR);
    expect(before).toMatchObject({
      sourceStates: [{ position: FAR_ANCHOR, cycleTicks: 2 }],
      outputQueue: [completedItem(1)]
    });

    expect(simulation.setDirection(FAR_ANCHOR, 1)).toBe(true);
    const after = extractorAt(simulation, FAR_ANCHOR);
    expect(after.direction).toBe(1);
    expect(after.sourceStates).toEqual(before.sourceStates);
    expect(after.outputQueue).toEqual(before.outputQueue);
  });

  it("atomically rejects rotation onto a different valid source", () => {
    const southSource = { x: 10, y: 21 };
    const northSource = { x: 10, y: 19 };
    const content = surfaceContent(
      [
        resourcePlacement(southSource, IRON_ID),
        resourcePlacement(northSource, IRON_ID)
      ],
      4,
      1
    );
    const simulation = new Simulation(42, content);
    simulation.placeBuilding(SURFACE_ID, FAR_ANCHOR, 0);
    simulation.tickSteps(2);
    simulation.drainEvents();
    const before = extractorAt(simulation, FAR_ANCHOR);

    expect(
      simulation.checkBuildingRotation(FAR_ANCHOR, 2)
    ).toMatchObject({
      ok: false,
      reason: "extractor-needs-resource"
    });
    expect(simulation.setDirection(FAR_ANCHOR, 2)).toBe(false);
    expect(extractorAt(simulation, FAR_ANCHOR)).toEqual(before);
    expect(simulation.drainEvents()).toEqual([]);
  });

  it("drops the FIFO once when removed through a secondary cell", () => {
    const content = surfaceContent(
      [
        resourcePlacement(FAR_ANCHOR, IRON_ID),
        resourcePlacement({ x: 10, y: 21 }, IRON_ID)
      ],
      1,
      1
    );
    const simulation = new Simulation(42, content);
    simulation.placeBuilding(SURFACE_ID, FAR_ANCHOR, 0);
    simulation.tickSteps(1);
    simulation.drainEvents();

    expect(
      simulation.removeBuilding({ x: 10, y: 21 })
    ).toBe(true);
    expect(simulation.getBuilding(FAR_ANCHOR)).toBeNull();
    expect(
      simulation.drainEvents().map(({ event }) => event.type)
    ).toEqual(["building.removed"]);
  });
});

describe("extractor state projection and deterministic chunks", () => {
  it.each([
    ["source.continuous", "collecting"],
    ["source.renewing-batch", "regrowing"],
    ["source.fixed-batch", "collecting"],
    ["source.deep", "deep-extracting"]
  ] as const)(
    "projects %s as %s while its FIFO is empty",
    (behavior, expectedState) => {
      const simulation = singleExtractorSimulation({
        anchor: FAR_ANCHOR,
        intervalTicks: 20,
        outputAmount: 1,
        behavior
      });
      expect(
        simulation.buildingSnapshot(FAR_ANCHOR)?.diagnostic.state
      ).toBe(expectedState);
    }
  );

  it("matches per-tick, accelerated, paused, and mixed chunk execution", () => {
    const content = singleExtractorContent({
      anchor: FAR_ANCHOR,
      intervalTicks: 7,
      outputAmount: 2
    });
    const perTick = startedSimulation(content, FAR_ANCHOR);
    const accelerated = startedSimulation(content, FAR_ANCHOR);

    accelerated.advance(0);
    for (let tick = 0; tick < 2_000; tick += 1) {
      perTick.tickSteps(1);
    }
    for (let chunk = 0; chunk < 250; chunk += 1) {
      accelerated.advance(8 / 20);
    }

    expect(extractorAt(accelerated, FAR_ANCHOR)).toEqual(
      extractorAt(perTick, FAR_ANCHOR)
    );
    expect(accelerated.drainEvents()).toEqual(
      perTick.drainEvents()
    );
  });
});
