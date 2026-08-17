import {
  expect,
  type Locator,
  type Page
} from "@playwright/test";
import type {
  BuildingDefinitionId,
  Direction,
  GridPosition,
  SaveGame
} from "@fluxloom/sim";
import {
  readActiveSave,
  worldCellCenter
} from "./specialist-extraction.fixture";
import {
  chooseBuildingFromCatalog
} from "./build-catalog-actions";

export async function selectAndPlace(
  page: Page,
  label: string,
  position: GridPosition,
  buildingId: BuildingDefinitionId,
  direction: Direction,
  preview: Locator
): Promise<void> {
  await chooseBuildingFromCatalog(page, label);
  await placeSelected(
    page,
    position,
    buildingId,
    direction,
    preview
  );
}

export async function placeSelected(
  page: Page,
  position: GridPosition,
  buildingId: BuildingDefinitionId,
  direction: Direction,
  preview: Locator
): Promise<void> {
  await hoverCell(page, position);
  await expect(preview).toHaveAttribute(
    "data-preview-allowed",
    "true"
  );
  await expect(preview).toHaveAttribute(
    "data-preview-reason",
    "none"
  );
  await clickCell(page, position);
  await expect
    .poll(() => readBuilding(page, position))
    .toMatchObject({ buildingId, position, direction });
}

export async function hoverCell(
  page: Page,
  position: GridPosition
): Promise<void> {
  const point = await worldCellCenter(page, position);
  await page.mouse.move(point.x, point.y);
}

export async function clickCell(
  page: Page,
  position: GridPosition
): Promise<void> {
  const point = await worldCellCenter(page, position);
  await page.mouse.click(point.x, point.y);
}

export async function readBuilding(
  page: Page,
  position: GridPosition
): Promise<SaveGame["buildings"][number] | null> {
  const save = await readActiveSave(page);
  return (
    save.buildings.find(
      (building) =>
        building.position.x === position.x &&
        building.position.y === position.y
    ) ?? null
  );
}
