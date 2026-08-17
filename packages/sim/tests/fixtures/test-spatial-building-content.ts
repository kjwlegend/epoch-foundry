import type {
  BuildingDefinitionId,
  SimBuildingDefinition,
  SimulationContent
} from "../../src";
import { TEST_SIMULATION_CONTENT } from "./test-simulation-content";

export const SPATIAL_ONE_BY_TWO_ID =
  "building.test-spatial-1x2";
export const SPATIAL_TWO_BY_TWO_ID =
  "building.test-spatial-2x2";

export const TEST_SPATIAL_BUILDING_CONTENT: SimulationContent = {
  ...TEST_SIMULATION_CONTENT,
  contentVersion: "test.spatial-building.1.0.0",
  rulesetVersion: "test.spatial-building.1.0.0",
  buildings: [
    ...TEST_SIMULATION_CONTENT.buildings,
    spatialBuilding(SPATIAL_ONE_BY_TWO_ID, [
      { right: 0, back: 0 },
      { right: 0, back: 1 }
    ]),
    spatialBuilding(SPATIAL_TWO_BY_TWO_ID, [
      { right: 0, back: 0 },
      { right: 1, back: 0 },
      { right: 0, back: 1 },
      { right: 1, back: 1 }
    ])
  ],
  initiallyUnlockedContentIds: [
    ...TEST_SIMULATION_CONTENT.initiallyUnlockedContentIds,
    SPATIAL_ONE_BY_TWO_ID,
    SPATIAL_TWO_BY_TWO_ID
  ]
};

function spatialBuilding(
  id: BuildingDefinitionId,
  footprint: SimBuildingDefinition["footprint"]
): SimBuildingDefinition {
  return {
    id,
    runtimeKind: "belt",
    behavior: "transport.single-lane",
    placeable: true,
    footprint,
    ports: [
      {
        id: "input.back",
        kind: "input",
        side: "back",
        offset: { right: 0, back: 1 }
      },
      {
        id: "output.front",
        kind: "output",
        side: "front",
        offset: { right: 0, back: -1 }
      }
    ],
    stats: {}
  };
}
