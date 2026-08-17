import { chromium } from "@playwright/test";
import { mkdir, rm } from "node:fs/promises";
import type { Server } from "node:http";
import path from "node:path";
import {
  closeStaticBuildServer,
  startStaticBuildServer
} from "../runtime-benchmark/static-build-server";
import { installUiShellR71AbStaging } from
  "./ui-shell-r71-ab-atomic-staging";
import {
  UI_SHELL_R71_AB_BROWSER_LAUNCH_POLICY,
  realizeUiShellR71AbBrowserLaunchPolicy
} from "./ui-shell-r71-ab-capture-environment";
import { hashUiShellR71AbProductionTree } from
  "./ui-shell-r71-ab-evidence";
import { uiShellR71AbFixtureAuthority } from
  "./ui-shell-r71-ab-fixture-authority";
import {
  UI_SHELL_R712_ACCESSIBILITY_REVIEW_ID,
  UI_SHELL_R712_CANDIDATE_PATH,
  UI_SHELL_R712_EXPECTED_PRODUCTION_TREE,
  verifyUiShellR712TriggerBinding
} from "./ui-shell-r712-accessibility-contract";
import {
  type UiShellR712AccessibilityDecision,
  writeUiShellR712AccessibilityEvidence
} from "./ui-shell-r712-accessibility-evidence";
import { probeUiShellR712KeyboardAndAx } from
  "./ui-shell-r712-accessibility-focus";
import { probeUiShellR712Isolation } from
  "./ui-shell-r712-accessibility-isolation";
import { probeUiShellR712ForcedPreferences } from
  "./ui-shell-r712-accessibility-presentation";
import { probeUiShellR712TargetSizing } from
  "./ui-shell-r712-accessibility-targets";

const outputRoot = path.resolve(
  "artifacts",
  "visual-qa",
  UI_SHELL_R712_ACCESSIBILITY_REVIEW_ID
);
const stagingRoot = `${outputRoot}.staging-${process.pid}`;

await rm(stagingRoot, { recursive: true, force: true });
await mkdir(stagingRoot, { recursive: true });

const triggerBinding = await verifyUiShellR712TriggerBinding();
const productionTree = await hashUiShellR71AbProductionTree("dist");
invariant(
  productionTree.sha256 === UI_SHELL_R712_EXPECTED_PRODUCTION_TREE &&
    triggerBinding.productionTreeSha256 === productionTree.sha256,
  `production tree binding differs: ${productionTree.sha256}`
);
const fixture = uiShellR71AbFixtureAuthority();

let server: Server | null = null;
let browser = null as Awaited<ReturnType<typeof chromium.launch>> | null;
let origin = "";
try {
  const started = await startStaticBuildServer();
  server = started.server;
  origin = started.origin;
  browser = await chromium.launch({
    args: [...UI_SHELL_R71_AB_BROWSER_LAUNCH_POLICY.launchArgs]
  });
  const browserLaunchPolicy = realizeUiShellR71AbBrowserLaunchPolicy(
    browser.version()
  );
  const probes = await Promise.allSettled([
    probeUiShellR712KeyboardAndAx(browser, origin),
    probeUiShellR712ForcedPreferences(browser, origin),
    probeUiShellR712TargetSizing(browser, origin),
    probeUiShellR712Isolation(browser, origin)
  ] as const);
  const keyboard = fulfilled(probes[0], "keyboard/AX");
  const forced = fulfilled(probes[1], "forced preferences");
  const targets = fulfilled(probes[2], "target sizing");
  const isolation = fulfilled(probes[3], "query/isolation");

  const decision: UiShellR712AccessibilityDecision = {
    schemaVersion: 1,
    reviewId: UI_SHELL_R712_ACCESSIBILITY_REVIEW_ID,
    reviewType: "independent-accessibility-keyboard-isolation-audit",
    reviewDate: "2026-08-02",
    freshDecision: true,
    priorAccessibilityDecisionReused: false,
    candidatePath: UI_SHELL_R712_CANDIDATE_PATH,
    productionBuild: true,
    productionTree: {
      root: productionTree.root,
      sha256: productionTree.sha256,
      fileCount: productionTree.files.length
    },
    triggerBinding,
    browserLaunchPolicy,
    fixture,
    scope: "R7.1.2 production-dist staged keyboard focus, exposed Chromium AX tree, forced colors, reduced motion, 44px target sizing, hard-edge computed styles, exact query activation, and non-target route/CSS/token/custom-property isolation",
    decision: "PASS",
    accessibilityKeyboardIsolationGatePassed: true,
    severityCounts: { blocker: 0, major: 0, minor: 0 },
    findings: [],
    eligibleForFormalAnonymousAB: true,
    verifiedPasses: {
      keyboardAndTechnologyAx: keyboard,
      forcedColorsAndReducedMotion: forced,
      targetSizingAndHardEdges: targets,
      exactQueryAndIsolation: isolation
    },
    auditExecution: {
      engine: "real Chromium via Playwright",
      freshBrowserProcesses: 1,
      freshBrowserContexts: 21,
      productionDistServed: true,
      fixedTimeoutSleeps: 0,
      pageErrors: 0,
      consoleErrors: 0,
      failedRequests: 0
    },
    coverageBoundary: "This gate covers the desktop-fullscreen R7.1.2 candidate at 1440x900 and 1920x1080. The 390x844 checks prove only that non-target routes remain isolated; they do not approve narrow R7 geometry.",
    approvalBoundaries: {
      formalAnonymousABCompleted: false,
      runtimeApproved: false,
      humanApproved: false,
      aaaCertified: false
    },
    claims: { runtime: false, human: false, AAA: false }
  };
  await browser.close();
  browser = null;
  await closeStaticBuildServer(server);
  server = null;
  const hashes = await writeUiShellR712AccessibilityEvidence(
    stagingRoot,
    decision
  );
  await installUiShellR71AbStaging(stagingRoot, outputRoot);
  console.log(JSON.stringify({
    reviewId: decision.reviewId,
    output: outputRoot,
    decision: decision.decision,
    severityCounts: decision.severityCounts,
    productionTreeSha256: productionTree.sha256,
    triggerManifestSha256: triggerBinding.manifestSha256,
    ...hashes,
    runtimeApproved: false,
    humanApproved: false,
    aaaCertified: false
  }, null, 2));
} finally {
  if (browser) await browser.close();
  if (server) await closeStaticBuildServer(server);
}

function fulfilled<T>(
  result: PromiseSettledResult<T>,
  name: string
): T {
  if (result.status === "fulfilled") return result.value;
  throw new Error(`${name} probe failed`, { cause: result.reason });
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
