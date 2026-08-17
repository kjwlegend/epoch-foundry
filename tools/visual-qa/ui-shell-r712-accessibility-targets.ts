import type { Browser } from "@playwright/test";
import {
  UI_SHELL_R71_AB_DEFINITIONS,
  type UiShellR71AbDefinition
} from "./ui-shell-r71-ab-capture-config";
import { composeUiShellR71AbScene } from
  "./ui-shell-r71-ab-scene-actions";
import { UI_SHELL_R712_CANDIDATE_PATH } from
  "./ui-shell-r712-accessibility-contract";
import {
  assertUiShellR712NoPageFailures,
  openUiShellR712AuditPage,
  settleUiShellR712AuditPage
} from "./ui-shell-r712-accessibility-browser";
import {
  readUiShellR712HardEdges,
  readUiShellR712VisibleTargets,
  type UiShellR712HardEdgeEvidence
} from "./ui-shell-r712-accessibility-presentation";

export interface UiShellR712TargetSizingCase {
  readonly viewport: "1440x900" | "1920x1080";
  readonly realActions: readonly [
    "resume-production-fixture",
    "select-inspection-tool",
    "click-world-building",
    "open-build-catalog"
  ];
  readonly visibleTargetsChecked: number;
  readonly minimumWidthPx: number;
  readonly minimumHeightPx: number;
  readonly hardEdges: UiShellR712HardEdgeEvidence;
  readonly pageErrors: 0;
  readonly consoleErrors: 0;
  readonly failedRequests: 0;
}

export interface UiShellR712TargetSizingEvidence {
  readonly requiredMinimumPx: 44;
  readonly cases: readonly UiShellR712TargetSizingCase[];
  readonly totalVisibleTargetsChecked: number;
  readonly minimumObservedWidthPx: number;
  readonly minimumObservedHeightPx: number;
}

export async function probeUiShellR712TargetSizing(
  browser: Browser,
  origin: string
): Promise<UiShellR712TargetSizingEvidence> {
  const definitions = UI_SHELL_R71_AB_DEFINITIONS.filter((definition) =>
    definition.intent === "inspector-then-long-catalog"
  );
  invariant(definitions.length === 2, "target-sizing scenes are ambiguous");
  const cases: UiShellR712TargetSizingCase[] = [];
  for (const definition of definitions) {
    cases.push(await probeCase(browser, origin, definition));
  }
  return {
    requiredMinimumPx: 44,
    cases,
    totalVisibleTargetsChecked: cases.reduce(
      (total, entry) => total + entry.visibleTargetsChecked,
      0
    ),
    minimumObservedWidthPx: Math.min(
      ...cases.map(({ minimumWidthPx }) => minimumWidthPx)
    ),
    minimumObservedHeightPx: Math.min(
      ...cases.map(({ minimumHeightPx }) => minimumHeightPx)
    )
  };
}

async function probeCase(
  browser: Browser,
  origin: string,
  definition: UiShellR71AbDefinition
): Promise<UiShellR712TargetSizingCase> {
  const audit = await openUiShellR712AuditPage(
    browser,
    origin,
    UI_SHELL_R712_CANDIDATE_PATH,
    {
      viewport: definition.viewport,
      deviceScaleFactor: 1,
      reducedMotion: "reduce"
    }
  );
  try {
    const journal = await composeUiShellR71AbScene(
      audit.page,
      "candidate",
      definition
    );
    await settleUiShellR712AuditPage(audit.page);
    const actions = journal.map(({ action }) => action);
    invariant(
      JSON.stringify(actions) === JSON.stringify([
        "resume-production-fixture",
        "select-inspection-tool",
        "click-world-building",
        "open-build-catalog"
      ]),
      `${definition.pairId}: target-sizing real actions differ`
    );
    const targets = await readUiShellR712VisibleTargets(
      audit.page,
      "#build-catalog-panel button, .building-inspector button, .tool-dock button"
    );
    const hardEdges = await readUiShellR712HardEdges(audit.page);
    assertUiShellR712NoPageFailures(
      `targets-${definition.viewport.width}x${definition.viewport.height}`,
      audit.journal
    );
    return {
      viewport: `${definition.viewport.width}x${definition.viewport.height}` as
        "1440x900" | "1920x1080",
      realActions: [
        "resume-production-fixture",
        "select-inspection-tool",
        "click-world-building",
        "open-build-catalog"
      ],
      visibleTargetsChecked: targets.count,
      minimumWidthPx: targets.minimumWidth,
      minimumHeightPx: targets.minimumHeight,
      hardEdges,
      pageErrors: 0,
      consoleErrors: 0,
      failedRequests: 0
    };
  } finally {
    await audit.context.close();
  }
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
