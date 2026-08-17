import type {
  Browser,
  BrowserContextOptions,
  Page
} from "@playwright/test";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { installVisualFixture } from "./browser-fixture-storage";
import {
  UI_SHELL_R6_CATALOG_BASELINE_QUERY,
  UI_SHELL_R6_CATALOG_CANDIDATE_QUERY,
  UI_SHELL_R6_CATALOG_FIXTURE_ID,
  type UiShellR6CatalogCaptureRecord,
  type UiShellR6CatalogDefinition,
  type UiShellR6CatalogMode,
  type UiShellR6CatalogScrollMetrics
} from "./ui-shell-r6-catalog-capture-config";
import {
  assertNoUiShellAbPageFailures,
  observeUiShellAbPage
} from "./ui-shell-ab-page-journal";
import { createVisualSceneFixture } from "./visual-scenarios";

const CAPTURE_FIXTURE = createVisualSceneFixture(
  UI_SHELL_R6_CATALOG_FIXTURE_ID
);

export async function captureUiShellR6CatalogDefinition(
  browser: Browser,
  origin: string,
  captureRoot: string,
  mode: UiShellR6CatalogMode,
  definition: UiShellR6CatalogDefinition
): Promise<UiShellR6CatalogCaptureRecord> {
  const contextOptions: BrowserContextOptions = {
    viewport: definition.viewport,
    deviceScaleFactor: definition.deviceScaleFactor,
    locale: "zh-CN",
    colorScheme: "dark",
    reducedMotion: "reduce"
  };
  if (definition.screen) contextOptions.screen = definition.screen;
  const context = await browser.newContext(contextOptions);
  const page = await context.newPage();
  const journal = observeUiShellAbPage(page);
  try {
    await page.goto(`${origin}/fixture`);
    await installVisualFixture(
      page,
      CAPTURE_FIXTURE.serialized,
      "ui-shell-r6-catalog-ab"
    );
    const query =
      mode === "baseline"
        ? UI_SHELL_R6_CATALOG_BASELINE_QUERY
        : UI_SHELL_R6_CATALOG_CANDIDATE_QUERY;
    await page.goto(`${origin}${query}`);
    await installCaptureStabilityStyle(page);
    await waitForAtlasV2Runtime(page);
    await composeCatalogDefinition(page, definition);
    await page.mouse.move(0, 0);
    await page.evaluate(() => {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    });
    await settlePresentation(page);
    assertNoUiShellAbPageFailures(`${mode}/${definition.id}`, journal);

    const projection = await readCatalogProjection(page);
    assertModeProjection(mode, definition, projection);
    const visibleAssetIds = await readVisibleAssetIds(page);
    invariant(
      visibleAssetIds.includes("ui.frame.panel-docked"),
      `${mode}/${definition.id}: panel atlas surface is not visible`
    );
    invariant(
      journal.atlasRequests.length > 0,
      `${mode}/${definition.id}: atlas-v2 fixture made no atlas request`
    );

    const absolutePath = path.join(captureRoot, definition.filename);
    const warmBytes = await page.screenshot({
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
    const finalBytes = await readFile(absolutePath);
    const warmHash = sha256(warmBytes);
    const finalHash = sha256(finalBytes);
    invariant(
      warmHash === finalHash,
      `${mode}/${definition.id}: settled multi-frame PNG hash changed`
    );
    assertNoUiShellAbPageFailures(`${mode}/${definition.id}`, journal);

    return {
      id: definition.id,
      mode,
      file: path.posix.join(mode, definition.filename),
      sha256: finalHash,
      level: definition.level,
      viewport: definition.viewport,
      deviceScaleFactor: definition.deviceScaleFactor,
      physicalPixels: {
        width: definition.viewport.width * definition.deviceScaleFactor,
        height: definition.viewport.height * definition.deviceScaleFactor
      },
      atlasState: "ready",
      atlasVariant: "atlas-v2",
      fixtureRole:
        mode === "baseline" ? "r5-atlas-v2" : "r6-atlas-v2",
      r6PanelEnabled: projection.r6PanelEnabled,
      r6Token: projection.r6Token,
      semanticGlyphsVisible: projection.semanticGlyphsVisible,
      legacyGlyphsVisible: projection.legacyGlyphsVisible,
      contentIds: projection.contentIds,
      glyphTokens: projection.glyphTokens,
      scroll: projection.scroll,
      visibleAssetIds,
      atlasRequests: [...new Set(journal.atlasRequests)].sort(),
      frameHashStable: true
    };
  } finally {
    await context.close();
  }
}

async function waitForAtlasV2Runtime(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const root = document.documentElement;
    return (
      root.dataset.visualQaReady === "true" &&
      root.dataset.uiShellAtlas === "ready" &&
      root.dataset.uiShellAtlasVariant === "atlas-v2" &&
      document.querySelector('canvas[data-world-ready="true"]') !== null
    );
  });
}

