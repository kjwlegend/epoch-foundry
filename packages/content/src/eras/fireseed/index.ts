import type { EraContentSlice } from "../../catalog/era-content-slice";
import { FIRESEED_ERA_BUILD_CATALOG } from "./build-catalog";
import { FIRESEED_ERA_BUILDINGS } from "./buildings";
import {
  FIRESEED_ERA_DEFINITION,
  FIRESEED_ERA_EXTERNAL_REFERENCES,
  FIRESEED_ERA_REFERENCE_MANIFEST
} from "./era";
import { FIRESEED_ERA_ITEMS } from "./items";
import { FIRESEED_ERA_RECIPES } from "./recipes";
import { FIRESEED_ERA_RESOURCE_NODES } from "./resources";
import { FIRESEED_ERA_TECHNOLOGIES } from "./technologies";
import { FIRESEED_ERA_TRANSITION } from "./transition";
import { FIRESEED_ERA_WORLD_SLICE } from "./world-slice";

export const FIRESEED_ERA_CONTENT_SLICE = Object.freeze({
  era: FIRESEED_ERA_DEFINITION,
  transition: FIRESEED_ERA_TRANSITION,
  items: FIRESEED_ERA_ITEMS,
  resourceNodes: FIRESEED_ERA_RESOURCE_NODES,
  buildings: FIRESEED_ERA_BUILDINGS,
  recipes: FIRESEED_ERA_RECIPES,
  technologies: FIRESEED_ERA_TECHNOLOGIES,
  buildCatalog: FIRESEED_ERA_BUILD_CATALOG,
  worldSlice: FIRESEED_ERA_WORLD_SLICE,
  referenceManifest: FIRESEED_ERA_REFERENCE_MANIFEST,
  externalReferences: FIRESEED_ERA_EXTERNAL_REFERENCES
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
