import {
  CURRENT_ADVANCED_ERA_TRANSITIONS,
  MVP_CIVILIZATION_DEFINITION
} from "@fluxloom/content";
import type { MessageKey } from "../../localization/messages";
import type { TechnologyTreeNode } from
  "../../application/technology/technology-tree-model";
import type {
  MvpCivilizationPanelInput,
  MvpCivilizationPanelModel,
  MvpRequirementModel
} from "./mvp-civilization-panel-model";

export type CivilizationAnchorStatus =
  | "unrevealed"
  | "locked"
  | "available"
  | "researching"
  | "completed"
  | "blocked";

export interface CivilizationTechnologyAnchor {
  readonly technologyId: string;
  readonly labelKey: string | null;
  readonly labelZhCN: string;
  readonly labelEn: string | null;
  readonly status: CivilizationAnchorStatus;
}

export interface CivilizationQualificationStatus {
  readonly id: string;
  readonly labelKey: MessageKey;
  readonly status: "complete" | "pending" | "blocked" | "unavailable";
}

export type CivilizationGuidanceAction =
  | {
      readonly kind: "technology";
      readonly technologyNodeId: string | null;
      readonly labelKey: MessageKey;
    }
  | {
      readonly kind: "locate";
      readonly position: { readonly x: number; readonly y: number };
      readonly labelKey: MessageKey;
    }
  | {
      readonly kind: "assets";
      readonly labelKey: MessageKey;
    }
  | {
      readonly kind: "unavailable";
      readonly labelKey: MessageKey;
    };

export interface CivilizationGuidanceModel {
  readonly available: boolean;
  readonly finalEra: boolean;
  readonly titleKey: MessageKey;
  readonly taskKey: MessageKey;
  readonly stateKey: MessageKey;
  readonly technologyAnchors: readonly CivilizationTechnologyAnchor[];
  readonly qualificationStatuses: readonly CivilizationQualificationStatus[];
  readonly primaryAction: CivilizationGuidanceAction;
}

export function createCivilizationGuidanceModel(
  presentation: MvpCivilizationPanelInput,
  panel: MvpCivilizationPanelModel,
  technologyNodes: readonly TechnologyTreeNode[]
): CivilizationGuidanceModel {
  if (presentation.status === "unavailable") {
    return unavailableGuidance();
  }

  const finalEra = panel.currentEraId === "era.starseed" &&
    panel.targetEraId === null;
  const anchorIds = transitionTechnologyIds(panel.currentEraId);
  const nodesById = new Map(technologyNodes.map((node) => [node.id, node]));
  const technologyAnchors = anchorIds.flatMap((technologyId) => {
    const node = nodesById.get(technologyId);
    return node ? [technologyAnchor(node)] : [];
  }).slice(0, 5);
  const firstIncompleteTechnology = technologyAnchors.find(
    ({ status }) => status !== "completed"
  ) ?? null;
  const qualificationStatuses = panel.requirements
    .filter(({ kind }) => kind !== "technology.completed")
    .map(qualificationStatus);

  if (panel.authoritativeReady && panel.targetEraId !== null) {
    return {
      available: true,
      finalEra: false,
      titleKey: "ui.v5.civilization.title.next-era",
      taskKey: "ui.v5.civilization.task.ready",
      stateKey: "ui.v5.civilization.state.ready",
      technologyAnchors,
      qualificationStatuses,
      primaryAction: {
        kind: "technology",
        technologyNodeId: transitionGateId(panel.currentEraId),
        labelKey: "ui.v5.civilization.action.open-era-gate"
      }
    };
  }

  if (firstIncompleteTechnology) {
    return {
      available: true,
      finalEra,
      titleKey: finalEra
        ? "ui.v5.civilization.title.final-era"
        : "ui.v5.civilization.title.next-era",
      taskKey: "ui.v5.civilization.task.technology",
      stateKey: anchorStateKey(firstIncompleteTechnology.status),
      technologyAnchors,
      qualificationStatuses,
      primaryAction: {
        kind: "technology",
        technologyNodeId: firstIncompleteTechnology.technologyId,
        labelKey: "ui.v5.civilization.action.open-technology"
      }
    };
  }

  if (finalEra) {
    return {
      available: true,
      finalEra: true,
      titleKey: "ui.v5.civilization.title.final-era",
      taskKey: "ui.v5.civilization.task.final-era",
      stateKey: "ui.v5.civilization.state.ongoing",
      technologyAnchors,
      qualificationStatuses,
      primaryAction: {
        kind: "technology",
        technologyNodeId: null,
        labelKey: "ui.v5.civilization.action.open-technology-tree"
      }
    };
  }

  const firstUnmet = panel.firstUnmet;
  return {
    available: true,
    finalEra: false,
    titleKey: "ui.v5.civilization.title.next-era",
    taskKey: taskKey(firstUnmet),
    stateKey: requirementStateKey(firstUnmet),
    technologyAnchors,
    qualificationStatuses,
    primaryAction: requirementAction(presentation, firstUnmet)
  };
}

