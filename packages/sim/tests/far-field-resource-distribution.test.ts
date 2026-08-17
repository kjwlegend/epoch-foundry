import { describe, expect, it } from "vitest";
import {
  resourceAt,
  resourceNodesInBounds,
  type ResourceNodeId,
  type SimulationContent
} from "../src";
import { TEST_SIMULATION_CONTENT } from "./fixtures/test-simulation-content";
import { farFieldDepositAt } from "../src/world/far-field-resource-query";

const FIRST_NODE_ID = "resource-node.material-source";
const SECOND_NODE_ID = "resource-node.test-copper";

describe("seeded far-field resource distribution", () => {
  it("repeats at negative and six-digit coordinates and survives A-B-A traversal", () => {
    const content = farFieldContent();
    const firstBounds = {
      minX: -100_032,
      maxX: -99_969,
      minY: 99_968,
      maxY: 100_031
    };
    const secondBounds = {
      minX: 99_968,
      maxX: 100_031,
      minY: -100_032,
      maxY: -99_969
    };

    const first = resourceNodesInBounds(firstBounds, 0x1357_2468, content);
    const repeated = resourceNodesInBounds(
      firstBounds,
      0x1357_2468,
      content
    );
    const second = resourceNodesInBounds(
      secondBounds,
      0x1357_2468,
      content
    );
    const returned = resourceNodesInBounds(
      firstBounds,
      0x1357_2468,
      content
    );

    expect(first.length).toBeGreaterThan(0);
    expect(second.length).toBeGreaterThan(0);
    expect(repeated).toEqual(first);
    expect(returned).toEqual(first);
  });

  it("changes far-field deposits for a different seed", () => {
    const content = farFieldContent();
    const bounds = {
      minX: 912,
      maxX: 1_039,
      minY: -1_104,
      maxY: -977
    };

    const first = resourceNodesInBounds(bounds, 41, content);
    const second = resourceNodesInBounds(bounds, 42, content);

    expect(first.length).toBeGreaterThan(0);
    expect(second.length).toBeGreaterThan(0);
    expect(second).not.toEqual(first);
  });

  it("returns identical overlap facts for adjacent query windows", () => {
    const content = farFieldContent();
    const left = resourceNodesInBounds(
      { minX: -152, maxX: -73, minY: 640, maxY: 719 },
      9988,
      content
    );
    const right = resourceNodesInBounds(
      { minX: -104, maxX: -25, minY: 640, maxY: 719 },
      9988,
      content
    );
    const leftOverlap = left.filter((node) => node.position.x >= -104);
    const rightOverlap = right.filter((node) => node.position.x <= -73);

    expect(leftOverlap.length).toBeGreaterThan(0);
    expect(rightOverlap).toEqual(leftOverlap);
  });

  it("is insensitive to far-field ID and resource-definition traversal order", () => {
    const canonical = farFieldContent([FIRST_NODE_ID, SECOND_NODE_ID]);
    const reordered: SimulationContent = {
      ...canonical,
      resourceNodes: [...canonical.resourceNodes].reverse(),
      resourceDistribution: {
        ...canonical.resourceDistribution,
        farField: {
          ...requiredFarField(canonical),
          resourceNodeIds: [SECOND_NODE_ID, FIRST_NODE_ID]
        }
      }
    };
    const bounds = {
      minX: -512,
      maxX: -385,
      minY: -256,
      maxY: -129
    };

    expect(resourceNodesInBounds(bounds, 771, reordered)).toEqual(
      resourceNodesInBounds(bounds, 771, canonical)
    );
  });

  it("allows a single stable deposit shape to cross a macro boundary", () => {
    const content = farFieldContent([FIRST_NODE_ID]);
    const macroSize = requiredFarField(content).macroSize;
    let crossing:
      | {
          readonly left: ResourceNodeId;
          readonly right: ResourceNodeId;
          readonly originMacroX: number;
          readonly originMacroY: number;
        }
      | undefined;

    for (let y = 320; y <= 512 && !crossing; y += 1) {
      for (let x = -192; x < 192; x += 1) {
        if (
          Math.floor(x / macroSize) ===
          Math.floor((x + 1) / macroSize)
        ) {
          continue;
        }
        const left = farFieldDepositAt(
          { x, y },
          0x2244_6688,
          requiredFarField(content)
        );
        const right = farFieldDepositAt(
          { x: x + 1, y },
          0x2244_6688,
          requiredFarField(content)
        );
        if (
          left &&
          right &&
          left.originMacroX === right.originMacroX &&
          left.originMacroY === right.originMacroY
        ) {
          crossing = {
            left: left.resourceNodeId,
            right: right.resourceNodeId,
            originMacroX: left.originMacroX,
            originMacroY: left.originMacroY
          };
          break;
        }
      }
    }

    expect(crossing).toMatchObject({
      left: FIRST_NODE_ID,
      right: FIRST_NODE_ID
    });
  });
});

function farFieldContent(
  resourceNodeIds: readonly ResourceNodeId[] = [
    FIRST_NODE_ID,
    SECOND_NODE_ID
  ]
): SimulationContent {
  return {
    ...TEST_SIMULATION_CONTENT,
    contentVersion: "test.far-field.1",
    resourceNodes: [
      ...TEST_SIMULATION_CONTENT.resourceNodes,
      {
        id: SECOND_NODE_ID,
        outputItemId: "item.raw-material",
        behavior: "source.fixed-batch",
        extractionGroupId: "extraction-group.test-material",
        extractionProfiles: [
          {
            buildingId: "building.extractor",
            intervalTicks: 32,
            outputAmount: 1
          }
        ]
      }
    ],
    resourceDistribution: {
      version: 4,
      exclusionRadius: 3,
      densityModulo: 41,
      fixedPlacements: [],
      generatedResourceNodeIds: [],
      farField: {
        startRadius: 20,
        blendWidth: 8,
        macroSize: 16,
        resourceNodeIds,
        generationVersion: 1
      }
    }
  };
}

function requiredFarField(content: SimulationContent) {
  const farField = content.resourceDistribution.farField;
  if (!farField) throw new Error("Expected far-field test content");
  return farField;
}
