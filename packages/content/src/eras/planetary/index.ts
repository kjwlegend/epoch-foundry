import type { EraContentSlice } from "../../catalog/era-content-slice";
import { PLANETARY_ERA_BUILD_CATALOG } from "./build-catalog";
import { PLANETARY_ERA_BUILDINGS } from "./buildings";
import {
  PLANETARY_ERA_DEFINITION,
  PLANETARY_ERA_EXTERNAL_REFERENCES,
  PLANETARY_ERA_REFERENCE_MANIFEST
} from "./era";
import { PLANETARY_ERA_ITEMS } from "./items";
import { PLANETARY_ERA_RECIPES } from "./recipes";
import { PLANETARY_ERA_RESOURCE_NODES } from "./resources";
import { PLANETARY_ERA_TECHNOLOGIES } from "./technologies";
import { PLANETARY_ERA_TRANSITION } from "./transition";
import { PLANETARY_ERA_WORLD_SLICE } from "./world-slice";

export const PLANETARY_ERA_CONTENT_SLICE = Object.freeze({
  era: PLANETARY_ERA_DEFINITION,
  transition: PLANETARY_ERA_TRANSITION,
  items: PLANETARY_ERA_ITEMS,
  resourceNodes: PLANETARY_ERA_RESOURCE_NODES,
  buildings: PLANETARY_ERA_BUILDINGS,
  recipes: PLANETARY_ERA_RECIPES,
  technologies: PLANETARY_ERA_TECHNOLOGIES,
  buildCatalog: PLANETARY_ERA_BUILD_CATALOG,
  worldSlice: PLANETARY_ERA_WORLD_SLICE,
  referenceManifest: PLANETARY_ERA_REFERENCE_MANIFEST,
  externalReferences: PLANETARY_ERA_EXTERNAL_REFERENCES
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
