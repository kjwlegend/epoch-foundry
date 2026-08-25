import {
  FIRESEED_SIX_RESOURCE_MESSAGES,
  FIVE_RESOURCE_EXTRACTION_MESSAGES,
  MATERIAL_BUILD_CATALOG_MESSAGES
} from "@fluxloom/content";
import { ADVANCED_ERA_CONTENT_MESSAGES } from "./advanced-era-content-messages";
import { FRONTIER_CONTENT_MESSAGES } from "./frontier-content-messages";

const materialTutorialIds = [
  "open-build-catalog",
  "choose-extractor",
  "place-extractor",
  "place-belt",
  "drag-belt",
  "rotate-building",
  "deliver-wood",
  "open-assets",
  "open-technology",
  "research-wood",
  "explore"
] as const;

const materialTutorialEn: Readonly<Record<string, string>> = {
  ...Object.fromEntries(materialTutorialIds.flatMap((id) => [
    [`content.tutorial.material.${id}.hint-1`, "Complete the current action once to continue."],
    [`content.tutorial.material.${id}.hint-2`, "Watch the highlighted control, placement preview, and status message."],
    [`content.tutorial.material.${id}.hint-3`, "If the line is idle, check building direction and adjacent connections."],
    [`content.tutorial.material.${id}.hint-4`, "Use Inspect to verify the nearest building or resource node state."]
  ])),
  "content.tutorial.material.open-build-catalog.instruction":
    "Gather resources and route them back to headquarters. Press B to open the build catalog.",
  "content.tutorial.material.open-build-catalog.hint-1":
    "The hammer button on the main action bar also opens the catalog.",
  "content.tutorial.material.choose-extractor.instruction":
    "Select the Basic extractor for your first resource site.",
  "content.tutorial.material.choose-extractor.hint-1":
    "Find the Basic extractor in the Gathering category.",
  "content.tutorial.material.place-extractor.instruction":
    "Place the Basic extractor directly on a discovered resource node.",
  "content.tutorial.material.place-extractor.hint-1":
    "The extractor must cover the node; a green preview means placement is valid.",
  "content.tutorial.material.place-belt.instruction":
    "Open the build catalog, choose Transport belt under Logistics, and place the first segment beside the extractor output; or press 1 to select it directly.",
  "content.tutorial.material.place-belt.hint-1":
    "The catalog path is Logistics → Transport. Press 1 to select a belt directly; its arrows show the material direction.",
  "content.tutorial.material.drag-belt.instruction":
    "Press and drag from a belt to build a continuous route quickly.",
  "content.tutorial.material.drag-belt.hint-1":
    "Start from an existing belt and drag toward headquarters.",
  "content.tutorial.material.rotate-building.instruction":
    "Keep the belt selected and press R to rotate its arrows. Extractors rotate with R too.",
  "content.tutorial.material.rotate-building.hint-1":
    "Point the extractor output and every belt arrow toward the next cell.",
  "content.tutorial.material.deliver-wood.instruction":
    "Keep the belt route pointing toward headquarters and deliver the first wood.",
  "content.tutorial.material.deliver-wood.hint-1":
    "If wood stops, inspect each belt arrow and the extractor output.",
  "content.tutorial.material.open-assets.instruction":
    "Press A to open Civilization Assets and review inventory, lines, and resource status.",
  "content.tutorial.material.open-assets.hint-1":
    "Civilization Assets separates inventory, reservations, and cumulative delivery.",
  "content.tutorial.material.open-technology.instruction":
    "Press T to open the technology tree and inspect the Fireseed research path.",
  "content.tutorial.material.open-technology.hint-1":
    "Research uses real headquarters inventory and takes simulation time.",
  "content.tutorial.material.research-wood.instruction":
    "Select and complete your first technology: Habitat reading.",
  "content.tutorial.material.research-wood.hint-1":
    "Select Habitat reading; missing wood and fiber grass are reserved from headquarters inventory.",
  "content.tutorial.material.research-wood.hint-2":
    "Research advances only while the simulation runs and pauses with the game.",
  "content.tutorial.material.explore.instruction":
    "Your first supply line is online. Keep exploring and expanding the factory."
};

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
