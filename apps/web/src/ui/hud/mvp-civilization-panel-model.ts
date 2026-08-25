import type { MessageKey } from "../../localization/messages";
import type {
  MvpEraTransitionPresentation,
  MvpEraTransitionTerminalModel
} from "../../application/civilization/mvp-era-transition";

export type MvpRequirementKind =
  | "technology.completed"
  | "headquarters.level-at-least"
  | "settlement.stage-at-least"
  | "supply.sustained"
  | (string & {});

export type MvpRequirementStatus =
  | "complete"
  | "in-progress"
  | "blocked"
  | "unavailable"
  | (string & {});

export interface MvpGridBounds {
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
}

export interface MvpBoundaryFeedback {
  readonly status: "inside" | "outside";
  readonly position: { readonly x: number; readonly y: number };
  readonly reasonCode: string;
}

export interface MvpScenarioSummary {
  readonly scenarioId: string;
  readonly scenarioVersion: number;
  readonly seed: number;
  readonly playableBounds: MvpGridBounds;
  readonly boundaryFeedback: MvpBoundaryFeedback | null;
}

export interface MvpHeadquartersSummary {
  readonly buildingId: string;
  readonly levelId: string;
  readonly projectStatus: string;
  readonly projectProgressTicks: number | null;
  readonly projectCompletionTicks: number | null;
  /** Raw project phase used only to expose the waiting-materials target card. */
  readonly projectWaitingMaterials?: boolean;
  /** Public bridge receiver projection; absent when the composition cannot resolve it. */
  readonly receiver?: MvpPhysicalReceiver | null;
  /** Remaining authoritative project materials, kept as item IDs for localization. */
  readonly remainingItems?: readonly MvpItemStack[];
}

export interface MvpItemStack {
  readonly itemId: string;
  readonly amount: number;
}

export interface MvpSupplySummary {
  readonly targetId: string | null;
  readonly itemId: string | null;
  readonly status: string;
  readonly currentPerMinute: number | null;
  readonly requiredPerMinute: number | null;
  readonly qualifiedTicks: number | null;
  readonly qualificationTargetTicks?: number | null;
  readonly measurementWindowTicks: number | null;
  readonly graceTicks: number | null;
  readonly graceLimitTicks: number | null;
}

export type MvpConstructionAuthorizationStatus =
  | "available"
  | "authorized"
  | "in-progress"
  | "completed"
  | "unavailable";

export interface MvpConstructionAuthorization {
  /** Whether the runtime action is reachable; eligibility stays runtime-owned. */
  readonly canAuthorize: boolean;
  readonly status: MvpConstructionAuthorizationStatus;
  readonly projectId: string | null;
  readonly reasonCode: string | null;
  readonly recoveryAction: MvpRecoveryAction | null;
}

export interface MvpConstructionAuthorizations {
  readonly headquarters: MvpConstructionAuthorization;
  readonly outpost: MvpConstructionAuthorization;
}

export type MvpFailurePhase =
  | "construction"
  | "sustained"
  | "unavailable";

export type MvpFailureReason =
  | "wrong-item"
  | "target-unknown"
  | "target-missing"
  | "target-unavailable"
  | "overdelivery"
  | "item-not-at-source"
  | (string & {});

export type MvpRecoveryAction =
  | "route-to-receiver"
  | "restore-source-item"
  | "wait-for-target"
  | "remove-overdelivery"
  | "rebuild-input"
  | "refresh-transition"
  | (string & {});

export interface MvpPhysicalSource {
  readonly position: { readonly x: number; readonly y: number };
  readonly portId: string;
  /** Presentation-only label projected from the runtime port ID. */
  readonly portLabel: string;
}

export interface MvpPhysicalReceiver {
  readonly receiverDefinitionId: string;
  readonly anchor: { readonly x: number; readonly y: number };
  /** Physical world cell supplied by the public bridge composition. */
  readonly position: { readonly x: number; readonly y: number };
  readonly inputPortId: string;
  /** Presentation-only label projected from the runtime port ID. */
  readonly inputPortLabel: string;
  /** Cardinal side from the physical receiver cell toward its anchored target. */
  readonly inputDirection:
    | "north"
    | "east"
    | "south"
    | "west"
    | "unknown";
}

export interface MvpCivilizationFailure {
  readonly source: MvpPhysicalSource | null;
  readonly receiver: MvpPhysicalReceiver | null;
  readonly phase: MvpFailurePhase;
  readonly reason: MvpFailureReason;
  readonly reasonCode: string;
  readonly recoveryAction: MvpRecoveryAction;
}

