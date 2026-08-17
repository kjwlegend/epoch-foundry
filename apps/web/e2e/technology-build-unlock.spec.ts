import { expect, test } from "@playwright/test";
import { MVP_V12_SIMULATION_PROFILE } from
  "../src/application/session/save-exchange";

const HABITAT_READING =
  "technology.fireseed.gather.01-habitat-reading";
const HAND_SAMPLING =
  "technology.fireseed.gather.02-hand-sampling";
const RIVER_CLAY_EXTRACTOR =
  "building.fireseed.extractor-river-clay";

test.use({ viewport: { width: 1920, height: 1080 } });

test("completed technology exposes its building grant in the player build catalog", async ({
  page
}) => {
  const simulation = MVP_V12_SIMULATION_PROFILE.createSimulation();
  connectBootstrapResourcesToHeadquarters(simulation);
  completeTechnologyFromWorld(simulation, HABITAT_READING);
  completeTechnologyFromWorld(simulation, HAND_SAMPLING);
  const serialized =
    MVP_V12_SIMULATION_PROFILE.serializeSimulation(simulation);

  await page.addInitScript((save) => {
    window.localStorage.setItem("fluxloom.save", save);
  }, serialized);
  await page.goto("/play");
  await expect(page.locator('canvas[data-world-ready="true"]'))
    .toBeVisible();

  await page.getByRole("button", {
    name: /建造目录|Build catalog/,
    exact: true
  }).click();
  const panel = page.getByRole("complementary", {
    name: /两级建造目录|Two-level build catalog/
  });
  const entry = panel.locator(
    `[data-building-id="${RIVER_CLAY_EXTRACTOR}"]`
  );
  await expect(entry).toBeVisible();
  await expect(entry).toHaveAttribute("data-availability", "available");
  await expect(entry).toHaveAttribute("aria-disabled", "false");
  await expect(entry).toContainText("河床采泥器");

  await entry.click();
  await expect(panel).toBeHidden();
  await expect(page.getByTestId("v5-selected-building"))
    .toHaveText("河床采泥器");
});

function connectBootstrapResourcesToHeadquarters(
  simulation: ReturnType<
    typeof MVP_V12_SIMULATION_PROFILE.createSimulation
  >
): void {
  const woodSource = { x: -6, y: 0 } as const;
  const fiberSource = { x: 0, y: -7 } as const;
  if (!simulation.placeBuilding("building.extractor", woodSource, 1).ok) {
    throw new Error("Cannot place wood extractor");
  }
  for (let x = -5; x <= -2; x += 1) {
    if (!simulation.placeBuilding("building.belt", { x, y: 0 }, 1).ok) {
      throw new Error(`Cannot place wood belt at ${x},0`);
    }
  }
  for (let tick = 0; tick < 2_000; tick += 1) {
    if (simulation.buildingAffordabilitySnapshot(
      "building.extractor"
    )?.affordable) break;
    simulation.tickSteps(1);
  }
  if (!simulation.buildingAffordabilitySnapshot(
    "building.extractor"
  )?.affordable) {
    throw new Error("Wood route did not fund the second extractor");
  }
  if (!simulation.placeBuilding("building.extractor", fiberSource, 2).ok) {
    throw new Error("Cannot place fiber extractor");
  }
  for (let y = -6; y <= -2; y += 1) {
    for (let tick = 0; tick < 2_000; tick += 1) {
      if (simulation.buildingAffordabilitySnapshot(
        "building.belt"
      )?.affordable) break;
      simulation.tickSteps(1);
    }
    if (!simulation.placeBuilding("building.belt", { x: 0, y }, 2).ok) {
      throw new Error(`Cannot place fiber belt at 0,${y}`);
    }
  }
}

function completeTechnologyFromWorld(
  simulation: ReturnType<
    typeof MVP_V12_SIMULATION_PROFILE.createSimulation
  >,
  technologyId: `technology.${string}`
): void {
  const selected = simulation.executeTechnologyCommand({
    type: "technology.select",
    technologyId
  });
  if (!selected?.ok) {
    throw new Error(`Cannot select ${technologyId}`);
  }
  for (let tick = 0; tick < 4_000; tick += 1) {
    if (simulation.isTechnologyCompleted(technologyId)) return;
    simulation.tickSteps(1);
  }
  throw new Error(`World routes did not complete ${technologyId}`);
}
