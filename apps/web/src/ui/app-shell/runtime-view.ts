import type { RuntimeView } from "../../application/game-runtime";
import { MVP_CIVILIZATION_LOGISTICS_BRIDGE_COMPOSITION } from "@fluxloom/content";
import {
  defaultToolSelection
} from "../../application/controllers/build-catalog";
import { DEFAULT_CORE_KEYBINDINGS } from "../../application/input/core-keybindings";
import { translate } from "../../localization/messages";
import type {
  MvpCivilizationFailure,
  MvpCivilizationPanelInput,
  MvpConstructionAuthorizations,
  MvpEraRequirement,
  MvpItemStack,
  MvpPhysicalReceiver,
  MvpRecoveryAction
} from "../hud/mvp-civilization-panel-model";
import {
  CLOSED_ASSET_MODULE_PROJECTION
} from "../../application/assets/asset-module-model";
import {
  EMPTY_ACHIEVEMENT_COMPLETION_QUEUE
} from "../../application/achievements/achievement-completion-queue";
import {
  UNAVAILABLE_HEADQUARTERS_STOCKPILE_VIEW
} from "../../application/stockpile/headquarters-stockpile-view";

/**
 * Narrow read-only shape of RuntimeView.civilization. It mirrors the public
 * Luna checkpoint without importing runtime/session internals into UI files.
 */
export interface RuntimeCivilizationViewContract {
  readonly status: "available" | "unavailable";
  readonly unavailableReason: string | null;
  readonly scenario: {
    readonly scenarioId: string;
    readonly scenarioVersion: number;
    readonly seed: number;
    readonly playableBounds: {
      readonly minX: number;
      readonly maxX: number;
      readonly minY: number;
      readonly maxY: number;
    };
  } | null;
  readonly snapshot: RuntimeCivilizationSnapshotContract | null;
  readonly requirements: RuntimeCivilizationRequirementsContract | null;
  readonly advancedTransition: RuntimeAdvancedEraTransitionContract | null;
  readonly events: readonly unknown[];
  readonly bridgeDiagnostics: readonly RuntimeBridgeDiagnosticContract[];
  readonly firstFailure: RuntimeCivilizationFailureContract | null;
  readonly lastCommandFailure: string | null;
}

export interface RuntimeAdvancedEraTransitionContract {
  readonly transitionId: `era-transition.${string}`;
  readonly fromEraId: `era.${string}`;
  readonly toEraId: `era.${string}`;
  readonly activeEraId: `era.${string}`;
  readonly ready: boolean;
  readonly requirements: readonly {
    readonly requirement:
      | {
          readonly kind: "technology.completed";
          readonly technologyId: `technology.${string}`;
        }
      | {
          readonly kind: "building.placed";
          readonly buildingId: string;
          readonly minimumCount: number;
        }
      | {
          readonly kind:
            | "headquarters.delivery-total"
            | "headquarters.cumulative-delivered-at-least";
          readonly itemId: string;
          readonly amount: number;
        };
    readonly currentAmount: number;
    readonly satisfied: boolean;
  }[];
}

export interface RuntimeCivilizationSnapshotContract {
  readonly tick: number;
  readonly seed: number;
  readonly activeEraId: string;
  readonly readyEraId: string | null;
  readonly worldBounds: {
    readonly minX: number;
    readonly maxX: number;
    readonly minY: number;
    readonly maxY: number;
  };
  readonly headquarters: RuntimeHeadquartersContract;
  readonly settlement: RuntimeSettlementContract;
  readonly supplyTargets: readonly RuntimeSupplyTargetContract[];
  readonly grantedCapabilityIds: readonly string[];
  readonly activeObjectiveIds: readonly string[];
}

export interface RuntimeHeadquartersContract {
  readonly buildingId: string;
  readonly levelId: string;
  readonly position: { readonly x: number; readonly y: number };
  readonly project: RuntimeProjectContract | null;
}

export interface RuntimeSettlementContract {
  readonly id: string;
  readonly definitionId: string;
  readonly stageId: string;
  readonly position: { readonly x: number; readonly y: number };
  readonly project: RuntimeProjectContract | null;
}

