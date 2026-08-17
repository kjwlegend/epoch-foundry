import type { CivilizationDefinitionPort } from "../domain/civilization-definition";
import type {
  CivilizationCommandFailureReason,
  CivilizationConstructionState,
  CivilizationEvent,
  CivilizationState,
  SupplyTargetState
} from "../domain/civilization-model";
import type { MutableCivilizationState } from "./civilization-state";

export interface ConstructionMutationFailure {
  readonly ok: false;
  readonly reason: CivilizationCommandFailureReason;
}

export interface ConstructionMutationSuccess {
  readonly ok: true;
}

export type ConstructionMutation =
  | ConstructionMutationFailure
  | ConstructionMutationSuccess;

export function authorizeConstruction(
  state: MutableCivilizationState,
  definition: CivilizationDefinitionPort,
  projectId: CivilizationConstructionState["projectId"],
  targetId: CivilizationConstructionState["targetId"]
): ConstructionMutation {
  const isHeadquartersProject = definition.headquarters.project.projectId === projectId;
  const isSettlementProject = definition.settlement.project.projectId === projectId;
  if (!isHeadquartersProject && !isSettlementProject) {
    return { ok: false, reason: "unknown-project" };
  }
  const projectDefinition = isHeadquartersProject
    ? definition.headquarters.project
    : definition.settlement.project;
  if (projectDefinition.targetId !== targetId) {
    return { ok: false, reason: "wrong-project-target" };
  }
  const project = isHeadquartersProject
    ? state.headquarters.project
    : state.settlement.project;
  if (project) return { ok: false, reason: "project-already-active" };
  if (isHeadquartersProject) {
    if (!state.completedTechnologyIds.includes(definition.headquarters.requiredTechnologyId)) {
      return { ok: false, reason: "technology-required" };
    }
    if (state.headquarters.levelId !== definition.headquarters.initialLevelId) {
      return { ok: false, reason: "project-already-active" };
    }
    state.headquarters = {
      ...state.headquarters,
      project: createProject(projectDefinition)
    };
  } else {
    if (!state.settlement.established) {
      return { ok: false, reason: "site-not-established" };
    }
    if (state.headquarters.levelId !== definition.headquarters.awakenedLevelId) {
      return { ok: false, reason: "technology-required" };
    }
    if (state.settlement.stageId !== definition.settlement.dormantStageId) {
      return { ok: false, reason: "project-already-active" };
    }
    state.settlement = {
      ...state.settlement,
      project: createProject(projectDefinition)
    };
  }
  updateTargetPhase(state, targetId, "construction");
  return { ok: true };
}

export function findProjectByTarget(
  state: CivilizationState,
  targetId: string
): { readonly slot: "headquarters" | "settlement"; readonly project: CivilizationConstructionState } | null {
  if (state.headquarters.project?.targetId === targetId && state.headquarters.project.status !== "completed") {
    return { slot: "headquarters", project: state.headquarters.project };
  }
  if (state.settlement.project?.targetId === targetId && state.settlement.project.status !== "completed") {
    return { slot: "settlement", project: state.settlement.project };
  }
  return null;
}

export function contributeToProject(
  state: MutableCivilizationState,
  targetId: string,
  itemId: string,
  amount: number
): ConstructionMutation {
  const match = findProjectByTarget(state, targetId);
  if (!match) return { ok: false, reason: "target-not-available" };
  const itemCost = match.project.cost.find((stack) => stack.itemId === itemId);
  const contribution = match.project.contributedItems.find((stack) => stack.itemId === itemId);
  if (!itemCost || !contribution) return { ok: false, reason: "unsupported-delivery-item" };
  if (amount > itemCost.amount - contribution.amount) {
    return { ok: false, reason: "invalid-delivery-amount" };
  }
  const nextProject: CivilizationConstructionState = {
    ...match.project,
    contributedItems: match.project.contributedItems.map((stack) =>
      stack.itemId === itemId
        ? { ...stack, amount: stack.amount + amount }
        : { ...stack }
    ),
    status: isFunded(match.project, itemId, amount) ? "constructing" : match.project.status
  };
  if (match.slot === "headquarters") {
    state.headquarters = { ...state.headquarters, project: nextProject };
  } else {
    state.settlement = { ...state.settlement, project: nextProject };
  }
  return { ok: true };
}