async function composeCatalogDefinition(
  page: Page,
  definition: UiShellR6CatalogDefinition
): Promise<void> {
  const pauseMenu = page.getByTestId("pause-menu");
  await pauseMenu.waitFor({ state: "visible" });
  await pauseMenu
    .getByRole("button", { name: "继续运行", exact: true })
    .click();
  await pauseMenu.waitFor({ state: "hidden" });
  await page.getByRole("button", { name: "建造目录", exact: true }).click();
  const panel = page.locator("#build-catalog-panel");
  await panel.waitFor({ state: "visible" });

  if (definition.categoryId) {
    await panel
      .locator(`[data-category-id="${definition.categoryId}"]`)
      .click();
    await panel.waitFor({ state: "visible" });
    await page.waitForFunction(
      () =>
        document.querySelector("#build-catalog-panel")?.getAttribute(
          "data-catalog-level"
        ) === "groups"
    );
  }
  if (definition.groupId) {
    await panel
      .locator(`[data-group-id="${definition.groupId}"]`)
      .click();
    await page.waitForFunction(
      () =>
        document.querySelector("#build-catalog-panel")?.getAttribute(
          "data-catalog-level"
        ) === "entries"
    );
  }
  invariant(
    (await panel.getAttribute("data-catalog-level")) === definition.level,
    `${definition.id}: catalog did not reach ${definition.level}`
  );

  const scrollport = panel.locator(".build-catalog-grid");
  await scrollport.waitFor({ state: "visible" });
  await scrollport.evaluate((element, position) => {
    element.scrollTop = position === "end" ? element.scrollHeight : 0;
    element.dispatchEvent(new Event("scroll", { bubbles: true }));
  }, definition.scrollPosition);
  await page.waitForFunction(
    ({ position }) => {
      const element = document.querySelector<HTMLElement>(
        "#build-catalog-panel .build-catalog-grid"
      );
      if (!element) return false;
      return position === "end"
        ? element.scrollTop + element.clientHeight >=
            element.scrollHeight - 1
        : element.scrollTop <= 0.5;
    },
    { position: definition.scrollPosition }
  );
  if (definition.deviceScaleFactor === 2) {
    const last = scrollport.locator(":scope > [data-category-id]").last();
    invariant((await last.count()) === 1, `${definition.id}: last category missing`);
    if (definition.scrollPosition === "end") {
      await last.waitFor({ state: "visible" });
    }
  }
}

interface CatalogProjection {
  readonly r6PanelEnabled: boolean;
  readonly r6Token: "" | "1";
  readonly semanticGlyphsVisible: number;
  readonly legacyGlyphsVisible: number;
  readonly contentIds: string[];
  readonly glyphTokens: string[];
  readonly scroll: UiShellR6CatalogScrollMetrics;
}

async function readCatalogProjection(page: Page): Promise<CatalogProjection> {
  return page.locator("#build-catalog-panel").evaluate((panel) => {
    const contentElements = Array.from(
      panel.querySelectorAll<HTMLElement>(
        ":scope [data-category-id], :scope [data-group-id], :scope [data-building-id]"
      )
    ).filter((element) => {
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return (
        rect.width > 0 &&
        rect.height > 0 &&
        style.display !== "none" &&
        style.visibility !== "hidden"
      );
    });
    const scrollport = panel.querySelector<HTMLElement>(
      ".build-catalog-grid"
    );
    if (!scrollport) throw new Error("catalog scrollport missing");
    const shell = panel.querySelector<HTMLElement>(
      ".build-catalog-scroll-shell"
    );
    const cue = panel.querySelector<HTMLElement>(
      ".build-catalog-scroll-cue"
    );
    const scrollable = scrollport.scrollHeight > scrollport.clientHeight + 1;
    const atEnd =
      !scrollable ||
      scrollport.scrollTop + scrollport.clientHeight >=
        scrollport.scrollHeight - 1;
    return {
      r6PanelEnabled: panel.getAttribute("data-catalog-r6") === "true",
      r6Token: getComputedStyle(panel)
        .getPropertyValue("--r6-catalog-semantic-glyphs")
        .trim() as "" | "1",
      semanticGlyphsVisible: Array.from(
        panel.querySelectorAll(".catalog-semantic-glyph")
      ).filter((element) => {
        const rect = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        return (
          rect.width > 0 &&
          rect.height > 0 &&
          style.display !== "none" &&
          style.visibility !== "hidden"
        );
      }).length,
      legacyGlyphsVisible: Array.from(
        panel.querySelectorAll(".catalog-glyph-legacy")
      ).filter((element) => {
        const mark = element.querySelector("i");
        if (!mark) return false;
        const rect = mark.getBoundingClientRect();
        const style = getComputedStyle(mark);
        return (
          rect.width > 0 &&
          rect.height > 0 &&
          style.display !== "none" &&
          style.visibility !== "hidden"
        );
      }).length,
      contentIds: contentElements.map(
        (element) =>
          element.dataset.categoryId ??
          element.dataset.groupId ??
          element.dataset.buildingId ??
          ""
      ),
      glyphTokens: Array.from(
        panel.querySelectorAll<HTMLElement>(".catalog-glyph[data-glyph-token]")
      )
        .filter((element) => {
          const rect = element.getBoundingClientRect();
          const style = getComputedStyle(element);
          return (
            rect.width > 0 &&
            rect.height > 0 &&
            style.display !== "none" &&
            style.visibility !== "hidden"
          );
        })
        .map((element) => element.dataset.glyphToken ?? ""),
      scroll: {
        scrollTop: scrollport.scrollTop,
        clientHeight: scrollport.clientHeight,
        scrollHeight: scrollport.scrollHeight,
        scrollable,
        atEnd,
        shellPresent: shell !== null,
        cueVisible:
          cue !== null &&
          cue.getBoundingClientRect().width > 0 &&
          cue.getBoundingClientRect().height > 0 &&
          getComputedStyle(cue).display !== "none" &&
          getComputedStyle(cue).visibility !== "hidden"
      }
    };
  });
}

