import { describe, expect, it } from "vitest";
import {
  projectCivilizationInspector
} from "../src/ui/building-inspector/civilization-inspector-projection";
import type { CivilizationSnapshot } from "@fluxloom/sim";

const snapshot = {
  tick: 44,
  seed: 7,
  nextEventId: 0,
  worldBounds: { minX: -4, maxX: 4, minY: -4, maxY: 4 },
  activeEraId: "era.fireseed",
  readyEraId: null,
  headquarters: {
    id: "headquarters.mvp.core-01",
    buildingId: "building.hub",
    position: { x: 0, y: 0 },
    levelId: "headquarters-level.fireseed-core",
    project: {
      projectId: "construction-project.hq",
      targetId: "supply-target.hq",
      status: "waiting-materials",
      cost: [],
      contributedItems: [],
      progressTicks: 2,
      completionTicks: 10
    }
  },
  settlement: {
    id: "settlement.mvp.outpost-01",
    definitionId: "settlement.mvp.outpost-01",
    position: { x: 4, y: 4 },
    established: false,
    stageId: "settlement-stage.dormant",
    project: null
  },
  supplyTargets: [{
    targetId: "supply-target.hq",
    itemId: "item.wood",
    phase: "construction",
    status: "qualifying",
    currentRatePerMinute: 0,
    targetRatePerMinute: 1,
    measurementWindowTicks: 20,
    qualificationTicks: 4,
    qualificationTicksRequired: 10,
    graceTicks: 0,
    graceTicksAllowed: 20,
    interruptionReason: "none",
    deliveryCountInWindow: 1,
    lastDeliveryTick: 42
  }],
  requirements: {
    technologyCompleted: false,
    headquartersAwakened: false,
    settlementOutpost: false,
    supplyQualified: false,
    ready: false
  },
  completedTechnologyIds: [],
  grantedCapabilityIds: [],
  activeObjectiveIds: []
} as unknown as CivilizationSnapshot;

describe("civilization inspector projection", () => {
  it("keeps HQ project and matching supply/bridge failure authoritative", () => {
    const projection = projectCivilizationInspector(
      snapshot,
      [{
        ok: false,
        source: null,
        receiver: null,
        targetId: "supply-target.hq",
        itemInstanceId: 1,
        itemId: "item.wood",
        reason: "target-unavailable",
        sourceRetained: true,
        tick: 44,
        order: 0
      }],
      "headquarters"
    );
    expect(projection.project?.targetId).toBe("supply-target.hq");
    expect(projection.supply?.deliveryCountInWindow).toBe(1);
    expect(projection.bridgeFailure?.reason).toBe("target-unavailable");
    expect(projection.receiver).toMatchObject({
      receiverDefinitionId: "building.hub",
      position: { x: -2, y: 0 },
      anchor: { x: 0, y: 0 },
      inputPortId: "input.all",
      inputDirection: "east"
    });
  });

  it("does not invent an outpost project when the settlement has none", () => {
    const projection = projectCivilizationInspector(snapshot, [], "outpost");
    expect(projection.project).toBeNull();
    expect(projection.supply).toBeNull();
    expect(projection.bridgeFailure).toBeNull();
    expect(projection.receiver).toBeNull();
    const matched = projectCivilizationInspector(
      {
        ...snapshot,
        settlement: {
          ...snapshot.settlement,
          position: { x: 12, y: 8 }
        }
      } as unknown as CivilizationSnapshot,
      [],
      "outpost"
    );
    expect(matched.receiver).toMatchObject({
      receiverDefinitionId: "settlement.mvp.outpost-01",
      position: { x: 11, y: 8 },
      inputPortId: "input.primary",
      inputDirection: "east"
    });
  });

  it("fails closed when a snapshot anchor is not present in the public composition", () => {
    const shifted = {
      ...snapshot,
      headquarters: {
        ...snapshot.headquarters,
        position: { x: 2, y: 2 }
      }
    } as unknown as CivilizationSnapshot;
    expect(
      projectCivilizationInspector(shifted, [], "headquarters").receiver
    ).toBeNull();
  });
});
