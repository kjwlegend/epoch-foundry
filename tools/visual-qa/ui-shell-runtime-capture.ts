import type { Browser, BrowserContextOptions, Page } from "@playwright/test";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import {
  UI_SHELL_ATLAS_REQUEST_MARKER,
  UI_SHELL_CAPTURE_POLICY,
  UI_SHELL_CAPTURE_FIXTURE_ID,
  type CaptureDefinition,
  type CaptureInteractionMetrics,
  type CaptureRecord,
  type CaptureScene,
  type UiShellCapturePolicy
} from "./ui-shell-runtime-capture-config";
import { installVisualFixture } from "./browser-fixture-storage";
import { createVisualSceneFixture } from "./visual-scenarios";

const CAPTURE_FIXTURE = createVisualSceneFixture(UI_SHELL_CAPTURE_FIXTURE_ID);

interface PageJournal {
  readonly pageErrors: string[];
  readonly consoleErrors: string[];
  readonly consoleWarnings: string[];
  readonly atlasRequests: string[];
  readonly failedAtlasRequests: string[];
}

function observePage(page: Page): PageJournal {
  const journal: PageJournal = {
    pageErrors: [],
    consoleErrors: [],
    consoleWarnings: [],
    atlasRequests: [],
    failedAtlasRequests: []
  };
  page.on("pageerror", (error) => journal.pageErrors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") journal.consoleErrors.push(message.text());
    if (message.type() === "warning") journal.consoleWarnings.push(message.text());
  });
  page.on("request", (request) => {
    if (request.url().includes(UI_SHELL_ATLAS_REQUEST_MARKER)) {
      journal.atlasRequests.push(new URL(request.url()).pathname);
    }
  });
  page.on("requestfailed", (request) => {
    if (request.url().includes(UI_SHELL_ATLAS_REQUEST_MARKER)) {
      journal.failedAtlasRequests.push(
        `${new URL(request.url()).pathname}: ${
          request.failure()?.errorText ?? "unknown"
        }`
      );
    }
  });
  return journal;
}

async function waitForRuntime(
  page: Page,
  contrast: boolean,
  journal: PageJournal
): Promise<void> {
  const expectedState = contrast ? "high-contrast" : "ready";
  try {
    await page.waitForFunction(
      (state) =>
        document.documentElement.dataset.visualQaReady === "true" &&
        document.querySelector('canvas[data-world-ready="true"]') !== null &&
        [state, "fallback"].includes(
          document.documentElement.dataset.uiShellAtlas ?? ""
        ),
      expectedState
    );
    const actualState = await page
      .locator("html")
      .getAttribute("data-ui-shell-atlas");
    invariant(
      actualState === expectedState,
      `candidate entered ${String(actualState)}`
    );
  } catch (error) {
    const state = await page.evaluate(() => ({
      uiShellAtlas: document.documentElement.dataset.uiShellAtlas ?? null,
      visualQaReady: document.documentElement.dataset.visualQaReady ?? null,
      worldStates: Array.from(document.querySelectorAll("canvas")).map(
        (canvas) => canvas.dataset.worldReady ?? null
      ),
      alerts: Array.from(document.querySelectorAll('[role="alert"]')).map(
        (alert) => alert.textContent?.trim() ?? ""
      )
    }));
    throw new Error(
      `runtime not ready: ${JSON.stringify({
        ...state,
        warnings: journal.consoleWarnings
      })}`,
      { cause: error }
    );
  }
}

async function composeScene(page: Page, scene: CaptureScene): Promise<void> {
  const pauseMenu = page.getByTestId("pause-menu");
  await pauseMenu.waitFor({ state: "visible" });
  if (scene === "pause") return;
  if (scene === "catalog") {
    await pauseMenu.getByRole("button", { name: "继续运行" }).click();
    await pauseMenu.waitFor({ state: "hidden" });
    await page
      .getByRole("button", { name: "建造目录", exact: true })
      .click();
    await page
      .locator('.build-catalog-panel[data-catalog-level="categories"]')
      .waitFor({ state: "visible" });
    return;
  }
  const settingsAction = pauseMenu.getByRole("button", {
    name: "打开设置",
    exact: true
  });
  await settingsAction.click();
  await page.locator(".settings-dialog[open]").waitFor({ state: "visible" });
}

