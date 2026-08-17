import { describe, expect, it } from "vitest";
import {
  compileSimulationContent,
  resolveBuildingFootprint,
  resolveBuildingOutputTarget,
  type SimBuildingDefinition,
  type SimulationContent,
  validateSimulationContent
} from "../src";
import {
  TEST_SIMULATION_CONTENT
} from "./fixtures/test-simulation-content";

describe("extraction definition contract", () => {
  it("compiles rotatable footprints, relative output, and capacity", () => {
    const content = multiCellExtractionContent();
    expect(() => validateSimulationContent(content)).not.toThrow();
    const definition = compileSimulationContent(
      content
    ).buildingDefinitionById.get(
      "building.extractor.specialist"
    );
    expect(definition).toBeDefined();
    if (!definition) return;
    expect(
      resolveBuildingFootprint(definition, { x: 3, y: 4 }, 1)
    ).toEqual([
      { x: 3, y: 4 },
      { x: 3, y: 5 },
      { x: 2, y: 4 },
      { x: 2, y: 5 }
    ]);
    expect(
      resolveBuildingOutputTarget(
        definition,
        { x: 3, y: 4 },
        1
      )
    ).toEqual({ x: 4, y: 4 });
    expect(definition.stats.outputQueueCapacity).toBe(2);
  });

  const broken: readonly {
    readonly name: string;
    readonly content: () => SimulationContent;
    readonly error: string | RegExp;
  }[] = [
    {
      name: "empty footprint",
      content: () =>
        replaceBuilding(TEST_SIMULATION_CONTENT, "building.extractor", {
          footprint: []
        }),
      error: /footprint must not be empty/
    },
    {
      name: "duplicate footprint offset",
      content: () =>
        replaceBuilding(TEST_SIMULATION_CONTENT, "building.extractor", {
          footprint: [
            { right: 0, back: 0 },
            { right: 0, back: 0 }
          ]
        }),
      error: /footprint duplicates offset 0,0/
    },
    {
      name: "footprint without anchor",
      content: () =>
        replaceBuilding(TEST_SIMULATION_CONTENT, "building.extractor", {
          footprint: [{ right: 0, back: 1 }]
        }),
      error: /footprint must contain anchor 0,0/
    },
    {
      name: "unsafe offset",
      content: () =>
        replaceBuilding(TEST_SIMULATION_CONTENT, "building.extractor", {
          footprint: [
            { right: 0, back: 0 },
            { right: Number.MAX_SAFE_INTEGER + 1, back: 0 }
          ]
        }),
      error: /must use safe integer coordinates/
    },
    {
      name: "output inside footprint",
      content: () =>
        replaceBuilding(TEST_SIMULATION_CONTENT, "building.extractor", {
          ports: [
            {
              id: "output.front",
              kind: "output",
              side: "front",
              offset: { right: 0, back: 0 }
            }
          ]
        }),
      error: /offset is inside footprint/
    },
    {
      name: "multiple outputs",
      content: () =>
        replaceBuilding(TEST_SIMULATION_CONTENT, "building.extractor", {
          ports: [
            {
              id: "output.front",
              kind: "output",
              side: "front",
              offset: { right: 0, back: -1 }
            },
            {
              id: "output.second",
              kind: "output",
              side: "front",
              offset: { right: 1, back: -1 }
            }
          ]
        }),
      error: /multiple output ports/
    },
    {
      name: "non-extractor output away from the authoritative front target",
      content: () =>
        replaceBuilding(TEST_SIMULATION_CONTENT, "building.belt", {
          ports: [
            {
              id: "output.front",
              kind: "output",
              side: "front",
              offset: { right: 1, back: -1 }
            }
          ]
        }),
      error: /placeable output must target front offset 0,-1/
    },
    {
      name: "invalid capacity",
      content: () =>
        replaceBuilding(TEST_SIMULATION_CONTENT, "building.extractor", {
          stats: { outputQueueCapacity: 0 }
        }),
      error: /outputQueueCapacity must be a positive integer/
    },
    {
      name: "capacity below a full batch",
      content: () => {
        const smallQueue = replaceBuilding(
          TEST_SIMULATION_CONTENT,
          "building.extractor",
          { stats: { outputQueueCapacity: 1 } }
        );
        return replaceNodeProfiles(smallQueue, [
          {
            buildingId: "building.extractor",
            intervalTicks: 24,
            outputAmount: 2
          }
        ]);
      },
      error: /outputAmount exceeds building\.extractor output queue capacity 1/
    },
    {
      name: "wrong deep compatibility",
      content: () => ({
        ...multiCellExtractionContent(),
        resourceNodes: multiCellExtractionContent().resourceNodes.map(
          (node) =>
            node.id === "resource-node.deep-source"
              ? {
                  ...node,
                  extractionProfiles: [
                    {
                      buildingId: "building.extractor",
                      intervalTicks: 60,
                      outputAmount: 1
                    }
                  ]
                }
              : node
        )
      }),
      error:
        /resource-node\.deep-source\.extractionProfiles\[0\]\.buildingId building\.extractor does not support extraction-group\.deep-precious/
    },
    {
      name: "wrong surface compatibility",
      content: () => {
        const content = multiCellExtractionContent();
        return replaceNodeProfiles(content, [
          ...content.resourceNodes[0]!.extractionProfiles,
          {
            buildingId: "building.extractor.specialist",
            intervalTicks: 60,
            outputAmount: 1
          }
        ]);
      },
      error:
        /resource-node\.material-source\.extractionProfiles\[1\]\.buildingId building\.extractor\.specialist does not support extraction-group\.test-material/
    },
    {
      name: "orphan extractor",
      content: () => ({
        ...multiCellExtractionContent(),
        resourceNodes: TEST_SIMULATION_CONTENT.resourceNodes
      }),
      error:
        "building.extractor.specialist.extractionCoverage has no matching resourceNodes[*].extractionProfiles"
    },
    {
      name: "unknown profile building",
      content: () =>
        replaceNodeProfiles(TEST_SIMULATION_CONTENT, [
          {
            buildingId: "building.extractor.missing",
            intervalTicks: 24,
            outputAmount: 1
          }
        ]),
      error: /references unknown building building\.extractor\.missing/
    }
  ];

  for (const fixture of broken) {
    it(`rejects ${fixture.name}`, () => {
      expect(() =>
        validateSimulationContent(fixture.content())
      ).toThrow(fixture.error);
    });
  }
});

