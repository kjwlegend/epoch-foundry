import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  UI_SHELL_R71_AB_CONTEXT_IDS,
  UI_SHELL_R71_AB_DEFINITIONS,
  UI_SHELL_R71_AB_PROFILE,
  type UiShellR71AbCaptureRecord,
  type UiShellR71AbGateReference,
  type UiShellR71AbMode,
  type UiShellR71AbRoundRole,
  type UiShellR71AbRunPurpose
} from "./ui-shell-r71-ab-capture-config";
import type {
  UiShellR71AbCaptureStabilityPolicy,
  UiShellR71AbRealizedBrowserLaunchPolicy
} from "./ui-shell-r71-ab-capture-environment";

export interface UiShellR71AbPairCheck {
  readonly pairId: string;
  readonly intent: UiShellR71AbCaptureRecord["intent"];
  readonly stratum: UiShellR71AbCaptureRecord["stratum"];
  readonly dimensionsMatch: true;
  readonly fixtureMatch: true;
  readonly userActionsMatch: true;
  readonly sourcePixelsDiffer: true;
  readonly behavioralOutcomePreserved: boolean;
}

export interface UiShellR71AbProductionTree {
  readonly root: string;
  readonly sha256: string;
  readonly files: readonly {
    readonly path: string;
    readonly sha256: string;
    readonly bytes: number;
  }[];
}

export interface UiShellR71AbCaptureManifest {
  readonly schemaVersion: 1;
  readonly kind: "ui-shell-r71-ab-capture-manifest";
  readonly roundId: string;
  readonly roundRole: UiShellR71AbRoundRole;
  readonly runPurpose: UiShellR71AbRunPurpose;
  readonly evidenceStatus:
    | "formal-source-capture-unscored"
    | "capture-stability-diagnostic-only";
  readonly comparisonProfile: typeof UI_SHELL_R71_AB_PROFILE;
  readonly comparisonBoundary: "atlas-v2-baseline-vs-r71-safe-frame";
  readonly sourceCaptureComplete: true;
  readonly blindRoundEligible: false;
  readonly anonymousPackageGenerated: false;
  readonly preferenceDecision: "not-collected";
  readonly agentPreflightPassed: false;
  readonly eligibleForHumanDecisionRound: false;
  readonly formalAnonymousABCompleted: false;
  readonly runtimeApproved: false;
  readonly humanApproved: false;
  readonly aaaCertified: false;
  readonly productionBuild: true;
  readonly productionTree: UiShellR71AbProductionTree;
  readonly browser: string;
  readonly locale: "zh-CN";
  readonly colorScheme: "dark";
  readonly reducedMotion: true;
  readonly browserLaunchPolicy: UiShellR71AbRealizedBrowserLaunchPolicy;
  readonly captureStability: UiShellR71AbCaptureStabilityPolicy;
  readonly fixture: UiShellR71AbCaptureRecord["fixture"] & {
    readonly seed: number;
    readonly tick: number;
  };
  readonly sourceCaptureOrder: readonly UiShellR71AbMode[];
  readonly sources: Readonly<Record<UiShellR71AbMode, {
    readonly role: UiShellR71AbCaptureRecord["sourceRole"];
    readonly query: string;
  }>>;
  readonly determinismPolicy: {
    readonly canonicalContext: "context-01";
    readonly selection: "precommitted-context-01";
    readonly contextComparison: "four-context-warm-final-raw-sha256-exact";
    readonly crossRoundComparison: "twenty-four-canonical-png-raw-sha256-exact";
    readonly tolerance: "none";
    readonly postProcessing: "forbidden";
  };
  readonly gateReferences: readonly UiShellR71AbGateReference[];
  readonly sceneContract: {
    readonly scenesPerViewport: 6;
    readonly viewports: 2;
    readonly pairs: 12;
    readonly canonicalCaptures: 24;
    readonly browserContextCaptures: 96;
    readonly matchedStatePairs: 8;
    readonly behavioralOutcomePairs: 4;
  };
  readonly pairChecks: readonly UiShellR71AbPairCheck[];
  readonly captures: readonly UiShellR71AbCaptureRecord[];
}

