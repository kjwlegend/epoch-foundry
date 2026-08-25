import { describe, expect, it } from "vitest";
import type { TechnologyTreeNode } from
  "../src/application/technology/technology-tree-model";
import {
  createCivilizationGuidanceModel
} from "../src/ui/hud/civilization-guidance-model";
import {
  createMvpCivilizationPanelModel,
  isValidTargetEraId,
  type MvpCivilizationPanelInput,
  type MvpEraRequirement
} from "../src/ui/hud/mvp-civilization-panel-model";

describe("civilization guidance model", () => {
  it("routes an authority-ready era through the exact technology-tree gate", () => {
    const presentation = availablePresentation(
      "era.frontier",
      "era.steam",
      true,
      [requirement("technology.completed", "complete")]
    );
    const panel = createMvpCivilizationPanelModel(presentation);
    const guidance = createCivilizationGuidanceModel(
      presentation,
      panel,
      [
        technology("technology.frontier.gather.07-frontier-resource-atlas", "completed"),
        technology("technology.frontier.build.07-settlement-engineering", "completed"),
        technology("technology.frontier.research.07-frontier-process-integration", "completed")
      ]
    );

    expect(guidance.taskKey).toBe("ui.v5.civilization.task.ready");
    expect(guidance.primaryAction).toEqual({
      kind: "technology",
      technologyNodeId: "era-gate.era.frontier",
      labelKey: "ui.v5.civilization.action.open-era-gate"
    });
    expect(guidance.technologyAnchors.map(({ technologyId }) => technologyId))
      .toEqual([
        "technology.frontier.gather.07-frontier-resource-atlas",
        "technology.frontier.build.07-settlement-engineering",
        "technology.frontier.research.07-frontier-process-integration"
      ]);
  });

  it("focuses the first public incomplete anchor without inventing readiness", () => {
    const presentation = availablePresentation(
      "era.steam",
      "era.electric",
      false,
      [requirement("technology.completed", "blocked")]
    );
    const panel = createMvpCivilizationPanelModel(presentation);
    const guidance = createCivilizationGuidanceModel(
      presentation,
      panel,
      [
        technology("technology.steam.gather.07-thermal-resource-coordination", "completed"),
        technology("technology.steam.build.07-town-power-engineering", "researching"),
        technology("technology.steam.research.06-steam-mechanisms", "available")
      ]
    );

    expect(guidance.primaryAction).toMatchObject({
      kind: "technology",
      technologyNodeId: "technology.steam.build.07-town-power-engineering"
    });
    expect(guidance.stateKey).toBe(
      "ui.v5.civilization.anchor.researching"
    );
  });

  it("locates a high-level world condition and exposes no engineering amount", () => {
    const presentation = availablePresentation(
      "era.fireseed",
      "era.frontier",
      false,
      [
        requirement("technology.completed", "complete"),
        requirement("headquarters.level-at-least", "in-progress")
      ]
    );
    const panel = createMvpCivilizationPanelModel(presentation);
    const guidance = createCivilizationGuidanceModel(
      presentation,
      panel,
      [technology("technology.fireseed.basic-construction", "completed")]
    );

    expect(guidance.primaryAction).toEqual({
      kind: "locate",
      position: { x: 0, y: 0 },
      labelKey: "ui.v5.civilization.action.locate-headquarters"
    });
    expect(guidance.qualificationStatuses).toEqual([
      {
        id: "condition.headquarters.level-at-least",
        labelKey: "ui.v5.civilization.qualification.headquarters",
        status: "pending"
      }
    ]);
    expect(JSON.stringify(guidance)).not.toMatch(/current|target|tick|rate/i);
  });

  it("treats Starseed as a final-era objective without fabricating a next era", () => {
    const presentation = availablePresentation(
      "era.starseed",
      null,
      false,
      []
    );
    const guidance = createCivilizationGuidanceModel(
      presentation,
      createMvpCivilizationPanelModel(presentation),
      []
    );

    expect(guidance.finalEra).toBe(true);
    expect(guidance.titleKey).toBe("ui.v5.civilization.title.final-era");
    expect(guidance.primaryAction).toMatchObject({
      kind: "technology",
      technologyNodeId: null
    });
    expect(guidance.technologyAnchors).toEqual([]);
  });

  it("accepts every syntactically valid public era target, not only Frontier", () => {
    expect(isValidTargetEraId("era.steam")).toBe(true);
    expect(isValidTargetEraId("era.starseed")).toBe(true);
    expect(isValidTargetEraId("steam")).toBe(false);
    expect(isValidTargetEraId(null)).toBe(false);
  });
});

function requirement(
  kind: string,
  status: "complete" | "in-progress" | "blocked"
): MvpEraRequirement {
  return {
    id: `condition.${kind}`,
    kind,
    status,
    current: null,
    target: null,
    deficit: null,
    reasonCode: status === "complete" ? null : `${kind}-required`
  };
}

function technology(
  id: string,
  status: TechnologyTreeNode["status"]
): TechnologyTreeNode {
  return {
    id,
    labelKey: null,
    labelZhCN: id,
    labelEn: id,
    status
  } as TechnologyTreeNode;
}

function availablePresentation(
  activeEraId: string,
  targetEraId: string | null,
  authorizationReady: boolean,
  requirements: readonly MvpEraRequirement[]
): Extract<MvpCivilizationPanelInput, { status: "available" }> {
  return {
    status: "available",
    authorizationReady,
    targetEraId,
    queryRevision: 7,
    scenario: {
      scenarioId: "scenario.test",
      scenarioVersion: 1,
      seed: 7,
      playableBounds: { minX: -50, maxX: 49, minY: -50, maxY: 49 },
      boundaryFeedback: null
    },
    civilization: {
      activeEraId,
      targetEraId,
      headquarters: {
        buildingId: "building.hub",
        levelId: "headquarters-level.test",
        projectStatus: "in-progress",
        projectProgressTicks: 99,
        projectCompletionTicks: 1000,
        receiver: receiver(0, 0)
      },
      settlement: {
        id: "settlement.test",
        definitionId: "settlement.test",
        stageId: "settlement-stage.test",
        projectStatus: "idle",
        projectProgressTicks: null,
        projectCompletionTicks: null,
        receiver: receiver(12, 8),
        supply: {
          targetId: "supply.test",
          itemId: "item.test",
          status: "in-progress",
          currentPerMinute: 7,
          requiredPerMinute: 20,
          qualifiedTicks: 4,
          measurementWindowTicks: 400,
          graceTicks: 0,
          graceLimitTicks: 20
        }
      },
      firstBlocker: null,
      ready: authorizationReady
    },
    requirements: { requirements, ready: authorizationReady },
    firstFailure: null,
    transitionOutcome: null
  };
}

function receiver(x: number, y: number) {
  return {
    receiverDefinitionId: "receiver.test",
    anchor: { x, y },
    position: { x, y },
    inputPortId: "input.test",
    inputPortLabel: "input.test",
    inputDirection: "north" as const
  };
}
