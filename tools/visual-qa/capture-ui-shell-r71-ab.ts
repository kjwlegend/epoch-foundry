import { chromium, type Browser } from "@playwright/test";
import {
  mkdir,
  rm,
  writeFile
} from "node:fs/promises";
import type { Server } from "node:http";
import path from "node:path";
import {
  closeStaticBuildServer,
  startStaticBuildServer
} from "../runtime-benchmark/static-build-server";
import {
  captureUiShellR71AbStableDefinition,
  uiShellR71AbFixtureAuthority,
} from "./ui-shell-r71-ab-browser";
import { installUiShellR71AbStaging } from
  "./ui-shell-r71-ab-atomic-staging";
import {
  UI_SHELL_R71_AB_BROWSER_LAUNCH_POLICY,
  UI_SHELL_R71_AB_CAPTURE_STABILITY,
  realizeUiShellR71AbBrowserLaunchPolicy
} from "./ui-shell-r71-ab-capture-environment";
import {
  UI_SHELL_R71_AB_BASELINE_QUERY,
  UI_SHELL_R71_AB_CANDIDATE_QUERY,
  UI_SHELL_R71_AB_DEFINITIONS,
  UI_SHELL_R71_AB_PROFILE,
  type UiShellR71AbCaptureRecord,
  type UiShellR71AbMode,
  assertUiShellR71AbRoundOrder,
  resolveUiShellR71AbRoundRole,
  resolveUiShellR71AbRunPurpose,
  resolveUiShellR71AbSourceOrder,
  uiShellR71AbSourceRole
} from "./ui-shell-r71-ab-capture-config";
import {
  hashUiShellR71AbProductionTree,
  renderUiShellR71AbEvidenceReport,
  verifyUiShellR71AbCapturePairs,
  writeUiShellR71AbHashLedger,
  type UiShellR71AbCaptureManifest
} from "./ui-shell-r71-ab-evidence";
import { loadUiShellR71AbGates } from "./ui-shell-r71-ab-gate";
import { createVisualSceneFixture } from "./visual-scenarios";

const roundRole = resolveUiShellR71AbRoundRole(
  process.env.FLUXLOOM_UI_SHELL_R71_AB_ROUND_ROLE
);
const runPurpose = resolveUiShellR71AbRunPurpose(
  process.env.FLUXLOOM_UI_SHELL_R71_AB_RUN_PURPOSE
);
const roundId = process.env.FLUXLOOM_UI_SHELL_R71_AB_ROUND?.trim() ||
  (roundRole === "formal-source"
    ? "r-ui-shell-atlas-u4-r71-formal-20260802"
    : "r-ui-shell-atlas-u4-r71-formal-repeat-20260802");
const sourceCaptureOrder = resolveUiShellR71AbSourceOrder(process.env);
assertUiShellR71AbRoundOrder(roundRole, sourceCaptureOrder);
const outputRoot = path.resolve("artifacts", "visual-qa", roundId);
const stagingRoot = `${outputRoot}.staging-${process.pid}`;
const productionRoot = path.resolve(
  process.env.FLUXLOOM_UI_SHELL_R71_AB_PRODUCTION_ROOT?.trim() ||
    "dist"
);

const gateReferences = await loadUiShellR71AbGates({
  visualDecisionPath:
    process.env.FLUXLOOM_UI_SHELL_R71_AB_VISUAL_GATE_DECISION,
  geometryDecisionPath:
    process.env.FLUXLOOM_UI_SHELL_R71_AB_GEOMETRY_GATE_DECISION,
  accessibilityDecisionPath:
    process.env.FLUXLOOM_UI_SHELL_R71_AB_ACCESSIBILITY_GATE_DECISION
});
const productionTree = await hashUiShellR71AbProductionTree(
  productionRoot
);
const fixtureAuthority = uiShellR71AbFixtureAuthority();
const fixture = createVisualSceneFixture("factory");

await rm(stagingRoot, { recursive: true, force: true });
for (const mode of sourceCaptureOrder) {
  await mkdir(path.join(stagingRoot, mode), { recursive: true });
}

