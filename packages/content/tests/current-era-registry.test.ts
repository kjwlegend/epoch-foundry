import { describe, expect, it } from "vitest";
import {
  CURRENT_ADVANCED_ERA_TRANSITIONS,
  CURRENT_BLOCKED_ERA_QUALIFICATIONS,
  CURRENT_ERA_DEFINITIONS,
  CURRENT_ERA_IDS,
  CURRENT_ERA_REGISTRY,
  CURRENT_ERA_TRANSITIONS,
  CURRENT_ERA_TRANSITION_GRAPH,
  CURRENT_FIRESEED_TO_FRONTIER_TRANSITION,
  MVP_CIVILIZATION_DEFINITION,
  TECHNOLOGY_ERA_BRANCH_POLICY_V3,
  TECHNOLOGY_PATH_CATALOG,
  currentEraDefinition,
  currentEraTransitionFrom,
  eraBranchIdsV3,
  isCurrentEraId
} from "../src";
import { FRONTIER_ERA_DEFINITION } from "../src/eras/frontier/era";
import { FRONTIER_ERA_TRANSITION } from "../src/eras/frontier/transition";

const EXPECTED_ERA_IDS = [
  "era.fireseed",
  "era.frontier",
  "era.steam",
  "era.electric",
  "era.automation",
  "era.planetary",
  "era.starseed"
] as const;

describe("current era registry and transition graph", () => {
  it("publishes the exact frozen seven-era order with contiguous links", () => {
    expect(CURRENT_ERA_IDS).toEqual(EXPECTED_ERA_IDS);
    expect(CURRENT_ERA_REGISTRY.orderedEraIds).toBe(CURRENT_ERA_IDS);
    expect(CURRENT_ERA_REGISTRY.entries).toBe(CURRENT_ERA_DEFINITIONS);
    expect(Object.isFrozen(CURRENT_ERA_IDS)).toBe(true);
    expect(Object.isFrozen(CURRENT_ERA_DEFINITIONS)).toBe(true);

    for (const [index, eraId] of CURRENT_ERA_IDS.entries()) {
      const definition = CURRENT_ERA_REGISTRY.get(eraId);
      expect(definition).toBe(CURRENT_ERA_DEFINITIONS[index]);
      expect(definition).toMatchObject({
        id: eraId,
        order: index,
        previousEraId: CURRENT_ERA_IDS[index - 1] ?? null,
        nextEraId: CURRENT_ERA_IDS[index + 1] ?? null
      });
      expect(Object.isFrozen(definition)).toBe(true);
    }
  });

  it("projects one complete six-hop graph over adjacent registry entries", () => {
    expect(CURRENT_ERA_TRANSITION_GRAPH.eraRegistry).toBe(
      CURRENT_ERA_REGISTRY
    );
    expect(CURRENT_ERA_TRANSITIONS).toBe(
      CURRENT_ERA_TRANSITION_GRAPH.transitions
    );
    expect(CURRENT_ERA_TRANSITIONS).toHaveLength(6);
    expect(Object.isFrozen(CURRENT_ERA_TRANSITIONS)).toBe(true);

    for (const [index, transition] of CURRENT_ERA_TRANSITIONS.entries()) {
      expect(transition.definition.fromEraId).toBe(CURRENT_ERA_IDS[index]);
      expect(transition.definition.toEraId).toBe(CURRENT_ERA_IDS[index + 1]);
      expect(currentEraTransitionFrom(transition.definition.fromEraId)).toBe(
        transition
      );
      expect(transition.contract).toBe(
        index === 0 ? "civilization-primary" : "civilization-advanced"
      );
    }
  });

  it("fails closed for unknown eras and the terminal era", () => {
    expect(isCurrentEraId("era.frontier")).toBe(true);
    expect(isCurrentEraId("era.unknown")).toBe(false);
    expect(isCurrentEraId(null)).toBe(false);
    expect(currentEraDefinition("era.unknown")).toBeNull();
    expect(CURRENT_ERA_REGISTRY.get("era.unknown")).toBeNull();
    expect(currentEraTransitionFrom("era.unknown")).toBeNull();
    expect(currentEraTransitionFrom("era.starseed")).toBeNull();
    expect(eraBranchIdsV3("era.unknown")).toEqual([]);
  });

  it("keeps MVP, Frontier, and public transition exports object-identical", () => {
    expect(MVP_CIVILIZATION_DEFINITION.transition).toBe(
      CURRENT_ERA_TRANSITION_GRAPH.primaryTransition
    );
    expect(CURRENT_FIRESEED_TO_FRONTIER_TRANSITION).toBe(
      MVP_CIVILIZATION_DEFINITION.transition
    );
    expect(FRONTIER_ERA_TRANSITION.definition).toBe(
      MVP_CIVILIZATION_DEFINITION.transition
    );
    expect(MVP_CIVILIZATION_DEFINITION.advancedTransitions).toBe(
      CURRENT_ERA_TRANSITION_GRAPH.advancedTransitions
    );
    expect(CURRENT_ADVANCED_ERA_TRANSITIONS).toBe(
      CURRENT_ERA_TRANSITION_GRAPH.advancedTransitions
    );
    expect(CURRENT_BLOCKED_ERA_QUALIFICATIONS).toBe(
      CURRENT_ERA_TRANSITION_GRAPH.blockedQualifications
    );
    expect(FRONTIER_ERA_DEFINITION).toBe(
      currentEraDefinition("era.frontier")
    );
  });

  it("drives technology order and branch coverage from the registry", () => {
    expect(TECHNOLOGY_PATH_CATALOG.deterministicOrder.era).toEqual(
      CURRENT_ERA_IDS
    );
    expect(Object.keys(TECHNOLOGY_ERA_BRANCH_POLICY_V3.branchIdsByEra))
      .toEqual(CURRENT_ERA_IDS);
  });
});
