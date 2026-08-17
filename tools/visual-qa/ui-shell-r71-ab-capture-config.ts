export const UI_SHELL_R71_AB_PROFILE =
  "r7-r71-world-safe-formal-v1";
export const UI_SHELL_R71_AB_FIXTURE_ID = "factory" as const;
export const UI_SHELL_R71_AB_BLIND_VARIANT =
  "fullscreen-world-safe-twelve-scene-v1";
export const UI_SHELL_R71_AB_BASELINE_QUERY =
  "/?visual-qa=1&ui-shell=atlas-v2";
export const UI_SHELL_R71_AB_CANDIDATE_QUERY =
  "/?visual-qa=1&ui-shell=atlas-v2&ui-shell-r7=safe-frame";
export const UI_SHELL_R71_AB_INSPECTION_POSITION = {
  x: -2,
  y: -1
} as const;
export const UI_SHELL_R71_AB_CONTEXT_IDS = [
  "context-01",
  "context-02",
  "context-03",
  "context-04"
] as const;

export type UiShellR71AbMode = "baseline" | "candidate";
export type UiShellR71AbRoundRole =
  | "formal-source"
  | "independent-repeat-verification";
export type UiShellR71AbRunPurpose =
  | "formal-evidence"
  | "diagnostic-only";
export type UiShellR71AbStratum =
  | "matched-state"
  | "behavioral-outcome";
export type UiShellR71AbIntent =
  | "technology-track-no-catalog"
  | "long-catalog"
  | "short-single-building-catalog"
  | "inspector-only"
  | "inspector-then-long-catalog"
  | "inspector-then-short-catalog";
export type UiShellR71AbContextId =
  (typeof UI_SHELL_R71_AB_CONTEXT_IDS)[number];

export interface UiShellR71AbDefinition {
  readonly pairId: string;
  readonly filename: string;
  readonly viewport: {
    readonly width: 1_440 | 1_920;
    readonly height: 900 | 1_080;
  };
  readonly deviceScaleFactor: 1;
  readonly intent: UiShellR71AbIntent;
  readonly stratum: UiShellR71AbStratum;
  readonly inspectorAction: boolean;
  readonly catalogAction: "none" | "long" | "short";
}

export interface UiShellR71AbActionJournalEntry {
  readonly index: number;
  readonly action:
    | "resume-production-fixture"
    | "select-inspection-tool"
    | "click-world-building"
    | "open-build-catalog"
    | "open-catalog-category"
    | "open-catalog-group";
  readonly target: string;
  readonly activeElementAfter: string;
  readonly observedOutcome: string;
}

export interface UiShellR71AbRect {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly width: number;
  readonly height: number;
}

export interface UiShellR71AbFinalState {
  readonly activeElement: string;
  readonly selectedPosition: string;
  readonly inspectionBuildingDefinitionId: string | null;
  readonly inspectorOpen: boolean;
  readonly inspectorHeading: string | null;
  readonly catalogOpen: boolean;
  readonly catalogLevel: "closed" | "categories" | "groups" | "entries";
  readonly catalogContentIds: readonly string[];
  readonly technologyTrackVisible: boolean;
  readonly r7Token: "" | "safe-frame";
  readonly r7CatalogOpen: "" | "true" | "false";
  readonly r7InspectorOpen: "" | "true" | "false";
  readonly worldSafeInsets: {
    readonly left: number | null;
    readonly right: number | null;
    readonly top: number | null;
    readonly bottom: number | null;
  };
  readonly geometry: Readonly<
    Record<
      | "status"
      | "technology"
      | "catalog"
      | "inspector"
      | "tutorial"
      | "hint"
      | "dock",
      UiShellR71AbRect | null
    >
  >;
  readonly toolDockCenterErrorPx: number | null;
}

export interface UiShellR71AbReproducibility {
  readonly contexts: 4;
  readonly canonicalContext: "context-01";
  readonly selection: "precommitted-context-01";
  readonly policy: "all-context-warm-final-raw-exact";
  readonly uniqueHashes: readonly [string];
  readonly samples: readonly {
    readonly contextId: UiShellR71AbContextId;
    readonly warmSha256: string;
    readonly finalSha256: string;
    readonly stability: UiShellR71AbContextStabilityEvidence;
  }[];
}

export interface UiShellR71AbCaptureRecord {
  readonly pairId: string;
  readonly mode: UiShellR71AbMode;
  readonly sourceRole:
    | "atlas-v2-baseline"
    | "atlas-v2-r71-safe-frame-candidate";
  readonly file: string;
  readonly sha256: string;
  readonly query: string;
  readonly viewport: UiShellR71AbDefinition["viewport"];
  readonly deviceScaleFactor: 1;
  readonly physicalPixels: {
    readonly width: number;
    readonly height: number;
  };
  readonly intent: UiShellR71AbIntent;
  readonly stratum: UiShellR71AbStratum;
  readonly fixture: {
    readonly id: "factory";
    readonly canonicalSha256: string;
    readonly inspectionPosition: typeof UI_SHELL_R71_AB_INSPECTION_POSITION;
    readonly inspectionBuildingDefinitionId:
      "building.processor.material-converter";
  };
  readonly browser: string;
  readonly actionJournal: readonly UiShellR71AbActionJournalEntry[];
  readonly finalState: UiShellR71AbFinalState;
  readonly stability: UiShellR71AbContextStabilityEvidence;
  readonly atlasRequests: readonly string[];
  readonly pageErrors: readonly [];
  readonly consoleErrors: readonly [];
  readonly failedAtlasRequests: readonly [];
  readonly reproducibility: UiShellR71AbReproducibility;
}

