import { expect, type Page } from "@playwright/test";
import {
  CURRENT_SAVE_SCHEMA_VERSION,
  type GridPosition,
  type SaveGame
} from "@fluxloom/sim";
import {
  installVisualFixture
} from "../../../tools/visual-qa/browser-fixture-storage";
import {
  createSpecialistFixture,
  type SpecialistFixtureKind
} from "./specialist-extraction-save";
export {
  FORESTRY_ANCHOR,
  SURFACE_MINE_ANCHOR
} from "./specialist-extraction-save";

export async function openSpecialistFixture(
  page: Page,
  kind: SpecialistFixtureKind = "unlocked-empty"
): Promise<void> {
  const serialized = createSpecialistFixture(kind);
  await page.goto("/@vite/client");
  await installVisualFixture(page, serialized, `f4-${kind}`);
  await page.goto("/play");
  await expect(page.locator("canvas[data-world-ready]")).toHaveAttribute(
    "data-world-ready",
    "true"
  );
}

export async function readActiveSave(
  page: Page
): Promise<SaveGame> {
  const serialized = await page.evaluate(async () => {
    const read = <T>(request: IDBRequest<T>) =>
      new Promise<T>((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    const open = indexedDB.open("fluxloom", 1);
    const database = await new Promise<IDBDatabase>(
      (resolve, reject) => {
        open.onsuccess = () => resolve(open.result);
        open.onerror = () => reject(open.error);
      }
    );
    try {
      const transaction = database.transaction(
        ["save-slots", "save-metadata"],
        "readonly"
      );
      const metadata = await read<{ readonly value: string }>(
        transaction.objectStore("save-metadata").get("active-slot-id")
      );
      const slot = await read<{
        readonly canonical: string | null;
      }>(
        transaction.objectStore("save-slots").get(metadata.value)
      );
      if (!slot.canonical) throw new Error("Active save is empty");
      return slot.canonical;
    } finally {
      database.close();
    }
  });
  const save = JSON.parse(serialized) as SaveGame;
  expect(save).toMatchObject({
    schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
    contentVersion: "materials.1.3.0",
    rulesetVersion: "materials.1.3.0"
  });
  return save;
}

export async function worldCellCenter(
  page: Page,
  position: GridPosition
): Promise<{ readonly x: number; readonly y: number }> {
  return page.locator("canvas[data-world-ready]").evaluate((element, target) => {
    const rect = element.getBoundingClientRect();
    const scaleX = rect.width / Number(element.dataset.screenWidth);
    const scaleY = rect.height / Number(element.dataset.screenHeight);
    const zoom = Number(element.dataset.worldZoom);
    const worldX = Number(element.dataset.worldX);
    const worldY = Number(element.dataset.worldY);
    return {
      x: rect.left + (target.x * 56 * zoom + worldX) * scaleX,
      y: rect.top + (target.y * 56 * zoom + worldY) * scaleY
    };
  }, position);
}

export async function panCellIntoView(
  page: Page,
  position: GridPosition
): Promise<void> {
  const canvas = page.locator("canvas[data-world-ready]");
  const box = await canvas.boundingBox();
  if (!box) throw new Error("Canvas is missing");
  let point = await worldCellCenter(page, position);
  for (let pass = 0; pass < 4; pass += 1) {
    const minimum = box.x + 96;
    const maximum = box.x + box.width - 96;
    if (point.x >= minimum && point.x <= maximum) return;
    const start = {
      x: box.x + box.width / 2,
      y: box.y + box.height / 2
    };
    const delta = Math.max(
      -box.width * 0.45,
      Math.min(box.width * 0.45, start.x - point.x)
    );
    await page.mouse.move(start.x, start.y);
    await page.mouse.down({ button: "right" });
    await page.mouse.move(start.x + delta, start.y, {
      steps: 8
    });
    await page.mouse.up({ button: "right" });
    point = await worldCellCenter(page, position);
  }
  throw new Error(
    `Could not bring world cell ${position.x},${position.y} into view`
  );
}
