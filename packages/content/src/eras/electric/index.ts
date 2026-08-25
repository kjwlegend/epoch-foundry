import type { EraContentSlice } from "../../catalog/era-content-slice";
import { ELECTRIC_ERA_BUILD_CATALOG } from "./build-catalog";
import { ELECTRIC_ERA_BUILDINGS } from "./buildings";
import {
  ELECTRIC_ERA_DEFINITION,
  ELECTRIC_ERA_EXTERNAL_REFERENCES,
  ELECTRIC_ERA_REFERENCE_MANIFEST
} from "./era";
import { ELECTRIC_ERA_ITEMS } from "./items";
import { ELECTRIC_ERA_RECIPES } from "./recipes";
import { ELECTRIC_ERA_RESOURCE_NODES } from "./resources";
import { ELECTRIC_ERA_TECHNOLOGIES } from "./technologies";
import { ELECTRIC_ERA_TRANSITION } from "./transition";
import { ELECTRIC_ERA_WORLD_SLICE } from "./world-slice";

export const ELECTRIC_ERA_CONTENT_SLICE = Object.freeze({
  era: ELECTRIC_ERA_DEFINITION,
  transition: ELECTRIC_ERA_TRANSITION,
  items: ELECTRIC_ERA_ITEMS,
  resourceNodes: ELECTRIC_ERA_RESOURCE_NODES,
  buildings: ELECTRIC_ERA_BUILDINGS,
  recipes: ELECTRIC_ERA_RECIPES,
  technologies: ELECTRIC_ERA_TECHNOLOGIES,
  buildCatalog: ELECTRIC_ERA_BUILD_CATALOG,
  worldSlice: ELECTRIC_ERA_WORLD_SLICE,
  referenceManifest: ELECTRIC_ERA_REFERENCE_MANIFEST,
  externalReferences: ELECTRIC_ERA_EXTERNAL_REFERENCES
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