export interface MvpTransitionOutcome {
  readonly status: "rejected";
  readonly activeEraId: string;
  readonly reasonCode: string;
  readonly reason?: MvpFailureReason;
  readonly recoveryAction: MvpRecoveryAction;
}

export interface MvpSettlementSummary {
  readonly id: string;
  readonly definitionId: string;
  readonly stageId: string;
  readonly projectStatus: string;
  readonly projectProgressTicks: number | null;
  readonly projectCompletionTicks: number | null;
  readonly supply: MvpSupplySummary;
  /** Public bridge receiver projection; rendered only for relevant outpost state. */
  readonly receiver?: MvpPhysicalReceiver | null;
}

export interface MvpCivilizationSummary {
  readonly activeEraId: string;
  readonly targetEraId: string | null;
  readonly headquarters: MvpHeadquartersSummary;
  readonly settlement: MvpSettlementSummary;
  readonly firstBlocker: string | null;
  readonly ready: boolean;
}

export interface MvpEraRequirement {
  readonly id: string;
  readonly kind: MvpRequirementKind;
  readonly status: MvpRequirementStatus;
  readonly current: number | null;
  readonly target: number | null;
  readonly deficit: number | null;
  readonly reasonCode: string | null;
}

export interface MvpEraRequirementsSummary {
  readonly requirements: readonly MvpEraRequirement[];
  readonly ready: boolean;
}

export type MvpCivilizationPanelInput =
  | {
      readonly status: "available";
      readonly scenario: MvpScenarioSummary;
      readonly civilization: MvpCivilizationSummary;
      readonly requirements: MvpEraRequirementsSummary;
      /** Supplied by the authoritative transition query; never inferred here. */
      readonly authorizationReady: boolean;
      /** Read-only query evidence; raw IDs are exposed only through data-* attributes. */
      readonly queryRevision?: number;
      readonly grantedCapabilityIds?: readonly string[];
      readonly activeObjectiveIds?: readonly string[];
      readonly targetEraId: string | null;
      readonly construction?: MvpConstructionAuthorizations;
      readonly firstFailure?: MvpCivilizationFailure | null;
      readonly transitionOutcome?: MvpTransitionOutcome | null;
    }
  | {
      readonly status: "unavailable";
      readonly reason: string;
    };

export type MvpPanelHeaderState =
  | "progress-visible"
  | "transition-ready"
  | "unavailable";

export type MvpBoundaryState =
  | "inside"
  | "outside"
  | "unavailable";

export interface MvpRequirementModel {
  readonly id: string;
  readonly kind: MvpRequirementKind;
  readonly status: MvpRequirementStatus;
  readonly state: "complete" | "pending" | "blocked" | "unavailable";
  readonly labelKey: MessageKey;
  readonly current: number | null;
  readonly target: number | null;
  readonly deficit: number | null;
  readonly reasonCode: string | null;
  readonly progressPercent: number | null;
  readonly progressBar: {
    readonly min: 0;
    readonly max: number;
    readonly now: number;
  } | null;
}

export interface MvpCivilizationPanelModel {
  readonly headerState: MvpPanelHeaderState;
  /** The only ready flag a component may use for success/confirmation UI. */
  readonly authoritativeReady: boolean;
  readonly allConditionsComplete: boolean;
  readonly currentEraLabelKey: MessageKey;
  readonly currentEraId: string;
  readonly targetEraLabelKey: MessageKey;
  readonly targetEraId: string | null;
  readonly boundary: {
    readonly state: MvpBoundaryState;
    readonly position: { readonly x: number; readonly y: number } | null;
    readonly reasonCode: string | null;
  };
  readonly firstUnmet: MvpRequirementModel | null;
  readonly requirements: readonly MvpRequirementModel[];
  readonly nextAction: {
    readonly labelKey: MessageKey;
    readonly detailKey: MessageKey;
  };
  readonly canAuthorizeTransition: boolean;
  readonly construction: MvpConstructionAuthorizations;
  readonly firstFailure: MvpCivilizationFailure | null;
  readonly transitionOutcome: MvpTransitionOutcome | null;
}

const ERA_LABEL_KEYS: Readonly<Record<string, MessageKey>> = {
  "era.fireseed": "ui.mvp.era.fireseed",
  "era.frontier": "ui.mvp.era.frontier",
  "era.steam": "ui.technology.era.steam",
  "era.electric": "ui.technology.era.electric",
  "era.automation": "ui.technology.era.automation",
  "era.planetary": "ui.technology.era.planetary",
  "era.starseed": "ui.technology.era.starseed",
  fireseed: "ui.mvp.era.fireseed",
  frontier: "ui.mvp.era.frontier"
};

