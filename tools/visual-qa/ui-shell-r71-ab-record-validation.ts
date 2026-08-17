import path from "node:path";
import {
  UI_SHELL_R71_AB_DEFINITIONS,
  type UiShellR71AbMode
} from "./ui-shell-r71-ab-capture-config";
import {
  UI_SHELL_R71_AB_BASELINE_QUERY,
  UI_SHELL_R71_AB_BASELINE_ROLE,
  UI_SHELL_R71_AB_CANDIDATE_QUERY,
  UI_SHELL_R71_AB_CANDIDATE_ROLE,
  UI_SHELL_R71_AB_MODES,
  UI_SHELL_R71_AB_VIEWPORTS,
  type UiShellR71AbValidatedCapture
} from "./ui-shell-r71-ab-contract";
import { validateUiShellR71AbFinalState } from
  "./ui-shell-r71-ab-state-validation";
import { validateUiShellR71AbContextStability } from
  "./ui-shell-r71-ab-stability-validation";

const ACTIONS = new Set([
  "resume-production-fixture",
  "select-inspection-tool",
  "click-world-building",
  "open-build-catalog",
  "open-catalog-category",
  "open-catalog-group"
]);

export function validateUiShellR71AbCaptureRecord(
  value: unknown,
  index: number,
  root: string,
  ledger: ReadonlyMap<string, string>
): UiShellR71AbValidatedCapture {
  invariant(isRecord(value), `${root}: capture ${index} is not an object`);
  const label = `${root}: capture ${index}`;
  const pairId = text(value, "pairId");
  const mode = text(value, "mode");
  invariant(isMode(mode), `${label}: mode differs`);
  const definition = UI_SHELL_R71_AB_DEFINITIONS.find(
    (entry) => entry.pairId === pairId
  );
  invariant(definition, `${label}: pairId differs`);
  invariant(
    value.intent === definition.intent && value.stratum === definition.stratum,
    `${label}: intent/stratum differs`
  );
  const viewport = record(value, "viewport");
  invariant(
    viewport.width === definition.viewport.width &&
      viewport.height === definition.viewport.height,
    `${label}: viewport differs`
  );
  invariant(value.deviceScaleFactor === 1, `${label}: DPR differs`);
  const physical = record(value, "physicalPixels");
  invariant(
    physical.width === definition.viewport.width &&
      physical.height === definition.viewport.height,
    `${label}: physical dimensions differ`
  );
  const expectedQuery = mode === "baseline"
    ? UI_SHELL_R71_AB_BASELINE_QUERY
    : UI_SHELL_R71_AB_CANDIDATE_QUERY;
  const expectedRole = mode === "baseline"
    ? UI_SHELL_R71_AB_BASELINE_ROLE
    : UI_SHELL_R71_AB_CANDIDATE_ROLE;
  invariant(value.query === expectedQuery, `${label}: query differs`);
  invariant(value.sourceRole === expectedRole, `${label}: source role differs`);
  validateFixture(record(value, "fixture"), label);
  const actionJournal = validateActionJournal(value.actionJournal, label);
  const finalState = record(value, "finalState");
  validateUiShellR71AbFinalState(finalState, mode, label);
  const canonicalStability = validateUiShellR71AbContextStability(
    value.stability,
    finalState,
    `${label}: canonical context-01`
  );
  invariant(
    stringArray(value.atlasRequests) && value.atlasRequests.length > 0,
    `${label}: atlas requests are missing`
  );
  invariant(
    emptyArray(value.pageErrors) &&
      emptyArray(value.consoleErrors) &&
      emptyArray(value.failedAtlasRequests),
    `${label}: page, console, or atlas errors were captured`
  );
  const expectedFile = `${mode}/${definition.filename}`;
  const file = safeRelativePng(text(value, "file"), mode, label);
  invariant(file === expectedFile, `${label}: canonical PNG path differs`);
  const captureSha256 = text(value, "sha256");
  invariant(isSha256(captureSha256), `${label}: PNG hash is invalid`);
  invariant(ledger.get(file) === captureSha256, `${label}: ledger entry differs`);
  validateReproducibility(
    record(value, "reproducibility"),
    captureSha256,
    finalState,
    canonicalStability,
    label
  );
  const viewportId =
    `${definition.viewport.width}x${definition.viewport.height}`;
  invariant(
    UI_SHELL_R71_AB_VIEWPORTS.includes(
      viewportId as (typeof UI_SHELL_R71_AB_VIEWPORTS)[number]
    ),
    `${label}: viewport is outside the formal profile`
  );
  return {
    id: `${pairId}--${mode}`,
    pairId,
    mode,
    file,
    sha256: captureSha256,
    viewport: viewportId as (typeof UI_SHELL_R71_AB_VIEWPORTS)[number],
    intent: definition.intent,
    stratum: definition.stratum,
    actionJournalCanonical: canonical(actionJournal),
    actionSignatureCanonical: canonical(actionJournal.map((entry) => ({
      index: entry.index,
      action: entry.action,
      target: entry.target
    }))),
    finalStateCanonical: canonical(finalState),
    raw: value
  };
}

