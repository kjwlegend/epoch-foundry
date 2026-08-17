import type { Browser, Page } from "@playwright/test";
import {
  UI_SHELL_R712_CORE_NON_TARGET_PATHS,
  UI_SHELL_R712_NEAR_MISS_PATHS,
  UI_SHELL_R712_POSITIVE_QUERY_PATHS,
  UI_SHELL_R712_R7_CUSTOM_PROPERTIES
} from "./ui-shell-r712-accessibility-contract";
import {
  assertUiShellR712NoPageFailures,
  openUiShellR712AuditPage
} from "./ui-shell-r712-accessibility-browser";

interface UiShellR712RouteProjection {
  readonly route: string;
  readonly viewport: "1440x900" | "390x844";
  readonly r7Token: string | null;
  readonly catalogToken: string | null;
  readonly inspectorToken: string | null;
  readonly inlineR7Properties: readonly string[];
  readonly computedR7Properties: Readonly<Record<string, string>>;
  readonly matchingR7SelectorBlocks: number;
  readonly pageErrors: 0;
  readonly consoleErrors: 0;
  readonly failedRequests: 0;
}

interface UiShellR712SelectorBlock {
  readonly selectorText: string;
  readonly mediaConditions: readonly string[];
  readonly matchesDocument: boolean;
}

export interface UiShellR712IsolationEvidence {
  readonly positiveQueryCases: readonly UiShellR712RouteProjection[];
  readonly nonTargetCases: readonly UiShellR712RouteProjection[];
  readonly coreNonTargetRouteViewportCases: 8;
  readonly nearMissQueryCases: 6;
  readonly totalNonTargetCases: 14;
  readonly r7DomTokensObservedOnNonTargets: 0;
  readonly r7InlineCustomPropertiesObservedOnNonTargets: 0;
  readonly nonemptyComputedCustomPropertiesObservedOnNonTargets: 0;
  readonly matchingR7CssSelectorBlocksObservedOnNonTargets: 0;
  readonly r7CssSelectorBlocks: 12;
  readonly allR7SelectorBlocksExactTokenScoped: true;
  readonly r7NarrowMediaRulesAdded: false;
  readonly mediaConditions: readonly string[];
  readonly selectorBlocks: readonly UiShellR712SelectorBlock[];
  readonly pageErrors: 0;
  readonly consoleErrors: 0;
  readonly failedRequests: 0;
}

export async function probeUiShellR712Isolation(
  browser: Browser,
  origin: string
): Promise<UiShellR712IsolationEvidence> {
  const positiveQueryCases: UiShellR712RouteProjection[] = [];
  let canonicalSelectors: readonly UiShellR712SelectorBlock[] | null = null;
  for (const route of UI_SHELL_R712_POSITIVE_QUERY_PATHS) {
    const result = await probeRoute(
      browser,
      origin,
      route,
      { width: 1_440, height: 900 }
    );
    assertPositiveProjection(result.projection);
    canonicalSelectors ??= result.selectors;
    assertSameSelectorContract(canonicalSelectors, result.selectors);
    positiveQueryCases.push(result.projection);
  }
  invariant(canonicalSelectors !== null, "positive R7 selector evidence missing");
  invariant(canonicalSelectors.length === 12, "R7 selector block count differs");
  invariant(
    canonicalSelectors.every(({ selectorText }) =>
      selectorText.trim().startsWith(
        '.game-shell[data-ui-shell-r7="safe-frame"]'
      )
    ),
    "R7 selector block is not exact-token scoped"
  );
  const mediaConditions = [...new Set(canonicalSelectors.flatMap(
    ({ mediaConditions: conditions }) => conditions
  ))].sort();
  invariant(
    mediaConditions.every((condition) =>
      !/(?:min-|max-)?width\s*:/iu.test(condition)
    ),
    "R7 introduced a narrow or width media rule"
  );

  const nonTargetCases: UiShellR712RouteProjection[] = [];
  for (const viewport of [
    { width: 1_440, height: 900 },
    { width: 390, height: 844 }
  ] as const) {
    for (const route of UI_SHELL_R712_CORE_NON_TARGET_PATHS) {
      const result = await probeRoute(browser, origin, route, viewport);
      assertNonTargetProjection(result.projection);
      assertSameSelectorContract(canonicalSelectors, result.selectors);
      nonTargetCases.push(result.projection);
    }
  }
  for (const route of UI_SHELL_R712_NEAR_MISS_PATHS) {
    const result = await probeRoute(
      browser,
      origin,
      route,
      { width: 1_440, height: 900 }
    );
    assertNonTargetProjection(result.projection);
    assertSameSelectorContract(canonicalSelectors, result.selectors);
    nonTargetCases.push(result.projection);
  }
  invariant(nonTargetCases.length === 14, "non-target case count differs");
  return {
    positiveQueryCases,
    nonTargetCases,
    coreNonTargetRouteViewportCases: 8,
    nearMissQueryCases: 6,
    totalNonTargetCases: 14,
    r7DomTokensObservedOnNonTargets: 0,
    r7InlineCustomPropertiesObservedOnNonTargets: 0,
    nonemptyComputedCustomPropertiesObservedOnNonTargets: 0,
    matchingR7CssSelectorBlocksObservedOnNonTargets: 0,
    r7CssSelectorBlocks: 12,
    allR7SelectorBlocksExactTokenScoped: true,
    r7NarrowMediaRulesAdded: false,
    mediaConditions,
    selectorBlocks: canonicalSelectors,
    pageErrors: 0,
    consoleErrors: 0,
    failedRequests: 0
  };
}

