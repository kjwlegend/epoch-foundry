import { describe, expect, it } from "vitest";
import { Simulation } from "../src";
import {
  IRON_ID,
  resourcePlacement,
  SURFACE_ID
} from "./fixtures/test-extraction-coverage-content";
import {
  completedItem,
  extractorAt,
  FAR_EXTRACTOR_ANCHOR as ANCHOR,
  singleExtractorContent,
  singleExtractorSimulation,
  surfaceContent
} from "./fixtures/extractor-runtime-fixtures";

describe("extractor output diagnostics", () => {
  it("classifies another extractor at the output target as disconnected", () => {
    const content = singleExtractorContent({
      anchor: { x: 5, y: 0 },
      intervalTicks: 24,
      outputAmount: 1
    });
    const simulation = new Simulation(9988, {
      ...content,
      resourceDistribution: {
        ...content.resourceDistribution,
        fixedPlacements: [
          resourcePlacement({ x: 5, y: 0 }, "resource-node.material-source"),
          resourcePlacement({ x: 6, y: 0 }, "resource-node.material-source")
        ]
      }
    });
    expect(
      simulation.placeBuilding(
        "building.extractor",
        { x: 5, y: 0 },
        1
      )
    ).toMatchObject({ ok: true });
    expect(
      simulation.placeBuilding(
        "building.extractor",
        { x: 6, y: 0 },
        1
      )
    ).toMatchObject({ ok: true });

    simulation.tickSteps(24);

    expect(
      simulation.buildingSnapshot({ x: 5, y: 0 })?.diagnostic
    ).toMatchObject({
      state: "disconnected-output",
      reason: "no-receiver"
    });
    expect(
      simulation.inspectOutputEdge({ x: 5, y: 0 })
    ).toMatchObject({
      status: "disconnected",
      reason: "no-receiver"
    });
  });

  it("projects a queued head with no receiver as disconnected", () => {
    const simulation = singleExtractorSimulation({
      anchor: ANCHOR,
      intervalTicks: 1,
      outputAmount: 1
    });
    simulation.tickSteps(1);

    expect(
      simulation.buildingSnapshot(ANCHOR)?.diagnostic
    ).toMatchObject({
      state: "disconnected-output",
      reason: "no-receiver",
      currentRatePerMinute: 3
    });
    expect(extractorAt(simulation, ANCHOR).outputQueue).toEqual([
      completedItem(1)
    ]);
  });

  it("blocks with an unchanged FIFO head, then reports recovery once", () => {
    const simulation = singleExtractorSimulation({
      anchor: ANCHOR,
      intervalTicks: 1,
      outputAmount: 1
    });
    expect(
      simulation.placeBuilding(
        "building.belt",
        { x: 10, y: 19 },
        0
      )
    ).toMatchObject({ ok: true });
    simulation.drainEvents();

    simulation.tickSteps(41);
    expect(
      simulation.buildingSnapshot(ANCHOR)?.diagnostic
    ).toMatchObject({
      state: "blocked-output",
      reason: "target-full",
      blockedTicks: 40
    });
    expect(
      extractorAt(simulation, ANCHOR).outputQueue[0]
    ).toEqual(completedItem(2));
    expect(
      eventTypes(simulation).filter(
        (type) => type === "building.output-blocked"
      )
    ).toHaveLength(1);

    expect(
      simulation.removeBuilding({ x: 10, y: 19 })
    ).toBe(true);
    expect(
      simulation.buildingSnapshot(ANCHOR)?.diagnostic
    ).toMatchObject({
      state: "disconnected-output",
      reason: "no-receiver",
      blockedTicks: 0
    });
    expect(
      extractorAt(simulation, ANCHOR).outputQueue[0]
    ).toEqual(completedItem(2));
    expect(simulation.inspectOutputEdge(ANCHOR)).toMatchObject({
      status: "disconnected",
      reason: "no-receiver"
    });
    expect(eventTypes(simulation)).toEqual([
      "building.removed",
      "building.output-unblocked"
    ]);

    simulation.tickSteps(1);
    expect(eventTypes(simulation)).not.toContain(
      "building.output-unblocked"
    );
  });

  it("reports wrong input direction and recovers without reordering", () => {
    const content = unlockProcessor(
      singleExtractorContent({
        anchor: ANCHOR,
        intervalTicks: 1,
        outputAmount: 1
      })
    );
    const simulation = new Simulation(42, content);
    simulation.placeBuilding("building.extractor", ANCHOR, 0);
    simulation.placeBuilding(
      "building.processor.test",
      { x: 10, y: 19 },
      1
    );
    simulation.drainEvents();
    simulation.tickSteps(1);

    expect(
      simulation.buildingSnapshot(ANCHOR)?.diagnostic
    ).toMatchObject({
      state: "invalid-input",
      reason: "wrong-input-side"
    });
    expect(
      extractorAt(simulation, ANCHOR).outputQueue[0]
    ).toEqual(completedItem(1));

    expect(
      simulation.setDirection({ x: 10, y: 19 }, 0)
    ).toBe(true);
    simulation.drainEvents();
    simulation.tickSteps(1);
    expect(
      extractorAt(simulation, ANCHOR).outputQueue
    ).toEqual([completedItem(2)]);
    expect(
      simulation.buildingSnapshot(ANCHOR)?.diagnostic.state
    ).toBe("ready-to-output");
  });

  it("drops recent enqueue rate after a full FIFO freezes collection", () => {
    const simulation = singleExtractorSimulation({
      anchor: ANCHOR,
      intervalTicks: 1,
      outputAmount: 1
    });
    simulation.tickSteps(4);
    expect(
      simulation.buildingSnapshot(ANCHOR)?.diagnostic
        .currentRatePerMinute
    ).toBe(9);

    simulation.tickSteps(400);
    expect(
      simulation.buildingSnapshot(ANCHOR)?.diagnostic
        .currentRatePerMinute
    ).toBe(0);
  });
});

describe("extractor theoretical rates", () => {
  it("sums independent sources without rounding away precision", () => {
    const single = surfaceSimulation([
      resourcePlacement(ANCHOR, IRON_ID)
    ]);
    const dual = surfaceSimulation([
      resourcePlacement(ANCHOR, IRON_ID),
      resourcePlacement({ x: 10, y: 21 }, IRON_ID)
    ]);

    expect(
      single.buildingSnapshot(ANCHOR)?.diagnostic
        .theoreticalRatePerMinute
    ).toBeCloseTo(1200 / 18);
    expect(
      dual.buildingSnapshot(ANCHOR)?.diagnostic
        .theoreticalRatePerMinute
    ).toBeCloseTo((1200 / 18) * 2);
  });
});

function surfaceSimulation(
  placements: readonly ReturnType<typeof resourcePlacement>[]
) {
  const simulation = new Simulation(
    42,
    surfaceContent(placements, 18, 1)
  );
  const placed = simulation.placeBuilding(
    SURFACE_ID,
    ANCHOR,
    0
  );
  if (!placed.ok) throw new Error(placed.reason);
  return simulation;
}

function unlockProcessor(
  content: ReturnType<typeof singleExtractorContent>
) {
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

function eventTypes(simulation: Simulation) {
  return simulation
    .drainEvents()
    .map(({ event }) => event.type);
}
