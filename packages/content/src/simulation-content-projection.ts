import type { SimulationContent } from "@fluxloom/sim";
import type { ContentCatalog } from "./content-model";

const DEFAULT_PLACEABLE_EXPLORATION_REVEAL_RADIUS_CELLS = 1;

export function projectSimulationContent(
  catalog: ContentCatalog,
  rulesetVersion: string
): SimulationContent {
  const belt = requiredBuilding(catalog, "building.belt");
  return {
    contentVersion: catalog.contentVersion,
    rulesetVersion,
    itemIds: catalog.items.map((item) => item.id),
    resourceNodes: catalog.resourceNodes.map(
      ({
        id,
        outputItemId,
        behavior,
        extractionGroupId,
        extractionProfiles,
        revealTechnologyId,
        revealEraId,
        unlockTechnologyId,
        unlockEraId,
        bootstrapPolicy
      }) => ({
        id,
        outputItemId,
        behavior,
        extractionGroupId,
        extractionProfiles,
        ...(revealTechnologyId ? { revealTechnologyId } : {}),
        ...(revealEraId ? { revealEraId } : {}),
        ...(unlockTechnologyId ? { unlockTechnologyId } : {}),
        ...(unlockEraId ? { unlockEraId } : {}),
        bootstrapPolicy
      })
    ),
    resourceDistribution: catalog.resourceDistribution,
    buildings: catalog.buildings.map(
      ({
        id,
        runtimeKind,
        behavior,
        placeable,
        footprint,
        ports,
        extractionCoverage,
        unlockTechnologyId,
        unlockEraId,
        directional,
        rotatable,
        lightingCarrier,
        explorationRevealRadiusCells,
        supportedRecipeIds,
        buildCost,
        stats
      }) => ({
        id,
        runtimeKind,
        behavior,
        placeable,
        footprint,
        ports: ports.map(
          ({ id: portId, kind, side, offset }) => ({
            id: portId,
            kind,
            side,
            offset
          })
        ),
        ...(extractionCoverage
          ? { extractionCoverage }
          : {}),
        ...(unlockTechnologyId ? { unlockTechnologyId } : {}),
        ...(unlockEraId ? { unlockEraId } : {}),
        ...(directional === undefined ? {} : { directional }),
        ...(rotatable === undefined ? {} : { rotatable }),
        ...(lightingCarrier
          ? { lightingProfileId: lightingCarrier.profileId }
          : {}),
        ...(explorationRevealRadiusCells === undefined
          ? placeable
            ? {
                explorationRevealRadiusCells:
                  DEFAULT_PLACEABLE_EXPLORATION_REVEAL_RADIUS_CELLS
              }
            : {}
          : { explorationRevealRadiusCells }),
        supportedRecipeIds,
        ...(buildCost
          ? { buildCost: buildCost.map((stack) => ({ ...stack })) }
          : {}),
        stats:
          stats.outputQueueCapacity === undefined
            ? {}
            : {
                outputQueueCapacity: stats.outputQueueCapacity
              }
      })
    ),
    beltProgressPerTick: belt.stats.progressPerTick ?? 145,
    recipes: catalog.recipes.map((recipe) => ({
      id: recipe.id,
      processorBuildingIds: recipe.processorBuildingIds,
      inputItemId: requiredStackItem(recipe, "input"),
      outputItemId: requiredStackItem(recipe, "output"),
      input: recipe.input.map((stack) => ({ ...stack })),
      output: recipe.output.map((stack) => ({ ...stack })),
      durationTicks: recipe.durationTicks
    })),
    objectives: catalog.objectives.map((objective) => {
      if (objective.kind !== "delivery.total") {
        return {
          id: objective.id,
          kind: objective.kind,
          itemId: objective.itemId,
          perMinute: objective.perMinute,
          durationTicks: objective.durationTicks,
          graceTicks: objective.graceTicks
        };
      }
      return {
        id: objective.id,
        kind: objective.kind,
        itemId: objective.itemId,
        amount: objective.amount
      };
    }),
    unlocks: catalog.unlocks,
    initiallyUnlockedContentIds:
      catalog.initiallyUnlockedContentIds,
    tutorialSteps: catalog.tutorialSteps.map(
      ({ id, completion }) => ({ id, completion })
    )
  };
}

function requiredBuilding(
  catalog: ContentCatalog,
  id: string
): ContentCatalog["buildings"][number] {
  const building = catalog.buildings.find(
    (candidate) => candidate.id === id
  );
  if (!building) throw new Error(`Missing building ${id}`);
  return building;
}

function requiredStackItem(
  recipe: ContentCatalog["recipes"][number],
  side: "input" | "output"
) {
  const stack = recipe[side][0];
  if (!stack) {
    throw new Error(`Material recipe ${recipe.id} needs ${side}`);
  }
  return stack.itemId;
}