const REQUIREMENT_LABEL_KEYS: Readonly<
  Record<string, MessageKey>
> = {
  "technology.completed": "ui.mvp.condition.technology",
  "headquarters.level-at-least":
    "ui.mvp.condition.headquarters",
  "settlement.stage-at-least": "ui.mvp.condition.outpost",
  "supply.sustained": "ui.mvp.condition.supply",
  "building.placed": "ui.v5.civilization.qualification.era-project",
  "headquarters.delivery-total": "ui.v5.civilization.qualification.supply",
  "headquarters.cumulative-delivered-at-least":
    "ui.v5.civilization.qualification.supply"
};

const NEXT_ACTION_KEYS: Readonly<Record<string, MessageKey>> = {
  "technology.completed": "ui.mvp.next-action.technology",
  "headquarters.level-at-least":
    "ui.mvp.next-action.headquarters",
  "settlement.stage-at-least": "ui.mvp.next-action.outpost",
  "supply.sustained": "ui.mvp.next-action.supply"
};

const FAILURE_REASON_KEYS: Readonly<Record<string, MessageKey>> = {
  "wrong-item": "ui.mvp.failure.reason.wrong-item",
  "target-unknown": "ui.mvp.failure.reason.target-unknown",
  "target-missing": "ui.mvp.failure.reason.target-missing",
  "target-unavailable": "ui.mvp.failure.reason.target-unavailable",
  overdelivery: "ui.mvp.failure.reason.overdelivery",
  "item-not-at-source": "ui.mvp.failure.reason.item-not-at-source",
  "below-target-rate": "ui.mvp.failure.reason.below-target-rate",
  "grace-expired": "ui.mvp.failure.reason.grace-expired",
  "supply-grace": "ui.mvp.failure.reason.supply-grace",
  "waiting-materials": "ui.mvp.failure.reason.waiting-materials",
  paused: "ui.mvp.failure.reason.paused",
  "technology-required":
    "ui.mvp.failure.reason.technology-required",
  "site-not-established":
    "ui.mvp.failure.reason.site-not-established",
  "era-requirements-not-met":
    "ui.mvp.failure.reason.era-requirements-not-met",
  "delivery-rejected": "ui.mvp.failure.reason.delivery-rejected",
  "civilization-unavailable":
    "ui.mvp.failure.reason.civilization-unavailable"
};

const RECOVERY_ACTION_KEYS: Readonly<Record<string, MessageKey>> = {
  "route-to-receiver": "ui.mvp.failure.recovery.route-to-receiver",
  "restore-source-item":
    "ui.mvp.failure.recovery.restore-source-item",
  "wait-for-target": "ui.mvp.failure.recovery.wait-for-target",
  "remove-overdelivery":
    "ui.mvp.failure.recovery.remove-overdelivery",
  "rebuild-input": "ui.mvp.failure.recovery.rebuild-input",
  "refresh-transition":
    "ui.mvp.failure.recovery.refresh-transition",
  "complete-requirement":
    "ui.mvp.failure.recovery.complete-requirement",
  "inspect-logistics":
    "ui.mvp.failure.recovery.inspect-logistics",
  "restore-supply": "ui.mvp.failure.recovery.restore-supply",
  "retry-authorization":
    "ui.mvp.failure.recovery.retry-authorization"
};

const PHASE_KEYS: Readonly<Record<string, MessageKey>> = {
  construction: "ui.mvp.failure.phase.construction",
  sustained: "ui.mvp.failure.phase.sustained",
  unavailable: "ui.mvp.failure.phase.unavailable"
};

const AUTHORIZATION_STATUS_KEYS: Readonly<
  Record<MvpConstructionAuthorizationStatus, MessageKey>
> = {
  available: "ui.mvp.construction.available",
  authorized: "ui.mvp.construction.authorized",
  "in-progress": "ui.mvp.construction.in-progress",
  completed: "ui.mvp.construction.completed",
  unavailable: "ui.mvp.construction.unavailable"
};

const DEFAULT_AUTHORIZATION: MvpConstructionAuthorization = {
  canAuthorize: false,
  status: "unavailable",
  projectId: null,
  reasonCode: null,
  recoveryAction: null
};

