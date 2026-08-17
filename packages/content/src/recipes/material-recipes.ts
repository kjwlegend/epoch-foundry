import type { RecipeDefinition } from "../content-model";

export const MATERIAL_RECIPES: readonly RecipeDefinition[] = [
  {
    id: "recipe.saw-wood-plank",
    nameKey: "content.recipe.saw-wood-plank.name",
    input: [{ itemId: "item.wood", amount: 1 }],
    output: [{ itemId: "item.wood-plank", amount: 1 }],
    durationTicks: 40,
    processorBuildingIds: [
      "building.processor.material-converter"
    ]
  }
];