async function settlePresentation(page: Page): Promise<void> {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
    );
  });
}

async function waitForComposedSurfaces(
  page: Page,
  expectedAssetIds: readonly string[]
): Promise<void> {
  await page.waitForFunction(
    (assetIds) =>
      assetIds.every((assetId) =>
        Array.from(
          document.querySelectorAll<HTMLCanvasElement>(
            `canvas[data-ui-atlas-surface][data-ui-atlas-surface-state="ready"][data-ui-asset-id="${assetId}"]`
          )
        ).some((canvas) => {
          const rect = canvas.getBoundingClientRect();
          const style = getComputedStyle(canvas);
          return rect.width > 0 && rect.height > 0 && style.display !== "none";
        })
      ),
    expectedAssetIds
  );
}

async function visibleAssetIds(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    Array.from(
      document.querySelectorAll<HTMLCanvasElement>(
        "canvas[data-ui-atlas-surface][data-ui-atlas-surface-state=\"ready\"][data-ui-asset-id]"
      )
    )
      .filter((canvas) => {
        const rect = canvas.getBoundingClientRect();
        const style = getComputedStyle(canvas);
        return (
          rect.width > 0 &&
          rect.height > 0 &&
          style.display !== "none" &&
          style.visibility !== "hidden"
        );
      })
      .map((canvas) => canvas.dataset.uiAssetId ?? "")
      .filter(Boolean)
      .sort()
  );
}

export async function captureUiShellDefinition(
  browser: Browser,
  origin: string,
  captureRoot: string,
  definition: CaptureDefinition,
  policy: UiShellCapturePolicy = UI_SHELL_CAPTURE_POLICY
): Promise<CaptureRecord> {
  const options: BrowserContextOptions = {
    viewport: definition.viewport,
    deviceScaleFactor: definition.deviceScaleFactor,
    locale: "zh-CN",
    colorScheme: "dark",
    reducedMotion: "reduce",
    contrast: definition.contrast ?? "no-preference"
  };
  if (definition.screen) options.screen = definition.screen;
  const context = await browser.newContext(options);
  const page = await context.newPage();
  const journal = observePage(page);
  try {
    await page.goto(`${origin}/fixture`);
    await installVisualFixture(
      page,
      CAPTURE_FIXTURE.serialized,
      "ui-shell-runtime"
    );
    await page.goto(`${origin}${policy.candidateQuery}`);
    const highContrast = definition.contrast === "more";
    await waitForRuntime(page, highContrast, journal);
    await composeScene(page, definition.scene);
    let interactionMetrics: CaptureInteractionMetrics | undefined;
    if (definition.scene === "catalog" && definition.focusCatalogEnd) {
      interactionMetrics = await verifyZoomedCatalogFocus(page);
    }
    if (definition.scene === "settings" && definition.viewport.height === 540) {
      await verifyZoomedSettingsScroll(page, definition.scrollToEnd === true);
      if (definition.focusWorkbench) {
        interactionMetrics = await verifyZoomedSettingsFocus(page);
      }
    }
    const sceneAssetId = policy.sceneAssetIds[definition.scene];
    if (!highContrast) {
      await waitForComposedSurfaces(
        page,
        definition.requireAllSurfaces
          ? policy.requiredAssetIds
          : [sceneAssetId]
      );
    }
    await page.mouse.move(0, 0);
    await settlePresentation(page);
    const assetIds = await visibleAssetIds(page);
    if (highContrast) {
      invariant(assetIds.length === 0, "high contrast retained visible canvases");
    } else {
      invariant(
        assetIds.includes(sceneAssetId),
        `${definition.id}: missing ${sceneAssetId}; visible=${assetIds.join(",")}`
      );
      if (definition.requireAllSurfaces) {
        for (const assetId of policy.requiredAssetIds) {
          invariant(assetIds.includes(assetId), `missing visible ${assetId}`);
        }
      }
    }
    invariant(journal.atlasRequests.length > 0 || highContrast, "no atlas request");
    assertNoPageFailures(definition.id, journal);

    const loomBeamHeight = await page
      .getByTestId("loom-status-beam")
      .evaluate((element) => element.getBoundingClientRect().height);
    invariant(
      loomBeamHeight === policy.loomBeamHeight,
      `loom beam was ${loomBeamHeight}px; expected ${policy.loomBeamHeight}px`
    );
    if (!highContrast) {
      const actualVariant = await page
        .locator("html")
        .getAttribute("data-ui-shell-atlas-variant");
      invariant(
        actualVariant === policy.variant,
        `candidate variant was ${String(actualVariant)}; expected ${policy.variant}`
      );
    }
    const filename = `${definition.id}.png`;
    const absolutePath = path.join(captureRoot, filename);
    await page.screenshot({
      animations: "disabled",
      caret: "hide",
      scale: "device"
    });
    await settlePresentation(page);
    await page.screenshot({
      path: absolutePath,
      animations: "disabled",
      caret: "hide",
      scale: "device"
    });
    assertNoPageFailures(definition.id, journal);
    return {
      id: definition.id,
      file: path.posix.join("captures", filename),
      sha256: createHash("sha256")
        .update(await readFile(absolutePath))
        .digest("hex"),
      scene: definition.scene,
      viewport: definition.viewport,
      deviceScaleFactor: definition.deviceScaleFactor,
      physicalPixels: {
        width: definition.viewport.width * definition.deviceScaleFactor,
        height: definition.viewport.height * definition.deviceScaleFactor
      },
      atlasState: highContrast ? "high-contrast" : "ready",
      loomBeamHeight,
      visibleAssetIds: assetIds,
      atlasRequests: [...new Set(journal.atlasRequests)].sort(),
      scrollPosition: definition.scrollToEnd ? "end" : "top",
      ...(interactionMetrics ? { interactionMetrics } : {})
    };
  } finally {
    await context.close();
  }
}

