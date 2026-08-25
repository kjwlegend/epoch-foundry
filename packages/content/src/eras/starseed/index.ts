import type { EraContentSlice } from "../../catalog/era-content-slice";
import { STARSEED_ERA_BUILD_CATALOG } from "./build-catalog";
import { STARSEED_ERA_BUILDINGS } from "./buildings";
import {
  STARSEED_ERA_DEFINITION,
  STARSEED_ERA_EXTERNAL_REFERENCES,
  STARSEED_ERA_REFERENCE_MANIFEST
} from "./era";
import { STARSEED_ERA_ITEMS } from "./items";
import { STARSEED_ERA_RECIPES } from "./recipes";
import { STARSEED_ERA_RESOURCE_NODES } from "./resources";
import { STARSEED_ERA_TECHNOLOGIES } from "./technologies";
import { STARSEED_ERA_TRANSITION } from "./transition";
import { STARSEED_ERA_WORLD_SLICE } from "./world-slice";

export const STARSEED_ERA_CONTENT_SLICE = Object.freeze({
  era: STARSEED_ERA_DEFINITION,
  transition: STARSEED_ERA_TRANSITION,
  items: STARSEED_ERA_ITEMS,
  resourceNodes: STARSEED_ERA_RESOURCE_NODES,
  buildings: STARSEED_ERA_BUILDINGS,
  recipes: STARSEED_ERA_RECIPES,
  technologies: STARSEED_ERA_TECHNOLOGIES,
  buildCatalog: STARSEED_ERA_BUILD_CATALOG,
  worldSlice: STARSEED_ERA_WORLD_SLICE,
  referenceManifest: STARSEED_ERA_REFERENCE_MANIFEST,
  externalReferences: STARSEED_ERA_EXTERNAL_REFERENCES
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
