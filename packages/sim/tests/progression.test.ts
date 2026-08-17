import { describe, expect, it } from "vitest";
import {
  Simulation,
  type BuildingDefinitionId,
  type SaveGame
} from "../src";
import {
  TEST_PROCESSED_ITEM_ID,
  TEST_RAW_ITEM_ID,
  TEST_SIMULATION_CONTENT
} from "./fixtures/test-simulation-content";

describe("P1 progression and sustained throughput", () => {
  it("keeps one converter below the 45/min objective", () => {
    const simulation = createThroughputCampaign();
    placeWestLine(simulation);

    simulation.tickSteps(2_000);

    expect(
      simulation.snapshot().deliveryRatePerMinuteByItem[
        TEST_PROCESSED_ITEM_ID
      ]
    ).toBeLessThan(45);
    expect(
      simulation.snapshot().progression.currentObjective
    ).toMatchObject({
      kind: "delivery.sustained-rate",
      finished: false,
      qualifiedTicks: 0
    });
  });

  it("completes only after two lines sustain 45/min for 400 ticks", () => {
    const simulation = createThroughputCampaign();
    placeWestLine(simulation);
    placeNorthEastLine(simulation);

    simulation.tickSteps(650);
    const underway = simulation.snapshot();
    expect(
      underway.deliveryRatePerMinuteByItem[
        TEST_PROCESSED_ITEM_ID
      ]
    ).toBeGreaterThanOrEqual(45);
    expect(underway.progression.currentObjective.finished).toBe(false);

    simulation.tickSteps(500);
    const completed = simulation.snapshot();
    expect(completed.progression.currentObjective).toMatchObject({
      id: "objective.chapter-01.sustained-throughput",
      kind: "delivery.sustained-rate",
      finished: true,
      qualifiedTicks: 400
    });
    expect(
      simulation
        .drainEvents()
        .some(
          ({ event }) =>
            event.type === "objective.completed" &&
            event.objectiveId ===
              "objective.chapter-01.sustained-throughput"
        )
    ).toBe(true);
  });

  it("preserves sustained and grace state across a save round trip", () => {
    const simulation = createThroughputCampaign();
    placeWestLine(simulation);
    placeNorthEastLine(simulation);
    simulation.tickSteps(650);

    const restored = Simulation.fromSave(
      simulation.toSave(),
      TEST_SIMULATION_CONTENT
    );
    expect(restored.toSave()).toEqual(simulation.toSave());

    simulation.tickSteps(20);
    restored.tickSteps(20);
    expect(restored.toSave()).toEqual(simulation.toSave());
  });

  it("emits stable rate edge events for feedback", () => {
    const simulation = createThroughputCampaign();
    const save = simulation.toSave();
    const primed = Simulation.fromSave(
      {
        ...save,
        tick: 1_000,
        delivered: 15,
        deliveredByItem: {
          [TEST_PROCESSED_ITEM_ID]: 15,
          [TEST_RAW_ITEM_ID]: 0
        },
        deliveryRecords: Array.from(
          { length: 15 },
          () => ({
            tick: 601,
            itemId: TEST_PROCESSED_ITEM_ID
          })
        ),
        progression: {
          ...save.progression,
          sustainedObjectives:
            save.progression.sustainedObjectives.map((state) => ({
              ...state,
              qualifiedTicks: 10,
              graceTicks: 0
            }))
        }
      },
      TEST_SIMULATION_CONTENT
    );

    primed.tickSteps(1);
    expect(
      primed.drainEvents().map(({ event }) => event.type)
    ).toContain("objective.rate-grace-started");
    expect(
      primed.snapshot().progression.currentObjective
    ).toMatchObject({
      qualifiedTicks: 10,
      graceTicks: 1
    });

    primed.tickSteps(20);
    expect(
      primed.drainEvents().map(({ event }) => event.type)
    ).toContain("objective.rate-reset");
  });

  it("evaluates tutorial completion from injected content definitions", () => {
    const content = {
      ...TEST_SIMULATION_CONTENT,
      tutorialSteps:
        TEST_SIMULATION_CONTENT.tutorialSteps.map(
          (step, index) =>
            index === 0
              ? {
                  ...step,
                  completion: {
                    kind: "building.count" as const,
                    buildingId: "building.belt" as const,
                    amount: 1
                  }
                }
              : step
        )
    };
    const simulation = new Simulation(9988, content);

    expect(
      simulation.placeBuilding(
        "building.belt",
        { x: 4, y: 4 },
        1
      )
    ).toMatchObject({ ok: true });
    simulation.tickSteps(1);

    expect(
      simulation.snapshot().progression.tutorialStepId
    ).toBe("tutorial.place-extractor");
  });
});

function createThroughputCampaign(): Simulation {
  const base = new Simulation(
    9988,
    TEST_SIMULATION_CONTENT
  ).toSave();
  const save: SaveGame = {
    ...base,
    progression: {
      ...base.progression,
      completedObjectiveIds: [
        "objective.chapter-01.processed-delivery",
        "objective.chapter-01.raw-delivery"
      ],
      currentObjectiveId:
        "objective.chapter-01.sustained-throughput",
      unlockedContentIds: [
        ...base.progression.unlockedContentIds,
        "building.processor.test"
      ],
      tutorialStepId: "tutorial.build-parallel-line"
    }
  };
  return Simulation.fromSave(save, TEST_SIMULATION_CONTENT);
}

function placeWestLine(simulation: Simulation): void {
  place(simulation, "building.extractor", -6, 0, 1);
  place(simulation, "building.belt", -5, 0, 1);
  place(simulation, "building.processor.test", -4, 0, 1);
  for (let x = -3; x <= -1; x += 1) {
    place(simulation, "building.belt", x, 0, 1);
  }
}

function placeNorthEastLine(simulation: Simulation): void {
  place(simulation, "building.extractor", 5, -4, 3);
  place(simulation, "building.belt", 4, -4, 3);
  place(simulation, "building.processor.test", 3, -4, 3);
  place(simulation, "building.belt", 2, -4, 3);
  place(simulation, "building.belt", 1, -4, 2);
  for (let y = -3; y <= -2; y += 1) {
    place(simulation, "building.belt", 1, y, 2);
  }
  place(simulation, "building.belt", 1, -1, 3);
  place(simulation, "building.belt", 0, -1, 2);
}

function place(
  simulation: Simulation,
  buildingId: BuildingDefinitionId,
  x: number,
  y: number,
  direction: 0 | 1 | 2 | 3
): void {
  expect(
    simulation.placeBuilding(buildingId, { x, y }, direction)
  ).toMatchObject({ ok: true });
}
