import { projectEraWorldSlice } from "../../catalog/era-content-slice";
import { MATERIAL_RESOURCE_DISTRIBUTION } from "../../resources/material-distribution";
import { FRONTIER_RESOURCE_NODES } from "./resources";

export const FRONTIER_ERA_WORLD_SLICE = projectEraWorldSlice(
  FRONTIER_RESOURCE_NODES,
  MATERIAL_RESOURCE_DISTRIBUTION
);
