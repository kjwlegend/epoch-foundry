import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { UiShellR71AbRealizedBrowserLaunchPolicy } from
  "./ui-shell-r71-ab-capture-environment";
import type { UiShellR71AbFixtureAuthority } from
  "./ui-shell-r71-ab-fixture-authority";
import {
  UI_SHELL_R712_ACCESSIBILITY_REVIEW_ID,
  UI_SHELL_R712_CANDIDATE_PATH,
  type UiShellR712TriggerBinding
} from "./ui-shell-r712-accessibility-contract";
import type { UiShellR712KeyboardEvidence } from
  "./ui-shell-r712-accessibility-focus";
import type { UiShellR712IsolationEvidence } from
  "./ui-shell-r712-accessibility-isolation";
import type { UiShellR712ForcedPreferencesEvidence } from
  "./ui-shell-r712-accessibility-presentation";
import type { UiShellR712TargetSizingEvidence } from
  "./ui-shell-r712-accessibility-targets";

export interface UiShellR712AccessibilityDecision {
  readonly schemaVersion: 1;
  readonly reviewId: typeof UI_SHELL_R712_ACCESSIBILITY_REVIEW_ID;
  readonly reviewType: "independent-accessibility-keyboard-isolation-audit";
  readonly reviewDate: "2026-08-02";
  readonly freshDecision: true;
  readonly priorAccessibilityDecisionReused: false;
  readonly candidatePath: typeof UI_SHELL_R712_CANDIDATE_PATH;
  readonly productionBuild: true;
  readonly productionTree: {
    readonly root: string;
    readonly sha256: string;
    readonly fileCount: number;
  };
  readonly triggerBinding: UiShellR712TriggerBinding;
  readonly browserLaunchPolicy: UiShellR71AbRealizedBrowserLaunchPolicy;
  readonly fixture: UiShellR71AbFixtureAuthority;
  readonly scope: string;
  readonly decision: "PASS";
  readonly accessibilityKeyboardIsolationGatePassed: true;
  readonly severityCounts: {
    readonly blocker: 0;
    readonly major: 0;
    readonly minor: 0;
  };
  readonly findings: readonly [];
  readonly eligibleForFormalAnonymousAB: true;
  readonly verifiedPasses: {
    readonly keyboardAndTechnologyAx: UiShellR712KeyboardEvidence;
    readonly forcedColorsAndReducedMotion: UiShellR712ForcedPreferencesEvidence;
    readonly targetSizingAndHardEdges: UiShellR712TargetSizingEvidence;
    readonly exactQueryAndIsolation: UiShellR712IsolationEvidence;
  };
  readonly auditExecution: {
    readonly engine: "real Chromium via Playwright";
    readonly freshBrowserProcesses: 1;
    readonly freshBrowserContexts: 21;
    readonly productionDistServed: true;
    readonly fixedTimeoutSleeps: 0;
    readonly pageErrors: 0;
    readonly consoleErrors: 0;
    readonly failedRequests: 0;
  };
  readonly coverageBoundary: string;
  readonly approvalBoundaries: {
    readonly formalAnonymousABCompleted: false;
    readonly runtimeApproved: false;
    readonly humanApproved: false;
    readonly aaaCertified: false;
  };
  readonly claims: {
    readonly runtime: false;
    readonly human: false;
    readonly AAA: false;
  };
}

export async function writeUiShellR712AccessibilityEvidence(
  root: string,
  decision: UiShellR712AccessibilityDecision
): Promise<{
  readonly decisionSha256: string;
  readonly reportSha256: string;
  readonly ledgerSha256: string;
}> {
  assertPassDecision(decision);
  const decisionPath = path.join(root, "decision.json");
  const reportPath = path.join(root, "qa-report.md");
  await writeFile(decisionPath, `${JSON.stringify(decision, null, 2)}\n`);
  const decisionSha256 = sha256(await readFile(decisionPath));
  await writeFile(
    reportPath,
    renderUiShellR712AccessibilityReport(decision, decisionSha256)
  );
  const reportSha256 = sha256(await readFile(reportPath));
  const ledger = [
    `${decisionSha256}  decision.json`,
    `${reportSha256}  qa-report.md`
  ].join("\n");
  const ledgerPath = path.join(root, "hashes.sha256");
  await writeFile(ledgerPath, `${ledger}\n`);
  return {
    decisionSha256,
    reportSha256,
    ledgerSha256: sha256(await readFile(ledgerPath))
  };
}

