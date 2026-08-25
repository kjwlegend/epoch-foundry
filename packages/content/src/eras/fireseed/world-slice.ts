import { projectEraWorldSlice } from "../../catalog/era-content-slice";
import { MATERIAL_RESOURCE_DISTRIBUTION } from "../../resources/material-distribution";
import { FIRESEED_RESOURCE_NODES } from "./resources";

export const FIRESEED_ERA_WORLD_SLICE = projectEraWorldSlice(
  FIRESEED_RESOURCE_NODES,
  MATERIAL_RESOURCE_DISTRIBUTION
);