export interface RuntimeProjectContract {
  readonly projectId: string;
  readonly targetId: string;
  readonly status: string;
  readonly progressTicks: number;
  readonly completionTicks: number;
  readonly cost?: readonly RuntimeItemStackContract[];
  readonly contributedItems?: readonly RuntimeItemStackContract[];
}

export interface RuntimeItemStackContract {
  readonly itemId: string;
  readonly amount: number;
}

export interface RuntimeSupplyTargetContract {
  readonly targetId: string;
  readonly itemId: string;
  readonly phase: string;
  readonly status: string;
  readonly currentRatePerMinute: number;
  readonly targetRatePerMinute: number;
  readonly measurementWindowTicks: number;
  readonly qualificationTicks: number;
  readonly qualificationTicksRequired: number;
  readonly graceTicks: number;
  readonly graceTicksAllowed: number;
  readonly interruptionReason: string;
}

export interface RuntimeCivilizationRequirementsContract {
  readonly technologyCompleted: boolean;
  readonly headquartersAwakened: boolean;
  readonly settlementOutpost: boolean;
  readonly supplyQualified: boolean;
  readonly ready: boolean;
}

export interface RuntimeBridgeDiagnosticContract {
  readonly ok: boolean;
  readonly source: {
    readonly position: { readonly x: number; readonly y: number };
    readonly portId: string;
  } | null;
  readonly receiver: {
    readonly receiverDefinitionId: string;
    readonly anchor: { readonly x: number; readonly y: number };
    readonly inputPortId: string;
  } | null;
  readonly targetId: string | null;
  readonly itemId: string;
  readonly reason?: string;
}

export type RuntimeCivilizationRecoveryAction =
  | "complete-requirement"
  | "inspect-logistics"
  | "restore-supply"
  | "retry-authorization";

export interface RuntimeCivilizationFailureContract {
  readonly reasonCode: string;
  readonly recoveryAction: RuntimeCivilizationRecoveryAction;
}

export interface MvpCivilizationCommandOutcomeContract {
  readonly committed: boolean;
  readonly result: {
    readonly ok: boolean;
    readonly reason?: string;
  } | null;
  readonly snapshot: RuntimeCivilizationSnapshotContract | null;
}

export interface MvpCivilizationRuntimeActions {
  readonly authorizeHeadquartersConstruction: () =>
    | MvpCivilizationCommandOutcomeContract
    | null;
  readonly authorizeOutpostConstruction: () =>
    | MvpCivilizationCommandOutcomeContract
    | null;
  readonly authorizeFrontierTransition: () =>
    | MvpCivilizationCommandOutcomeContract
    | null;
}

export interface MvpCivilizationRuntimeSnapshot {
  readonly queryRevision: number;
  readonly panel: MvpCivilizationPanelInput;
}

export function readMvpCivilizationRuntimeSnapshot(
  view: RuntimeView,
  actionsAvailable = false
): MvpCivilizationRuntimeSnapshot | null {
  const civilization = view.civilization;
  return {
    queryRevision: civilization.snapshot?.tick ?? 0,
    panel: projectCivilizationPanelInput(civilization, actionsAvailable)
  };
}

export function readMvpCivilizationRuntimeActions(
  runtime: unknown
): MvpCivilizationRuntimeActions | null {
  if (!runtime || typeof runtime !== "object") return null;
  const candidate = runtime as Partial<MvpCivilizationRuntimeActions>;
  if (
    typeof candidate.authorizeHeadquartersConstruction !==
      "function" ||
    typeof candidate.authorizeOutpostConstruction !== "function" ||
    typeof candidate.authorizeFrontierTransition !== "function"
  ) {
    return null;
  }
  return {
    authorizeHeadquartersConstruction: () =>
      candidate.authorizeHeadquartersConstruction?.() ?? null,
    authorizeOutpostConstruction: () =>
      candidate.authorizeOutpostConstruction?.() ?? null,
    authorizeFrontierTransition: () =>
      candidate.authorizeFrontierTransition?.() ?? null
  };
}

