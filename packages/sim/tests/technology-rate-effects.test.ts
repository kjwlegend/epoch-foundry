import { describe, expect, it } from "vitest";
import {
  effectiveBeltProgressPerTick,
  effectiveExtractionIntervalTicks,
  advanceResourceSource,
  Simulation,
  resolveTechnologyRateModifiers,
  validateTechnologyRateEffects,
  type BeltBuilding,
  type AchievementCatalog,
  type SimulationTechnologyOptions,
  type TechnologyRateEffectDefinition,
  type TechnologyResearchCatalog
} from "../src";
import { advanceTransportProgress } from "../src/systems/transport-system";
import {
  BRIDGE_SIMULATION_CONTENT,
  createBridgeOptions
} from "./fixtures/civilization-bridge-definition";
import {
  advanceUntil,
  placeBridgeWoodAndConverterRoutes
} from "./fixtures/civilization-bridge-route";

const EXTRACTION_TECH =
  "technology.fireseed.gather.05-resource-marking" as const;
const BELT_TECH =
  "technology.fireseed.build.02-single-line-transport" as const;

const CATALOG: TechnologyResearchCatalog = {
  version: "technology-rate-effects.test.v1",
  initialSelectedTechnologyId: EXTRACTION_TECH,
  definitions: [
    definition(EXTRACTION_TECH, 0),
    definition(BELT_TECH, 1)
  ]
};

const EFFECTS = Object.freeze([
  Object.freeze({
    technologyId: EXTRACTION_TECH,
    kind: "extraction-speed",
    multiplierPermille: 1_250
  }),
  Object.freeze({
    technologyId: BELT_TECH,
    kind: "belt-speed",
    multiplierPermille: 1_250
  })
] satisfies readonly TechnologyRateEffectDefinition[]);

