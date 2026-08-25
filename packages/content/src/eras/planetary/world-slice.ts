import { projectEraWorldSlice } from "../../catalog/era-content-slice";
import { MATERIAL_RESOURCE_DISTRIBUTION } from "../../resources/material-distribution";
import { PLANETARY_RESOURCE_NODES } from "./resources";

export const PLANETARY_ERA_WORLD_SLICE = projectEraWorldSlice(
  PLANETARY_RESOURCE_NODES,
  MATERIAL_RESOURCE_DISTRIBUTION
);
