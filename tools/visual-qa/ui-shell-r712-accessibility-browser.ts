import {
  type Browser,
  type BrowserContext,
  type BrowserContextOptions,
  type Page
} from "@playwright/test";
import { installVisualFixture } from "./browser-fixture-storage";
import { UI_SHELL_R71_AB_CAPTURE_FIXTURE } from
  "./ui-shell-r71-ab-fixture-authority";

export interface UiShellR712PageJournal {
  readonly pageErrors: string[];
  readonly consoleErrors: string[];
  readonly failedRequests: string[];
}

export interface UiShellR712AuditPage {
  readonly context: BrowserContext;
  readonly page: Page;
  readonly journal: UiShellR712PageJournal;
}

export async function openUiShellR712AuditPage(
  browser: Browser,
  origin: string,
  route: string,
  options: BrowserContextOptions
): Promise<UiShellR712AuditPage> {
  const context = await browser.newContext({
    locale: "zh-CN",
    colorScheme: "dark",
    ...options
  });
  const page = await context.newPage();
  await page.addInitScript({
    content: "globalThis.__name = function(value) { return value; };"
  });
  const journal = observePage(page);
  try {
    await page.goto(`${origin}/fixture`);
    await installVisualFixture(
      page,
      UI_SHELL_R71_AB_CAPTURE_FIXTURE.serialized,
      "ui-shell-r712-accessibility-audit"
    );
    await page.goto(`${origin}${route}`);
    await waitForRouteReady(page, route);
    return { context, page, journal };
  } catch (error) {
    await context.close();
    throw error;
  }
}

export async function resumeUiShellR712Fixture(page: Page): Promise<void> {
  const pause = page.getByTestId("pause-menu");
  await pause.waitFor({ state: "visible" });
  await pause.getByRole("button", {
    name: "继续运行",
    exact: true
  }).click();
  await pause.waitFor({ state: "hidden" });
}

export async function settleUiShellR712AuditPage(page: Page): Promise<void> {
  const result = await page.evaluate(async () => {
    await document.fonts.ready;
    for (let index = 0; index < 2; index += 1) {
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    }
    return document.fonts.status;
  });
  invariant(result === "loaded", "audit page fonts did not settle");
}

export async function waitForUiShellR712CatalogLevel(
  page: Page,
  level: "closed" | "categories" | "groups" | "entries"
): Promise<void> {
  await page.waitForFunction((expected) => {
    const panel = document.querySelector<HTMLElement>(
      "#build-catalog-panel"
    );
    return expected === "closed"
      ? panel === null
      : panel?.dataset.catalogLevel === expected;
  }, level);
  await settleUiShellR712AuditPage(page);
}

export async function activeUiShellR712Element(page: Page): Promise<{
  readonly id: string;
  readonly semanticId: string;
  readonly tag: string;
}> {
  return page.evaluate(() => {
    const active = document.activeElement;
    if (!(active instanceof HTMLElement)) {
      return { id: "", semanticId: "", tag: "none" };
    }
    return {
      id: active.id,
      semanticId: active.dataset.categoryId ??
        active.dataset.groupId ??
        active.dataset.buildingId ??
        active.getAttribute("aria-label") ?? "",
      tag: active.tagName.toLowerCase()
    };
  });
}

export function assertUiShellR712NoPageFailures(
  id: string,
  journal: UiShellR712PageJournal
): void {
  const failures = [
    ...journal.pageErrors.map((message) => `pageerror: ${message}`),
    ...journal.consoleErrors.map((message) => `console: ${message}`),
    ...journal.failedRequests.map((message) => `request: ${message}`)
  ];
  invariant(failures.length === 0, `${id}: ${failures.join(" | ")}`);
}

async function waitForRouteReady(page: Page, route: string): Promise<void> {
  const parameters = new URL(route, "http://audit.invalid").searchParams;
  const visualQa = parameters.get("visual-qa") === "1";
  const atlas = parameters.get("ui-shell");
  await page.waitForFunction(
    ({ expectVisualQa, expectAtlas }) => {
      const root = document.documentElement;
      const canvasReady = document.querySelector(
        'canvas[data-world-ready="true"]'
      ) !== null;
      if (!canvasReady) return false;
      if (expectVisualQa && root.dataset.visualQaReady !== "true") return false;
      if (expectAtlas === "atlas-v1" || expectAtlas === "atlas-v2") {
        return root.dataset.uiShellAtlasVariant === expectAtlas &&
          (root.dataset.uiShellAtlas === "ready" ||
            root.dataset.uiShellAtlas === "high-contrast");
      }
      return true;
    },
    { expectVisualQa: visualQa, expectAtlas: atlas }
  );
  await settleUiShellR712AuditPage(page);
}

function observePage(page: Page): UiShellR712PageJournal {
  const journal: UiShellR712PageJournal = {
    pageErrors: [],
    consoleErrors: [],
    failedRequests: []
  };
  page.on("pageerror", (error) => journal.pageErrors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") journal.consoleErrors.push(message.text());
  });
  page.on("requestfailed", (request) => {
    journal.failedRequests.push(
      `${request.url()}: ${request.failure()?.errorText ?? "unknown"}`
    );
  });
  return journal;
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