export interface UiShellR71AbGateReference {
  readonly gateType:
    | "visual-first"
    | "geometry"
    | "accessibility-keyboard-isolation";
  readonly reviewId: string;
  readonly decisionPath: string;
  readonly decisionSha256: string;
  readonly decision: "PASS";
  readonly severityCounts: {
    readonly blocker: 0;
    readonly major: 0;
    readonly minor: 0;
  };
  readonly eligibleForFormalAnonymousAB: boolean;
  readonly runtimeApproved: false;
  readonly humanApproved: false;
  readonly aaaCertified: false;
  readonly supportingFiles: readonly {
    readonly path: string;
    readonly sha256: string;
    readonly role: "visual-first-lock";
  }[];
}

const VIEWPORTS = [
  { width: 1_440, height: 900 },
  { width: 1_920, height: 1_080 }
] as const;
const INTENTS = [
  ["technology-track-no-catalog", "matched-state", false, "none"],
  ["long-catalog", "matched-state", false, "long"],
  ["short-single-building-catalog", "matched-state", false, "short"],
  ["inspector-only", "matched-state", true, "none"],
  ["inspector-then-long-catalog", "behavioral-outcome", true, "long"],
  ["inspector-then-short-catalog", "behavioral-outcome", true, "short"]
] as const;

export const UI_SHELL_R71_AB_DEFINITIONS:
  readonly UiShellR71AbDefinition[] = VIEWPORTS.flatMap((viewport) =>
    INTENTS.map(([intent, stratum, inspectorAction, catalogAction], index) => {
      const viewportId = `${viewport.width}x${viewport.height}`;
      const pairId = `${viewportId}--${String(index + 1).padStart(2, "0")}--${intent}`;
      return {
        pairId,
        filename: `${pairId}--${UI_SHELL_R71_AB_BLIND_VARIANT}.png`,
        viewport,
        deviceScaleFactor: 1,
        intent,
        stratum,
        inspectorAction,
        catalogAction
      };
    })
  );

export function uiShellR71AbQuery(mode: UiShellR71AbMode): string {
  return mode === "baseline"
    ? UI_SHELL_R71_AB_BASELINE_QUERY
    : UI_SHELL_R71_AB_CANDIDATE_QUERY;
}

export function uiShellR71AbSourceRole(
  mode: UiShellR71AbMode
): UiShellR71AbCaptureRecord["sourceRole"] {
  return mode === "baseline"
    ? "atlas-v2-baseline"
    : "atlas-v2-r71-safe-frame-candidate";
}

export function resolveUiShellR71AbRoundRole(
  value: string | undefined
): UiShellR71AbRoundRole {
  const role = value?.trim() || "formal-source";
  invariant(
    role === "formal-source" ||
      role === "independent-repeat-verification",
    `invalid R7.1 round role ${role}`
  );
  return role;
}

export function resolveUiShellR71AbRunPurpose(
  value: string | undefined
): UiShellR71AbRunPurpose {
  const purpose = value?.trim() || "formal-evidence";
  invariant(
    purpose === "formal-evidence" || purpose === "diagnostic-only",
    `invalid R7.1 run purpose ${purpose}`
  );
  return purpose;
}

export function resolveUiShellR71AbSourceOrder(
  environment: Readonly<Record<string, string | undefined>>
): readonly UiShellR71AbMode[] {
  const legacyCandidateFirst =
    environment.FLUXLOOM_UI_SHELL_R71_AB_CANDIDATE_FIRST === "1";
  const value =
    environment.FLUXLOOM_UI_SHELL_R71_AB_SOURCE_ORDER?.trim() ||
    (legacyCandidateFirst ? "candidate-first" : "baseline-first");
  invariant(
    value === "baseline-first" || value === "candidate-first",
    `invalid R7.1 source order ${value}`
  );
  return value === "candidate-first"
    ? ["candidate", "baseline"]
    : ["baseline", "candidate"];
}

export function assertUiShellR71AbRoundOrder(
  role: UiShellR71AbRoundRole,
  order: readonly UiShellR71AbMode[]
): void {
  const expectedFirst = role === "formal-source"
    ? "baseline"
    : "candidate";
  invariant(
    order[0] === expectedFirst,
    `${role} must capture ${expectedFirst} first`
  );
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
import type { UiShellR71AbContextStabilityEvidence } from
  "./ui-shell-r71-ab-stability-observations";
