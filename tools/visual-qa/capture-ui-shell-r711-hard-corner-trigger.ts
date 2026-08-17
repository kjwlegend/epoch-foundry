import { chromium, type Browser } from "@playwright/test";
import { createHash } from "node:crypto";
import {
  mkdir,
  readFile,
  rm,
  writeFile
} from "node:fs/promises";
import type { Server } from "node:http";
import path from "node:path";
import {
  closeStaticBuildServer,
  startStaticBuildServer
} from "../runtime-benchmark/static-build-server";
import { installUiShellR71AbStaging } from
  "./ui-shell-r71-ab-atomic-staging";
import {
  UI_SHELL_R71_AB_CONTEXT_IDS,
  UI_SHELL_R71_AB_DEFINITIONS,
  type UiShellR71AbContextId,
  type UiShellR71AbMode,
  uiShellR71AbQuery
} from "./ui-shell-r71-ab-capture-config";
import {
  UI_SHELL_R71_AB_BROWSER_LAUNCH_POLICY,
  UI_SHELL_R71_AB_CAPTURE_STABILITY,
  realizeUiShellR71AbBrowserLaunchPolicy
} from "./ui-shell-r71-ab-capture-environment";
import { captureUiShellR71AbContext } from
  "./ui-shell-r71-ab-context-capture";
import {
  UI_SHELL_R71_AB_CAPTURE_FIXTURE,
  uiShellR71AbFixtureAuthority
} from "./ui-shell-r71-ab-fixture-authority";
import { hashUiShellR71AbProductionTree } from
  "./ui-shell-r71-ab-evidence";
import {
  UI_SHELL_R711_PROCESS_IDS,
  type UiShellR711ProcessId,
  type UiShellR711ProcessInput,
  type UiShellR711SourceProof,
  resolveUiShellR71xTriggerRoundId,
  uiShellR711LongCatalogDefinition,
  verifyUiShellR711SourceProof
} from "./ui-shell-r711-hard-corner-contract";
import {
  type UiShellR711TriggerManifest,
  renderUiShellR711TriggerReport,
  writeUiShellR711TriggerLedger
} from "./ui-shell-r711-hard-corner-evidence";

const roundId = resolveUiShellR71xTriggerRoundId(
  process.env.FLUXLOOM_UI_SHELL_R71_TRIGGER_ROUND
);
const outputRoot = path.resolve(
  "artifacts",
  "visual-qa",
  roundId
);
const stagingRoot = `${outputRoot}.staging-${process.pid}`;
const definition = uiShellR711LongCatalogDefinition(
  UI_SHELL_R71_AB_DEFINITIONS
);
const modes = ["baseline", "candidate"] as const;

await rm(stagingRoot, { recursive: true, force: true });
await mkdir(stagingRoot, { recursive: true });
const productionTree = await hashUiShellR71AbProductionTree("dist");
const fixtureAuthority = uiShellR71AbFixtureAuthority();

