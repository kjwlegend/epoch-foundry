import { SIMULATION_CONTENT } from "@fluxloom/content";
import { Simulation, encodeSave, type ItemId } from "@fluxloom/sim";
import { VisualFixtureBuilder } from "./visual-fixture-builder";

export interface ContinuousBeltFixture {
  readonly id: "continuous-belt-s1";
  readonly seed: number;
  readonly tick: number;
  readonly serialized: string;
  readonly buildingCount: number;
  readonly itemCount: number;
}

const FIXTURE_SEED = 0x42_45_4c_54;

export function createContinuousBeltFixture(): ContinuousBeltFixture {
  const builder = new VisualFixtureBuilder(FIXTURE_SEED);
  buildSRun(builder);
  buildStraightRun(builder);
  buildThreeWayMerge(builder);
  buildDisconnectedMerge(builder);
  buildMachineSeams(builder);
  buildFaultStates(builder);

  const save = builder.save({ wood: 6 });
  Simulation.fromSave(save, SIMULATION_CONTENT);
  return {
    id: "continuous-belt-s1",
    seed: save.seed,
    tick: save.tick,
    serialized: encodeSave(save),
    buildingCount: save.buildings.length,
    itemCount: save.buildings.reduce(
      (count, building) =>
        count +
        (building.kind === "extractor"
          ? building.outputQueue.length
          : building.kind === "splitter-four-phase"
            ? Number(building.inputLeftItem !== null) +
              Number(building.inputRightItem !== null)
            : building.item
              ? 1
              : 0),
      0,
    ),
  };
}

function buildSRun(builder: VisualFixtureBuilder): void {
  let itemIndex = 0;
  for (let x = -10; x <= -4; x += 1) {
    addFlowingBelt(builder, x, -4, 1, itemIndex++);
  }
  builder.addBelt(-3, -4, 2, "item.wood", 520);
  for (let y = -3; y <= 0; y += 1) {
    addFlowingBelt(builder, -3, y, 2, itemIndex++);
  }
  builder.addBelt(-3, 1, 1, "item.copper-ore", 420);
  for (let x = -2; x <= 3; x += 1) {
    addFlowingBelt(builder, x, 1, 1, itemIndex++);
  }
  builder.addBelt(4, 1, 0, "item.gold-ore", 650);
  for (let y = 0; y >= -3; y -= 1) {
    addFlowingBelt(builder, 4, y, 0, itemIndex++);
  }
  builder.addBelt(4, -4, 1, null);
  for (let x = 5; x <= 7; x += 1) {
    addFlowingBelt(builder, x, -4, 1, itemIndex++);
  }
}

function buildStraightRun(builder: VisualFixtureBuilder): void {
  for (let x = -10; x <= 3; x += 1) {
    addFlowingBelt(builder, x, 5, 1, x + 10);
  }
}

function buildThreeWayMerge(builder: VisualFixtureBuilder): void {
  builder.addBelt(8, 2, 1, "item.iron-ore", 820);
  builder.addBelt(10, 2, 3, "item.copper-ore", 470);
  builder.addBelt(9, 3, 0, "item.coal", 260);
  builder.addBelt(9, 2, 0, "item.gold-ore", 300);
  builder.addBelt(9, 1, 0, null);
  builder.addBelt(9, 0, 0, "item.wood", 700);
  builder.addBelt(9, -1, 0, null);
}

function buildDisconnectedMerge(builder: VisualFixtureBuilder): void {
  builder.addBelt(4, 4, 1, "item.wood", 300);
  builder.addBelt(6, 4, 3, "item.coal", 610);
  builder.addBelt(5, 5, 0, "item.copper-ore", 820);
  builder.addBelt(5, 4, 0, null, 0, "disconnected-output");
}

function buildMachineSeams(builder: VisualFixtureBuilder): void {
  builder.addConverter(-10, -7, 1, "item.wood-plank", 40, "ready-to-output");
  for (let x = -9; x <= -4; x += 1) {
    builder.addBelt(
      x,
      -7,
      1,
      x % 2 === 0 ? "item.wood-plank" : null,
      300 + (x + 9) * 110,
    );
  }
  builder.addConverter(-3, -7, 1, null, 0, "waiting-input");
}

function buildFaultStates(builder: VisualFixtureBuilder): void {
  builder.addBelt(5, -6, 1, "item.coal", 1_000, "blocked-output");
  builder.addBelt(6, -6, 1, "item.gold-ore", 820, "moving");
  builder.addBelt(8, -6, 1, null, 0, "disconnected-output");
}

function addFlowingBelt(
  builder: VisualFixtureBuilder,
  x: number,
  y: number,
  direction: 0 | 1 | 2 | 3,
  index: number,
): void {
  const items: readonly ItemId[] = [
    "item.wood",
    "item.iron-ore",
    "item.copper-ore",
    "item.coal",
    "item.gold-ore",
  ];
  const item =
    index % 3 === 0 ? (items[index % items.length] ?? "item.wood") : null;
  builder.addBelt(x, y, direction, item, 240 + (index % 5) * 150);
}
