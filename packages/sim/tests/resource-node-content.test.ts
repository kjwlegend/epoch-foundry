import { describe, expect, it } from "vitest";
import {
  RESOURCE_SOURCE_BEHAVIOR_IDS,
  Simulation,
  advanceResourceSource,
  createResourceSourceState,
  resourceAt,
  resourceNodesInBounds,
  validateResourceSourceState,
  type ResourceExtractionProfile,
  type ResourceSourceBehaviorId,
  type ResourceSourceState,
  type SimResourceNodeDefinition,
  type SimulationContent
} from "../src";
import { TEST_SIMULATION_CONTENT } from "./fixtures/test-simulation-content";

const TEST_PROFILE: ResourceExtractionProfile = {
  buildingId: "building.extractor",
  intervalTicks: 2,
  outputAmount: 2
};

describe("resource node content boundary", () => {
  it("generates the same ordered resource nodes for the same seed and bounds", () => {
    const bounds = {
      minX: -12,
      maxX: 12,
      minY: -12,
      maxY: 12
    };

    expect(
      resourceNodesInBounds(
        bounds,
        9988,
        TEST_SIMULATION_CONTENT
      )
    ).toEqual(
      resourceNodesInBounds(
        bounds,
        9988,
        TEST_SIMULATION_CONTENT
      )
    );
    expect(
      resourceAt(
        { x: -6, y: 0 },
        9988,
        TEST_SIMULATION_CONTENT
      )
    ).toBe("resource-node.material-source");
  });

  it("selects only registered generated node IDs deterministically", () => {
    const content = contentWithTwoGeneratedNodes();
    const bounds = {
      minX: -8,
      maxX: 8,
      minY: -8,
      maxY: 8
    };
    const first = resourceNodesInBounds(bounds, 4421, content);
    const second = resourceNodesInBounds(bounds, 4421, content);

    expect(first).toEqual(second);
    expect(first.length).toBeGreaterThan(0);
    expect(
      new Set(first.map((node) => node.resourceNodeId))
    ).toEqual(
      new Set([
        "resource-node.material-source",
        "resource-node.test-copper"
      ])
    );
  });

  it("keeps generated resources outside version 3 fixed-point teaching clearances", () => {
    const generated = contentWithTwoGeneratedNodes();
    const content: SimulationContent = {
      ...generated,
      resourceDistribution: {
        ...generated.resourceDistribution,
        version: 3,
        exclusionRadius: 0,
        densityModulo: 1,
        fixedPlacements: [
          {
            position: { x: 5, y: 5 },
            resourceNodeId: "resource-node.material-source"
          }
        ]
      }
    };

    expect(resourceAt({ x: 5, y: 5 }, 42, content)).toBe(
      "resource-node.material-source"
    );
    for (let y = 4; y <= 6; y += 1) {
      for (let x = 4; x <= 6; x += 1) {
        if (x === 5 && y === 5) continue;
        expect(resourceAt({ x, y }, 42, content)).toBeNull();
      }
    }
    expect(resourceAt({ x: 7, y: 5 }, 42, content)).not.toBeNull();
  });

  it("rejects unknown resource output and missing extractor profiles", () => {
    expect(
      () =>
        new Simulation(9988, {
          ...TEST_SIMULATION_CONTENT,
          resourceNodes:
            TEST_SIMULATION_CONTENT.resourceNodes.map(
              (definition) => ({
                ...definition,
                outputItemId: "item.unknown"
              })
            )
        })
    ).toThrow(
      "resource-node.material-source.outputItemId references unknown item item.unknown"
    );

    expect(
      () =>
        new Simulation(9988, {
          ...TEST_SIMULATION_CONTENT,
          resourceNodes:
            TEST_SIMULATION_CONTENT.resourceNodes.map(
              (definition) => ({
                ...definition,
                extractionProfiles: []
              })
            )
        })
    ).toThrow(
      "resource-node.material-source.extractionProfiles must not be empty"
    );
  });

  it("rejects behavior IDs outside the finite simulation registry", () => {
    const invalid = {
      ...TEST_SIMULATION_CONTENT,
      resourceNodes:
        TEST_SIMULATION_CONTENT.resourceNodes.map(
          (definition) => ({
            ...definition,
            behavior: "source.remote-script"
          })
        )
    } as unknown as SimulationContent;

    expect(() => new Simulation(9988, invalid)).toThrow(
      "resource-node.material-source.behavior has unknown behavior source.remote-script"
    );
  });

  it("requires a complete far-field contract for distribution version 4", () => {
    const versionFourWithoutFarField = {
      ...TEST_SIMULATION_CONTENT,
      resourceDistribution: {
        ...TEST_SIMULATION_CONTENT.resourceDistribution,
        version: 4
      }
    } as SimulationContent;

    expect(
      () => new Simulation(9988, versionFourWithoutFarField)
    ).toThrow(
      "simulation.resourceDistribution.farField is required for version 4"
    );
  });

  it.each([
    ["startRadius", -1, "must be a non-negative integer"],
    ["blendWidth", 0, "must be a positive integer"],
    ["macroSize", 7, "must be an integer between 8 and 256"],
    ["generationVersion", 0, "must be a positive integer"]
  ] as const)(
    "rejects an invalid far-field %s",
    (field, value, message) => {
      const base = versionFourContent();
      const content = {
        ...base,
        resourceDistribution: {
          ...base.resourceDistribution,
          farField: {
            ...base.resourceDistribution.farField,
            [field]: value
          }
        }
      } as SimulationContent;

      expect(() => new Simulation(9988, content)).toThrow(
        `simulation.resourceDistribution.farField.${field} ${message}`
      );
    }
  );

  it("rejects empty, duplicate, and unknown far-field resource IDs", () => {
    const base = versionFourContent();
    const withIds = (resourceNodeIds: readonly string[]) =>
      ({
        ...base,
        resourceDistribution: {
          ...base.resourceDistribution,
          farField: {
            ...base.resourceDistribution.farField,
            resourceNodeIds
          }
        }
      }) as SimulationContent;

    expect(() => new Simulation(9988, withIds([]))).toThrow(
      "simulation.resourceDistribution.farField.resourceNodeIds must not be empty"
    );
    expect(
      () =>
        new Simulation(
          9988,
          withIds([
            "resource-node.material-source",
            "resource-node.material-source"
          ])
        )
    ).toThrow(
      "simulation.resourceDistribution.farField.resourceNodeIds duplicates resource-node.material-source"
    );
    expect(
      () =>
        new Simulation(
          9988,
          withIds(["resource-node.unknown"])
        )
    ).toThrow(
      "simulation.resourceDistribution.farField.resourceNodeIds[0] references unknown resource node resource-node.unknown"
    );
  });

  it("keeps version 1 through 3 valid without far-field data", () => {
    for (const version of [1, 2, 3]) {
      const legacy: SimulationContent = {
        ...TEST_SIMULATION_CONTENT,
        resourceDistribution: {
          ...TEST_SIMULATION_CONTENT.resourceDistribution,
          version
        }
      };
      expect(() => new Simulation(9988, legacy)).not.toThrow();
    }
  });
});

