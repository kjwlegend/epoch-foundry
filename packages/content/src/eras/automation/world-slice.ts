import { projectEraWorldSlice } from "../../catalog/era-content-slice";
import { MATERIAL_RESOURCE_DISTRIBUTION } from "../../resources/material-distribution";
import { AUTOMATION_RESOURCE_NODES } from "./resources";

export const AUTOMATION_ERA_WORLD_SLICE = projectEraWorldSlice(
  AUTOMATION_RESOURCE_NODES,
  MATERIAL_RESOURCE_DISTRIBUTION
);
