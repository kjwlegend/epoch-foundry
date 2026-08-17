import { describe, expect, it } from "vitest";
import {
  Simulation,
  resourceAt
} from "@fluxloom/sim";
import {
  MVP_SCENARIO,
  MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
  MVP_SIMULATION_CONTENT,
  SIMULATION_CONTENT
} from "../src";
import {
  MATERIAL_PROFILE_CASES,
  extractionRuntimeContent
} from "./fixtures/material-runtime-cases";

const EAST = 1;

describe("active material runtime", () => {
  it("guarantees all five resources at deterministic reachable positions", () => {
    const expected = [
      [-6, 0, "resource-node.forest"],
      [6, 0, "resource-node.iron-surface"],
      [0, -9, "resource-node.copper-vein"],
      [0, 9, "resource-node.coal-layer"],
      [13, 0, "resource-node.gold-surface"]
    ] as const;

    for (const [x, y, resourceNodeId] of expected) {
      expect(
        resourceAt({ x, y }, 9988, SIMULATION_CONTENT)
      ).toBe(resourceNodeId);
    }
  });

  it("binds the matrix to exactly the nine production profiles", () => {
    const actual = SIMULATION_CONTENT.resourceNodes.flatMap(
      (node) =>
        node.extractionProfiles.map((profile) => ({
          key: `${node.id}/${profile.buildingId}`,
          intervalTicks: profile.intervalTicks,
          outputAmount: profile.outputAmount
        }))
    );
    const expected = MATERIAL_PROFILE_CASES.map((entry) => ({
      key: `${entry.resourceNodeId}/${entry.buildingId}`,
      intervalTicks: entry.intervalTicks,
      outputAmount: entry.outputAmount
    }));
    expect(actual).toEqual(expected);
    expect(new Set(expected.map(({ key }) => key)).size).toBe(9);
  });

  it.each(MATERIAL_PROFILE_CASES)(
    "$key covers interval boundary, rate, state, and complete batch via $mechanism",
    (entry) => {
      const simulation = new Simulation(
        9988,
        extractionRuntimeContent()
      );
      expect(
        simulation.placeBuilding(
          entry.buildingId,
          entry.position,
          entry.direction
        )
      ).toMatchObject({
        ok: true,
        buildingId: entry.buildingId
      });
      simulation.drainEvents();

      simulation.tickSteps(entry.intervalTicks - 1);
      expect(simulation.getBuilding(entry.position)).toMatchObject({
        kind: "extractor",
        sourceStates: [
          { cycleTicks: entry.intervalTicks - 1 }
        ],
        outputQueue: []
      });
      expect(
        simulation.buildingSnapshot(entry.position)?.diagnostic
      ).toMatchObject({
        state: entry.emptyQueueState,
        theoreticalRatePerMinute:
          (1_200 * entry.outputAmount) /
          entry.intervalTicks
      });
      expect(extractedEventCount(simulation)).toBe(0);

      simulation.tickSteps(1);
      const extractor = simulation.getBuilding(entry.position);
      if (!extractor || extractor.kind !== "extractor") {
        throw new Error(`Missing extractor ${entry.key}`);
      }
      expect(extractor.sourceStates).toEqual([
        { position: entry.position, cycleTicks: 0 }
      ]);
      expect(
        extractor.outputQueue.map((item) => item.itemId)
      ).toEqual(
        Array(entry.outputAmount).fill(entry.itemId)
      );
      expect(extractedEventCount(simulation)).toBe(
        entry.outputAmount
      );
    }
  );

  it("preserves a queued production batch through V7", () => {
    const original = new Simulation(9988, SIMULATION_CONTENT);
    original.placeBuilding(
      "building.extractor",
      { x: 0, y: 9 },
      EAST
    );
    original.tickSteps(100);

    expect(
      original.getBuilding({ x: 0, y: 9 })
    ).toMatchObject({
      kind: "extractor",
      sourceStates: [{ cycleTicks: 0 }],
      outputQueue: [
        { itemId: "item.coal" },
        { itemId: "item.coal" },
        { itemId: "item.coal" }
      ]
    });
    const restored = Simulation.fromSave(
      original.toSave(),
      SIMULATION_CONTENT
    );
    expect(restored.toSave()).toEqual(original.toSave());
  });

  it("unlocks material conversion by consuming a real wood line", () => {
    const simulation = new Simulation(
      9988,
      MVP_SIMULATION_CONTENT,
      MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS
    );
    const sourcePosition = MVP_SCENARIO.requiredWoodSource.position;
    const hubAdjacentPosition = hqAdjacentPosition();
    simulation.placeBuilding(
      "building.extractor",
      sourcePosition,
      EAST
    );
    for (let x = sourcePosition.x + 1; x <= hubAdjacentPosition.x; x += 1) {
      simulation.placeBuilding(
        "building.belt",
        { x, y: sourcePosition.y },
        EAST
      );
    }
    simulation.tickSteps(700);

    expect(
      simulation.snapshot().deliveredByItem["item.wood"]
    ).toBeGreaterThanOrEqual(6);
    expect(
      simulation
        .snapshot()
        .progression.unlockedContentIds.includes(
          "building.processor.material-converter"
        )
    ).toBe(true);
  });
});

function extractedEventCount(simulation: Simulation): number {
  return simulation
    .drainEvents()
    .filter(({ event }) => event.type === "item.extracted")
    .length;
}

function hqAdjacentPosition() {
  return {
    x: MVP_SCENARIO.hub.position.x - MVP_SCENARIO.hub.clearanceRadius,
    y: MVP_SCENARIO.hub.position.y
  };
}