function projectCivilizationPanelInput(
  civilization: RuntimeCivilizationViewContract,
  actionsAvailable: boolean
): MvpCivilizationPanelInput {
  if (
    civilization.status !== "available" ||
    civilization.snapshot === null ||
    civilization.requirements === null ||
    civilization.scenario === null
  ) {
    return {
      status: "unavailable",
      reason:
        civilization.unavailableReason ??
        "mvp-v8-civilization-query-unavailable"
    };
  }

  const snapshot = civilization.snapshot;
  const requirements = civilization.requirements;
  const advancedTransition = civilization.advancedTransition;
  const usesAdvancedTransition =
    snapshot.activeEraId !== "era.fireseed" &&
    advancedTransition?.fromEraId === snapshot.activeEraId;
  const supply = settlementSupply(snapshot);
  const firstFailure = projectFailure(civilization, supply);
  return {
    status: "available",
    scenario: {
      scenarioId: civilization.scenario.scenarioId,
      scenarioVersion: civilization.scenario.scenarioVersion,
      seed: civilization.scenario.seed,
      playableBounds: civilization.scenario.playableBounds,
      boundaryFeedback: null
    },
    civilization: {
      activeEraId: snapshot.activeEraId,
      targetEraId: usesAdvancedTransition
        ? advancedTransition.toEraId
        : snapshot.readyEraId,
      headquarters: projectHeadquarters(
        snapshot.headquarters,
        requirements.headquartersAwakened,
        projectCivilizationReceiver(
          snapshot.headquarters.buildingId,
          snapshot.headquarters.position
        )
      ),
      settlement: projectSettlement(
        snapshot.settlement,
        supply,
        requirements.settlementOutpost,
        projectCivilizationReceiver(
          snapshot.settlement.definitionId,
          snapshot.settlement.position
        )
      ),
      firstBlocker: civilization.firstFailure?.reasonCode ?? null,
      ready: usesAdvancedTransition
        ? advancedTransition.ready
        : requirements.ready
    },
    requirements: {
      requirements: usesAdvancedTransition
        ? projectAdvancedRequirements(advancedTransition)
        : projectRequirements(snapshot, requirements, supply),
      ready: usesAdvancedTransition
        ? advancedTransition.ready
        : requirements.ready
    },
    authorizationReady: usesAdvancedTransition
      ? advancedTransition.ready
      : requirements.ready,
    queryRevision: snapshot.tick,
    grantedCapabilityIds: snapshot.grantedCapabilityIds,
    activeObjectiveIds: snapshot.activeObjectiveIds,
    targetEraId: usesAdvancedTransition
      ? advancedTransition.toEraId
      : snapshot.readyEraId,
    construction: projectConstructionAuthorizations(
      snapshot,
      requirements,
      actionsAvailable
    ),
    firstFailure,
    transitionOutcome: null
  };
}

function projectHeadquarters(
  headquarters: RuntimeHeadquartersContract,
  completed: boolean,
  receiver: MvpPhysicalReceiver | null
) {
  return {
    buildingId: headquarters.buildingId,
    levelId: headquarters.levelId,
    projectStatus: completed
      ? "completed"
      : projectStatus(headquarters.project),
    projectProgressTicks: headquarters.project?.progressTicks ?? null,
    projectCompletionTicks:
      headquarters.project?.completionTicks ?? null,
    projectWaitingMaterials:
      headquarters.project?.status === "waiting-materials",
    receiver,
    remainingItems: remainingProjectItems(headquarters.project)
  };
}

function projectSettlement(
  settlement: RuntimeSettlementContract,
  supply: RuntimeSupplyTargetContract | null,
  completed: boolean,
  receiver: MvpPhysicalReceiver | null
) {
  return {
    id: settlement.id,
    definitionId: settlement.definitionId,
    stageId: settlement.stageId,
    projectStatus: completed
      ? "completed"
      : projectStatus(settlement.project),
    projectProgressTicks: settlement.project?.progressTicks ?? null,
    projectCompletionTicks:
      settlement.project?.completionTicks ?? null,
    supply: {
      targetId: supply?.targetId ?? null,
      itemId: supply?.itemId ?? null,
      status: supply?.status ?? "unavailable",
      currentPerMinute: supply?.currentRatePerMinute ?? null,
      requiredPerMinute: supply?.targetRatePerMinute ?? null,
      qualifiedTicks: supply?.qualificationTicks ?? null,
      qualificationTargetTicks:
        supply?.qualificationTicksRequired ?? null,
      measurementWindowTicks:
        supply?.measurementWindowTicks ?? null,
      graceTicks: supply?.graceTicks ?? null,
      graceLimitTicks: supply?.graceTicksAllowed ?? null
    },
    receiver
  };
}