export function createMvpCivilizationPanelModel(
  view: MvpCivilizationPanelInput
): MvpCivilizationPanelModel {
  if (view.status === "unavailable") {
    return {
      headerState: "unavailable",
      authoritativeReady: false,
      allConditionsComplete: false,
      currentEraId: "",
      currentEraLabelKey: "ui.mvp.era.unknown",
      targetEraId: null,
      targetEraLabelKey: "ui.mvp.era.unknown",
      boundary: {
        state: "unavailable",
        position: null,
        reasonCode: view.reason
      },
      firstUnmet: null,
      requirements: [],
      nextAction: {
        labelKey: "ui.mvp.next-action.label",
        detailKey: "ui.mvp.next-action.unavailable"
      },
      canAuthorizeTransition: false,
      construction: {
        headquarters: DEFAULT_AUTHORIZATION,
        outpost: DEFAULT_AUTHORIZATION
      },
      firstFailure: null,
      transitionOutcome: null
    };
  }

  const requirements = view.requirements.requirements.map(
    createMvpRequirementModel
  );
  const allConditionsComplete =
    requirements.length > 0 &&
    requirements.every(({ status }) => status === "complete");
  const firstUnmet =
    requirements.find(({ status }) => status !== "complete") ??
    null;
  const authoritativeReady =
    view.authorizationReady === true &&
    isValidTargetEraId(view.targetEraId) &&
    requirements.length > 0 &&
    view.transitionOutcome?.status !== "rejected";
  const boundaryFeedback = view.scenario.boundaryFeedback;
  const boundaryState = boundaryFeedback?.status ?? "unavailable";

  return {
    headerState: authoritativeReady
      ? "transition-ready"
      : "progress-visible",
    authoritativeReady,
    allConditionsComplete,
    currentEraId: view.civilization.activeEraId,
    currentEraLabelKey: eraLabelKey(
      view.civilization.activeEraId
    ),
    targetEraId: view.targetEraId,
    targetEraLabelKey: eraLabelKey(
      view.targetEraId ?? ""
    ),
    boundary: {
      state: boundaryState,
      position: boundaryFeedback?.position ?? null,
      reasonCode: boundaryFeedback?.reasonCode ?? null
    },
    firstUnmet,
    requirements,
    nextAction: nextActionFor(
      firstUnmet,
      allConditionsComplete,
      authoritativeReady,
      view.transitionOutcome
    ),
    canAuthorizeTransition: authoritativeReady,
    construction: view.construction ?? {
      headquarters: DEFAULT_AUTHORIZATION,
      outpost: DEFAULT_AUTHORIZATION
    },
    firstFailure: view.firstFailure ?? null,
    transitionOutcome: view.transitionOutcome ?? null
  };
}

export function createMvpRequirementModel(
  requirement: MvpEraRequirement
): MvpRequirementModel {
  return {
    id: requirement.id,
    kind: requirement.kind,
    status: requirement.status,
    state: requirementState(requirement.status),
    labelKey:
      REQUIREMENT_LABEL_KEYS[requirement.kind] ??
      "ui.mvp.condition.unknown",
    current: requirement.current,
    target: requirement.target,
    deficit: requirement.deficit,
    reasonCode: requirement.reasonCode,
    progressPercent: progressPercent(
      requirement.current,
      requirement.target
    ),
    progressBar: progressBar(
      requirement.current,
      requirement.target
    )
  };
}

export function firstUnmetRequirement(
  requirements: readonly MvpEraRequirement[]
): MvpEraRequirement | null {
  return (
    requirements.find(
      ({ status }) => status !== "complete"
    ) ?? null
  );
}

export function isOutsideBoundary(
  view: MvpCivilizationPanelInput
): boolean {
  return (
    view.status === "available" &&
    view.scenario.boundaryFeedback?.status === "outside"
  );
}

export function eraLabelKey(id: string): MessageKey {
  return ERA_LABEL_KEYS[id] ?? "ui.mvp.era.unknown";
}

export function isValidTargetEraId(
  id: string | null
): id is `era.${string}` {
  return typeof id === "string" && /^era\.[a-z0-9-]+$/.test(id);
}

export function buildingLabelKey(id: string): MessageKey {
  return id === "building.hub"
    ? "ui.mvp.headquarters-name"
    : "ui.mvp.building-name";
}

export function itemLabelKey(id: string | null): MessageKey {
  return id === "item.wood-plank"
    ? "ui.mvp.plank-name"
    : "ui.mvp.material-name";
}

export function projectStatusKey(status: string): MessageKey {
  const key = `ui.mvp.project.${status}`;
  return status === "idle" ||
    status === "in-progress" ||
    status === "completed" ||
    status === "unavailable"
    ? key
    : "ui.mvp.status.unavailable";
}

export function supplyStatusKey(status: string): MessageKey {
  const key = `ui.mvp.supply.${status}`;
  return status === "qualified" ||
    status === "in-progress" ||
    status === "lost" ||
    status === "unavailable"
      ? key
      : "ui.mvp.status.unavailable";
}

