import type { EraContentSlice } from "../../catalog/era-content-slice";
import { STEAM_ERA_BUILD_CATALOG } from "./build-catalog";
import { STEAM_ERA_BUILDINGS } from "./buildings";
import {
  STEAM_ERA_DEFINITION,
  STEAM_ERA_EXTERNAL_REFERENCES,
  STEAM_ERA_REFERENCE_MANIFEST
} from "./era";
import { STEAM_ERA_ITEMS } from "./items";
import { STEAM_ERA_RECIPES } from "./recipes";
import { STEAM_ERA_RESOURCE_NODES } from "./resources";
import { STEAM_ERA_TECHNOLOGIES } from "./technologies";
import { STEAM_ERA_TRANSITION } from "./transition";
import { STEAM_ERA_WORLD_SLICE } from "./world-slice";

export const STEAM_ERA_CONTENT_SLICE = Object.freeze({
  era: STEAM_ERA_DEFINITION,
  transition: STEAM_ERA_TRANSITION,
  items: STEAM_ERA_ITEMS,
  resourceNodes: STEAM_ERA_RESOURCE_NODES,
  buildings: STEAM_ERA_BUILDINGS,
  recipes: STEAM_ERA_RECIPES,
  technologies: STEAM_ERA_TECHNOLOGIES,
  buildCatalog: STEAM_ERA_BUILD_CATALOG,
  worldSlice: STEAM_ERA_WORLD_SLICE,
  referenceManifest: STEAM_ERA_REFERENCE_MANIFEST,
  externalReferences: STEAM_ERA_EXTERNAL_REFERENCES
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
