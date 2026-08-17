import type { SimulationContent } from "./simulation-model";
import type { CompiledSimulationContent } from "./compiled-simulation-content";
import { validateAndCompileSimulationContent } from "./simulation-content-validation";

const COMPILED_CONTENT = new WeakMap<
  SimulationContent,
  CompiledSimulationContent
>();

export function validateSimulationContent(
  content: SimulationContent
): void {
  COMPILED_CONTENT.set(
    content,
    validateAndCompileSimulationContent(content)
  );
}

export function compileSimulationContent(
  content: SimulationContent
): CompiledSimulationContent {
  const existing = COMPILED_CONTENT.get(content);
  if (existing) return existing;
  validateSimulationContent(content);
  const compiled = COMPILED_CONTENT.get(content);
  if (!compiled) {
    throw new Error("Simulation content compilation failed");
  }
  return compiled;
}

export type { CompiledSimulationContent } from "./compiled-simulation-content";
export {
  findProcessorRecipe,
  findProcessorRecipeById,
  findProcessorRecipes,
  findResourceExtractionProfile,
  findSimBuildingDefinition,
  findSimResourceNodeDefinition,
  requireKnownItemId,
  requireResourceExtractionProfile,
  requireSimBuildingDefinition,
  requireSimResourceNodeDefinition
} from "./compiled-simulation-content";
export {
  cloneItemCounts,
  createBuildingCounts,
  createItemCounts
} from "./simulation-content-counts";