describe("resource source behavior registry", () => {
  it("registers all four approved source behaviors", () => {
    expect(RESOURCE_SOURCE_BEHAVIOR_IDS).toEqual([
      "source.continuous",
      "source.renewing-batch",
      "source.fixed-batch",
      "source.deep"
    ]);
  });

  it.each([
    "source.continuous",
    "source.renewing-batch",
    "source.fixed-batch",
    "source.deep"
  ] as const)(
    "%s advances only when the complete output batch fits",
    (behavior) => {
      const definition = sourceDefinition(behavior);
      const initial = createResourceSourceState(definition);

      const blocked = advanceResourceSource(
        initial,
        definition,
        TEST_PROFILE,
        1
      );
      expect(blocked).toEqual({
        state: initial,
        producedAmount: 0
      });

      const first = advanceResourceSource(
        blocked.state,
        definition,
        TEST_PROFILE,
        2
      );
      const second = advanceResourceSource(
        first.state,
        definition,
        TEST_PROFILE,
        2
      );
      expect(first.producedAmount).toBe(0);
      expect(second).toEqual({
        state: { cycleTicks: 0 },
        producedAmount: 2
      });
    }
  );

  it("fixed batches survive a JSON state round trip without introducing depletion", () => {
    const definition = sourceDefinition("source.fixed-batch");
    const first = advanceTicks(
      createResourceSourceState(definition),
      definition,
      TEST_PROFILE,
      [3]
    );
    const replayed = replayedState(first.state, definition);
    const second = advanceTicks(
      replayed,
      definition,
      TEST_PROFILE,
      [3]
    );

    expect(first).toEqual({
      state: { cycleTicks: 1 },
      producedAmount: 2
    });
    expect(second).toEqual({
      state: { cycleTicks: 0 },
      producedAmount: 4
    });
  });

  it("produces the same result across paused and accelerated tick chunks", () => {
    const definition = sourceDefinition("source.renewing-batch");
    const initial = createResourceSourceState(definition);
    const paused = replayedState(initial, definition);
    const singleTicks = advanceTicks(
      paused,
      definition,
      TEST_PROFILE,
      [1, 1, 1, 1, 1, 1]
    );
    const accelerated = advanceTicks(
      initial,
      definition,
      TEST_PROFILE,
      [2, 4]
    );

    expect(paused).toEqual(initial);
    expect(accelerated).toEqual(singleTicks);
    expect(accelerated).toEqual({
      state: { cycleTicks: 0 },
      producedAmount: 6
    });
  });
});