function remainingProjectItems(
  project: RuntimeProjectContract | null
): readonly MvpItemStack[] {
  if (!project?.cost || project.cost.length === 0) return [];
  const contributed = new Map<string, number>();
  for (const stack of project.contributedItems ?? []) {
    if (!Number.isFinite(stack.amount) || stack.amount <= 0) continue;
    contributed.set(
      stack.itemId,
      (contributed.get(stack.itemId) ?? 0) + stack.amount
    );
  }
  return project.cost.flatMap((stack) => {
    if (!Number.isFinite(stack.amount) || stack.amount <= 0) return [];
    const remaining = Math.max(
      0,
      stack.amount - (contributed.get(stack.itemId) ?? 0)
    );
    return remaining > 0
      ? [{ itemId: stack.itemId, amount: remaining }]
      : [];
  });
}

function projectRequirements(
  snapshot: RuntimeCivilizationSnapshotContract,
  requirements: RuntimeCivilizationRequirementsContract,
  supply: RuntimeSupplyTargetContract | null
): readonly MvpEraRequirement[] {
  const headquartersProject = snapshot.headquarters.project;
  const settlementProject = snapshot.settlement.project;
  return [
    {
      id: "condition.technology.completed",
      kind: "technology.completed",
      status: requirements.technologyCompleted ? "complete" : "blocked",
      current: null,
      target: null,
      deficit: null,
      reasonCode: requirements.technologyCompleted
        ? null
        : "technology-required"
    },
    {
      id: "condition.headquarters.level",
      kind: "headquarters.level-at-least",
      status: requirements.headquartersAwakened
        ? "complete"
        : headquartersProject
          ? "in-progress"
          : "blocked",
      current: headquartersProject?.progressTicks ?? null,
      target: headquartersProject?.completionTicks ?? null,
      deficit: null,
      reasonCode: requirements.headquartersAwakened
        ? null
        : "headquarters-project"
    },
    {
      id: "condition.settlement.outpost",
      kind: "settlement.stage-at-least",
      status: requirements.settlementOutpost
        ? "complete"
        : settlementProject
          ? "in-progress"
          : "blocked",
      current: settlementProject?.progressTicks ?? null,
      target: settlementProject?.completionTicks ?? null,
      deficit: null,
      reasonCode: requirements.settlementOutpost
        ? null
        : "outpost-project"
    },
    {
      id: "condition.supply.sustained",
      kind: "supply.sustained",
      status: requirements.supplyQualified
        ? "complete"
        : supply
          ? "in-progress"
          : "unavailable",
      current: supply?.qualificationTicks ?? null,
      target: supply?.qualificationTicksRequired ?? null,
      deficit: null,
      reasonCode: requirements.supplyQualified
        ? null
        : supply?.interruptionReason ?? "supply-unavailable"
    }
  ];
}

function projectAdvancedRequirements(
  transition: RuntimeAdvancedEraTransitionContract
): readonly MvpEraRequirement[] {
  return transition.requirements.map(({ requirement, satisfied }, index) => ({
    id: `condition.${transition.transitionId}.${index}`,
    kind: requirement.kind,
    status: satisfied ? "complete" : "blocked",
    current: null,
    target: null,
    deficit: null,
    reasonCode: satisfied ? null : advancedRequirementReason(requirement.kind)
  }));
}

function advancedRequirementReason(
  kind: RuntimeAdvancedEraTransitionContract["requirements"][number]["requirement"]["kind"]
): string {
  if (kind === "technology.completed") return "technology-required";
  if (kind === "building.placed") return "era-project-required";
  return "supply-required";
}

function projectConstructionAuthorizations(
  snapshot: RuntimeCivilizationSnapshotContract,
  requirements: RuntimeCivilizationRequirementsContract,
  actionsAvailable: boolean
): MvpConstructionAuthorizations {
  return {
    headquarters: constructionAuthorization(
      snapshot.headquarters.project,
      requirements.headquartersAwakened,
      actionsAvailable && requirements.technologyCompleted,
      "technology-required"
    ),
    outpost: constructionAuthorization(
      snapshot.settlement.project,
      requirements.settlementOutpost,
      actionsAvailable && requirements.headquartersAwakened,
      "technology-required"
    )
  };
}