export async function verifyUiShellR71AbCapturePairs(
  root: string,
  captures: readonly UiShellR71AbCaptureRecord[]
): Promise<UiShellR71AbPairCheck[]> {
  invariant(captures.length === 24, `R7.1 source round requires 24 canonical captures; found ${captures.length}`);
  const keys = captures.map(({ mode, pairId }) => `${mode}/${pairId}`);
  invariant(new Set(keys).size === keys.length, "R7.1 captures contain duplicate source/pair records");
  const checks: UiShellR71AbPairCheck[] = [];
  for (const definition of UI_SHELL_R71_AB_DEFINITIONS) {
    const baseline = captureFor(captures, "baseline", definition.pairId);
    const candidate = captureFor(captures, "candidate", definition.pairId);
    await Promise.all([
      verifyCaptureFile(root, baseline),
      verifyCaptureFile(root, candidate)
    ]);
    for (const capture of [baseline, candidate]) {
      invariant(capture.intent === definition.intent && capture.stratum === definition.stratum, `${capture.mode}/${definition.pairId}: intent or stratum differs`);
      invariant(!capture.query.includes("focus="), `${capture.mode}/${definition.pairId}: forbidden focus query used`);
      assertReproducibility(capture);
    }
    invariant(
      JSON.stringify(baseline.viewport) === JSON.stringify(candidate.viewport) &&
        JSON.stringify(baseline.physicalPixels) === JSON.stringify(candidate.physicalPixels),
      `${definition.pairId}: paired viewport dimensions differ`
    );
    invariant(
      baseline.fixture.canonicalSha256 === candidate.fixture.canonicalSha256 &&
        baseline.fixture.inspectionBuildingDefinitionId === candidate.fixture.inspectionBuildingDefinitionId,
      `${definition.pairId}: fixture authority differs`
    );
    invariant(
      JSON.stringify(actionSignature(baseline)) ===
        JSON.stringify(actionSignature(candidate)),
      `${definition.pairId}: baseline/candidate user actions differ`
    );
    invariant(baseline.sha256 !== candidate.sha256, `${definition.pairId}: baseline/candidate raw PNGs are identical`);
    const behavioralOutcomePreserved = definition.stratum === "behavioral-outcome";
    if (behavioralOutcomePreserved) {
      invariant(!baseline.finalState.inspectorOpen, `${definition.pairId}: baseline did not preserve real inspector-close behavior`);
      invariant(candidate.finalState.inspectorOpen, `${definition.pairId}: candidate did not preserve real dual-side behavior`);
    } else {
      invariant(
        baseline.finalState.inspectorOpen === candidate.finalState.inspectorOpen,
        `${definition.pairId}: matched-state inspector state differs`
      );
    }
    checks.push({
      pairId: definition.pairId,
      intent: definition.intent,
      stratum: definition.stratum,
      dimensionsMatch: true,
      fixtureMatch: true,
      userActionsMatch: true,
      sourcePixelsDiffer: true,
      behavioralOutcomePreserved
    });
  }
  return checks;
}

export async function hashUiShellR71AbProductionTree(
  root: string
): Promise<UiShellR71AbProductionTree> {
  const absoluteRoot = path.resolve(root);
  const names = await listFiles(absoluteRoot);
  invariant(names.length > 0, `production tree ${absoluteRoot} is empty`);
  const files = await Promise.all(names.map(async (name) => {
    const bytes = await readFile(path.join(absoluteRoot, name));
    return { path: name, sha256: sha256(bytes), bytes: bytes.length };
  }));
  const ledger = files.map((file) =>
    `${file.sha256}  ${file.bytes}  ${file.path}`
  ).join("\n");
  return {
    root: path.relative(process.cwd(), absoluteRoot),
    sha256: sha256(Buffer.from(`${ledger}\n`)),
    files
  };
}

export async function writeUiShellR71AbHashLedger(
  root: string,
  captures: readonly UiShellR71AbCaptureRecord[],
  manifestPath: string,
  reportPath: string
): Promise<void> {
  const entries = [
    ...captures.map(({ file, sha256: hash }) => `${hash}  ${file}`),
    `${sha256(await readFile(manifestPath))}  capture-manifest.json`,
    `${sha256(await readFile(reportPath))}  evidence-report.md`
  ].sort();
  invariant(new Set(entries.map((entry) => entry.split("  ")[1])).size === entries.length, "R7.1 hash ledger contains duplicate paths");
  await writeFile(path.join(root, "hashes.sha256"), `${entries.join("\n")}\n`);
}

