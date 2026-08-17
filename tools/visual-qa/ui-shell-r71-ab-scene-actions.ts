import type { Page } from "@playwright/test";
import {
  UI_SHELL_R71_AB_INSPECTION_POSITION,
  type UiShellR71AbActionJournalEntry,
  type UiShellR71AbDefinition,
  type UiShellR71AbMode
} from "./ui-shell-r71-ab-capture-config";

const INSPECTION_BUILDING_ID =
  "building.processor.material-converter" as const;

export async function composeUiShellR71AbScene(
  page: Page,
  mode: UiShellR71AbMode,
  definition: UiShellR71AbDefinition
): Promise<UiShellR71AbActionJournalEntry[]> {
  const entries: UiShellR71AbActionJournalEntry[] = [];
  const record = async (
    action: UiShellR71AbActionJournalEntry["action"],
    target: string,
    outcome: string
  ) => {
    entries.push({
      index: entries.length + 1,
      action,
      target,
      activeElementAfter: await activeElementDescription(page),
      observedOutcome: outcome
    });
  };

  const pause = page.getByTestId("pause-menu");
  await pause.waitFor({ state: "visible" });
  await pause
    .getByRole("button", { name: "继续运行", exact: true })
    .click();
  await pause.waitFor({ state: "hidden" });
  await record(
    "resume-production-fixture",
    "pause-menu/继续运行",
    "pause-menu-hidden"
  );

  if (definition.inspectorAction) {
    await inspectStableFactoryBuilding(page, definition, record);
  }
  if (definition.catalogAction !== "none") {
    await openCatalogState(page, mode, definition, record);
  }
  return entries;
}

async function inspectStableFactoryBuilding(
  page: Page,
  definition: UiShellR71AbDefinition,
  record: (
    action: UiShellR71AbActionJournalEntry["action"],
    target: string,
    outcome: string
  ) => Promise<void>
): Promise<void> {
  const inspect = page.getByRole("button", {
    name: "检查",
    exact: true
  });
  await inspect.click();
  invariant(
    (await inspect.getAttribute("aria-pressed")) === "true",
    `${definition.pairId}: inspection tool did not become active`
  );
  await record(
    "select-inspection-tool",
    "tool-dock/检查",
    "aria-pressed=true"
  );
  await clickStableFixtureBuilding(page);
  const inspector = page.locator(".building-inspector");
  await inspector.waitFor({ state: "visible" });
  await page.waitForFunction(
    (position) =>
      document.querySelector(".game-shell")?.getAttribute(
        "data-selected-position"
      ) === position,
    `${UI_SHELL_R71_AB_INSPECTION_POSITION.x},${UI_SHELL_R71_AB_INSPECTION_POSITION.y}`
  );
  const heading = (await inspector.locator("h2").innerText()).trim();
  invariant(
    heading === "材料转换器",
    `${definition.pairId}: -2,-1 opened unexpected inspector ${heading}`
  );
  await record(
    "click-world-building",
    "factory-grid:-2,-1",
    `inspector-open:${INSPECTION_BUILDING_ID}`
  );
}

async function openCatalogState(
  page: Page,
  mode: UiShellR71AbMode,
  definition: UiShellR71AbDefinition,
  record: (
    action: UiShellR71AbActionJournalEntry["action"],
    target: string,
    outcome: string
  ) => Promise<void>
): Promise<void> {
  await page.getByRole("button", {
    name: "建造目录",
    exact: true
  }).click();
  const panel = page.locator("#build-catalog-panel");
  await panel.waitFor({ state: "visible" });
  await waitForCatalogLevel(page, "categories");
  await waitForInspectorOutcome(page, mode, definition);
  await record(
    "open-build-catalog",
    "tool-dock/建造目录",
    `catalog-level=categories;inspector=${
      await isInspectorOpen(page) ? "open" : "closed"
    }`
  );
  if (definition.catalogAction !== "short") return;

  await panel.locator(
    '[data-category-id="build-category.logistics"]'
  ).click();
  await waitForCatalogLevel(page, "groups");
  await record(
    "open-catalog-category",
    "build-category.logistics",
    "catalog-level=groups"
  );
  await panel.locator(
    '[data-group-id="build-group.logistics.transport"]'
  ).click();
  await waitForCatalogLevel(page, "entries");
  invariant(
    (await panel.locator("[data-building-id]").count()) === 1,
    `${definition.pairId}: short catalog is not a single-building page`
  );
  await record(
    "open-catalog-group",
    "build-group.logistics.transport",
    "catalog-level=entries;building-count=1"
  );
}

async function clickStableFixtureBuilding(page: Page): Promise<void> {
  const canvas = page.locator('canvas[data-world-ready="true"]');
  const point = await canvas.evaluate((element, target) => {
    const rect = element.getBoundingClientRect();
    const scaleX = rect.width / Number(element.dataset.screenWidth);
    const scaleY = rect.height / Number(element.dataset.screenHeight);
    const zoom = Number(element.dataset.worldZoom);
    return {
      x: rect.left +
        (target.x * 56 * zoom + Number(element.dataset.worldX)) * scaleX,
      y: rect.top +
        (target.y * 56 * zoom + Number(element.dataset.worldY)) * scaleY
    };
  }, UI_SHELL_R71_AB_INSPECTION_POSITION);
  const hitCanvas = await page.evaluate(({ x, y }) =>
    document.elementFromPoint(x, y) instanceof HTMLCanvasElement,
  point);
  invariant(
    hitCanvas,
    "factory fixture -2,-1 is obscured and cannot receive a real pointer click"
  );
  await page.mouse.click(point.x, point.y);
}

async function waitForCatalogLevel(
  page: Page,
  level: "categories" | "groups" | "entries"
): Promise<void> {
  await page.waitForFunction(
    (expected) =>
      document.querySelector("#build-catalog-panel")?.getAttribute(
        "data-catalog-level"
      ) === expected,
    level
  );
}

async function waitForInspectorOutcome(
  page: Page,
  mode: UiShellR71AbMode,
  definition: UiShellR71AbDefinition
): Promise<void> {
  if (!definition.inspectorAction) return;
  await page.waitForFunction((open) => {
    const inspector = document.querySelector<HTMLElement>(
      ".building-inspector"
    );
    if (!inspector) return !open;
    const rect = inspector.getBoundingClientRect();
    const style = getComputedStyle(inspector);
    return (
      rect.width > 0 && rect.height > 0 &&
      style.display !== "none" && style.visibility !== "hidden"
    ) === open;
  }, mode === "candidate");
}

async function isInspectorOpen(page: Page): Promise<boolean> {
  return page.locator(".building-inspector").evaluateAll((elements) =>
    elements.some((element) => {
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return rect.width > 0 && rect.height > 0 &&
        style.display !== "none" && style.visibility !== "hidden";
    })
  );
}

async function activeElementDescription(page: Page): Promise<string> {
  return page.evaluate(() => {
    const element = document.activeElement;
    if (!(element instanceof HTMLElement)) return "none";
    if (element.id) return `#${element.id}`;
    return element.dataset.categoryId ??
      element.dataset.groupId ??
      element.dataset.buildingId ??
      element.getAttribute("aria-label") ??
      element.tagName.toLowerCase();
  });
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