function constructionAuthorization(
  project: RuntimeProjectContract | null,
  completed: boolean,
  actionsAvailable: boolean,
  unavailableReason: string
) {
  const isAvailable = actionsAvailable && !completed && project === null;
  const blockedBeforeAuthorization =
    !completed && project === null && !isAvailable;
  return {
    canAuthorize: isAvailable,
    status: completed
      ? "completed"
      : project
        ? projectStatus(project) === "completed"
          ? "completed"
          : "in-progress"
        : isAvailable
          ? "available"
          : "unavailable",
    projectId: project?.projectId ?? null,
    reasonCode: blockedBeforeAuthorization ? unavailableReason : null,
    recoveryAction: blockedBeforeAuthorization
      ? "complete-requirement"
      : null
  } as const;
}

function projectFailure(
  civilization: RuntimeCivilizationViewContract,
  supply: RuntimeSupplyTargetContract | null
): MvpCivilizationFailure | null {
  const failure = civilization.firstFailure;
  const diagnostic = civilization.bridgeDiagnostics.find(
    ({ ok }) => !ok
  );
  if (!failure && !diagnostic) return null;
  const reasonCode =
    failure?.reasonCode ?? diagnostic?.reason ?? "delivery-rejected";
  const recoveryAction =
    failure?.recoveryAction ?? "inspect-logistics";
  return {
    source: diagnostic?.source
      ? {
          position: diagnostic.source.position,
          portId: diagnostic.source.portId,
      portLabel: playerFacingPortLabel(diagnostic.source.portId, "source")
        }
      : null,
    receiver: diagnostic?.receiver
      ? projectDiagnosticReceiver(diagnostic.receiver)
      : null,
    phase:
      supply?.phase === "construction"
        ? "construction"
        : supply?.phase === "sustained"
          ? "sustained"
          : "unavailable",
    reason: reasonCode,
    reasonCode,
    recoveryAction: recoveryAction as MvpRecoveryAction
  };
}

function projectCivilizationReceiver(
  receiverDefinitionId: string,
  anchor: { readonly x: number; readonly y: number }
): MvpPhysicalReceiver | null {
  const match = MVP_CIVILIZATION_LOGISTICS_BRIDGE_COMPOSITION.receivers.find(
    ({ endpoint }) =>
      endpoint.receiverDefinitionId === receiverDefinitionId &&
      samePosition(endpoint.anchor, anchor)
  );
  if (!match) return null;
  return projectPhysicalReceiver(match.endpoint, match.position);
}

function projectDiagnosticReceiver(
  receiver: RuntimeBridgeDiagnosticContract["receiver"]
): MvpPhysicalReceiver | null {
  if (!receiver) return null;
  const match = MVP_CIVILIZATION_LOGISTICS_BRIDGE_COMPOSITION.receivers.find(
    ({ endpoint }) =>
      endpoint.receiverDefinitionId === receiver.receiverDefinitionId &&
      endpoint.inputPortId === receiver.inputPortId &&
      samePosition(endpoint.anchor, receiver.anchor)
  );
  return match ? projectPhysicalReceiver(match.endpoint, match.position) : null;
}

function projectPhysicalReceiver(
  endpoint: {
    readonly receiverDefinitionId: string;
    readonly anchor: { readonly x: number; readonly y: number };
    readonly inputPortId: string;
  },
  position: { readonly x: number; readonly y: number }
): MvpPhysicalReceiver {
  return {
    receiverDefinitionId: endpoint.receiverDefinitionId,
    anchor: { ...endpoint.anchor },
    position: { ...position },
    inputPortId: endpoint.inputPortId,
    inputPortLabel: playerFacingPortLabel(
      endpoint.inputPortId,
      "receiver"
    ),
    inputDirection: receiverDirection(position, endpoint.anchor)
  };
}

function receiverDirection(
  position: { readonly x: number; readonly y: number },
  anchor: { readonly x: number; readonly y: number }
): MvpPhysicalReceiver["inputDirection"] {
  const dx = anchor.x - position.x;
  const dy = anchor.y - position.y;
  if (dx > 0 && dy === 0) return "east";
  if (dx < 0 && dy === 0) return "west";
  if (dy > 0 && dx === 0) return "south";
  if (dy < 0 && dx === 0) return "north";
  return "unknown";
}

