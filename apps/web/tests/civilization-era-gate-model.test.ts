import { describe, expect, it } from "vitest";
import {
  CONTENT_CATALOG,
  TECHNOLOGY_PATH_CATALOG,
  TECHNOLOGY_RESEARCH_CATALOG
} from "@fluxloom/content";
import type {
  CivilizationAdvancedEraTransitionSnapshot,
  CivilizationSnapshot,
  SimulationSummarySnapshot
} from "@fluxloom/sim";
import {
  projectTechnologyTree
} from "../src/application/technology/technology-tree-model";
import {
  parseTechnologyPathAuthority
} from "../src/application/technology/technology-path-authority";

const authority = parseTechnologyPathAuthority(TECHNOLOGY_PATH_CATALOG);

describe("technology-tree era gate authority", () => {
  it("makes only the active public advanced gate actionable when ready", () => {
    const model = projectTechnologyTree({
      authority,
      researchCatalogVersion: TECHNOLOGY_RESEARCH_CATALOG.version,
      research: null,
      catalog: CONTENT_CATALOG,
      summary: summary(),
      civilization: {
        activeEraId: "era.frontier",
        requirements: {
          technologyCompleted: true,
          headquartersAwakened: true,
          settlementOutpost: true,
          supplyQualified: true,
          ready: true
        }
      } as unknown as CivilizationSnapshot,
      advancedTransition: {
        transitionId: "era-transition.frontier-to-steam-v1",
        fromEraId: "era.frontier",
        toEraId: "era.steam",
        activeEraId: "era.frontier",
        ready: true,
        requirements: [],
        commitGrants: {
          buildingIds: [],
          revealedResourceNodeIds: [],
          initialSelectedTechnologyId:
            "technology.steam.gather.01-coal-seam-mapping",
          capabilityIds: []
        }
      } as CivilizationAdvancedEraTransitionSnapshot
    });

    expect(model.nodes.find(({ id }) => id === "era-gate.fireseed-frontier")
      ?.status).toBe("completed");
    expect(model.nodes.find(({ id }) => id === "era-gate.era.frontier")
      ?.status).toBe("available");
    expect(model.nodes.find(({ id }) => id === "era-gate.era.steam")
      ?.status).toBe("roadmap");
  });
});

function summary(): SimulationSummarySnapshot {
  return {
    seed: 7,
    tick: 20,
    delivered: 0,
    deliveredByItem: {},
    deliveryRatePerMinute: 0,
    deliveryRatePerMinuteByItem: {},
    progression: {
      currentObjectiveId: "objective.research.wood",
      completedObjectiveIds: [],
      unlockedContentIds: [],
      tutorialStepId: "tutorial.material.find-resource",
      currentObjective: {
        id: "objective.research.wood",
        kind: "delivery.total",
        itemId: "item.wood",
        progress: 0,
        goal: 1,
        finished: false
      }
    },
    buildingCounts: {}
  };
}
