import type { EraContentSlice } from "../../catalog/era-content-slice";
import { FRONTIER_ERA_BUILD_CATALOG } from "./build-catalog";
import { FRONTIER_ERA_BUILDINGS } from "./buildings";
import {
  FRONTIER_ERA_DEFINITION,
  FRONTIER_ERA_EXTERNAL_REFERENCES,
  FRONTIER_ERA_REFERENCE_MANIFEST
} from "./era";
import { FRONTIER_ERA_ITEMS } from "./items";
import { FRONTIER_ERA_RECIPES } from "./recipes";
import { FRONTIER_ERA_RESOURCE_NODES } from "./resources";
import { FRONTIER_ERA_TECHNOLOGIES } from "./technologies";
import { FRONTIER_ERA_TRANSITION } from "./transition";
import { FRONTIER_ERA_WORLD_SLICE } from "./world-slice";

export const FRONTIER_ERA_CONTENT_SLICE = Object.freeze({
  era: FRONTIER_ERA_DEFINITION,
  transition: FRONTIER_ERA_TRANSITION,
  items: FRONTIER_ERA_ITEMS,
  resourceNodes: FRONTIER_ERA_RESOURCE_NODES,
  buildings: FRONTIER_ERA_BUILDINGS,
  recipes: FRONTIER_ERA_RECIPES,
  technologies: FRONTIER_ERA_TECHNOLOGIES,
  buildCatalog: FRONTIER_ERA_BUILD_CATALOG,
  worldSlice: FRONTIER_ERA_WORLD_SLICE,
  referenceManifest: FRONTIER_ERA_REFERENCE_MANIFEST,
  externalReferences: FRONTIER_ERA_EXTERNAL_REFERENCES
} satisfies EraContentSlice);

export * from "./build-catalog";
export * from "./buildings";
export * from "./era";
export * from "./items";
export * from "./recipes";
export * from "./resources";
export * from "./technologies";
export * from "./transition";
export * from "./world-slice";
