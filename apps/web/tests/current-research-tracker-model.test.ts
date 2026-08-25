import {
  MVP_CIVILIZATION_DEFINITION,
  TECHNOLOGY_PATH_CATALOG
} from "@fluxloom/content";
import type { TechnologyNodeSnapshot } from "@fluxloom/sim";
import { describe, expect, it } from "vitest";
import {
  type CurrentResearchSnapshot,
  formatResearchRemainingTicks,
  projectCivilizationGuidanceTechnologyNodes,
  projectCurrentResearchTracker,
  projectCurrentResearchTrackers
} from "../src/application/technology/current-research-tracker-model";
import { parseTechnologyPathAuthority } from
  "../src/application/technology/technology-path-authority";

describe("current research tracker model", () => {
  it("formats only authoritative remaining ticks", () => {
    expect(formatResearchRemainingTicks(0, 20)).toBe("00:00");
    expect(formatResearchRemainingTicks(1, 20)).toBe("00:01");
    expect(formatResearchRemainingTicks(1_200, 20)).toBe("01:00");
    expect(formatResearchRemainingTicks(72_001, 20)).toBe("1:00:01");
    expect(() => formatResearchRemainingTicks(-1, 20)).toThrow();
  });

  it("projects the active authoritative node and reservation facts", () => {
    const model = projectCurrentResearchTracker({
      snapshot: snapshot({
          technologyId: "technology.fireseed.basic-construction",
          durationTicks: 1_200,
          elapsedTicks: 400,
          remainingTicks: 800,
          progressPermille: 333,
          researchState: "researching",
          pauseReason: null,
          requiredCosts: [{ itemId: "item.wood", amount: 6 }],
          reservedCosts: [{ itemId: "item.wood", amount: 4 }],
          missingCosts: [{ itemId: "item.wood", amount: 2 }]
      }),
      ticksPerSecond: 20,
      technologies: [{
        technologyId: "technology.fireseed.basic-construction",
        name: "营地构筑",
        branchId: "construction"
      }],
      items: [{
        itemId: "item.wood",
        name: "原木",
        iconAssetId: "asset.item.wood.icon"
      }]
    });

    expect(model).toMatchObject({
      status: "available",
      remainingLabel: "00:40",
      progressPermille: 333,
      costs: [{
        required: 6,
        legacyConsumed: 0,
        reserved: 4,
        missing: 2,
        satisfied: 4
      }]
    });
  });

  it("projects the active research and queued research in authority order", () => {
    const active = technologyNode({
      technologyId: "technology.fireseed.basic-construction",
      durationTicks: 1_200,
      remainingTicks: 800,
      elapsedTicks: 400,
      progressPermille: 333,
      researchState: "researching",
      pauseReason: null
    });
    const queued = technologyNode({
      technologyId: "technology.fireseed.build.02-single-line-transport",
      durationTicks: 1_800,
      remainingTicks: 1_800,
      elapsedTicks: 0,
      progressPermille: 0,
      researchState: "queued",
      pauseReason: null,
      reservationId: null,
      requiredCosts: [{ itemId: "item.wood", amount: 8 }],
      missingCosts: [{ itemId: "item.wood", amount: 8 }]
    });
    const models = projectCurrentResearchTrackers({
      snapshot: {
        catalogVersion: "technology-research.test",
        activeTechnologyId: active.technologyId,
        queueTechnologyIds: [queued.technologyId],
        completedTechnologyIds: [],
        nodes: [queued, active]
      },
      ticksPerSecond: 20,
      technologies: [
        {
          technologyId: active.technologyId,
          name: "营地构筑",
          branchId: "construction"
        },
        {
          technologyId: queued.technologyId,
          name: "单线运输",
          branchId: "construction"
        }
      ],
      items: [{
        itemId: "item.wood",
        name: "木材",
        iconAssetId: "asset.item.wood.icon"
      }]
    });

    expect(models).toHaveLength(2);
    expect(models.map((model) => model.status === "available"
      ? [model.technologyId, model.researchState, model.remainingLabel]
      : [model.reason]
    )).toEqual([
      [active.technologyId, "researching", "00:40"],
      [queued.technologyId, "queued", "01:30"]
    ]);
  });

  it("projects only authoritative era-transition anchors for closed-tree guidance", () => {
    const authority = parseTechnologyPathAuthority(TECHNOLOGY_PATH_CATALOG);
    const technologyId =
      MVP_CIVILIZATION_DEFINITION.transition.requiredTechnologyId;
    const authorityNode = authority.nodes.find(
      (node) => node.technologyId === technologyId
    );
    expect(authorityNode).toBeDefined();

    const nodes = projectCivilizationGuidanceTechnologyNodes({
      authority,
      research: {
        catalogVersion: "technology-research.test",
        activeTechnologyId: null,
        queueTechnologyIds: [],
        completedTechnologyIds: [technologyId],
        nodes: [technologyNode({
          technologyId,
          status: "completed",
          researchState: "completed"
        })]
      }
    });
    const node = nodes.find((candidate) => candidate.id === technologyId);

    expect(nodes.length).toBeLessThan(authority.nodes.length);
    expect(node).toMatchObject({
      id: technologyId,
      labelZhCN: authorityNode?.labelZhCN,
      status: "completed",
      statusReason: "objective-completed"
    });
  });

  it("fails closed for timing drift and cost drift", () => {
    const base = {
      snapshot: snapshot({
          technologyId: "technology.test",
          durationTicks: 100,
          elapsedTicks: 10,
          remainingTicks: 91,
          progressPermille: 100,
          researchState: "researching" as const,
          pauseReason: null,
          requiredCosts: [{ itemId: "item.wood", amount: 6 }],
          reservedCosts: [{ itemId: "item.wood", amount: 5 }],
          missingCosts: [{ itemId: "item.wood", amount: 1 }]
      }),
      ticksPerSecond: 20,
      technologies: [{
        technologyId: "technology.test",
        name: "测试",
        branchId: "research" as const
      }],
      items: [{
        itemId: "item.wood",
        name: "原木",
        iconAssetId: "asset.item.wood.icon"
      }]
    };
    expect(projectCurrentResearchTracker(base)).toEqual({
      status: "unavailable",
      reason: "research-timing-inconsistent"
    });

    const sourceNode = base.snapshot.nodes[0]!;
    const costDrift = {
      ...base,
      snapshot: {
        ...base.snapshot,
        nodes: [{
          ...sourceNode,
          remainingTicks: 90,
          reservedCosts: [{ itemId: "item.wood" as const, amount: 4 }]
        }]
      }
    };
    expect(projectCurrentResearchTracker(costDrift)).toEqual({
      status: "unavailable",
      reason: "research-cost-inconsistent"
    });
  });
});

function snapshot(
  overrides: Partial<TechnologyNodeSnapshot> &
    Pick<TechnologyNodeSnapshot, "technologyId">
): CurrentResearchSnapshot {
  const node = technologyNode(overrides);
  return {
    catalogVersion: "technology-research.test",
    activeTechnologyId: node.technologyId,
    queueTechnologyIds: [],
    completedTechnologyIds: [],
    nodes: [node]
  };
}

function technologyNode(
  overrides: Partial<TechnologyNodeSnapshot> &
    Pick<TechnologyNodeSnapshot, "technologyId">
): TechnologyNodeSnapshot {
  const { technologyId, ...nodeOverrides } = overrides;
  return {
    technologyId,
    status: "active",
    blockedReason: null,
    contributions: [],
    remainingCosts: [],
    durationTicks: 100,
    elapsedTicks: 0,
    remainingTicks: 100,
    progressPermille: 0,
    researchState: "researching",
    pauseReason: null,
    reservationId: "research-reservation.test",
    requiredCosts: [],
    legacyConsumedCosts: [],
    reservedCosts: [],
    missingCosts: [],
    ...nodeOverrides
  };
}
