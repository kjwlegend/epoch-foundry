import type {
  BuildingDefinitionId
} from "../src";
import type {
  ExtractionPlacementRequest
} from "./extraction-benchmark-layout";

export const EXTRACTION_PLACEMENT_REQUESTS:
  readonly ExtractionPlacementRequest[] = [
    request(
      "building.extractor",
      "resource-node.forest",
      1,
      1_250,
      20,
      100
    ),
    request(
      "building.extractor",
      "resource-node.iron-surface",
      1,
      1_250,
      110,
      160
    ),
    request(
      "building.extractor.forestry",
      "resource-node.forest",
      1,
      2_500,
      170,
      260
    ),
    request(
      "building.extractor.surface-mine",
      "resource-node.iron-surface",
      1,
      625,
      270,
      330
    ),
    request(
      "building.extractor.surface-mine",
      "resource-node.iron-surface",
      2,
      625,
      270,
      330
    ),
    request(
      "building.extractor.surface-mine",
      "resource-node.coal-layer",
      1,
      625,
      340,
      400
    ),
    request(
      "building.extractor.surface-mine",
      "resource-node.coal-layer",
      2,
      625,
      340,
      400
    ),
    request(
      "building.extractor",
      "resource-node.gold-surface",
      1,
      2_500,
      410,
      500
    )
  ];

function request(
  buildingId: BuildingDefinitionId,
  resourceNodeId: `resource-node.${string}`,
  sourceCount: 1 | 2,
  count: number,
  minRadius: number,
  maxRadius: number
): ExtractionPlacementRequest {
  return {
    buildingId,
    resourceNodeId,
    sourceCount,
    count,
    minRadius,
    maxRadius
  };
}