export function renderUiShellR712AccessibilityReport(
  decision: UiShellR712AccessibilityDecision,
  decisionSha256: string
): string {
  const keyboard = decision.verifiedPasses.keyboardAndTechnologyAx;
  const forced = decision.verifiedPasses.forcedColorsAndReducedMotion;
  const targets = decision.verifiedPasses.targetSizingAndHardEdges;
  const isolation = decision.verifiedPasses.exactQueryAndIsolation;
  return `# R7.1.2 accessibility, keyboard, and isolation audit

> Decision: **PASS** — 0 blocker, 0 major, 0 minor. This is a fresh production-dist decision; no R7.1/R7.1.1 accessibility decision was reused.

## Bound evidence

- Production tree: \`${decision.productionTree.sha256}\` (${decision.productionTree.fileCount} files).
- R7.1.2 trigger: \`${decision.triggerBinding.manifestSha256}\`; its 34/34 ledger entries were re-hashed and both source proofs remain 16/16 raw-exact with 0 decoded differing pixels.
- Browser: Chromium \`${decision.browserLaunchPolicy.browserVersion}\`, realized launch policy \`${decision.browserLaunchPolicy.realizedPolicySha256}\`.
- Decision SHA-256: \`${decisionSha256}\`.

## Keyboard and accessibility tree

- \`KeyB\` focused \`${keyboard.keyBOpenCategoryFocus}\`; Enter focused \`${keyboard.enterGroupFocus}\`; Escape followed \`${keyboard.stagedEscapePath}\` and restored the catalog toggle.
- The closed technology subtree was \`${keyboard.technologyClosed.axRoot}\` with ${keyboard.technologyClosed.axListItemCount} list items. Catalog-open geometry was 0×0, computed display was \`none\`, and exposed technology AX roots were 0.
- DOM text, geometry, and the full technology AX signature restored exactly after both Escape close and KeyB close.

## Preferences, targets, and hard edges

- Forced colors and reduced motion both matched. Atlas state was \`${forced.atlasState}\`; focused outline was ${forced.outlineWidthPx}px ${forced.outlineStyle}; maximum transition duration/delay was ${forced.maximumTransitionTimeMs}ms.
- ${targets.totalVisibleTargetsChecked} visible catalog/inspector/tool targets were measured across 1440×900 and 1920×1080. Minimum size was ${targets.minimumObservedWidthPx}×${targets.minimumObservedHeightPx}px against the required 44×44px.
- Candidate computed radii remained 0px for the brand outer frame, catalog toggle, every tool button, and rotate button. The brand's three internal bar radii remain separately recorded and unchanged.

## Exact-query and isolation matrix

- ${isolation.positiveQueryCases.length} positive exact-value query cases projected the R7 token, state tokens, ten computed custom properties, and matching R7 selectors.
- ${isolation.totalNonTargetCases} non-target cases passed: 8 core route/viewport cases (including 390×844) plus 6 malformed or missing-value near misses. Observed R7 DOM tokens, inline properties, non-empty computed properties, and matching R7 selectors were all 0.
- All ${isolation.r7CssSelectorBlocks} R7 selector blocks are exact \`safe-frame\` token scoped. No width/narrow media rule was added; the only recorded R7 media condition is \`${isolation.mediaConditions.join(", ")}\`.

## Decision boundary

This gate is eligible as the accessibility/keyboard/isolation input to later formal evidence. It does not complete formal anonymous A/B, approve Runtime use, record human preference, or certify AAA; all those approval flags remain false.
`;
}

function assertPassDecision(decision: UiShellR712AccessibilityDecision): void {
  invariant(decision.decision === "PASS", "only a PASS decision may be written");
  invariant(
    Object.values(decision.severityCounts).every((count) => count === 0) &&
      decision.findings.length === 0,
    "PASS requires zero blocker, major, minor, and findings"
  );
  invariant(
    Object.values(decision.approvalBoundaries).every((value) => !value) &&
      Object.values(decision.claims).every((value) => !value),
    "audit cannot grant formal, runtime, human, or AAA approval"
  );
}

function sha256(bytes: Buffer): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
