import { projectEraWorldSlice } from "../../catalog/era-content-slice";
import { MATERIAL_RESOURCE_DISTRIBUTION } from "../../resources/material-distribution";
import { STEAM_RESOURCE_NODES } from "./resources";

export const STEAM_ERA_WORLD_SLICE = projectEraWorldSlice(
  STEAM_RESOURCE_NODES,
  MATERIAL_RESOURCE_DISTRIBUTION
);
