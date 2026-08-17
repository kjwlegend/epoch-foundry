import { performance } from "node:perf_hooks";
import { SIMULATION_CONTENT } from "@fluxloom/content";
import { Simulation } from "../src";

const WIDTH = 250;
const HEIGHT = 200;
const TICKS = 20;
const TICK_BUDGET_MS = 50;

const simulation = new Simulation(0x50_00_00, SIMULATION_CONTENT);
const placementStarted = performance.now();

for (let y = 0; y < HEIGHT; y += 1) {
  for (let x = 0; x < WIDTH; x += 1) {
    const position = { x: x - Math.floor(WIDTH / 2), y: y - Math.floor(HEIGHT / 2) };
    if (position.x === 0 && position.y === 0) continue;
    simulation.placeBuilding("building.belt", position, 1);
  }
}

const placementMs = performance.now() - placementStarted;
simulation.tickSteps(2);
const tickStarted = performance.now();
simulation.tickSteps(TICKS);
const elapsedMs = performance.now() - tickStarted;
const averageTickMs = elapsedMs / TICKS;

const result = {
  buildings: simulation.snapshot().buildings.length,
  ticks: TICKS,
  placementMs: round(placementMs),
  elapsedMs: round(elapsedMs),
  averageTickMs: round(averageTickMs),
  budgetMs: TICK_BUDGET_MS,
  passed: averageTickMs <= TICK_BUDGET_MS
};

console.log(JSON.stringify(result, null, 2));
if (!result.passed) process.exitCode = 1;

function round(value: number): number {
  return Math.round(value * 100) / 100;
}
