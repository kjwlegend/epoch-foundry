import { describe, expect, it } from "vitest";
import { translate } from "../src/localization/messages";
import {
  mvpEraTerminalFocusKey,
  projectMvpBoundaryPlacement,
  projectMvpCivilizationPanelControls,
  shouldFocusMvpEraTerminal
} from "../src/ui/hud/mvp-civilization-panel-model";
import {
  buildingLabelKey,
  createMvpCivilizationPanelModel,
  createMvpRequirementModel,
  eraLabelKey,
  firstUnmetRequirement,
  itemLabelKey,
  isOutsideBoundary,
  projectStatusKey,
  supplyStatusKey,
  type MvpCivilizationPanelInput,
  type MvpEraRequirement,
  type MvpRequirementKind,
  type MvpRequirementStatus
} from "../src/ui/hud/mvp-civilization-panel-model";

describe("MVP civilization player presentation model", () => {
  it("shows a distinct ready state when every condition is complete", () => {
    const presentation = createPresentation({
      authorizationReady: true,
      requirements: [requirement("technology.completed", "complete")]
    });
    const model = createMvpCivilizationPanelModel(presentation);

    expect(model).toMatchObject({
      headerState: "transition-ready",
      authoritativeReady: true,
      allConditionsComplete: true,
      firstUnmet: null,
      canAuthorizeTransition: true,
      nextAction: { detailKey: "ui.mvp.next-action.confirm" }
    });
  });

  it("keeps an all-complete presentation unready when authority says so", () => {
    const model = createMvpCivilizationPanelModel(
      createPresentation({
        authorizationReady: false,
        requirements: [requirement("technology.completed", "complete")]
      })
    );

    expect(model.allConditionsComplete).toBe(true);
    expect(model.authoritativeReady).toBe(false);
    expect(model.firstUnmet).toBeNull();
    expect(model.canAuthorizeTransition).toBe(false);
    expect(model.nextAction.detailKey).toBe("ui.mvp.next-action.verify");
  });

  it("projects component controls with no ready DOM state until authority is ready", () => {
    const allCompleteButUnready = createMvpCivilizationPanelModel(
      createPresentation({
        authorizationReady: false,
        requirementsReady: true,
        civilizationReady: true,
        requirements: [requirement("technology.completed", "complete")]
      })
    );
    const negative = projectMvpCivilizationPanelControls(
      allCompleteButUnready,
      null,
      () => undefined
    );

    expect(negative).toEqual({
      showReadyState: false,
      showPendingAuthorization: true,
      readyCopyVisible: false,
      authorizeButtonDisabled: true
    });

    const missingTarget = createMvpCivilizationPanelModel(
      createPresentation({
        authorizationReady: true,
        targetEraId: null,
        requirements: [requirement("technology.completed", "complete")]
      })
    );
    expect(
      projectMvpCivilizationPanelControls(missingTarget, null, () => undefined)
    ).toMatchObject({
      showReadyState: false,
      showPendingAuthorization: true,
      readyCopyVisible: false,
      authorizeButtonDisabled: true
    });

    const positive = createMvpCivilizationPanelModel(
      createPresentation({
        authorizationReady: true,
        targetEraId: "era.frontier",
        requirements: [requirement("technology.completed", "complete")]
      })
    );
    expect(
      projectMvpCivilizationPanelControls(positive, null, () => undefined)
    ).toEqual({
      showReadyState: true,
      showPendingAuthorization: false,
      readyCopyVisible: true,
      authorizeButtonDisabled: false
    });
  });

  it("disables the component control when the authorize callback is missing", () => {
    const model = createMvpCivilizationPanelModel(
      createPresentation({
        authorizationReady: true,
        requirements: [requirement("technology.completed", "complete")]
      })
    );

    expect(
      projectMvpCivilizationPanelControls(model, null, undefined)
    ).toMatchObject({
      showReadyState: true,
      authorizeButtonDisabled: true
    });
  });

  it("fails closed for an empty condition list instead of showing pending success copy", () => {
    const model = createMvpCivilizationPanelModel(
      createPresentation({
        authorizationReady: true,
        requirements: []
      })
    );
    const controls = projectMvpCivilizationPanelControls(
      model,
      null,
      () => undefined
    );

    expect(model.allConditionsComplete).toBe(false);
    expect(model.firstUnmet).toBeNull();
    expect(controls).toEqual({
      showReadyState: false,
      showPendingAuthorization: false,
      readyCopyVisible: false,
      authorizeButtonDisabled: true
    });
    expect(model.nextAction.detailKey).toBe(
      "ui.mvp.next-action.unavailable"
    );
  });

  it("keeps only the first unmet condition in the default projection", () => {
    const requirements = [
      requirement("technology.completed", "complete"),
      requirement("supply.sustained", "in-progress", 1, 18),
      requirement("headquarters.level-at-least", "blocked")
    ];
    const model = createMvpCivilizationPanelModel(
      createPresentation({ requirements, boundaryStatus: "outside" })
    );

    expect(model.firstUnmet?.id).toBe("condition.supply.sustained");
    expect(model.firstUnmet?.progressPercent).toBeCloseTo(100 / 18);
    expect(model.requirements).toHaveLength(3);
    expect(model.boundary.state).toBe("outside");
    expect(model.nextAction.detailKey).toBe("ui.mvp.next-action.supply");
    expect(isOutsideBoundary(createPresentation({ boundaryStatus: "outside" }))).toBe(
      true
    );
    expect(isOutsideBoundary(createPresentation({ boundaryStatus: "inside" }))).toBe(
      false
    );
    expect(projectMvpBoundaryPlacement("inside")).toBe("details");
    expect(projectMvpBoundaryPlacement("outside")).toBe("elevated-alert");
    expect(projectMvpBoundaryPlacement("unavailable")).toBe(
      "elevated-degraded"
    );
  });

  it("focuses once when the displayed era catches up to the terminal result", () => {
    const terminal = {
      mode: "normal" as const,
      committed: true,
      activeEraId: "era.frontier",
      reasonCode: null,
      isTerminal: true as const
    };
    const key = mvpEraTerminalFocusKey(terminal);

    expect(shouldFocusMvpEraTerminal("era.fireseed", terminal, null)).toBe(
      false
    );
    expect(shouldFocusMvpEraTerminal("era.frontier", terminal, null)).toBe(
      true
    );
    expect(shouldFocusMvpEraTerminal("era.frontier", terminal, key)).toBe(
      false
    );
    expect(mvpEraTerminalFocusKey(null)).toBeNull();
    expect(mvpEraTerminalFocusKey(terminal)).toBe(key);
  });

  it("falls back to player-language keys for unknown identities and states", () => {
    const unknown = createMvpRequirementModel({
      ...requirement("condition.future", "future-state"),
      current: 1,
      target: 4
    });

    expect(eraLabelKey("era.not-published")).toBe("ui.mvp.era.unknown");
    expect(buildingLabelKey("building.not-published")).toBe(
      "ui.mvp.building-name"
    );
    expect(itemLabelKey("item.not-published")).toBe("ui.mvp.material-name");
    expect(projectStatusKey("future-state")).toBe(
      "ui.mvp.status.unavailable"
    );
    expect(supplyStatusKey("future-state")).toBe(
      "ui.mvp.status.unavailable"
    );
    expect(unknown.labelKey).toBe("ui.mvp.condition.unknown");
    expect(translate("ui.mvp.condition.unknown", "en")).toBe(
      "Unknown condition"
    );
    expect(translate("ui.mvp.condition.unknown", "zh-CN")).toBe(
      "条件暂不可用"
    );
    expect(unknown.state).toBe("unavailable");
    expect(unknown.progressPercent).toBe(25);
  });

  it("clamps aria progress while preserving raw player-visible values", () => {
    const over = createMvpRequirementModel(
      requirement("supply.sustained", "in-progress", 25, 10)
    );
    const negative = createMvpRequirementModel(
      requirement("supply.sustained", "in-progress", -4, 10)
    );

    expect(over.progressBar).toEqual({ min: 0, max: 10, now: 10 });
    expect(over.current).toBe(25);
    expect(over.target).toBe(10);
    expect(negative.progressBar).toEqual({ min: 0, max: 10, now: 0 });
    expect(negative.current).toBe(-4);
  });

  it("fails closed for an unavailable upstream presentation", () => {
    const model = createMvpCivilizationPanelModel({
      status: "unavailable",
      reason: "sim-public-api-missing"
    });

    expect(model).toMatchObject({
      headerState: "unavailable",
      currentEraLabelKey: "ui.mvp.era.unknown",
      boundary: { state: "unavailable" },
      canAuthorizeTransition: false,
      firstUnmet: null
    });
  });

  it("keeps the public success copy honest in both supported languages", () => {
    expect(translate("ui.mvp.transition.committed", "zh-CN")).toContain(
      "已进入拓荒时代；完整拓荒内容尚未开放"
    );
    expect(translate("ui.mvp.transition.committed", "en")).toContain(
      "Entered the Frontier era. Full Frontier content is not yet available"
    );
  });

  it("keeps unavailable, boundary, rejected, and supply copy player-facing", () => {
    const playerCopy = [
      translate("ui.mvp.unavailable.message", "zh-CN"),
      translate("ui.mvp.boundary.unavailable", "zh-CN"),
      translate("ui.mvp.transition.rejected", "zh-CN"),
      translate("ui.mvp.supply.lost", "zh-CN"),
      translate("ui.mvp.unavailable.message", "en"),
      translate("ui.mvp.boundary.unavailable", "en"),
      translate("ui.mvp.transition.rejected", "en"),
      translate("ui.mvp.supply.lost", "en")
    ];

    for (const copy of playerCopy) {
      expect(copy).not.toMatch(/权威|authoritative|确定性|deterministic/i);
    }
    expect(playerCopy).toContain("文明进度暂时无法读取，请稍后重试。");
    expect(playerCopy).toContain(
      "Civilization progress cannot be loaded right now. Try again shortly."
    );
  });

  it("identifies only the first raw unmet requirement for the display layer", () => {
    const requirements: readonly MvpEraRequirement[] = [
      requirement("technology.completed", "complete"),
      requirement("supply.sustained", "blocked")
    ];

    expect(firstUnmetRequirement(requirements)?.id).toBe(
      "condition.supply.sustained"
    );
  });
});