async function verifyZoomedCatalogFocus(
  page: Page
): Promise<CaptureInteractionMetrics> {
  const lastItem = page.locator("[data-category-id]").last();
  await lastItem.evaluate((element) =>
    element.scrollIntoView({ block: "nearest" })
  );
  await lastItem.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  const metrics = await page.evaluate(() => {
    const panel = document.querySelector("#build-catalog-panel");
    const dock = document.querySelector(".tool-dock");
    const grid = document.querySelector(".build-catalog-grid--categories");
    const last = document.querySelector("[data-category-id]:last-child");
    const active = document.activeElement as HTMLElement | null;
    if (!panel || !dock || !grid || !last || !active) return null;
    const panelBounds = panel.getBoundingClientRect();
    const dockBounds = dock.getBoundingClientRect();
    const gridBounds = grid.getBoundingClientRect();
    const lastBounds = last.getBoundingClientRect();
    const focus = getComputedStyle(active);
    return {
      activeElement: {
        id: active.id,
        tagName: active.tagName
      },
      outline: {
        style: focus.outlineStyle,
        width: Number.parseFloat(focus.outlineWidth),
        color: focus.outlineColor
      },
      catalog: {
        panelBottom: panelBounds.bottom,
        dockTop: dockBounds.top,
        safeGap: dockBounds.top - panelBounds.bottom,
        lastItemInsideScrollport:
          lastBounds.top >= gridBounds.top - 1 &&
          lastBounds.bottom <= gridBounds.bottom + 1
      }
    };
  });
  invariant(metrics !== null, "zoomed catalog geometry was unavailable");
  invariant(metrics.catalog.safeGap >= 0, `zoomed catalog overlaps dock by ${-metrics.catalog.safeGap}px`);
  invariant(metrics.catalog.lastItemInsideScrollport, "last catalog item escaped its scrollport");
  invariant(metrics.activeElement.id.length > 0, "focused catalog item has no stable ID");
  invariant(metrics.outline.style !== "none" && metrics.outline.width >= 2, "catalog focus is not visible");
  return metrics;
}

