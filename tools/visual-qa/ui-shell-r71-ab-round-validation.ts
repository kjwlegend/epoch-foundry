import path from "node:path";
import {
  UI_SHELL_R71_AB_BROWSER_LAUNCH_POLICY,
  UI_SHELL_R71_AB_CAPTURE_STABILITY,
  realizeUiShellR71AbBrowserLaunchPolicy
} from "./ui-shell-r71-ab-capture-environment";
import { UI_SHELL_R71_AB_DEFINITIONS, type UiShellR71AbRoundRole } from
  "./ui-shell-r71-ab-capture-config";
import { validateUiShellR71AbCaptures } from
  "./ui-shell-r71-ab-capture-validation";
import {
  UI_SHELL_R71_AB_BASELINE_QUERY,
  UI_SHELL_R71_AB_BASELINE_ROLE,
  UI_SHELL_R71_AB_BOUNDARY,
  UI_SHELL_R71_AB_CANDIDATE_QUERY,
  UI_SHELL_R71_AB_CANDIDATE_ROLE,
  UI_SHELL_R71_AB_FORMAL_ROLE,
  UI_SHELL_R71_AB_PROFILE,
  UI_SHELL_R71_AB_REPEAT_ROLE,
  UI_SHELL_R71_AB_VISUAL_LOCK_SHA256,
  type UiShellR71AbValidatedRound
} from "./ui-shell-r71-ab-contract";
import {
  readUiShellR71AbAuthenticatedRound,
  verifyUiShellR71AbCapturePngs
} from "./ui-shell-r71-ab-ledger";

export async function loadUiShellR71AbRound(
  directory: string,
  expectedRole:
    | typeof UI_SHELL_R71_AB_FORMAL_ROLE
    | typeof UI_SHELL_R71_AB_REPEAT_ROLE
): Promise<UiShellR71AbValidatedRound> {
  const envelope = await readUiShellR71AbAuthenticatedRound(directory);
  validateManifestHeader(envelope.manifest, envelope.root, expectedRole);
  const captures = validateUiShellR71AbCaptures(
    envelope.manifest,
    envelope.root,
    envelope.ledger
  );
  validatePairChecks(envelope.manifest, envelope.root);
  await verifyUiShellR71AbCapturePngs(envelope.root, captures);
  return {
    root: envelope.root,
    roundId: text(envelope.manifest, "roundId"),
    roundRole: expectedRole,
    manifestSha256: envelope.manifestSha256,
    ledgerSha256: envelope.ledgerSha256,
    manifest: envelope.manifest,
    captures
  };
}

export function comparableUiShellR71AbManifest(
  manifest: Record<string, unknown>
): unknown {
  return {
    runPurpose: manifest.runPurpose,
    evidenceStatus: manifest.evidenceStatus,
    comparisonProfile: manifest.comparisonProfile,
    comparisonBoundary: manifest.comparisonBoundary,
    sources: manifest.sources,
    determinismPolicy: manifest.determinismPolicy,
    gateReferences: manifest.gateReferences,
    productionBuild: manifest.productionBuild,
    productionTree: manifest.productionTree,
    fixture: manifest.fixture,
    browser: manifest.browser,
    locale: manifest.locale,
    colorScheme: manifest.colorScheme,
    reducedMotion: manifest.reducedMotion,
    captureStability: manifest.captureStability,
    browserLaunchPolicy: manifest.browserLaunchPolicy,
    sceneContract: manifest.sceneContract
  };
}