function validateActionJournal(
  value: unknown,
  label: string
): Record<string, unknown>[] {
  invariant(
    Array.isArray(value) && value.length > 0,
    `${label}: action journal is missing`
  );
  return value.map((entry, index) => {
    invariant(isRecord(entry), `${label}: action ${index + 1} is invalid`);
    invariant(entry.index === index + 1, `${label}: action index differs`);
    invariant(
      typeof entry.action === "string" && ACTIONS.has(entry.action),
      `${label}: action differs`
    );
    invariant(
      typeof entry.target === "string" && entry.target.length > 0 &&
        typeof entry.activeElementAfter === "string" &&
        typeof entry.observedOutcome === "string",
      `${label}: action journal fields differ`
    );
    return entry;
  });
}

function validateFixture(
  value: Record<string, unknown>,
  label: string
): void {
  invariant(
    value.id === "factory" &&
      isSha256(value.canonicalSha256) &&
      canonical(value.inspectionPosition) === canonical({ x: -2, y: -1 }) &&
      value.inspectionBuildingDefinitionId ===
        "building.processor.material-converter",
    `${label}: fixture authority differs`
  );
}

function validateReproducibility(
  value: Record<string, unknown>,
  sha256: string,
  finalState: Record<string, unknown>,
  canonicalStability: string,
  label: string
): void {
  invariant(
    canonical(Object.keys(value).sort()) === canonical([
      "contexts",
      "canonicalContext",
      "selection",
      "policy",
      "uniqueHashes",
      "samples"
    ].sort()),
    `${label}: reproducibility fields differ`
  );
  invariant(
    value.contexts === 4 &&
      value.canonicalContext === "context-01" &&
      value.selection === "precommitted-context-01" &&
      value.policy === "all-context-warm-final-raw-exact" &&
      Array.isArray(value.uniqueHashes) &&
      value.uniqueHashes.length === 1 &&
      value.uniqueHashes[0] === sha256,
    `${label}: reproducibility policy is not all-context raw exact`
  );
  invariant(
    Array.isArray(value.samples) && value.samples.length === 4,
    `${label}: context samples differ`
  );
  value.samples.forEach((sample, index) => {
    invariant(isRecord(sample), `${label}: context sample differs`);
    invariant(
      canonical(Object.keys(sample).sort()) === canonical([
        "contextId",
        "warmSha256",
        "finalSha256",
        "stability"
      ].sort()),
      `${label}: context ${index + 1} sample fields differ`
    );
    invariant(
      sample.contextId ===
        `context-${String(index + 1).padStart(2, "0")}` &&
        sample.warmSha256 === sha256 && sample.finalSha256 === sha256,
      `${label}: context ${index + 1} warm/final is not raw exact`
    );
    const stability = validateUiShellR71AbContextStability(
      sample.stability,
      finalState,
      `${label}: context-${String(index + 1).padStart(2, "0")}`
    );
    invariant(
      stability === canonicalStability,
      `${label}: four-context stability evidence differs`
    );
  });
}

function safeRelativePng(
  value: string,
  mode: UiShellR71AbMode,
  label: string
): string {
  const normalized = value.split(path.sep).join("/");
  invariant(
    path.posix.normalize(normalized) === normalized &&
      !normalized.startsWith("../") &&
      normalized.startsWith(`${mode}/`) &&
      normalized.endsWith(".png"),
    `${label}: PNG path is unsafe`
  );
  return normalized;
}

function isMode(value: string): value is UiShellR71AbMode {
  return UI_SHELL_R71_AB_MODES.includes(value as UiShellR71AbMode);
}

function stringArray(value: unknown): value is string[] {
  return Array.isArray(value) &&
    value.every((entry) => typeof entry === "string");
}

function emptyArray(value: unknown): boolean {
  return Array.isArray(value) && value.length === 0;
}

function isSha256(value: unknown): value is string {
  return typeof value === "string" && /^[a-f0-9]{64}$/u.test(value);
}

function record(
  value: Record<string, unknown>,
  key: string
): Record<string, unknown> {
  const result = value[key];
  invariant(isRecord(result), `${key} must be an object`);
  return result;
}

function text(value: Record<string, unknown>, key: string): string {
  const result = value[key];
  invariant(
    typeof result === "string" && result.length > 0,
    `${key} must be text`
  );
  return result;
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
