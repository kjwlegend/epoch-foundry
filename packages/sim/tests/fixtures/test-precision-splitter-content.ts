import type {
  SimBuildingDefinition,
  SimulationContent
} from "../../src";
import { TEST_SIMULATION_CONTENT } from "./test-simulation-content";

export const TEST_PRECISION_SPLITTER_ID =
  "building.test.precision-splitter";

export const TEST_PRECISION_SPLITTER_DEFINITION:
  SimBuildingDefinition = {
    id: TEST_PRECISION_SPLITTER_ID,
    runtimeKind: "splitter",
    behavior: "transport.round-robin-splitter-v1",
    placeable: true,
    footprint: [{ right: 0, back: 0 }],
    ports: [
      {
        id: "input.back",
        kind: "input",
        side: "back",
        offset: { right: 0, back: 1 }
      },
      {
        id: "output.left",
        kind: "output",
        side: "left",
        offset: { right: -1, back: 0 }
      },
      {
        id: "output.right",
        kind: "output",
        side: "right",
        offset: { right: 1, back: 0 }
      }
    ],
    stats: {}
  };

export function precisionSplitterTestContent(
  splitterDefinition: SimBuildingDefinition =
    TEST_PRECISION_SPLITTER_DEFINITION
): SimulationContent {
  return {
    ...TEST_SIMULATION_CONTENT,
    contentVersion: "test.precision-splitter.1.0.0",
    rulesetVersion: "test.precision-splitter.1.0.0",
    buildings: [
      ...TEST_SIMULATION_CONTENT.buildings,
      splitterDefinition
    ],
    initiallyUnlockedContentIds: [
      ...TEST_SIMULATION_CONTENT.initiallyUnlockedContentIds,
      TEST_PRECISION_SPLITTER_ID
    ]
  };
}