function createPresentation({
  authorizationReady = false,
  targetEraId = "era.frontier",
  requirementsReady = authorizationReady,
  civilizationReady = authorizationReady,
  requirements = [requirement("technology.completed", "in-progress")],
  boundaryStatus = "inside"
}: {
  readonly authorizationReady?: boolean;
  readonly targetEraId?: string | null;
  readonly requirementsReady?: boolean;
  readonly civilizationReady?: boolean;
  readonly requirements?: readonly MvpEraRequirement[];
  readonly boundaryStatus?: "inside" | "outside";
}): Extract<MvpCivilizationPanelInput, { readonly status: "available" }> {
  return {
    status: "available",
    authorizationReady,
    targetEraId,
    scenario: {
      scenarioId: "scenario.mvp.fireseed-frontier-100x100",
      scenarioVersion: 1,
      seed: 7,
      playableBounds: {
        minX: -50,
        maxX: 49,
        minY: -50,
        maxY: 49
      },
      boundaryFeedback: {
        status: boundaryStatus,
        position: { x: 0, y: 0 },
        reasonCode: "boundary.test"
      }
    },
    civilization: {
      activeEraId: "era.fireseed",
      targetEraId,
      headquarters: {
        buildingId: "building.hub",
        levelId: "headquarters-level.fireseed-awakened",
        projectStatus: "completed",
        projectProgressTicks: 60,
        projectCompletionTicks: 60
      },
      settlement: {
        id: "settlement.mvp.outpost-01",
        definitionId: "settlement.mvp.outpost-01",
        stageId: "settlement-stage.outpost",
        projectStatus: "completed",
        projectProgressTicks: 60,
        projectCompletionTicks: 60,
        supply: {
          targetId: "supply-target.settlement.mvp-outpost-01",
          itemId: "item.wood-plank",
          status: "qualified",
          currentPerMinute: 18,
          requiredPerMinute: 18,
          qualifiedTicks: 200,
          measurementWindowTicks: 400,
          graceTicks: 0,
          graceLimitTicks: 80
        }
      },
      firstBlocker: null,
      ready: civilizationReady
    },
    requirements: {
      requirements,
      ready: requirementsReady
    }
  };
}

function requirement(
  kind: MvpRequirementKind,
  status: MvpRequirementStatus,
  current: number | null = status === "complete" ? 1 : 0,
  target: number | null = 1
): MvpEraRequirement {
  return {
    id: `condition.${kind}`,
    kind,
    status,
    current,
    target,
    deficit:
      current !== null && target !== null
        ? Math.max(0, target - current)
        : null,
    reasonCode: status === "complete" ? null : "condition.test"
  };
}
