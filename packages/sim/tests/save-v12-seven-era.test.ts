import { describe, expect, it } from "vitest";
import {
  InvalidSaveGameV12Error,
  Simulation,
  UnsupportedNewerSaveGameV12Error,
  createAchievementState,
  createCivilizationLogisticsBridgeComposition,
  createSaveGameV8,
  createSaveGameV12,
  createTechnologyResearchState,
  createTechnologyResearchTimingState,
  decodeOrMigrateSaveGameV12,
  decodeSaveGameV12,
  encodeSaveGameV11,
  encodeSaveGameV12,
  validateCivilizationState,
  validateSaveGameV12,
  type AchievementCatalog,
  type CivilizationAdvancedEraTransitionDefinition,
  type CivilizationDefinitionPort,
  type CivilizationLogisticsBridgeDefinitionPort,
  type SaveGameV11,
  type SaveGameV12,
  type SimulationContent,
  type TechnologyResearchCatalog
} from "../src";
import { civilizationEraChain } from "../src/domain/civilization-definition";
import type { EraId } from "../src/domain/civilization-types";
import { createHeadquartersStockpileState } from "../src/systems/headquarters-stockpile-state";
import {
  BRIDGE_SIMULATION_CONTENT,
  CIVILIZATION_BRIDGE_DEFINITION,
  CONTROLLED_OBJECTIVE_TECHNOLOGY_MAPPING
} from "./fixtures/civilization-bridge-definition";
import {
  TEST_CIVILIZATION_DEFINITION,
  createCivilization,
  prepareQualified
} from "./fixtures/civilization-definition";
import {
  TEST_RAW_ITEM_ID
} from "./fixtures/test-simulation-content";

const BASIC = "technology.fireseed.basic-construction" as const;
const ERA_IDS = [
  "era.fireseed",
  "era.frontier",
  "era.steam",
  "era.electric",
  "era.automation",
  "era.planetary",
  "era.starseed"
] as const satisfies readonly EraId[];
type TestEraId = (typeof ERA_IDS)[number];

const ADVANCED_TRANSITIONS = ERA_IDS.slice(2).map(
  (toEraId, index): CivilizationAdvancedEraTransitionDefinition => {
    const fromEraId = ERA_IDS[index + 1]!;
    return {
      transitionId:
        `era-transition.${fromEraId.slice(4)}-to-${toEraId.slice(4)}-save-test`,
      fromEraId,
      toEraId,
      automaticFacts: [{
        kind: "technology.completed",
        technologyId: BASIC
      }],
      commitGrants: {
        buildingIds: [eraBuildingId(toEraId)],
        revealedResourceNodeIds: [],
        initialSelectedTechnologyId: BASIC,
        capabilityIds: [eraCapabilityId(toEraId)]
      }
    };
  }
);

const SEVEN_ERA_DEFINITION: CivilizationDefinitionPort = {
  ...TEST_CIVILIZATION_DEFINITION,
  advancedTransitions: ADVANCED_TRANSITIONS
};

const SEVEN_ERA_BRIDGE_DEFINITION = {
  ...CIVILIZATION_BRIDGE_DEFINITION,
  advancedTransitions: ADVANCED_TRANSITIONS
} satisfies CivilizationLogisticsBridgeDefinitionPort;

const SEVEN_ERA_BRIDGE_COMPOSITION =
  createCivilizationLogisticsBridgeComposition(
    SEVEN_ERA_BRIDGE_DEFINITION,
    [
      {
        receiverDefinitionId:
          SEVEN_ERA_BRIDGE_DEFINITION.headquarters.buildingId,
        position: SEVEN_ERA_BRIDGE_DEFINITION.headquarters.position
      },
      {
        receiverDefinitionId:
          SEVEN_ERA_BRIDGE_DEFINITION.settlement.definitionId,
        position: { x: 11, y: 8 }
      }
    ]
  );

const SEVEN_ERA_BRIDGE_OPTIONS = {
  composition: SEVEN_ERA_BRIDGE_COMPOSITION,
  objectiveTechnologyMapping: CONTROLLED_OBJECTIVE_TECHNOLOGY_MAPPING
};

const BELT = BRIDGE_SIMULATION_CONTENT.buildings.find(
  ({ id }) => id === "building.belt"
)!;
const SEVEN_ERA_CONTENT: SimulationContent = {
  ...BRIDGE_SIMULATION_CONTENT,
  buildings: [
    ...BRIDGE_SIMULATION_CONTENT.buildings,
    ...ERA_IDS.map((eraId) => ({
      ...BELT,
      id: eraBuildingId(eraId),
      unlockEraId: eraId
    }))
  ]
};