let server: Server | null = null;
let browser: Browser | null = null;
try {
  const started = await startStaticBuildServer();
  server = started.server;
  browser = await chromium.launch({
    args: [...UI_SHELL_R71_AB_BROWSER_LAUNCH_POLICY.launchArgs]
  });

  const captures: UiShellR71AbCaptureRecord[] = [];
  for (const mode of sourceCaptureOrder) {
    for (const definition of UI_SHELL_R71_AB_DEFINITIONS) {
      console.log(`[ui-shell-r71-ab] ${mode}/${definition.pairId}`);
      captures.push(await captureUiShellR71AbStableDefinition(
        browser,
        started.origin,
        stagingRoot,
        mode,
        definition
      ));
    }
  }
  await rm(path.join(stagingRoot, ".contexts"), {
    recursive: true,
    force: true
  });

  const pairChecks = await verifyUiShellR71AbCapturePairs(
    stagingRoot,
    captures
  );
  const browserVersion = browser.version();
  const browserLaunchPolicy = realizeUiShellR71AbBrowserLaunchPolicy(
    browserVersion
  );
  const manifest: UiShellR71AbCaptureManifest = {
    schemaVersion: 1,
    kind: "ui-shell-r71-ab-capture-manifest",
    roundId,
    roundRole,
    runPurpose,
    evidenceStatus: runPurpose === "diagnostic-only"
      ? "capture-stability-diagnostic-only"
      : "formal-source-capture-unscored",
    comparisonProfile: UI_SHELL_R71_AB_PROFILE,
    comparisonBoundary: "atlas-v2-baseline-vs-r71-safe-frame",
    sourceCaptureComplete: true,
    blindRoundEligible: false,
    anonymousPackageGenerated: false,
    preferenceDecision: "not-collected",
    agentPreflightPassed: false,
    eligibleForHumanDecisionRound: false,
    formalAnonymousABCompleted: false,
    runtimeApproved: false,
    humanApproved: false,
    aaaCertified: false,
    productionBuild: true,
    productionTree,
    browser: `chromium ${browserVersion}`,
    locale: "zh-CN",
    colorScheme: "dark",
    reducedMotion: true,
    browserLaunchPolicy,
    captureStability: UI_SHELL_R71_AB_CAPTURE_STABILITY,
    fixture: {
      ...fixtureAuthority,
      seed: fixture.seed,
      tick: fixture.tick
    },
    sourceCaptureOrder,
    sources: {
      baseline: {
        role: uiShellR71AbSourceRole("baseline"),
        query: UI_SHELL_R71_AB_BASELINE_QUERY
      },
      candidate: {
        role: uiShellR71AbSourceRole("candidate"),
        query: UI_SHELL_R71_AB_CANDIDATE_QUERY
      }
    },
    determinismPolicy: {
      canonicalContext: "context-01",
      selection: "precommitted-context-01",
      contextComparison: "four-context-warm-final-raw-sha256-exact",
      crossRoundComparison: "twenty-four-canonical-png-raw-sha256-exact",
      tolerance: "none",
      postProcessing: "forbidden"
    },
    gateReferences,
    sceneContract: {
      scenesPerViewport: 6,
      viewports: 2,
      pairs: 12,
      canonicalCaptures: 24,
      browserContextCaptures: 96,
      matchedStatePairs: 8,
      behavioralOutcomePairs: 4
    },
    pairChecks,
    captures
  };
  const manifestPath = path.join(stagingRoot, "capture-manifest.json");
  await writeFile(
    manifestPath,
    `${JSON.stringify(manifest, null, 2)}\n`
  );
  const reportPath = path.join(stagingRoot, "evidence-report.md");
  await writeFile(
    reportPath,
    renderUiShellR71AbEvidenceReport(manifest)
  );
  await writeUiShellR71AbHashLedger(
    stagingRoot,
    captures,
    manifestPath,
    reportPath
  );

  await installUiShellR71AbStaging(stagingRoot, outputRoot);
  console.log(JSON.stringify({
    roundId,
    roundRole,
    runPurpose,
    output: outputRoot,
    comparisonProfile: UI_SHELL_R71_AB_PROFILE,
    sourceCaptureOrder,
    pairs: pairChecks.length,
    canonicalCaptures: captures.length,
    contextCaptures: 96,
    blindRoundEligible: false,
    anonymousPackageGenerated: false,
    preferenceDecision: "not-collected",
    runtimeApproved: false,
    humanApproved: false,
    aaaCertified: false
  }, null, 2));
} catch (error) {
  if (
    process.env.FLUXLOOM_UI_SHELL_R71_AB_KEEP_FAILED_STAGING !== "1"
  ) {
    await rm(stagingRoot, { recursive: true, force: true });
  }
  throw error;
} finally {
  if (browser) await browser.close();
  if (server) await closeStaticBuildServer(server);
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
