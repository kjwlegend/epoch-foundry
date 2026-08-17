import type { Browser, Page } from "@playwright/test";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { installVisualFixture } from "./browser-fixture-storage";
import {
  UI_SHELL_AB_BASELINE_QUERY,
  UI_SHELL_AB_FIXTURE_ID,
  type UiShellAbCaptureRecord,
  type UiShellAbDefinition,
  type UiShellAbMode,
  type UiShellAbScene
} from "./ui-shell-ab-capture-config";
import {
  UI_SHELL_CAPTURE_POLICY,
  type UiShellCapturePolicy
} from "./ui-shell-runtime-capture-config";
import {
  assertNoUiShellAbPageFailures,
  observeUiShellAbPage,
  type UiShellAbPageJournal
} from "./ui-shell-ab-page-journal";
import { createVisualSceneFixture } from "./visual-scenarios";

const CAPTURE_FIXTURE = createVisualSceneFixture(
  UI_SHELL_AB_FIXTURE_ID
);

export async function captureUiShellAbDefinition(
  browser: Browser,
  origin: string,
  captureRoot: string,
  mode: UiShellAbMode,
  definition: UiShellAbDefinition,
  policy: UiShellCapturePolicy = UI_SHELL_CAPTURE_POLICY
): Promise<UiShellAbCaptureRecord> {
  const context = await browser.newContext({
    viewport: definition.viewport,
    deviceScaleFactor: 1,
    locale: "zh-CN",
    colorScheme: "dark",
    reducedMotion: "reduce"
  });
  const page = await context.newPage();
  const journal = observeUiShellAbPage(page);
  try {
    await page.goto(`${origin}/fixture`);
    await installVisualFixture(
      page,
      CAPTURE_FIXTURE.serialized,
      `ui-shell-ab-${UI_SHELL_AB_FIXTURE_ID}`
    );
    const query =
      mode === "candidate"
        ? policy.candidateQuery
        : UI_SHELL_AB_BASELINE_QUERY;
    await page.goto(`${origin}${query}`);
    await installCaptureStabilityStyle(page);
    await waitForRuntime(page, mode);
    await composeScene(page, definition.scene);
    await assertShellMode(page, mode, definition.scene, journal, policy);
    await page.mouse.move(0, 0);
    await page.evaluate(() => {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    });
    await settlePresentation(page);
    assertNoUiShellAbPageFailures(`${mode}/${definition.id}`, journal);

    const loomBeamHeight = await page
      .getByTestId("loom-status-beam")
      .evaluate((element) => element.getBoundingClientRect().height);
    if (mode === "candidate") {
      invariant(
        loomBeamHeight === policy.loomBeamHeight,
        `${definition.id}: candidate loom beam was ${loomBeamHeight}px; expected ${policy.loomBeamHeight}px`
      );
    }

    const assetIds = await visibleAssetIds(page);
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
    assertNoUiShellAbPageFailures(`${mode}/${definition.id}`, journal);
    const finalBytes = await readFile(absolutePath);
    const warmHash = createHash("sha256").update(warmBytes).digest("hex");
    const finalHash = createHash("sha256").update(finalBytes).digest("hex");
    invariant(
      warmHash === finalHash,
      `${mode}/${definition.id}: multi-frame screenshot hash changed`
    );

    return {
      id: definition.id,
      mode,
      file: path.posix.join(mode, definition.filename),
      sha256: finalHash,
      scene: definition.scene,
      viewport: definition.viewport,
      physicalPixels: definition.viewport,
      atlasState: mode === "candidate" ? "ready" : "absent",
      loomBeamHeight,
      visibleAssetIds: assetIds,
      atlasRequests: [...new Set(journal.atlasRequests)].sort(),
      frameHashStable: true
    };
  } finally {
    await context.close();
  }
}

async function waitForRuntime(
  page: Page,
  mode: UiShellAbMode
): Promise<void> {
  await page.waitForFunction(
    (candidate) => {
      const root = document.documentElement;
      const runtimeReady =
        root.dataset.visualQaReady === "true" &&
        document.querySelector('canvas[data-world-ready="true"]') !== null;
      if (!runtimeReady) return false;
      return candidate
        ? root.dataset.uiShellAtlas === "ready"
        : !root.hasAttribute("data-ui-shell-atlas");
    },
    mode === "candidate"
  );
}

async function composeScene(
  page: Page,
  scene: UiShellAbScene
): Promise<void> {
  const pauseMenu = page.getByTestId("pause-menu");
  await pauseMenu.waitFor({ state: "visible" });
  if (scene === "pause") return;
  if (scene === "catalog") {
    await pauseMenu
      .getByRole("button", { name: "继续运行", exact: true })
      .click();
    await pauseMenu.waitFor({ state: "hidden" });
    await page
      .getByRole("button", { name: "建造目录", exact: true })
      .click();
    await page
      .locator('.build-catalog-panel[data-catalog-level="categories"]')
      .waitFor({ state: "visible" });
    return;
  }
  await pauseMenu
    .getByRole("button", { name: "打开设置", exact: true })
    .click();
  await page
    .locator(".settings-dialog[open]")
    .waitFor({ state: "visible" });
}

async function assertShellMode(
  page: Page,
  mode: UiShellAbMode,
  scene: UiShellAbScene,
  journal: UiShellAbPageJournal,
  policy: UiShellCapturePolicy
): Promise<void> {
  if (mode === "baseline") {
    const state = await page
      .locator("html")
      .getAttribute("data-ui-shell-atlas");
    invariant(state === null, `baseline atlas state was ${String(state)}`);
    invariant(journal.atlasRequests.length === 0, "baseline requested atlas");
    invariant(
      (await page.locator("canvas[data-ui-atlas-surface]").count()) === 0,
      "baseline created atlas surfaces"
    );
    return;
  }

  const requiredId = policy.sceneAssetIds[scene];
  await waitForVisibleSurface(page, requiredId);
  invariant(journal.atlasRequests.length > 0, "candidate did not request atlas");
  const variant = await page
    .locator("html")
    .getAttribute("data-ui-shell-atlas-variant");
  invariant(
    variant === policy.variant,
    `candidate variant was ${String(variant)}; expected ${policy.variant}`
  );
  if (scene === "pause") {
    for (const assetId of policy.requiredAssetIds) {
      await waitForVisibleSurface(page, assetId);
    }
  }
}

async function waitForVisibleSurface(
  page: Page,
  assetId: string
): Promise<void> {
  await page.waitForFunction(
    (id) =>
      Array.from(
        document.querySelectorAll<HTMLCanvasElement>(
          `canvas[data-ui-atlas-surface][data-ui-atlas-surface-state="ready"][data-ui-asset-id="${id}"]`
        )
      ).some((canvas) => {
        const rect = canvas.getBoundingClientRect();
        const style = getComputedStyle(canvas);
        return (
          rect.width > 0 &&
          rect.height > 0 &&
          style.display !== "none" &&
          style.visibility !== "hidden"
        );
      }),
    assetId
  );
}

async function visibleAssetIds(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    Array.from(
      document.querySelectorAll<HTMLCanvasElement>(
        'canvas[data-ui-atlas-surface][data-ui-atlas-surface-state="ready"][data-ui-asset-id]'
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
      }
      svg.interface-icon[data-interface-icon="pause"] {
        shape-rendering: crispEdges !important;
      }
    `
  });
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