async function probeRoute(
  browser: Browser,
  origin: string,
  route: string,
  viewport: { readonly width: 1_440 | 390; readonly height: 900 | 844 }
) {
  const audit = await openUiShellR712AuditPage(browser, origin, route, {
    viewport,
    reducedMotion: "reduce"
  });
  try {
    const observation = await audit.page.evaluate((properties) => {
      const shell = document.querySelector<HTMLElement>(".game-shell");
      if (!shell) throw new Error("game shell missing");
      const style = getComputedStyle(shell);
      return {
        r7Token: shell.getAttribute("data-ui-shell-r7"),
        catalogToken: shell.getAttribute("data-r7-catalog-open"),
        inspectorToken: shell.getAttribute("data-r7-inspector-open"),
        inlineR7Properties: Array.from(shell.style).filter((name) =>
          name.startsWith("--r7-")
        ),
        computedR7Properties: Object.fromEntries(properties.map((name) => [
          name,
          style.getPropertyValue(name).trim()
        ]))
      };
    }, UI_SHELL_R712_R7_CUSTOM_PROPERTIES);
    const selectors = await readR7SelectorBlocks(audit.page);
    assertUiShellR712NoPageFailures(`${viewport.width}x${viewport.height}:${route}`, audit.journal);
    return {
      projection: {
        route,
        viewport: `${viewport.width}x${viewport.height}` as
          "1440x900" | "390x844",
        ...observation,
        matchingR7SelectorBlocks: selectors.filter(
          ({ matchesDocument }) => matchesDocument
        ).length,
        pageErrors: 0 as const,
        consoleErrors: 0 as const,
        failedRequests: 0 as const
      },
      selectors
    };
  } finally {
    await audit.context.close();
  }
}

async function readR7SelectorBlocks(
  page: Page
): Promise<readonly UiShellR712SelectorBlock[]> {
  const result = await page.evaluate(() => {
    const blocks: UiShellR712SelectorBlock[] = [];
    let inaccessibleSheets = 0;
    const visit = (rules: CSSRuleList, mediaConditions: string[]) => {
      for (const rule of Array.from(rules)) {
        if (rule instanceof CSSStyleRule &&
          rule.selectorText.includes("data-ui-shell-r7")) {
          blocks.push({
            selectorText: rule.selectorText,
            mediaConditions,
            matchesDocument: document.querySelector(rule.selectorText) !== null
          });
        }
        if (rule instanceof CSSMediaRule) {
          visit(rule.cssRules, [...mediaConditions, rule.conditionText]);
        }
      }
    };
    for (const sheet of Array.from(document.styleSheets)) {
      try {
        visit(sheet.cssRules, []);
      } catch {
        inaccessibleSheets += 1;
      }
    }
    return { blocks, inaccessibleSheets };
  });
  invariant(result.inaccessibleSheets === 0, "stylesheet CSSOM was inaccessible");
  return result.blocks;
}

function assertPositiveProjection(value: UiShellR712RouteProjection): void {
  invariant(value.r7Token === "safe-frame", `${value.route}: R7 token missing`);
  invariant(
    value.catalogToken !== null && value.inspectorToken !== null,
    `${value.route}: R7 state token missing`
  );
  invariant(
    value.inlineR7Properties.length === 8 &&
      UI_SHELL_R712_R7_CUSTOM_PROPERTIES.every((name) =>
        value.computedR7Properties[name] !== ""
      ),
    `${value.route}: R7 custom-property projection incomplete`
  );
  invariant(
    value.matchingR7SelectorBlocks > 0,
    `${value.route}: no R7 selector matches the exact query`
  );
}

function assertNonTargetProjection(value: UiShellR712RouteProjection): void {
  invariant(
    value.r7Token === null && value.catalogToken === null &&
      value.inspectorToken === null,
    `${value.route}: R7 DOM token leaked`
  );
  invariant(
    value.inlineR7Properties.length === 0 &&
      Object.values(value.computedR7Properties).every((entry) => entry === ""),
    `${value.route}: R7 custom property leaked`
  );
  invariant(
    value.matchingR7SelectorBlocks === 0,
    `${value.route}: R7 selector matched a non-target route`
  );
}

function assertSameSelectorContract(
  expected: readonly UiShellR712SelectorBlock[],
  actual: readonly UiShellR712SelectorBlock[]
): void {
  const contract = (entries: readonly UiShellR712SelectorBlock[]) =>
    entries.map(({ selectorText, mediaConditions }) => ({
      selectorText,
      mediaConditions
    }));
  invariant(
    JSON.stringify(contract(expected)) === JSON.stringify(contract(actual)),
    "R7 CSS selector contract changed between routes"
  );
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