export function advanceConstruction(
  state: MutableCivilizationState,
  definition: CivilizationDefinitionPort,
  events: CivilizationEvent[]
): void {
  const headquartersProject = state.headquarters.project;
  if (headquartersProject) {
    const next = advanceProject(headquartersProject, events);
    state.headquarters = { ...state.headquarters, project: next };
    if (next.status === "completed" && state.headquarters.levelId === definition.headquarters.initialLevelId) {
      state.headquarters = {
        ...state.headquarters,
        levelId: definition.headquarters.awakenedLevelId
      };
      events.push({
        type: "headquarters.level-completed",
        headquartersId: definition.headquarters.id,
        levelId: definition.headquarters.awakenedLevelId
      });
    }
  }
  const settlementProject = state.settlement.project;
  if (settlementProject) {
    const next = advanceProject(settlementProject, events);
    state.settlement = { ...state.settlement, project: next };
    if (next.status === "completed" && state.settlement.stageId === definition.settlement.dormantStageId) {
      state.settlement = {
        ...state.settlement,
        stageId: definition.settlement.outpostStageId
      };
      updateTargetPhase(state, definition.settlement.sustainedSupply.targetId, "sustained", true);
      events.push({
        type: "settlement.stage-completed",
        settlementId: definition.settlement.id,
        stageId: definition.settlement.outpostStageId
      });
    }
  }
}

function createProject(
  definition: CivilizationDefinitionPort["headquarters"]["project"]
): CivilizationConstructionState {
  return {
    projectId: definition.projectId,
    targetId: definition.targetId,
    status: "waiting-materials",
    cost: definition.cost.map((stack) => ({ ...stack })),
    contributedItems: definition.cost.map((stack) => ({ itemId: stack.itemId, amount: 0 })),
    progressTicks: 0,
    completionTicks: definition.completionTicks
  };
}

function advanceProject(
  project: CivilizationConstructionState,
  events: CivilizationEvent[]
): CivilizationConstructionState {
  if (project.status === "completed") return project;
  if (!isFunded(project)) {
    if (project.status === "constructing") {
      events.push({
        type: "construction.paused",
        projectId: project.projectId,
        targetId: project.targetId,
        reason: "waiting-materials"
      });
    }
    return { ...project, status: "waiting-materials" };
  }
  const firstStart = project.status === "waiting-materials" || project.status === "authorized";
  if (firstStart) {
    events.push({
      type: "construction.started",
      projectId: project.projectId,
      targetId: project.targetId
    });
  } else if (project.status === "paused") {
    events.push({
      type: "construction.resumed",
      projectId: project.projectId,
      targetId: project.targetId
    });
  }
  const progressTicks = project.progressTicks + 1;
  if (progressTicks < project.completionTicks) {
    return { ...project, status: "constructing", progressTicks };
  }
  events.push({
    type: "construction.stage-completed",
    projectId: project.projectId,
    targetId: project.targetId
  });
  return { ...project, status: "completed", progressTicks: project.completionTicks };
}

function isFunded(
  project: CivilizationConstructionState,
  itemId?: string,
  amount = 0
): boolean {
  return project.cost.every((cost) => {
    const contribution = project.contributedItems.find((stack) => stack.itemId === cost.itemId);
    const nextAmount = contribution && contribution.itemId === itemId
      ? contribution.amount + amount
      : contribution?.amount ?? 0;
    return nextAmount >= cost.amount;
  });
}

function updateTargetPhase(
  state: MutableCivilizationState,
  targetId: string,
  phase: SupplyTargetState["phase"],
  clearHistory = false
): void {
  state.supplyTargets = state.supplyTargets.map((target) =>
    target.targetId !== targetId
      ? target
      : {
          ...target,
          phase,
          status: phase === "sustained" ? "idle" : target.status,
          qualifiedTicks: phase === "sustained" ? 0 : target.qualifiedTicks,
          graceTicks: phase === "sustained" ? 0 : target.graceTicks,
          interruptionReason: "none",
          deliveries: clearHistory ? [] : target.deliveries
        }
  );
}
