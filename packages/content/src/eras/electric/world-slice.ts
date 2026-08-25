import { projectEraWorldSlice } from "../../catalog/era-content-slice";
import { MATERIAL_RESOURCE_DISTRIBUTION } from "../../resources/material-distribution";
import { ELECTRIC_RESOURCE_NODES } from "./resources";

export const ELECTRIC_ERA_WORLD_SLICE = projectEraWorldSlice(
  ELECTRIC_RESOURCE_NODES,
  MATERIAL_RESOURCE_DISTRIBUTION
);
