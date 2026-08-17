import type { Browser, Page } from "@playwright/test";
import { UI_SHELL_R712_CANDIDATE_PATH } from
  "./ui-shell-r712-accessibility-contract";
import {
  assertUiShellR712NoPageFailures,
  openUiShellR712AuditPage,
  resumeUiShellR712Fixture,
  waitForUiShellR712CatalogLevel
} from "./ui-shell-r712-accessibility-browser";
import { readUiShellR712HiddenTechnology } from
  "./ui-shell-r712-accessibility-technology";

const EXPECTED_FIRST_CATEGORY = "build-category.gathering";

export interface UiShellR712ForcedPreferencesEvidence {
  readonly forcedColorsActive: true;
  readonly reducedMotionActive: true;
  readonly atlasState: "high-contrast";
  readonly focusedCategory: string;
  readonly outlineWidthPx: number;
  readonly outlineStyle: string;
  readonly maximumTransitionTimeMs: number;
  readonly technologyExposedAxRootCount: 0;
  readonly visibleTargetsChecked: number;
  readonly minimumTargetWidthPx: number;
  readonly minimumTargetHeightPx: number;
  readonly hardEdges: UiShellR712HardEdgeEvidence;
  readonly pageErrors: 0;
  readonly consoleErrors: 0;
  readonly failedRequests: 0;
}

export interface UiShellR712HardEdgeEvidence {
  readonly brandSigil: "0px";
  readonly catalogToggle: "0px";
  readonly toolButtons: readonly "0px"[];
  readonly rotateButton: "0px";
  readonly brandInternalBars: readonly string[];
}

export async function probeUiShellR712ForcedPreferences(
  browser: Browser,
  origin: string
): Promise<UiShellR712ForcedPreferencesEvidence> {
  const audit = await openUiShellR712AuditPage(
    browser,
    origin,
    UI_SHELL_R712_CANDIDATE_PATH,
    {
      viewport: { width: 1_440, height: 900 },
      reducedMotion: "reduce",
      forcedColors: "active"
    }
  );
  const cdp = await audit.context.newCDPSession(audit.page);
  await cdp.send("Accessibility.enable");
  try {
    await resumeUiShellR712Fixture(audit.page);
    await audit.page.keyboard.press("KeyB");
    await waitForUiShellR712CatalogLevel(audit.page, "categories");
    const observation = await readForcedPreferenceState(audit.page);
    invariant(observation.forcedColorsActive, "forced colors are inactive");
    invariant(observation.reducedMotionActive, "reduced motion is inactive");
    invariant(observation.atlasState === "high-contrast", "atlas state differs");
    invariant(
      observation.focusedCategory === EXPECTED_FIRST_CATEGORY,
      "forced-colors category focus differs"
    );
    invariant(
      observation.outlineWidthPx >= 3 && observation.outlineStyle === "solid",
      "forced-colors focus outline is insufficient"
    );
    invariant(
      observation.maximumTransitionTimeMs <= 0.01,
      "reduced-motion transition exceeds 0.01ms"
    );
    const hidden = await readUiShellR712HiddenTechnology(audit.page, cdp);
    const targets = await readUiShellR712VisibleTargets(
      audit.page,
      "#build-catalog-panel button, .tool-dock button"
    );
    const hardEdges = await readUiShellR712HardEdges(audit.page);
    assertUiShellR712NoPageFailures("forced-preferences", audit.journal);
    return {
      forcedColorsActive: true,
      reducedMotionActive: true,
      atlasState: "high-contrast",
      focusedCategory: observation.focusedCategory,
      outlineWidthPx: observation.outlineWidthPx,
      outlineStyle: observation.outlineStyle,
      maximumTransitionTimeMs: observation.maximumTransitionTimeMs,
      technologyExposedAxRootCount: hidden.exposedAxRootCount,
      visibleTargetsChecked: targets.count,
      minimumTargetWidthPx: targets.minimumWidth,
      minimumTargetHeightPx: targets.minimumHeight,
      hardEdges,
      pageErrors: 0,
      consoleErrors: 0,
      failedRequests: 0
    };
  } finally {
    await cdp.detach();
    await audit.context.close();
  }
}

export async function readUiShellR712HardEdges(
  page: Page
): Promise<UiShellR712HardEdgeEvidence> {
  const evidence = await page.evaluate(() => ({
    brandSigil: getComputedStyle(
      document.querySelector<HTMLElement>(".brand-sigil")!
    ).borderRadius,
    catalogToggle: getComputedStyle(
      document.querySelector<HTMLElement>(".catalog-toggle")!
    ).borderRadius,
    toolButtons: Array.from(document.querySelectorAll<HTMLElement>(
      ".tool-button"
    )).map((element) => getComputedStyle(element).borderRadius),
    rotateButton: getComputedStyle(
      document.querySelector<HTMLElement>(".rotate-button")!
    ).borderRadius,
    brandInternalBars: Array.from(document.querySelectorAll<HTMLElement>(
      ".brand-sigil i"
    )).map((element) => getComputedStyle(element).borderRadius)
  }));
  invariant(
    evidence.brandSigil === "0px" &&
      evidence.catalogToggle === "0px" &&
      evidence.rotateButton === "0px" &&
      evidence.toolButtons.length >= 3 &&
      evidence.toolButtons.every((radius) => radius === "0px"),
    "candidate brand or tool hard edge regressed"
  );
  return evidence as UiShellR712HardEdgeEvidence;
}

export async function readUiShellR712VisibleTargets(
  page: Page,
  selector: string
): Promise<{
  readonly count: number;
  readonly minimumWidth: number;
  readonly minimumHeight: number;
}> {
  const sizes = await page.locator(selector).evaluateAll((elements) =>
    elements.filter((element) => {
      const bounds = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return bounds.width > 0 && bounds.height > 0 &&
        style.display !== "none" && style.visibility !== "hidden";
    }).map((element) => {
      const bounds = element.getBoundingClientRect();
      return { width: bounds.width, height: bounds.height };
    })
  );
  invariant(sizes.length > 0, "no visible target was measured");
  const result = {
    count: sizes.length,
    minimumWidth: Math.min(...sizes.map(({ width }) => width)),
    minimumHeight: Math.min(...sizes.map(({ height }) => height))
  };
  invariant(
    result.minimumWidth >= 44 && result.minimumHeight >= 44,
    "visible target is smaller than 44px"
  );
  return result;
}

async function readForcedPreferenceState(page: Page) {
  return page.evaluate(() => {
    const target = document.activeElement as HTMLElement;
    const style = getComputedStyle(target);
    const timeMs = (raw: string) => raw.split(",").map((part) => {
      const token = part.trim();
      return token.endsWith("ms")
        ? Number.parseFloat(token)
        : Number.parseFloat(token) * 1_000;
    });
    return {
      forcedColorsActive: window.matchMedia("(forced-colors: active)").matches,
      reducedMotionActive: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      atlasState: document.documentElement.dataset.uiShellAtlas,
      focusedCategory: target.dataset.categoryId ?? "",
      outlineWidthPx: Number.parseFloat(style.outlineWidth),
      outlineStyle: style.outlineStyle,
      maximumTransitionTimeMs: Math.max(
        0,
        ...timeMs(style.transitionDuration),
        ...timeMs(style.transitionDelay)
      )
    };
  });
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
