import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  Simulation,
  type BuildingState,
  type BuildingDefinitionId,
  type Direction,
  type GridPosition,
  type PlacementResult
} from "../src";
import { TEST_SIMULATION_CONTENT } from "./fixtures/test-simulation-content";

const FIXTURES_DIRECTORY = fileURLToPath(
  new URL("./fixtures/", import.meta.url)
);

type ReplayCommand =
  | {
      readonly kind: "place-building";
      readonly buildingId: BuildingDefinitionId;
      readonly position: GridPosition;
      readonly direction: Direction;
      readonly expectedResult: PlacementResult;
    }
  | {
      readonly kind: "set-direction";
      readonly position: GridPosition;
      readonly direction: Direction;
      readonly expectedResult: boolean;
    }
  | {
      readonly kind: "remove-building";
      readonly position: GridPosition;
      readonly expectedResult: boolean;
    }
  | {
      readonly kind: "advance-ticks";
      readonly ticks: number;
    };

interface ReplayFixture {
  readonly fixtureVersion: 1;
  readonly id: string;
  readonly seed: number;
  readonly commands: readonly ReplayCommand[];
  readonly expectedSnapshot: {
    readonly seed: number;
    readonly tick: number;
    readonly delivered: number;
    readonly deliveredByItem: Readonly<Record<string, number>>;
    readonly deliveryRatePerMinute: number;
    readonly buildings: readonly BuildingState[];
  };
}

describe("deterministic behavior baseline", () => {
  it("preserves the recorded physical replay with test-only content", () => {
    const fixture = readJson<ReplayFixture>(
      "replay/processed-line.json"
    );
    const simulation = new Simulation(
      fixture.seed,
      contentWithProcessorUnlocked()
    );

    for (const command of fixture.commands) {
      executeCommand(simulation, command);
    }

    expect(physicalSnapshot(simulation)).toEqual(
      fixture.expectedSnapshot
    );
  });
});

function executeCommand(
  simulation: Simulation,
  command: ReplayCommand
): void {
  switch (command.kind) {
    case "place-building":
      expect(
        simulation.placeBuilding(
          command.buildingId,
          command.position,
          command.direction
        )
      ).toMatchObject(command.expectedResult);
      return;
    case "set-direction":
      expect(
        simulation.setDirection(
          command.position,
          command.direction
        )
      ).toBe(command.expectedResult);
      return;
    case "remove-building":
      expect(
        simulation.removeBuilding(command.position)
      ).toBe(command.expectedResult);
      return;
    case "advance-ticks":
      simulation.tickSteps(command.ticks);
  }
}

function readJson<T>(relativePath: string): T {
  return JSON.parse(
    readFileSync(
      `${FIXTURES_DIRECTORY}${relativePath}`,
      "utf8"
    )
  ) as T;
}

function contentWithProcessorUnlocked() {
  return {
    ...TEST_SIMULATION_CONTENT,
    unlocks: [],
    initiallyUnlockedContentIds: [
      ...TEST_SIMULATION_CONTENT.initiallyUnlockedContentIds,
      "building.processor.test"
    ]
  };
}

function physicalSnapshot(simulation: Simulation) {
  const snapshot = simulation.snapshot();
  return {
    seed: snapshot.seed,
    tick: snapshot.tick,
    delivered: snapshot.delivered,
    deliveredByItem: snapshot.deliveredByItem,
    deliveryRatePerMinute: snapshot.deliveryRatePerMinute,
    buildings: snapshot.buildings.map(
      ({ diagnostic: _diagnostic, ...building }) => building
    )
  };
}
