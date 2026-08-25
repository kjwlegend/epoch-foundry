import { createHash } from "node:crypto";
import { SIMULATION_CONTENT } from "@fluxloom/content";
import {
  encodeSave,
  Simulation,
  type BuildingDefinitionId,
  type SaveGame
} from "../src";
import { createMovingItemFixture } from "./scale-scenario-fixtures";

const CHECKPOINTS = [1, 20, 100, 500, 2_000] as const;

const scenarios = [
  {
    id: "tutorial-line",
    save: tutorialLineSave()
  },
  {
    id: "backpressure-grid",
    save: createMovingItemFixture(100, 20)
  },
  {
    id: "moving-grid-10k-items",
    save: createMovingItemFixture(200, 100)
  }
] as const;

const results = scenarios.map((scenario) => {
  const first = Simulation.fromSave(
    scenario.save,
    SIMULATION_CONTENT
  );
  const second = Simulation.fromSave(
    scenario.save,
    SIMULATION_CONTENT
  );
  let previousCheckpoint = 0;
  const checkpoints = CHECKPOINTS.map((tick) => {
    const stepCount = tick - previousCheckpoint;
    first.tickSteps(stepCount);
    second.tickSteps(stepCount);
    previousCheckpoint = tick;
    const firstDigest = digest(first);
    const secondDigest = digest(second);
    return {
      tick,
      digest: firstDigest,
      matches: firstDigest === secondDigest
    };
  });
  return {
    scenario: scenario.id,
    checkpoints,
    passed: checkpoints.every((checkpoint) => checkpoint.matches)
  };
});

const passed = results.every((result) => result.passed);
console.log(
  JSON.stringify(
    {
      seed: "0x500000",
      results,
      passed
    },
    null,
    2
  )
);
if (!passed) process.exitCode = 1;

function tutorialLineSave(): SaveGame {
  const simulation = new Simulation(
    0x50_00_00,
    SIMULATION_CONTENT
  );
  place(simulation, "building.extractor", -6, 0, 1);
  // The authoritative 3x3 headquarters footprint occupies x=-1..1.
  // Keep this deterministic tutorial line outside that protected footprint.
  for (let x = -5; x <= -2; x += 1) {
    place(simulation, "building.belt", x, 0, 1);
  }
  simulation.tickSteps(100);
  return simulation.toSave();
}

function place(
  simulation: Simulation,
  buildingId: BuildingDefinitionId,
  x: number,
  y: number,
  direction: 0 | 1 | 2 | 3
): void {
  const result = simulation.placeBuilding(
    buildingId,
    { x, y },
    direction
  );
  if (!result.ok) {
    throw new Error(
      `Fixture placement failed at ${x},${y}: ${result.reason}`
    );
  }
}

function digest(simulation: Simulation): string {
  return createHash("sha256")
    .update(encodeSave(simulation.toSave()))
    .digest("hex");
}