function validateManifestHeader(
  manifest: Record<string, unknown>,
  root: string,
  expectedRole: UiShellR71AbRoundRole
): void {
  invariant(manifest.schemaVersion === 1, `${root}: manifest schema differs`);
  invariant(
    manifest.kind === "ui-shell-r71-ab-capture-manifest",
    `${root}: manifest kind differs`
  );
  invariant(
    path.basename(root) === text(manifest, "roundId"),
    `${root}: manifest roundId differs`
  );
  invariant(manifest.roundRole === expectedRole, `${root}: round role differs`);
  invariant(
    manifest.runPurpose === "formal-evidence" &&
      manifest.evidenceStatus === "formal-source-capture-unscored" &&
      manifest.comparisonProfile === UI_SHELL_R71_AB_PROFILE &&
      manifest.comparisonBoundary === UI_SHELL_R71_AB_BOUNDARY,
    `${root}: formal evidence purpose, status, profile, or boundary differs`
  );
  invariant(
    manifest.sourceCaptureComplete === true &&
      manifest.blindRoundEligible === false &&
      manifest.anonymousPackageGenerated === false &&
      manifest.preferenceDecision === "not-collected" &&
      manifest.agentPreflightPassed === false &&
      manifest.eligibleForHumanDecisionRound === false &&
      manifest.formalAnonymousABCompleted === false,
    `${root}: source round claims downstream evidence`
  );
  invariant(
    manifest.runtimeApproved === false &&
      manifest.humanApproved === false &&
      manifest.aaaCertified === false,
    `${root}: decision boundary differs`
  );
  invariant(manifest.productionBuild === true, `${root}: capture is not a production build`);
  invariant(manifest.locale === "zh-CN", `${root}: locale differs`);
  invariant(manifest.colorScheme === "dark", `${root}: color scheme differs`);
  invariant(manifest.reducedMotion === true, `${root}: reduced motion differs`);
  invariant(
    canonical(manifest.captureStability) ===
      canonical(UI_SHELL_R71_AB_CAPTURE_STABILITY),
    `${root}: capture stability policy differs`
  );
  invariant(
    typeof manifest.browser === "string" && manifest.browser.startsWith("chromium "),
    `${root}: browser declaration differs`
  );
  const browserVersion = manifest.browser.slice("chromium ".length);
  const expectedBrowserLaunchPolicy =
    realizeUiShellR71AbBrowserLaunchPolicy(browserVersion);
  const browserLaunchPolicy = record(
    manifest,
    "browserLaunchPolicy"
  );
  invariant(
    browserLaunchPolicy.canonicalPolicySha256 ===
      UI_SHELL_R71_AB_BROWSER_LAUNCH_POLICY.canonicalPolicySha256 &&
      canonical(browserLaunchPolicy) ===
      canonical(expectedBrowserLaunchPolicy) &&
      browserLaunchPolicy.browserVersion === browserVersion,
    `${root}: realized browser launch policy, version, ordered arguments, or hash differs`
  );
  validateProductionTree(record(manifest, "productionTree"), root);
  validateFixture(record(manifest, "fixture"), root);
  validateSources(record(manifest, "sources"), root);
  validatePolicy(record(manifest, "determinismPolicy"), root);
  validateGates(array(manifest, "gateReferences"), root);
  validateSceneContract(record(manifest, "sceneContract"), root);
  const expectedOrder = expectedRole === UI_SHELL_R71_AB_FORMAL_ROLE
    ? ["baseline", "candidate"]
    : ["candidate", "baseline"];
  invariant(
    canonical(manifest.sourceCaptureOrder) === canonical(expectedOrder),
    `${root}: source capture order does not prove a reversed repeat`
  );
}

function validateProductionTree(
  tree: Record<string, unknown>, root: string
): void {
  invariant(typeof tree.root === "string" && tree.root.length > 0, `${root}: production tree root is missing`);
  invariant(isSha256(tree.sha256), `${root}: production tree hash is invalid`);
  invariant(Array.isArray(tree.files) && tree.files.length > 0, `${root}: production tree files are missing`);
  const paths = new Set<string>();
  for (const file of tree.files) {
    invariant(isRecord(file), `${root}: production tree file is invalid`);
    invariant(
      typeof file.path === "string" && file.path.length > 0 &&
        !file.path.startsWith("../") && !paths.has(file.path) &&
        isSha256(file.sha256) &&
        typeof file.bytes === "number" && Number.isInteger(file.bytes) && file.bytes >= 0,
      `${root}: production tree file declaration differs`
    );
    paths.add(file.path);
  }
}

function validateFixture(
  fixture: Record<string, unknown>, root: string
): void {
  invariant(
    fixture.id === "factory" &&
      isSha256(fixture.canonicalSha256) &&
      canonical(fixture.inspectionPosition) === canonical({ x: -2, y: -1 }) &&
      fixture.inspectionBuildingDefinitionId === "building.processor.material-converter" &&
      typeof fixture.seed === "number" && Number.isInteger(fixture.seed) &&
      typeof fixture.tick === "number" && Number.isInteger(fixture.tick),
    `${root}: fixture authority differs`
  );
}

function validateSources(sources: Record<string, unknown>, root: string): void {
  const baseline = record(sources, "baseline");
  const candidate = record(sources, "candidate");
  invariant(
    baseline.role === UI_SHELL_R71_AB_BASELINE_ROLE &&
      baseline.query === UI_SHELL_R71_AB_BASELINE_QUERY,
    `${root}: baseline source declaration differs`
  );
  invariant(
    candidate.role === UI_SHELL_R71_AB_CANDIDATE_ROLE &&
      candidate.query === UI_SHELL_R71_AB_CANDIDATE_QUERY,
    `${root}: candidate source declaration differs`
  );
}