async function verifyZoomedSettingsFocus(
  page: Page
): Promise<CaptureInteractionMetrics> {
  const workbench = page.locator(".settings-workbench");
  const activeTab = page.getByRole("tab", { selected: true });
  await activeTab.focus();
  await page.keyboard.press("Tab");
  const metrics = await page.evaluate(() => {
    const active = document.activeElement as HTMLElement | null;
    if (!active) return null;
    const focus = getComputedStyle(active);
    const selectors = [
      ".settings-close",
      ".locale-options button",
      ".save-slot-actions button",
      ".new-slot-form button",
      ".settings-action-button",
      ".protected-save-notice button",
      ".new-slot-form input",
      ".save-slot-heading input"
    ].join(",");
    const targets = Array.from(
      document.querySelectorAll<HTMLElement>(selectors)
    ).filter((element) => {
      const bounds = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return bounds.width > 0 && bounds.height > 0 && style.visibility !== "hidden";
    });
    const widths = targets.map((element) => element.getBoundingClientRect().width);
    const heights = targets.map((element) => element.getBoundingClientRect().height);
    return {
      activeElement: {
        id: active.id,
        tagName: active.tagName
      },
      outline: {
        style: focus.outlineStyle,
        width: Number.parseFloat(focus.outlineWidth),
        color: focus.outlineColor
      },
      settings: {
        measuredTargetCount: targets.length,
        minimumTargetWidth: Math.min(...widths),
        minimumTargetHeight: Math.min(...heights)
      }
    };
  });
  invariant(metrics !== null, "zoomed settings focus metrics were unavailable");
  invariant(metrics.settings.measuredTargetCount > 0, "no settings targets were measured");
  invariant(metrics.settings.minimumTargetWidth >= 44, `settings target width fell to ${metrics.settings.minimumTargetWidth}px`);
  invariant(metrics.settings.minimumTargetHeight >= 44, `settings target height fell to ${metrics.settings.minimumTargetHeight}px`);
  invariant(metrics.activeElement.id.startsWith("settings-panel-"), `workbench focus landed on ${metrics.activeElement.id || metrics.activeElement.tagName}`);
  invariant(metrics.outline.style !== "none" && metrics.outline.width >= 2, "settings workbench focus is not visible");
  return metrics;
}

async function verifyZoomedSettingsScroll(
  page: Page,
  scrollToEnd: boolean
): Promise<void> {
  const frame = page.locator(".settings-workbench-frame");
  await frame.waitFor({ state: "visible" });
  await page.waitForFunction(
    () =>
      document
        .querySelector(".settings-workbench-frame")
        ?.getAttribute("data-scrollable") === "true"
  );
  if (!scrollToEnd) {
    await page.locator(".settings-scroll-cue").waitFor({ state: "visible" });
    return;
  }
  await page.locator(".settings-workbench").evaluate((element) => {
    element.scrollTop = element.scrollHeight;
    element.dispatchEvent(new Event("scroll"));
  });
  await page.waitForFunction(
    () =>
      document
        .querySelector(".settings-workbench-frame")
        ?.getAttribute("data-scroll-end") === "true"
  );
  const importBounds = await page.locator(".import-control").evaluate((element) => {
    const bounds = element.getBoundingClientRect();
    return {
      top: bounds.top,
      right: bounds.right,
      bottom: bounds.bottom,
      left: bounds.left
    };
  });
  invariant(
    importBounds.top >= 0 &&
      importBounds.left >= 0 &&
      importBounds.right <= 960 &&
      importBounds.bottom <= 540,
    `zoomed import control escaped viewport: ${JSON.stringify(importBounds)}`
  );
}

function assertNoPageFailures(id: string, journal: PageJournal): void {
  const failures = [
    ...journal.pageErrors.map((message) => `pageerror: ${message}`),
    ...journal.consoleErrors.map((message) => `console: ${message}`),
    ...journal.failedAtlasRequests.map((message) => `request: ${message}`)
  ];
  invariant(failures.length === 0, `${id}: ${failures.join(" | ")}`);
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