export function failureReasonKey(reason: string): MessageKey {
  return FAILURE_REASON_KEYS[reason] ?? "ui.mvp.failure.reason.unknown";
}

export function recoveryActionKey(action: string): MessageKey {
  return (
    RECOVERY_ACTION_KEYS[action] ??
    "ui.mvp.failure.recovery.inspect"
  );
}

export function failurePhaseKey(phase: MvpFailurePhase): MessageKey {
  return PHASE_KEYS[phase] ?? "ui.mvp.failure.phase.unavailable";
}

export function constructionStatusKey(
  status: MvpConstructionAuthorizationStatus
): MessageKey {
  return AUTHORIZATION_STATUS_KEYS[status];
}

function requirementState(
  status: MvpRequirementStatus
): MvpRequirementModel["state"] {
  if (status === "complete") return "complete";
  if (status === "blocked") return "blocked";
  if (status === "in-progress") return "pending";
  return "unavailable";
}

function progressPercent(
  current: number | null,
  target: number | null
): number | null {
  if (
    current === null ||
    target === null ||
    !Number.isFinite(current) ||
    !Number.isFinite(target) ||
    target <= 0
  ) {
    return null;
  }
  return Math.min(100, Math.max(0, (current / target) * 100));
}

function progressBar(
  current: number | null,
  target: number | null
): MvpRequirementModel["progressBar"] {
  if (
    current === null ||
    target === null ||
    !Number.isFinite(current) ||
    !Number.isFinite(target) ||
    target <= 0
  ) {
    return null;
  }
  return {
    min: 0,
    max: target,
    now: Math.min(target, Math.max(0, current))
  };
}

function nextActionFor(
  firstUnmet: MvpRequirementModel | null,
  allConditionsComplete: boolean,
  transitionReady: boolean,
  transitionOutcome: MvpTransitionOutcome | null | undefined
): MvpCivilizationPanelModel["nextAction"] {
  if (transitionOutcome?.status === "rejected") {
    return {
      labelKey: "ui.mvp.next-action.label",
      detailKey: "ui.mvp.next-action.recover-transition"
    };
  }
  if (transitionReady) {
    return {
      labelKey: "ui.mvp.next-action.label",
      detailKey: "ui.mvp.next-action.confirm"
    };
  }
  if (firstUnmet) {
    return {
      labelKey: "ui.mvp.next-action.label",
      detailKey:
        NEXT_ACTION_KEYS[firstUnmet.kind] ??
        "ui.mvp.next-action.inspect"
    };
  }
  if (allConditionsComplete) {
    return {
      labelKey: "ui.mvp.next-action.label",
      detailKey: "ui.mvp.next-action.verify"
    };
  }
  return {
    labelKey: "ui.mvp.next-action.label",
    detailKey: "ui.mvp.next-action.unavailable"
  };
}

export interface MvpCivilizationPanelRenderState {
  readonly showReadyState: boolean;
  readonly showPendingAuthorization: boolean;
  readonly readyCopyVisible: boolean;
  readonly authorizeButtonDisabled: boolean;
}

export function mvpEraTerminalFocusKey(
  terminal: MvpEraTransitionTerminalModel | null | undefined
): string | null {
  return terminal
    ? `${terminal.mode}:${terminal.committed}:${terminal.activeEraId ?? "none"}`
    : null;
}

export function shouldFocusMvpEraTerminal(
  currentEraId: string,
  terminal: MvpEraTransitionTerminalModel | null | undefined,
  focusedKey: string | null
): boolean {
  const key = mvpEraTerminalFocusKey(terminal);
  return (
    key !== null &&
    key !== focusedKey &&
    terminal?.activeEraId === currentEraId
  );
}

export type MvpBoundaryPlacement =
  | "details"
  | "elevated-alert"
  | "elevated-degraded";

export function projectMvpBoundaryPlacement(
  state: MvpBoundaryState
): MvpBoundaryPlacement {
  return state === "inside"
    ? "details"
    : state === "outside"
      ? "elevated-alert"
      : "elevated-degraded";
}

export function projectMvpCivilizationPanelControls(
  model: MvpCivilizationPanelModel,
  transition: MvpEraTransitionPresentation | null,
  onAuthorizeTransition: (() => void) | undefined
): MvpCivilizationPanelRenderState {
  return {
    showReadyState: model.authoritativeReady,
    showPendingAuthorization:
      !model.authoritativeReady &&
      model.allConditionsComplete &&
      model.firstUnmet === null,
    readyCopyVisible: model.authoritativeReady,
    authorizeButtonDisabled:
      !model.canAuthorizeTransition ||
      transition !== null ||
      onAuthorizeTransition === undefined
  };
}