function validatePolicy(policy: Record<string, unknown>, root: string): void {
  invariant(
    policy.canonicalContext === "context-01" &&
      policy.selection === "precommitted-context-01" &&
      policy.contextComparison === "four-context-warm-final-raw-sha256-exact" &&
      policy.crossRoundComparison === "twenty-four-canonical-png-raw-sha256-exact" &&
      policy.tolerance === "none" &&
      policy.postProcessing === "forbidden",
    `${root}: determinism policy is not all-context raw exact`
  );
}

function validateGates(gates: unknown[], root: string): void {
  invariant(gates.length === 3, `${root}: exactly three independent gates are required`);
  const expected = new Map<string, boolean>([
    ["visual-first", true], ["geometry", true],
    ["accessibility-keyboard-isolation", false]
  ]);
  for (const gate of gates) {
    invariant(isRecord(gate), `${root}: gate reference is not an object`);
    const kind = text(gate, "gateType");
    const eligibility = expected.get(kind);
    invariant(eligibility !== undefined, `${root}: duplicate or unknown gate ${kind}`);
    expected.delete(kind);
    invariant(
      typeof gate.reviewId === "string" && gate.reviewId.length > 0 &&
        typeof gate.decisionPath === "string" && gate.decisionPath.length > 0 &&
        gate.decision === "PASS" && isSha256(gate.decisionSha256),
      `${root}: ${kind} gate is not authenticated PASS`
    );
    const counts = record(gate, "severityCounts");
    invariant(counts.blocker === 0 && counts.major === 0 && counts.minor === 0, `${root}: ${kind} gate contains findings`);
    invariant(gate.eligibleForFormalAnonymousAB === eligibility, `${root}: ${kind} gate eligibility differs`);
    invariant(
      gate.runtimeApproved === false && gate.humanApproved === false && gate.aaaCertified === false,
      `${root}: ${kind} gate changed the decision boundary`
    );
    const supporting = gate.supportingFiles;
    invariant(Array.isArray(supporting), `${root}: ${kind} supporting files differ`);
    if (kind === "visual-first") {
      invariant(
        supporting.length === 1 && isRecord(supporting[0]) &&
          supporting[0].role === "visual-first-lock" &&
          supporting[0].sha256 === UI_SHELL_R71_AB_VISUAL_LOCK_SHA256 &&
          typeof supporting[0].path === "string" && supporting[0].path.length > 0,
        `${root}: visual-first lock hash differs`
      );
    } else invariant(supporting.length === 0, `${root}: ${kind} has unexpected supporting files`);
  }
  invariant(expected.size === 0, `${root}: independent gate set is incomplete`);
}

function validateSceneContract(
  contract: Record<string, unknown>, root: string
): void {
  invariant(
    canonical(contract) === canonical({
      scenesPerViewport: 6,
      viewports: 2,
      pairs: 12,
      canonicalCaptures: 24,
      browserContextCaptures: 96,
      matchedStatePairs: 8,
      behavioralOutcomePairs: 4
    }),
    `${root}: scene contract differs`
  );
}

function validatePairChecks(manifest: Record<string, unknown>, root: string): void {
  const checks = array(manifest, "pairChecks");
  invariant(checks.length === 12, `${root}: pair checks differ`);
  const seen = new Set<string>();
  for (const value of checks) {
    invariant(isRecord(value), `${root}: pair check is invalid`);
    const pairId = text(value, "pairId");
    const definition = UI_SHELL_R71_AB_DEFINITIONS.find((entry) => entry.pairId === pairId);
    invariant(definition && !seen.has(pairId), `${root}: pair check identity differs`);
    seen.add(pairId);
    invariant(
      value.intent === definition.intent && value.stratum === definition.stratum &&
        value.dimensionsMatch === true && value.fixtureMatch === true &&
        value.userActionsMatch === true && value.sourcePixelsDiffer === true &&
        value.behavioralOutcomePreserved === (definition.stratum === "behavioral-outcome"),
      `${root}: ${pairId} pair check differs`
    );
  }
}

function record(value: Record<string, unknown>, key: string): Record<string, unknown> {
  const result = value[key];
  invariant(isRecord(result), `${key} must be an object`);
  return result;
}

function array(value: Record<string, unknown>, key: string): unknown[] {
  const result = value[key];
  invariant(Array.isArray(result), `${key} must be an array`);
  return result;
}

function text(value: Record<string, unknown>, key: string): string {
  const result = value[key];
  invariant(typeof result === "string" && result.length > 0, `${key} must be text`);
  return result;
}

function isSha256(value: unknown): value is string {
  return typeof value === "string" && /^[a-f0-9]{64}$/u.test(value);
}

function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (isRecord(value)) {
    return `{${Object.keys(value).sort().map((key) =>
      `${JSON.stringify(key)}:${canonical(value[key])}`
    ).join(",")}}`;
  }
  return JSON.stringify(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
