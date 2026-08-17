import {
  FIRESEED_SIX_RESOURCE_MESSAGES,
  FIVE_RESOURCE_EXTRACTION_MESSAGES,
  MATERIAL_BUILD_CATALOG_MESSAGES
} from "@fluxloom/content";
import { ADVANCED_ERA_CONTENT_MESSAGES } from "./advanced-era-content-messages";
import { FRONTIER_CONTENT_MESSAGES } from "./frontier-content-messages";

const materialTutorialEn = Object.fromEntries(
  [
    ["choose-extractor", "Select an extractor and identify resource nodes by shape."],
    ["place-extractor", "Place an extractor on a wood or iron resource node."],
    ["deliver-wood", "Route wood into the research core with transport belts."],
    ["research-wood", "Deliver 6 wood to complete the first material technology."],
    ["explore", "Expand outward to find copper, coal, and gold."]
  ].flatMap(([id, instruction]) => [
    [`content.tutorial.material.${id}.instruction`, instruction],
    [`content.tutorial.material.${id}.hint-1`, "Read the resource pattern and functional name."],
    [`content.tutorial.material.${id}.hint-2`, "An extractor must sit directly on a resource node."],
    [`content.tutorial.material.${id}.hint-3`, "Keep belt arrows continuous toward the research core."],
    [`content.tutorial.material.${id}.hint-4`, "Inspect the nearest machine and repair any break or blockage."]
  ])
);

export const CONTENT_MESSAGES_EN: Readonly<
  Record<string, string>
> = {
  ...ADVANCED_ERA_CONTENT_MESSAGES.en,
  "content.item.wood.name": "Wood",
  "content.item.wood.description":
    "Supports early construction and forestry research, then processes into planks.",
  "content.item.iron-ore.name": "Iron ore",
  "content.item.iron-ore.description":
    "Supports mining, transport, and storage research, then processes into plates.",
  "content.item.copper-ore.name": "Copper ore",
  "content.item.copper-ore.description":
    "Supports precision logistics research, then processes into coils.",
  "content.item.coal.name": "Coal",
  "content.item.coal.description":
    "A batch material for buffering, conversion, and advanced extraction research.",
  "content.item.gold-ore.name": "Gold ore",
  "content.item.gold-ore.description":
    "A low-flow precision material for advanced automation and assembly research.",
  "content.item.wood-plank.name": "Wood plank",
  "content.item.wood-plank.description":
    "A basic structural part sawn from wood by the Lumber mill.",
  ...FIRESEED_SIX_RESOURCE_MESSAGES.en,
  ...FRONTIER_CONTENT_MESSAGES.en,
  "content.resource-node.forest.name": "Forest",
  "content.resource-node.forest.description":
    "Regenerates 2 wood every 80 ticks with the basic extractor.",
  "content.resource-node.iron-surface.name": "Surface iron",
  "content.resource-node.iron-surface.description":
    "Yields 1 iron ore every 24 ticks with the basic extractor.",
  "content.resource-node.copper-vein.name": "Copper vein",
  "content.resource-node.copper-vein.description":
    "Yields 1 copper ore every 40 ticks with the basic extractor.",
  "content.resource-node.coal-layer.name": "Coal layer",
  "content.resource-node.coal-layer.description":
    "Yields a batch of 3 coal every 100 ticks with the basic extractor.",
  "content.resource-node.gold-surface.name": "Gold deposit",
  "content.resource-node.gold-surface.description":
    "Yields 1 gold ore every 120 ticks with the basic extractor.",
  "content.building.belt.name": "Transport belt",
  "content.building.belt.lore-name": "Material belt",
  "content.building.belt.description":
    "Moves wood, ore, and processed parts in the arrow direction.",
  "content.building.extractor.name": "Basic extractor",
  "content.building.extractor.lore-name": "General extractor",
  "content.building.extractor.description":
    "Place directly on a forest or surface resource; each resource keeps its own cycle and batch size.",
  "content.building.material-converter.name": "Lumber mill",
  "content.building.material-converter.description":
    "The Fireseed-era workshop that saws wood into planks.",
  "content.building.research-core.name": "Research core",
  "content.building.research-core.description":
    "Consumes delivered materials to advance the active technology.",
  "content.recipe.saw-wood-plank.name": "Saw wood plank",
  "content.objective.research.wood.title": "Construction basics",
  "content.objective.research.wood.description":
    "Deliver 6 wood to fund basic construction research.",
  "content.objective.research.wood.progress": "Wood",
  "content.objective.research.iron.title": "Mechanical foundation",
  "content.objective.research.iron.description":
    "Build an iron line and consume 8 iron ore at the research core.",
  "content.objective.research.iron.progress": "Iron ore",
  "content.objective.research.copper.title": "Precision logistics",
  "content.objective.research.copper.description":
    "Expand to a copper vein and consume 6 copper ore.",
  "content.objective.research.copper.progress": "Copper ore",
  "content.objective.research.coal.title": "Batch storage",
  "content.objective.research.coal.description":
    "Observe batch supply and consume 9 coal.",
  "content.objective.research.coal.progress": "Coal",
  "content.objective.research.gold.title": "Advanced automation",
  "content.objective.research.gold.description":
    "Build a remote gold line and consume 3 gold ore.",
  "content.objective.research.gold.progress": "Gold ore",
  ...FIVE_RESOURCE_EXTRACTION_MESSAGES.en,
  ...MATERIAL_BUILD_CATALOG_MESSAGES.en,
  ...materialTutorialEn
};