function assertModeProjection(
  mode: UiShellR6CatalogMode,
  definition: UiShellR6CatalogDefinition,
  projection: CatalogProjection
): void {
  invariant(projection.contentIds.length > 0, `${definition.id}: no content`);
  if (mode === "baseline") {
    invariant(!projection.r6PanelEnabled, `${definition.id}: R5 fixture enabled R6`);
    invariant(projection.r6Token === "", `${definition.id}: R5 fixture has R6 CSS token`);
    invariant(!projection.scroll.shellPresent, `${definition.id}: R5 fixture has R6 scroll shell`);
    invariant(!projection.scroll.cueVisible, `${definition.id}: R5 fixture has R6 scroll cue`);
    if (definition.level !== "categories") {
      invariant(projection.semanticGlyphsVisible === 0, `${definition.id}: R5 fixture shows semantic glyphs`);
      invariant(
        projection.legacyGlyphsVisible === projection.contentIds.length,
        `${definition.id}: R5 fixture legacy glyph count ${projection.legacyGlyphsVisible} differs from ${projection.contentIds.length} content IDs (${projection.contentIds.join(", ")})`
      );
    }
    return;
  }
  invariant(projection.r6PanelEnabled, `${definition.id}: R6 panel flag missing`);
  invariant(projection.r6Token === "1", `${definition.id}: R6 CSS token missing`);
  invariant(projection.scroll.shellPresent, `${definition.id}: R6 scroll shell missing`);
  if (definition.level !== "categories") {
    invariant(projection.semanticGlyphsVisible === projection.contentIds.length, `${definition.id}: R6 semantic glyph count differs`);
    invariant(projection.legacyGlyphsVisible === 0, `${definition.id}: R6 still shows legacy glyphs`);
    invariant(!projection.glyphTokens.includes("unknown"), `${definition.id}: R6 contains unknown glyph token`);
  }
  if (definition.deviceScaleFactor === 2) {
    invariant(projection.scroll.scrollable, `${definition.id}: density fixture does not overflow`);
    if (definition.scrollPosition === "top") {
      invariant(!projection.scroll.atEnd, `${definition.id}: top fixture is already at end`);
      invariant(projection.scroll.cueVisible, `${definition.id}: top cue is not visible`);
    } else {
      invariant(projection.scroll.atEnd, `${definition.id}: end fixture did not reach end`);
      invariant(!projection.scroll.cueVisible, `${definition.id}: end cue remains visible`);
    }
  }
}

async function readVisibleAssetIds(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    Array.from(
      document.querySelectorAll<HTMLCanvasElement>(
        'canvas[data-ui-atlas-surface][data-ui-atlas-surface-state="ready"][data-ui-asset-id]'
      )
    )
      .filter((canvas) => {
        const rect = canvas.getBoundingClientRect();
        const style = getComputedStyle(canvas);
        return rect.width > 0 && rect.height > 0 && style.display !== "none";
      })
      .map((canvas) => canvas.dataset.uiAssetId ?? "")
      .filter(Boolean)
      .sort()
  );
}

async function settlePresentation(page: Page): Promise<void> {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
    );
  });
}

async function installCaptureStabilityStyle(page: Page): Promise<void> {
  await page.addStyleTag({
    content: `
      *, *::before, *::after {
        animation: none !important;
        transition: none !important;
        caret-color: transparent !important;
        scroll-behavior: auto !important;
      }
    `
  });
}

function sha256(bytes: Buffer): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