const TECHNOLOGY_CATALOG: TechnologyResearchCatalog = {
  version: "technology.save-v12-seven-era-test.v1",
  initialSelectedTechnologyId: BASIC,
  definitions: [{
    id: BASIC,
    deterministicOrder: 0,
    eraId: "era.fireseed",
    branchId: "construction",
    tier: 1,
    prerequisiteIds: [],
    materialCosts: [{ itemId: TEST_RAW_ITEM_ID, amount: 1 }],
    durationTicks: 3,
    grants: {
      buildingIds: [],
      recipeIds: [],
      itemIds: [],
      capabilityIds: [],
      projectIds: [
        TEST_CIVILIZATION_DEFINITION.headquarters.project.projectId
      ],
      objectiveIds: [],
      settlementIds: []
    },
    authorityTier: "CURRENT-EXECUTABLE",
    runtimePublicationAllowed: true
  }]
};

const ACHIEVEMENT_CATALOG: AchievementCatalog = {
  version: "achievement.current-executable.v1",
  categories: [],
  definitions: []
};

describe("SaveGame V12 seven-era chain", () => {
  it("projects one frozen ordered chain from the civilization definition", () => {
    const chain = civilizationEraChain(SEVEN_ERA_DEFINITION);
    expect(chain).toEqual(ERA_IDS);
    expect(Object.isFrozen(chain)).toBe(true);
  });

  it.each(ERA_IDS)(
    "validates and round trips %s without era, transition, or unlock drift",
    (eraId) => {
      const save = saveForEra(eraId);
      const validated = validateSaveGameV12(
        save,
        SEVEN_ERA_DEFINITION,
        SEVEN_ERA_CONTENT,
        TECHNOLOGY_CATALOG,
        ACHIEVEMENT_CATALOG
      );
      expect(validated.activeEraId).toBe(eraId);
      expect(validated.grantedCapabilityIds).toEqual(
        expectedCapabilityIds(eraId)
      );

      const raw = encodeSaveGameV12(
        validated,
        SEVEN_ERA_DEFINITION,
        SEVEN_ERA_CONTENT,
        TECHNOLOGY_CATALOG,
        ACHIEVEMENT_CATALOG
      );
      const decoded = decodeSaveGameV12(
        raw,
        SEVEN_ERA_DEFINITION,
        SEVEN_ERA_CONTENT,
        TECHNOLOGY_CATALOG,
        ACHIEVEMENT_CATALOG
      );
      expect(encodeSaveGameV12(
        decoded,
        SEVEN_ERA_DEFINITION,
        SEVEN_ERA_CONTENT,
        TECHNOLOGY_CATALOG,
        ACHIEVEMENT_CATALOG
      )).toBe(raw);

      const restored = restore(raw);
      expect(restored.civilizationSnapshot()).toMatchObject({
        activeEraId: eraId,
        completedTechnologyIds: [BASIC],
        grantedCapabilityIds: expectedCapabilityIds(eraId)
      });
      expect(restored.serializeSaveGameV12()).toBe(raw);
      expect(restored.protectedImportedSaveRaw()).toBe(raw);
      expect(restored.drainCivilizationEvents()).toEqual([]);
      assertEraUnlocks(restored, eraId);
      expect(raw).not.toContain("assetId");
      expect(raw).not.toContain("presentation");
    }
  );

  it.each(ERA_IDS)(
    "migrates a %s V11 save without minting grants or advancing Sim",
    (eraId) => {
      const save = saveForEra(eraId);
      const rawV11 = encodeV11(save);
      const tick = save.tick;
      const migrated = decodeOrMigrateSaveGameV12(
        rawV11,
        SEVEN_ERA_DEFINITION,
        SEVEN_ERA_CONTENT,
        TECHNOLOGY_CATALOG,
        ACHIEVEMENT_CATALOG
      );

      expect(migrated.migratedFromSchemaVersion).toBe(11);
      expect(migrated.protectedRawBytes).toBe(rawV11);
      expect(migrated.save).toMatchObject({
        tick,
        activeEraId: eraId,
        grantedCapabilityIds: expectedCapabilityIds(eraId)
      });
      expect(migrated.save.technologyResearchTiming).toEqual({
        catalogVersion: TECHNOLOGY_CATALOG.version,
        activeTechnologyId: null,
        queueTechnologyIds: [],
        runs: []
      });

      const restored = restore(rawV11);
      expect(restored.summarySnapshot().tick).toBe(tick);
      expect(restored.civilizationSnapshot()).toMatchObject({
        activeEraId: eraId,
        grantedCapabilityIds: expectedCapabilityIds(eraId)
      });
      expect(restored.protectedImportedSaveRaw()).toBe(rawV11);
      expect(restored.drainCivilizationEvents()).toEqual([]);
      assertEraUnlocks(restored, eraId);
    }
  );

  it.each([
    {
      label: "unknown era",
      mutate: (save: SaveGameV12) => ({
        ...save,
        activeEraId: "era.unknown"
      })
    },
    {
      label: "skipped transition grants",
      mutate: (save: SaveGameV12) => ({
        ...save,
        activeEraId: "era.electric",
        readyEraId: null,
        grantedCapabilityIds: [
          ...SEVEN_ERA_DEFINITION.transition.grantedCapabilityIds,
          eraCapabilityId("era.electric")
        ]
      })
    },
    {
      label: "missing completion",
      mutate: (save: SaveGameV12) => ({
        ...save,
        completedTechnologyIds: []
      })
    },
    {
      label: "missing cumulative grants",
      mutate: (save: SaveGameV12) => ({
        ...save,
        activeEraId: "era.steam",
        readyEraId: null,
        grantedCapabilityIds:
          SEVEN_ERA_DEFINITION.transition.grantedCapabilityIds
      })
    },
    {
      label: "retired Fireseed battle completion",
      mutate: (save: SaveGameV12) => ({
        ...save,
        completedTechnologyIds: [
          ...save.completedTechnologyIds,
          "technology.fireseed.battle.01-safe-operation"
        ]
      })
    },
    {
      label: "content tuple drift",
      mutate: (save: SaveGameV12) => ({
        ...save,
        contentVersion: "content.drifted"
      })
    },
    {
      label: "ruleset tuple drift",
      mutate: (save: SaveGameV12) => ({
        ...save,
        rulesetVersion: "ruleset.drifted"
      })
    },
    {
      label: "world tuple drift",
      mutate: (save: SaveGameV12) => ({
        ...save,
        worldGenerationVersion: save.worldGenerationVersion + 1
      })
    },
    {
      label: "technology tuple drift",
      mutate: (save: SaveGameV12) => ({
        ...save,
        technologyCatalogVersion: "technology.drifted"
      })
    },
    {
      label: "achievement tuple drift",
      mutate: (save: SaveGameV12) => ({
        ...save,
        achievementCatalogVersion: "achievement.drifted"
      })
    }
  ])("fails closed with exact raw recovery for $label", ({ mutate }) => {
    const raw = ` \n${JSON.stringify(mutate(saveForEra("era.starseed")))}\n `;
    expectRawRejection(raw, SEVEN_ERA_DEFINITION);
  });

  it("rejects a drifted transition chain and retains exact raw bytes", () => {
    const raw = JSON.stringify(saveForEra("era.starseed"));
    const driftedDefinition: CivilizationDefinitionPort = {
      ...SEVEN_ERA_DEFINITION,
      advancedTransitions: ADVANCED_TRANSITIONS.map((transition, index) =>
        index === 1
          ? { ...transition, fromEraId: "era.frontier" }
          : transition
      )
    };
    expectRawRejection(raw, driftedDefinition);
  });

  it("classifies a newer schema and retains exact raw bytes", () => {
    const raw = `\n${JSON.stringify({
      ...saveForEra("era.starseed"),
      schemaVersion: 13
    })}\n`;
    try {
      decodeOrMigrateSaveGameV12(
        raw,
        SEVEN_ERA_DEFINITION,
        SEVEN_ERA_CONTENT,
        TECHNOLOGY_CATALOG,
        ACHIEVEMENT_CATALOG
      );
      throw new Error("expected newer V12 rejection");
    } catch (error) {
      expect(error).toBeInstanceOf(UnsupportedNewerSaveGameV12Error);
      expect((error as UnsupportedNewerSaveGameV12Error).rawBytes).toBe(raw);
    }
  });
});

