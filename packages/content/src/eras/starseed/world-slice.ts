import { projectEraWorldSlice } from "../../catalog/era-content-slice";
import { MATERIAL_RESOURCE_DISTRIBUTION } from "../../resources/material-distribution";
import { STARSEED_RESOURCE_NODES } from "./resources";

export const STARSEED_ERA_WORLD_SLICE = projectEraWorldSlice(
  STARSEED_RESOURCE_NODES,
  MATERIAL_RESOURCE_DISTRIBUTION
);