export function renderUiShellR71AbEvidenceReport(
  manifest: UiShellR71AbCaptureManifest
): string {
  const rows = manifest.pairChecks.map((pair) => {
    const baseline = captureFor(manifest.captures, "baseline", pair.pairId);
    const candidate = captureFor(manifest.captures, "candidate", pair.pairId);
    return `| ${pair.pairId} | ${pair.stratum} | ${baseline.sha256.slice(0, 12)} | ${candidate.sha256.slice(0, 12)} | ${pair.behavioralOutcomePreserved ? "real baseline close / candidate retain" : "matched state"} |`;
  });
  const gates = manifest.gateReferences.map((gate) =>
    `- ${gate.gateType}: \`${gate.reviewId}\`, decision \`${gate.decisionSha256}\`, runtime/human/AAA all false.`
  );
  const diagnostic = manifest.runPurpose === "diagnostic-only";
  return `# R7.1 world-safe HUD ${diagnostic ? "capture-stability diagnostic" : "formal A/B source capture"}

> Status: ${diagnostic ? "diagnostic only; not formal-round evidence" : "source capture only"}. Anonymous package generation, evaluator preference, Agent preflight, human approval, Runtime approval, and AAA certification are all false.

## Capture authority

- Profile: \`${UI_SHELL_R71_AB_PROFILE}\`.
- Run purpose: \`${manifest.runPurpose}\`; round role: \`${manifest.roundRole}\`; source order: \`${manifest.sourceCaptureOrder.join(" -> ")}\`.
- Both sources use one hashed production tree (\`${manifest.productionTree.sha256}\`), the byte-exact \`factory\` fixture (\`${manifest.fixture.canonicalSha256}\`), Chromium \`${manifest.browser}\`, zh-CN, dark mode, reduced motion, DPR 1, and the same real player actions.
- Capture stability is manifest-locked by policy \`${manifest.captureStability.policyId}\` / \`${manifest.captureStability.canonicalPolicySha256}\`: real actions first, neutral pointer without focus blur, then the exact animation/transition/caret-only stylesheet; \`beforeWarm\` and \`betweenWarmFinal\` each use exactly 2 RAFs after \`document.fonts.ready\`. Chromium launch policy \`${manifest.browserLaunchPolicy.policyId}\` / \`${manifest.browserLaunchPolicy.canonicalPolicySha256}\` locks all ordered launch arguments; realized policy \`${manifest.browserLaunchPolicy.realizedPolicySha256}\` jointly hashes exact browser version \`${manifest.browserLaunchPolicy.browserVersion}\` with those arguments. PNGs remain device-scale raw captures with forbidden post-processing.
- Inspector scenes select the real inspection tool and pointer-click the validated material converter at grid \`-2,-1\`. No \`focus=\` query, DOM/data mutation, internal-state call, or forged inspector/catalog state is permitted.
- Long and short catalogs come from real catalog interactions. Behavioral-outcome scenes keep the baseline's real inspector-close result and the R7.1 candidate's real dual-side result.
- Each canonical image was precommitted to \`context-01\`; four fresh contexts and each context's warm/final raw PNG had to share one exact SHA-256. There is no tolerance, post-processing, lowest-hash selection, majority selection, or manual frame choice.

## Independent gates

${gates.join("\n")}

| Pair | Stratum | Baseline | Candidate | Outcome contract |
| --- | --- | --- | --- | --- |
${rows.join("\n")}

## Decision boundary

This round contains 24 private source PNGs and 96 fresh-context captures. It cannot by itself authorize an anonymous package: an independent repeat round in a new Chromium process must reverse source order and reproduce all 24 canonical PNG bytes exactly. All approval flags remain false.
`;
}

