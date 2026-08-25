import type { EraContentSlice } from "../../catalog/era-content-slice";
import { AUTOMATION_ERA_BUILD_CATALOG } from "./build-catalog";
import { AUTOMATION_ERA_BUILDINGS } from "./buildings";
import {
  AUTOMATION_ERA_DEFINITION,
  AUTOMATION_ERA_EXTERNAL_REFERENCES,
  AUTOMATION_ERA_REFERENCE_MANIFEST
} from "./era";
import { AUTOMATION_ERA_ITEMS } from "./items";
import { AUTOMATION_ERA_RECIPES } from "./recipes";
import { AUTOMATION_ERA_RESOURCE_NODES } from "./resources";
import { AUTOMATION_ERA_TECHNOLOGIES } from "./technologies";
import { AUTOMATION_ERA_TRANSITION } from "./transition";
import { AUTOMATION_ERA_WORLD_SLICE } from "./world-slice";

export const AUTOMATION_ERA_CONTENT_SLICE = Object.freeze({
  era: AUTOMATION_ERA_DEFINITION,
  transition: AUTOMATION_ERA_TRANSITION,
  items: AUTOMATION_ERA_ITEMS,
  resourceNodes: AUTOMATION_ERA_RESOURCE_NODES,
  buildings: AUTOMATION_ERA_BUILDINGS,
  recipes: AUTOMATION_ERA_RECIPES,
  technologies: AUTOMATION_ERA_TECHNOLOGIES,
  buildCatalog: AUTOMATION_ERA_BUILD_CATALOG,
  worldSlice: AUTOMATION_ERA_WORLD_SLICE,
  referenceManifest: AUTOMATION_ERA_REFERENCE_MANIFEST,
  externalReferences: AUTOMATION_ERA_EXTERNAL_REFERENCES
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