function multiCellExtractionContent(): SimulationContent {
  const extractor = requiredBuilding("building.extractor");
  return {
    ...TEST_SIMULATION_CONTENT,
    buildings: [
      ...TEST_SIMULATION_CONTENT.buildings,
      {
        ...extractor,
        id: "building.extractor.specialist",
        footprint: [
          { right: 0, back: 0 },
          { right: 1, back: 0 },
          { right: 0, back: 1 },
          { right: 1, back: 1 }
        ],
        extractionCoverage: {
          sourceCells: "footprint",
          minSources: 1,
          maxSources: 1,
          requireSameResourceNodeId: true,
          supportedGroupIds: [
            "extraction-group.deep-precious"
          ]
        },
        stats: { outputQueueCapacity: 2 }
      }
    ],
    resourceNodes: [
      ...TEST_SIMULATION_CONTENT.resourceNodes,
      {
        id: "resource-node.deep-source",
        outputItemId: TEST_SIMULATION_CONTENT.itemIds[0]!,
        behavior: "source.deep",
        extractionGroupId: "extraction-group.deep-precious",
        extractionProfiles: [
          {
            buildingId: "building.extractor.specialist",
            intervalTicks: 60,
            outputAmount: 1
          }
        ]
      }
    ],
    initiallyUnlockedContentIds: [
      ...TEST_SIMULATION_CONTENT.initiallyUnlockedContentIds,
      "building.extractor.specialist"
    ]
  };
}

function replaceBuilding(
  content: SimulationContent,
  id: SimBuildingDefinition["id"],
  patch: Partial<SimBuildingDefinition>
): SimulationContent {
  return {
    ...content,
    buildings: content.buildings.map((building) =>
      building.id === id ? { ...building, ...patch } : building
    )
  };
}

function replaceNodeProfiles(
  content: SimulationContent,
  extractionProfiles: SimulationContent["resourceNodes"][number]["extractionProfiles"]
): SimulationContent {
  return {
    ...content,
    resourceNodes: content.resourceNodes.map((node, index) =>
      index === 0 ? { ...node, extractionProfiles } : node
    )
  };
}

function requiredBuilding(id: SimBuildingDefinition["id"]) {
  const building = TEST_SIMULATION_CONTENT.buildings.find(
    (candidate) => candidate.id === id
  );
  if (!building) throw new Error(`Missing ${id}`);
  return building;
}