function assertReproducibility(capture: UiShellR71AbCaptureRecord): void {
  const proof = capture.reproducibility;
  invariant(proof.contexts === 4 && proof.canonicalContext === "context-01", `${capture.mode}/${capture.pairId}: context policy differs`);
  invariant(proof.selection === "precommitted-context-01" && proof.policy === "all-context-warm-final-raw-exact", `${capture.mode}/${capture.pairId}: selection policy differs`);
  invariant(proof.samples.length === 4, `${capture.mode}/${capture.pairId}: four context samples required`);
  invariant(
    JSON.stringify(proof.samples.map(({ contextId }) => contextId)) === JSON.stringify(UI_SHELL_R71_AB_CONTEXT_IDS),
    `${capture.mode}/${capture.pairId}: context identities/order differ`
  );
  invariant(
    proof.uniqueHashes.length === 1 && proof.uniqueHashes[0] === capture.sha256 &&
      proof.samples.every(({ warmSha256, finalSha256 }) =>
        warmSha256 === capture.sha256 && finalSha256 === capture.sha256
      ),
    `${capture.mode}/${capture.pairId}: raw context hashes are not exact`
  );
  for (const sample of proof.samples) {
    const stability = sample.stability;
    invariant(
      stability.pointer.activeElementBefore ===
          stability.pointer.activeElementAfter &&
        stability.pointer.semanticStateDigestBefore ===
          stability.pointer.semanticStateDigestAfter,
      `${capture.mode}/${capture.pairId}/${sample.contextId}: neutral pointer changed focus or semantic state`
    );
    invariant(
      stability.styleInstall.finalStateDigestBefore ===
          stability.styleInstall.finalStateDigestAfter &&
        stability.styleInstall.geometryDigestBefore ===
          stability.styleInstall.geometryDigestAfter &&
        stability.styleInstall.activeElementBefore ===
          stability.styleInstall.activeElementAfter,
      `${capture.mode}/${capture.pairId}/${sample.contextId}: stability stylesheet changed state, geometry, or focus`
    );
    invariant(
      JSON.stringify(stability.barriers.map((barrier) => ({
        id: barrier.barrierId,
        frames: barrier.animationFrames,
        fonts: barrier.fontsStatusAfter
      }))) === JSON.stringify([
        { id: "beforeWarm", frames: 2, fonts: "loaded" },
        { id: "betweenWarmFinal", frames: 2, fonts: "loaded" }
      ]),
      `${capture.mode}/${capture.pairId}/${sample.contextId}: fixed barrier evidence differs`
    );
    invariant(
      JSON.stringify(stability.checkpoints.map(({ stage }) => stage)) ===
        JSON.stringify([
          "afterActions",
          "beforeWarm",
          "afterWarm",
          "afterFinal"
        ]),
      `${capture.mode}/${capture.pairId}/${sample.contextId}: checkpoint order differs`
    );
    const threeStages = stability.checkpoints.slice(1).map(
      ({ finalStateDigestSha256 }) => finalStateDigestSha256
    );
    invariant(
      new Set(threeStages).size === 1 &&
        threeStages[0] === stability.threeStageFinalStateDigestSha256,
      `${capture.mode}/${capture.pairId}/${sample.contextId}: three-stage final state differs`
    );
    invariant(
      stability.renderObservations.every((observation) =>
        observation.toolDockDescendantHoverCount === 0 &&
        observation.transforms.catalogToggle === "none" &&
        observation.transforms.rotateButton === "none"
      ),
      `${capture.mode}/${capture.pairId}/${sample.contextId}: hover or transform trigger remains`
    );
  }
}

async function verifyCaptureFile(
  root: string,
  capture: UiShellR71AbCaptureRecord
): Promise<void> {
  const bytes = await readFile(path.join(root, capture.file));
  invariant(sha256(bytes) === capture.sha256, `${capture.file}: PNG SHA-256 differs from record`);
  invariant(bytes.subarray(1, 4).toString("ascii") === "PNG", `${capture.file}: not a PNG`);
  invariant(
    bytes.readUInt32BE(16) === capture.physicalPixels.width &&
      bytes.readUInt32BE(20) === capture.physicalPixels.height,
    `${capture.file}: physical PNG dimensions differ`
  );
}

function actionSignature(capture: UiShellR71AbCaptureRecord): unknown {
  return capture.actionJournal.map(({ index, action, target }) => ({
    index,
    action,
    target
  }));
}

function captureFor(
  captures: readonly UiShellR71AbCaptureRecord[],
  mode: UiShellR71AbMode,
  pairId: string
): UiShellR71AbCaptureRecord {
  const result = captures.find((capture) =>
    capture.mode === mode && capture.pairId === pairId
  );
  if (!result) throw new Error(`missing ${mode}/${pairId}`);
  return result;
}

async function listFiles(root: string, prefix = ""): Promise<string[]> {
  const entries = await readdir(path.join(root, prefix), {
    withFileTypes: true
  });
  const files = await Promise.all(entries.map(async (entry) => {
    const relative = path.posix.join(prefix, entry.name);
    return entry.isDirectory() ? listFiles(root, relative) : [relative];
  }));
  return files.flat().sort();
}

function sha256(bytes: Buffer): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