function samePosition(
  first: { readonly x: number; readonly y: number },
  second: { readonly x: number; readonly y: number }
): boolean {
  return first.x === second.x && first.y === second.y;
}

function playerFacingPortLabel(
  portId: string,
  role: "source" | "receiver"
): string {
  if (portId === "input.all") return "delivery intake";
  if (portId === "input.primary") return "outpost intake";
  if (portId === "output.front") return "front output";
  if (portId.startsWith("input.")) return "input port";
  if (portId.startsWith("output.")) return "output port";
  return role === "source" ? "source output" : "receiver input";
}

function settlementSupply(
  snapshot: RuntimeCivilizationSnapshotContract
): RuntimeSupplyTargetContract | null {
  const projectTargetId = snapshot.settlement.project?.targetId;
  return (
    snapshot.supplyTargets.find(
      (target) => target.targetId === projectTargetId
    ) ??
    snapshot.supplyTargets.find(
      (target) => target.phase === "sustained"
    ) ??
    null
  );
}

function projectStatus(
  project: RuntimeProjectContract | null
): "in-progress" | "completed" | "unavailable" {
  if (!project) return "unavailable";
  return project.status === "completed"
    ? "completed"
    : "in-progress";
}

const EMPTY_SNAPSHOT: RuntimeView["snapshot"] = {
  seed: 0,
  tick: 0,
  delivered: 0,
  deliveredByItem: {},
  deliveryRatePerMinute: 0,
  deliveryRatePerMinuteByItem: {},
  progression: {
    currentObjectiveId: "objective.research.wood",
    completedObjectiveIds: [],
    unlockedContentIds: [],
    tutorialStepId: "",
    currentObjective: {
      id: "objective.research.wood",
      kind: "delivery.total",
      itemId: "item.wood",
      progress: 0,
      goal: 6,
      finished: false
    }
  },
  buildingCounts: {}
};

export const INITIAL_RUNTIME_VIEW: RuntimeView = {
  snapshot: EMPTY_SNAPSHOT,
  selectedBuilding: null,
  selectedResourceNode: null,
  selectedTool: defaultToolSelection(),
  selectedDirection: 1,
  placementPreview: null,
  paused: false,
  speed: 1,
  message: translate("notice.loading"),
  selectedPosition: null,
  keyboardCursorPosition: null,
  worldCellSize: null,
  localFlowDiagnostic: null,
  splitterFlowDiagnostic: null,
  inspectionFocusPosition: null,
  tutorialHintLevel: 0,
  audioMuted: false,
  audioVolume: 0.45,
  sfxMuted: false,
  sfxVolume: 1,
  musicMuted: false,
  musicVolume: 0.45,
  musicAvailable: false,
  renderProfile: "window",
  coreKeybindings: DEFAULT_CORE_KEYBINDINGS,
  locale: "zh-CN",
  saveManagement: {
    available: false,
    operationPending: false,
    backend: null,
    activeSlotId: "",
    slots: [],
    protectedRecovery: null,
    activeFacts: null
  },
  civilization: {
    status: "unavailable",
    unavailableReason: "runtime-not-ready",
    scenario: null,
    snapshot: null,
    requirements: null,
    advancedTransition: null,
    events: [],
    bridgeDiagnostics: [],
    firstFailure: null,
    lastCommandFailure: null
  },
  technologyResearch: null,
  achievements: null,
  achievementCompletions: EMPTY_ACHIEVEMENT_COMPLETION_QUEUE,
  headquartersStockpile: UNAVAILABLE_HEADQUARTERS_STOCKPILE_VIEW,
  minimap: {
    status: "unavailable",
    activeEraId: null
  },
  assetModule: CLOSED_ASSET_MODULE_PROJECTION,
  solarCalendar: {
    status: "unavailable",
    reason: "calendar-definition-unavailable"
  },
  lighting: {
    status: "unavailable",
    reason: "calendar-unavailable",
    simulationTick: null,
    ambientClarityPermille: 1_000,
    tintProfileId: "solar-tint.daylight-neutral",
    emitters: []
  }
};