let server: Server | null = null;
try {
  const started = await startStaticBuildServer();
  server = started.server;
  const sources = {} as Record<UiShellR71AbMode, UiShellR711SourceProof>;
  for (const mode of modes) {
    const processInputs: UiShellR711ProcessInput[] = [];
    for (const [index, processId] of UI_SHELL_R711_PROCESS_IDS.entries()) {
      console.log(`[r711-trigger] ${mode}/${processId}`);
      processInputs.push(await captureFreshProcess(
        started.origin,
        mode,
        processId,
        (index + 1) as 1 | 2
      ));
    }
    sources[mode] = await verifyUiShellR711SourceProof(
      stagingRoot,
      mode,
      uiShellR71AbQuery(mode),
      processInputs
    );
  }

  const manifest: UiShellR711TriggerManifest = {
    schemaVersion: 1,
    kind: "ui-shell-r71x-hard-edge-trigger-proof",
    roundId,
    evidenceStatus: "post-fix-trigger-proof-only",
    productionBuild: true,
    productionTree,
    capturePolicy: UI_SHELL_R71_AB_CAPTURE_STABILITY,
    browserLaunchPolicy: UI_SHELL_R71_AB_BROWSER_LAUNCH_POLICY,
    fixture: {
      ...fixtureAuthority,
      seed: UI_SHELL_R71_AB_CAPTURE_FIXTURE.seed,
      tick: UI_SHELL_R71_AB_CAPTURE_FIXTURE.tick
    },
    scene: {
      pairId: definition.pairId,
      viewport: definition.viewport,
      deviceScaleFactor: definition.deviceScaleFactor,
      intent: definition.intent,
      stratum: definition.stratum,
      inspectorAction: definition.inspectorAction,
      catalogAction: definition.catalogAction
    },
    sourceOrder: ["baseline", "candidate"],
    proofContract: {
      freshChromiumProcessesPerSource: 2,
      freshContextsPerProcess: 4,
      rawEmissionsPerContext: 2,
      rawEmissionsPerSource: 16,
      rawComparison: "sha256-exact",
      decodedComparison: "rgba-pixel-exact",
      tolerance: "none",
      postProcessing: "forbidden",
      productionHardCornerComputedValue: "0px"
    },
    proofPassed: true,
    sources: {
      baseline: sources.baseline,
      candidate: sources.candidate
    },
    postFixGateTupleCurrent: false,
    eligibleForFormalSourceCapture: false,
    eligibleForFormalAnonymousAB: false,
    anonymousPackageGenerated: false,
    formalAnonymousABCompleted: false,
    runtimeApproved: false,
    humanApproved: false,
    aaaCertified: false
  };
  const manifestPath = path.join(stagingRoot, "capture-manifest.json");
  const reportPath = path.join(stagingRoot, "evidence-report.md");
  await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  await writeFile(reportPath, renderUiShellR711TriggerReport(manifest));
  await writeUiShellR711TriggerLedger(
    stagingRoot,
    manifest,
    manifestPath,
    reportPath
  );
  await installUiShellR71AbStaging(stagingRoot, outputRoot);
  console.log(JSON.stringify({
    roundId,
    output: outputRoot,
    productionTreeSha256: productionTree.sha256,
    baselineSha256: sources.baseline.singleRawSha256,
    candidateSha256: sources.candidate.singleRawSha256,
    emissions: 32,
    proofPassed: true,
    allApprovals: false
  }, null, 2));
} finally {
  if (server) await closeStaticBuildServer(server);
}

async function captureFreshProcess(
  origin: string,
  mode: UiShellR71AbMode,
  processId: UiShellR711ProcessId,
  launchOrdinal: 1 | 2
): Promise<UiShellR711ProcessInput> {
  const browser = await chromium.launch({
    args: [...UI_SHELL_R71_AB_BROWSER_LAUNCH_POLICY.launchArgs]
  });
  try {
    const contexts = [];
    for (const contextId of UI_SHELL_R71_AB_CONTEXT_IDS) {
      contexts.push(await captureFreshContext(
        browser,
        origin,
        mode,
        processId,
        contextId
      ));
    }
    return {
      processId,
      launchOrdinal,
      freshChromiumProcess: true,
      browserLaunchPolicy: realizeUiShellR71AbBrowserLaunchPolicy(
        browser.version()
      ),
      contexts
    };
  } finally {
    await browser.close();
  }
}

async function captureFreshContext(
  browser: Browser,
  origin: string,
  mode: UiShellR71AbMode,
  processId: UiShellR711ProcessId,
  contextId: UiShellR71AbContextId
) {
  const relativeRoot = path.posix.join(
    "emissions",
    mode,
    processId,
    contextId
  );
  const absoluteRoot = path.join(stagingRoot, relativeRoot);
  await mkdir(absoluteRoot, { recursive: true });
  const capture = await captureUiShellR71AbContext(
    browser,
    origin,
    absoluteRoot,
    mode,
    definition,
    contextId,
    { warm: "warm.png", final: "final.png" }
  );
  const emission = async (phase: "warm" | "final") => {
    const file = path.posix.join(relativeRoot, `${phase}.png`);
    const bytes = await readFile(path.join(stagingRoot, file));
    return { phase, file, sha256: sha256(bytes), bytes: bytes.length };
  };
  return {
    contextId,
    actionJournal: capture.capture.actionJournal,
    finalState: capture.capture.finalState,
    stability: capture.stability,
    emissions: [await emission("warm"), await emission("final")] as const
  };
}

function sha256(bytes: Buffer): string {
  return createHash("sha256").update(bytes).digest("hex");
}