function createFrontierV12(): SaveGameV12 {
  const civilization = createCivilization(73);
  prepareQualified(civilization);
  if (!civilization.authorizeEraTransition().ok) {
    throw new Error("Seven-era V12 fixture failed to reach Frontier");
  }
  const state = validateCivilizationState(
    civilization.state(),
    SEVEN_ERA_DEFINITION
  );
  const saveV8 = createSaveGameV8(
    {
      state,
      base: {
        ...new Simulation(state.seed, SEVEN_ERA_CONTENT).toSave(),
        tick: state.tick
      }
    },
    SEVEN_ERA_DEFINITION,
    SEVEN_ERA_CONTENT
  );
  const technologyResearch = createTechnologyResearchState(
    TECHNOLOGY_CATALOG,
    { completedTechnologyIds: [BASIC] }
  );
  return createSaveGameV12(
    saveV8,
    technologyResearch,
    createTechnologyResearchTimingState(
      TECHNOLOGY_CATALOG,
      technologyResearch
    ),
    createAchievementState(),
    createHeadquartersStockpileState(SEVEN_ERA_CONTENT.itemIds),
    SEVEN_ERA_DEFINITION,
    SEVEN_ERA_CONTENT,
    TECHNOLOGY_CATALOG,
    ACHIEVEMENT_CATALOG
  );
}