function sourceDefinition(
  behavior: ResourceSourceBehaviorId
): SimResourceNodeDefinition {
  return {
    id: "resource-node.test-source",
    outputItemId: "item.raw-material",
    behavior,
    extractionGroupId: "extraction-group.test-material",
    extractionProfiles: [TEST_PROFILE]
  };
}

function replayedState(
  state: ResourceSourceState,
  definition: SimResourceNodeDefinition
): ResourceSourceState {
  return validateResourceSourceState(
    JSON.parse(JSON.stringify(state)) as ResourceSourceState,
    definition
  );
}

function advanceTicks(
  initial: ResourceSourceState,
  definition: SimResourceNodeDefinition,
  profile: ResourceExtractionProfile,
  chunks: readonly number[]
): {
  readonly state: ResourceSourceState;
  readonly producedAmount: number;
} {
  let state = initial;
  let producedAmount = 0;
  for (const chunk of chunks) {
    for (let tick = 0; tick < chunk; tick += 1) {
      const result = advanceResourceSource(
        state,
        definition,
        profile,
        profile.outputAmount
      );
      state = result.state;
      producedAmount += result.producedAmount;
    }
  }
  return { state, producedAmount };
}

function contentWithTwoGeneratedNodes(): SimulationContent {
  return {
    ...TEST_SIMULATION_CONTENT,
    contentVersion: "test.resource-nodes.1",
    resourceNodes: [
      ...TEST_SIMULATION_CONTENT.resourceNodes,
      {
        id: "resource-node.test-copper",
        outputItemId: "item.raw-material",
        behavior: "source.fixed-batch",
        extractionGroupId: "extraction-group.test-material",
        extractionProfiles: [TEST_PROFILE]
      }
    ],
    resourceDistribution: {
      ...TEST_SIMULATION_CONTENT.resourceDistribution,
      densityModulo: 1,
      fixedPlacements: [],
      generatedResourceNodeIds: [
        "resource-node.material-source",
        "resource-node.test-copper"
      ]
    }
  };
}

function versionFourContent(): SimulationContent {
  return {
    ...TEST_SIMULATION_CONTENT,
    resourceDistribution: {
      ...TEST_SIMULATION_CONTENT.resourceDistribution,
      version: 4,
      farField: {
        startRadius: 12,
        blendWidth: 8,
        macroSize: 16,
        resourceNodeIds: ["resource-node.material-source"],
        generationVersion: 1
      }
    }
  } as SimulationContent;
}
