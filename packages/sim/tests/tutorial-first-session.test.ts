import { Simulation, type SimulationContent } from "../src";
import {
  createInitialProgression,
  evaluateProgression,
  recordTutorialAction
} from "../src/systems/progression-system";
import { describe, expect, it } from "vitest";
import {
  TEST_PROCESSED_ITEM_ID,
  TEST_RAW_ITEM_ID,
  TEST_SIMULATION_CONTENT
} from "./fixtures/test-simulation-content";

const FIRST_TECHNOLOGY_ID =
  "technology.fireseed.gather.01-habitat-reading" as const;

describe("first-session tutorial progression", () => {
  it("round-trips the new first-session facts through the save schema", () => {
    const simulation = new Simulation(1042, TEST_SIMULATION_CONTENT);
    simulation.recordTutorialAction({
      type: "panel.opened",
      panelId: "assets"
    });
    simulation.recordTutorialAction({
      type: "belt.dragged",
      buildingId: "building.belt"
    });
    simulation.recordTutorialAction({
      type: "building.rotated",
      buildingId: "building.belt"
    });

    const restored = Simulation.fromSave(
      simulation.toSave(),
      TEST_SIMULATION_CONTENT
    );
    expect(restored.toSave().progression.tutorialFacts).toEqual([
      {
        type: "belt.dragged",
        buildingId: "building.belt"
      },
      {
        type: "building.rotated",
        buildingId: "building.belt"
      },
      {
        type: "panel.opened",
        panelId: "assets"
      }
    ]);
  });

  it("advances panel, drag, rotate, and technology steps only from authoritative facts", () => {
    const content: SimulationContent = {
      ...TEST_SIMULATION_CONTENT,
      tutorialSteps: [
        {
          id: "tutorial.first.open-build-catalog",
          completion: {
            kind: "tutorial.fact",
            fact: {
              type: "panel.opened",
              panelId: "build-catalog"
            }
          }
        },
        {
          id: "tutorial.first.drag-belt",
          completion: {
            kind: "tutorial.fact",
            fact: {
              type: "belt.dragged",
              buildingId: "building.belt"
            }
          }
        },
        {
          id: "tutorial.first.rotate-belt",
          completion: {
            kind: "tutorial.fact",
            fact: {
              type: "building.rotated",
              buildingId: "building.belt"
            }
          }
        },
        {
          id: "tutorial.first.complete-technology",
          completion: {
            kind: "technology.completed",
            technologyId: FIRST_TECHNOLOGY_ID
          }
        },
        {
          id: "tutorial.first.complete",
          completion: { kind: "none" }
        }
      ]
    };
    const state = createInitialProgression(content);
    const inputs = {
      deliveredByItem: {
        [TEST_RAW_ITEM_ID]: 0,
        [TEST_PROCESSED_ITEM_ID]: 0
      },
      deliveryRatePerMinuteByItem: {
        [TEST_RAW_ITEM_ID]: 0,
        [TEST_PROCESSED_ITEM_ID]: 0
      },
      buildingCounts: {},
      completedTechnologyIds: [] as readonly `technology.${string}`[]
    };

    evaluateProgression(state, content, inputs, () => undefined);
    expect(state.tutorialStepId).toBe(
      "tutorial.first.open-build-catalog"
    );

    recordTutorialAction(state, {
      type: "panel.opened",
      panelId: "build-catalog"
    });
    evaluateProgression(state, content, inputs, () => undefined);
    expect(state.tutorialStepId).toBe("tutorial.first.drag-belt");

    recordTutorialAction(state, {
      type: "belt.dragged",
      buildingId: "building.belt"
    });
    evaluateProgression(state, content, inputs, () => undefined);
    expect(state.tutorialStepId).toBe("tutorial.first.rotate-belt");

    recordTutorialAction(state, {
      type: "building.rotated",
      buildingId: "building.belt"
    });
    evaluateProgression(state, content, inputs, () => undefined);
    expect(state.tutorialStepId).toBe(
      "tutorial.first.complete-technology"
    );

    evaluateProgression(state, content, inputs, () => undefined);
    expect(state.tutorialStepId).toBe(
      "tutorial.first.complete-technology"
    );

    evaluateProgression(
      state,
      content,
      {
        ...inputs,
        completedTechnologyIds: [FIRST_TECHNOLOGY_ID]
      },
      () => undefined
    );
    expect(state.tutorialStepId).toBe("tutorial.first.complete");
  });
});