describe("technology rate effects", () => {
  it("validates CURRENT bindings and derives only completed effects", () => {
    expect(() => validateTechnologyRateEffects(CATALOG, EFFECTS)).not.toThrow();
    expect(resolveTechnologyRateModifiers([], EFFECTS)).toEqual({
      extractionSpeedMultiplierPermille: 1_000,
      beltSpeedMultiplierPermille: 1_000
    });
    expect(
      resolveTechnologyRateModifiers([EXTRACTION_TECH], EFFECTS)
    ).toEqual({
      extractionSpeedMultiplierPermille: 1_250,
      beltSpeedMultiplierPermille: 1_000
    });
    expect(
      resolveTechnologyRateModifiers([EXTRACTION_TECH, BELT_TECH], EFFECTS)
    ).toEqual({
      extractionSpeedMultiplierPermille: 1_250,
      beltSpeedMultiplierPermille: 1_250
    });
  });

  it("uses the accepted integer formulas for Fireseed extraction and belts", () => {
    expect(
      [60, 70, 80, 100, 120].map((interval) =>
        effectiveExtractionIntervalTicks(interval, 1_250)
      )
    ).toEqual([48, 56, 64, 80, 96]);
    expect(effectiveBeltProgressPerTick(145, 1_000)).toBe(145);
    expect(effectiveBeltProgressPerTick(145, 1_250)).toBe(182);
  });

  it("applies the derived belt progress to the authoritative item state", () => {
    const belt: BeltBuilding = {
      buildingId: "building.belt",
      kind: "belt",
      position: { x: 0, y: 0 },
      direction: 1,
      item: { id: 1, itemId: "item.wood", progress: 0 }
    };
    advanceTransportProgress(
      belt,
      effectiveBeltProgressPerTick(145, 1_250)
    );
    expect(belt.item?.progress).toBe(182);
  });

  it("applies the effective extraction interval without changing batch yield", () => {
    const definition = {
      id: "resource-node.fireseed.test",
      outputItemId: "item.wood",
      behavior: "source.continuous",
      extractionGroupId: "extraction-group.fireseed.test",
      extractionProfiles: []
    } as const;
    const profile = {
      buildingId: "building.extractor",
      intervalTicks: 80,
      outputAmount: 2
    } as const;
    let state = { cycleTicks: 0 };
    for (let tick = 1; tick <= 64; tick += 1) {
      const result = advanceResourceSource(
        state,
        definition,
        profile,
        2,
        effectiveExtractionIntervalTicks(80, 1_250)
      );
      if (tick < 64) expect(result.producedAmount).toBe(0);
      else expect(result.producedAmount).toBe(2);
      state = result.state;
    }
    expect(state).toEqual({ cycleTicks: 0 });
  });

  it("activates an effect only after real HQ-funded technology completion", () => {
    const technologyId = "technology.fireseed.basic-construction" as const;
    const catalog: TechnologyResearchCatalog = {
      version: "technology-rate-effects.integration.v1",
      initialSelectedTechnologyId: technologyId,
      definitions: [{
        ...definition(technologyId, 0),
        materialCosts: [{ itemId: "item.wood", amount: 1 }],
        durationTicks: 1
      }]
    };
    const technologyOptions: SimulationTechnologyOptions = {
      catalog,
      rateEffects: [{
        technologyId,
        kind: "extraction-speed",
        multiplierPermille: 1_250
      }]
    };
    const achievementCatalog: AchievementCatalog = {
      version: "achievement.current-executable.v1",
      categories: [],
      definitions: []
    };
    const simulation = new Simulation(
      501,
      BRIDGE_SIMULATION_CONTENT,
      createBridgeOptions(),
      technologyOptions,
      { catalog: achievementCatalog }
    );
    expect(simulation.technologyRateModifiers()).toEqual({
      extractionSpeedMultiplierPermille: 1_000,
      beltSpeedMultiplierPermille: 1_000
    });
    placeBridgeWoodAndConverterRoutes(simulation);
    const baseExtractionRate = simulation.buildingSnapshot({ x: 0, y: 1 })
      ?.diagnostic.theoreticalRatePerMinute;
    expect(baseExtractionRate).toBeTypeOf("number");
    advanceUntil(
      simulation,
      () => simulation.isTechnologyCompleted(technologyId),
      "rate-effect technology completion",
      2_000
    );
    expect(simulation.technologyRateModifiers()).toEqual({
      extractionSpeedMultiplierPermille: 1_250,
      beltSpeedMultiplierPermille: 1_000
    });
    expect(
      simulation.buildingSnapshot({ x: 0, y: 1 })?.diagnostic
        .theoreticalRatePerMinute
    ).toBeGreaterThan(baseExtractionRate as number);
    const raw = simulation.serializeSaveGameV12();
    expect(raw).toBeTruthy();
    expect(raw).not.toContain("extractionSpeedMultiplierPermille");
    const restored = Simulation.fromSaveGameV12(
      raw!,
      BRIDGE_SIMULATION_CONTENT,
      createBridgeOptions(),
      technologyOptions,
      { catalog: achievementCatalog }
    );
    expect(restored.technologyRateModifiers()).toEqual({
      extractionSpeedMultiplierPermille: 1_250,
      beltSpeedMultiplierPermille: 1_000
    });
  });
});

function definition(
  id: `technology.${string}`,
  deterministicOrder: number
) {
  return {
    id,
    deterministicOrder,
    eraId: "era.fireseed" as const,
    branchId: deterministicOrder === 0 ? "gathering" as const : "logistics" as const,
    tier: deterministicOrder + 1,
    prerequisiteIds: [],
    materialCosts: [],
    durationTicks: 600,
    grants: {
      buildingIds: [],
      recipeIds: [],
      itemIds: [],
      capabilityIds: [],
      projectIds: [],
      objectiveIds: [],
      settlementIds: []
    },
    authorityTier: "CURRENT-EXECUTABLE" as const,
    runtimePublicationAllowed: true
  };
}
