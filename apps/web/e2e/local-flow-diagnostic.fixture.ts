import { expect, type Locator, type Page } from "@playwright/test";
import { installVisualFixture } from "../../../tools/visual-qa/browser-fixture-storage";
import {
  createLocalFlowDiagnosticFixtures,
  type LocalFlowDiagnosticFixtureId
} from "../../../tools/visual-qa/local-flow-diagnostic-fixtures";

export async function openBlockedFixture(page: Page) {
  return openLocalFlowFixture(page, "extractor-blocked-output");
}

export async function openLocalFlowFixture(
  page: Page,
  fixtureId: LocalFlowDiagnosticFixtureId
) {
  const fixture = createLocalFlowDiagnosticFixtures().find(
    ({ id }) => id === fixtureId
  );
  expect(fixture).toBeDefined();
  if (!fixture) throw new Error("Local-flow fixture is missing");
  // Use a same-origin Vite module page so no running GameRuntime can
  // autosave over the fixture while IndexedDB is being prepared.
  await page.goto("/@vite/client");
  await installVisualFixture(page, fixture.serialized, fixture.id);
  await page.goto(
    `/play?visual-qa=1&blind=1&focus=${fixture.focusPosition.x},${fixture.focusPosition.y}`
  );
  await expect(page.locator("html")).toHaveAttribute(
    "data-visual-qa-ready",
    "true"
  );
  return fixture;
}

export async function cameraState(canvas: Locator) {
  return canvas.evaluate((element) => ({
    zoom: element.dataset.worldZoom,
    x: element.dataset.worldX,
    y: element.dataset.worldY
  }));
}

export async function worldCellCenter(
  canvas: Locator,
  position: { readonly x: number; readonly y: number }
) {
  return canvas.evaluate((element, target) => {
    const rect = element.getBoundingClientRect();
    const screenWidth = Number(element.dataset.screenWidth);
    const screenHeight = Number(element.dataset.screenHeight);
    const zoom = Number(element.dataset.worldZoom);
    const worldX = Number(element.dataset.worldX);
    const worldY = Number(element.dataset.worldY);
    const x = target.x * 56 * zoom + worldX;
    const y = target.y * 56 * zoom + worldY;
    return {
      x: rect.left + x * (rect.width / screenWidth),
      y: rect.top + y * (rect.height / screenHeight)
    };
  }, position);
}

export function positionValue(position: {
  readonly x: number;
  readonly y: number;
}): string {
  return `${position.x},${position.y}`;
}