function saveForEra(eraId: TestEraId): SaveGameV12 {
  const frontier = createFrontierV12();
  return validateSaveGameV12(
    {
      ...frontier,
      activeEraId: eraId,
      readyEraId: eraId === "era.fireseed" ? "era.frontier" : null,
      grantedCapabilityIds: expectedCapabilityIds(eraId),
      activeObjectiveIds: eraId === "era.fireseed"
        ? []
        : SEVEN_ERA_DEFINITION.transition.grantedObjectiveIds
    },
    SEVEN_ERA_DEFINITION,
    SEVEN_ERA_CONTENT,
    TECHNOLOGY_CATALOG,
    ACHIEVEMENT_CATALOG
  );
}

function encodeV11(save: SaveGameV12): string {
  const {
    technologyResearchTiming: _technologyResearchTiming,
    ...v11Fields
  } = save;
  return encodeSaveGameV11(
    {
      ...v11Fields,
      schemaVersion: 11
    } as SaveGameV11,
    SEVEN_ERA_DEFINITION,
    SEVEN_ERA_CONTENT,
    TECHNOLOGY_CATALOG,
    ACHIEVEMENT_CATALOG
  );
}

function restore(raw: string): Simulation {
  return Simulation.fromSaveGameV12(
    raw,
    SEVEN_ERA_CONTENT,
    SEVEN_ERA_BRIDGE_OPTIONS,
    { catalog: TECHNOLOGY_CATALOG },
    { catalog: ACHIEVEMENT_CATALOG }
  );
}

function expectedCapabilityIds(eraId: TestEraId): readonly string[] {
  const eraIndex = ERA_IDS.indexOf(eraId);
  if (eraIndex === 0) return [];
  return [
    ...SEVEN_ERA_DEFINITION.transition.grantedCapabilityIds,
    ...ADVANCED_TRANSITIONS
      .slice(0, Math.max(0, eraIndex - 1))
      .flatMap(({ commitGrants }) => commitGrants.capabilityIds)
  ].sort();
}

function assertEraUnlocks(
  simulation: Simulation,
  activeEraId: TestEraId
): void {
  const activeIndex = ERA_IDS.indexOf(activeEraId);
  for (const [index, eraId] of ERA_IDS.entries()) {
    expect(simulation.isContentUnlocked(eraBuildingId(eraId))).toBe(
      index <= activeIndex
    );
  }
}

function expectRawRejection(
  raw: string,
  definition: CivilizationDefinitionPort
): void {
  try {
    decodeOrMigrateSaveGameV12(
      raw,
      definition,
      SEVEN_ERA_CONTENT,
      TECHNOLOGY_CATALOG,
      ACHIEVEMENT_CATALOG
    );
    throw new Error("expected V12 rejection");
  } catch (error) {
    expect(error).toBeInstanceOf(InvalidSaveGameV12Error);
    expect((error as InvalidSaveGameV12Error).rawBytes).toBe(raw);
  }
}

function eraBuildingId(eraId: TestEraId): `building.${string}` {
  return `building.era-gate.${eraId.slice(4)}`;
}

function eraCapabilityId(eraId: TestEraId): `capability.${string}` {
  return `capability.era-reached.${eraId.slice(4)}`;
}