function transitionTechnologyIds(activeEraId: string): readonly string[] {
  if (activeEraId === MVP_CIVILIZATION_DEFINITION.transition.fromEraId) {
    return [MVP_CIVILIZATION_DEFINITION.transition.requiredTechnologyId];
  }
  const transition = CURRENT_ADVANCED_ERA_TRANSITIONS.find(
    ({ fromEraId }) => fromEraId === activeEraId
  );
  return transition?.automaticFacts.flatMap((fact) =>
    fact.kind === "technology.completed" ? [fact.technologyId] : []
  ) ?? [];
}

function transitionGateId(activeEraId: string): string {
  return activeEraId === MVP_CIVILIZATION_DEFINITION.transition.fromEraId
    ? "era-gate.fireseed-frontier"
    : `era-gate.${activeEraId}`;
}

function technologyAnchor(node: TechnologyTreeNode): CivilizationTechnologyAnchor {
  return {
    technologyId: node.id,
    labelKey: node.labelKey,
    labelZhCN: node.labelZhCN,
    labelEn: node.labelEn,
    status: node.status === "completed"
      ? "completed"
      : node.status === "researching"
        ? "researching"
        : node.status === "available"
          ? "available"
          : node.status === "blocked"
            ? "locked"
            : node.status === "roadmap"
              ? "unrevealed"
              : "blocked"
  };
}

function qualificationStatus(
  requirement: MvpRequirementModel
): CivilizationQualificationStatus {
  return {
    id: requirement.id,
    labelKey: qualificationLabelKey(requirement.kind),
    status: requirement.state
  };
}

function qualificationLabelKey(kind: string): MessageKey {
  if (kind === "headquarters.level-at-least") {
    return "ui.v5.civilization.qualification.headquarters";
  }
  if (kind === "settlement.stage-at-least") {
    return "ui.v5.civilization.qualification.outpost";
  }
  if (kind === "building.placed") {
    return "ui.v5.civilization.qualification.era-project";
  }
  if (kind === "supply.sustained" || kind.startsWith("headquarters.")) {
    return "ui.v5.civilization.qualification.supply";
  }
  return "ui.v5.civilization.qualification.unknown";
}

function taskKey(requirement: MvpRequirementModel | null): MessageKey {
  if (!requirement) return "ui.v5.civilization.task.verify";
  if (requirement.kind === "headquarters.level-at-least") {
    return "ui.v5.civilization.task.headquarters";
  }
  if (requirement.kind === "settlement.stage-at-least") {
    return "ui.v5.civilization.task.outpost";
  }
  if (requirement.kind === "building.placed") {
    return "ui.v5.civilization.task.era-project";
  }
  if (requirement.kind === "supply.sustained" ||
    requirement.kind.startsWith("headquarters.")) {
    return "ui.v5.civilization.task.supply";
  }
  return "ui.v5.civilization.task.verify";
}

function requirementStateKey(
  requirement: MvpRequirementModel | null
): MessageKey {
  if (!requirement) return "ui.v5.civilization.state.verifying";
  return requirement.state === "complete"
    ? "ui.v5.civilization.state.completed"
    : requirement.state === "pending"
      ? "ui.v5.civilization.state.in-progress"
      : requirement.state === "blocked"
        ? "ui.v5.civilization.state.blocked"
        : "ui.v5.civilization.state.unavailable";
}

function anchorStateKey(status: CivilizationAnchorStatus): MessageKey {
  return `ui.v5.civilization.anchor.${status}` as MessageKey;
}

function requirementAction(
  presentation: Extract<MvpCivilizationPanelInput, { status: "available" }>,
  requirement: MvpRequirementModel | null
): CivilizationGuidanceAction {
  if (requirement?.kind === "headquarters.level-at-least") {
    const position = presentation.civilization.headquarters.receiver?.anchor;
    return position
      ? {
          kind: "locate",
          position,
          labelKey: "ui.v5.civilization.action.locate-headquarters"
        }
      : unavailableAction();
  }
  if (requirement?.kind === "settlement.stage-at-least" ||
    requirement?.kind === "building.placed") {
    const position = presentation.civilization.settlement.receiver?.anchor;
    return position
      ? {
          kind: "locate",
          position,
          labelKey: requirement.kind === "building.placed"
            ? "ui.v5.civilization.action.locate-era-project"
            : "ui.v5.civilization.action.locate-outpost"
        }
      : unavailableAction();
  }
  if (requirement?.kind === "supply.sustained" ||
    requirement?.kind.startsWith("headquarters.")) {
    return {
      kind: "assets",
      labelKey: "ui.v5.civilization.action.open-production"
    };
  }
  return {
    kind: "technology",
    technologyNodeId: null,
    labelKey: "ui.v5.civilization.action.open-technology-tree"
  };
}

function unavailableAction(): CivilizationGuidanceAction {
  return {
    kind: "unavailable",
    labelKey: "ui.v5.civilization.action.unavailable"
  };
}

function unavailableGuidance(): CivilizationGuidanceModel {
  return {
    available: false,
    finalEra: false,
    titleKey: "ui.v5.civilization.title.next-era",
    taskKey: "ui.v5.civilization.task.unavailable",
    stateKey: "ui.v5.civilization.state.unavailable",
    technologyAnchors: [],
    qualificationStatuses: [],
    primaryAction: unavailableAction()
  };
}
