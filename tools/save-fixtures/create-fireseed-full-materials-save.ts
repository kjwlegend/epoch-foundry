import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import {
  MVP_SIMULATION_ACHIEVEMENT_OPTIONS,
  MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
  MVP_SIMULATION_CONTENT,
  MVP_SIMULATION_TECHNOLOGY_OPTIONS
} from "@fluxloom/content";
import {
  Simulation,
  createSaveGameV12,
  encodeSaveGameV12,
  type HeadquartersStockpileState
} from "@fluxloom/sim";

const FIRESEED_ITEM_IDS = Object.freeze([
  "item.wood",
  "item.fireseed.fiber-grass",
  "item.fireseed.river-clay",
  "item.fireseed.flint",
  "item.fireseed.moss-gel",
  "item.fireseed.salt-crystal",
  "item.wood-plank"
] as const);
const FULL_AMOUNT = 999_999;
const OUTPUT_PATH = resolve(
  "outputs/player-saves/fireseed-full-materials-v12.epoch-foundry.json"
);

const simulation = new Simulation(
  20_260_823,
  MVP_SIMULATION_CONTENT,
  MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
  MVP_SIMULATION_TECHNOLOGY_OPTIONS,
  MVP_SIMULATION_ACHIEVEMENT_OPTIONS
);
const initial = simulation.toSaveGameV12();
if (!initial) throw new Error("Production simulation did not expose Save V12");

const {
  schemaVersion: _schemaVersion,
  technologyCatalogVersion: _technologyCatalogVersion,
  technologyResearch,
  technologyResearchTiming,
  achievementCatalogVersion: _achievementCatalogVersion,
  achievementState,
  headquartersStockpile,
  ...saveV8Fields
} = initial;

const fullItemSet = new Set<string>(FIRESEED_ITEM_IDS);
const onHandByItem = Object.fromEntries(
  Object.keys(headquartersStockpile.onHandByItem).map((itemId) => [
    itemId,
    fullItemSet.has(itemId) ? FULL_AMOUNT : 0
  ])
);
const cumulativeDeliveredByItem = { ...onHandByItem };
const delivered = Object.values(cumulativeDeliveredByItem).reduce(
  (total, amount) => total + amount,
  0
);
const fullStockpile: HeadquartersStockpileState = {
  ...headquartersStockpile,
  cumulativeDeliveredByItem,
  onHandByItem
};

const save = createSaveGameV12(
  {
    ...saveV8Fields,
    schemaVersion: 8,
    delivered,
    deliveredByItem: cumulativeDeliveredByItem
  },
  technologyResearch,
  technologyResearchTiming,
  achievementState,
  fullStockpile,
  MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS.composition.definition,
  MVP_SIMULATION_CONTENT,
  MVP_SIMULATION_TECHNOLOGY_OPTIONS.catalog,
  MVP_SIMULATION_ACHIEVEMENT_OPTIONS.catalog
);
const encoded = encodeSaveGameV12(
  save,
  MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS.composition.definition,
  MVP_SIMULATION_CONTENT,
  MVP_SIMULATION_TECHNOLOGY_OPTIONS.catalog,
  MVP_SIMULATION_ACHIEVEMENT_OPTIONS.catalog
);
const restored = Simulation.fromSaveGameV12(
  encoded,
  MVP_SIMULATION_CONTENT,
  MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
  MVP_SIMULATION_TECHNOLOGY_OPTIONS,
  MVP_SIMULATION_ACHIEVEMENT_OPTIONS
);
const canonical = restored.serializeSaveGameV12();
if (!canonical) throw new Error("Generated save did not round-trip through Runtime");

const amounts = new Map(
  restored.headquartersStockpileSnapshot().items.map((item) => [
    item.itemId,
    item.available
  ])
);
for (const itemId of FIRESEED_ITEM_IDS) {
  if (amounts.get(itemId) !== FULL_AMOUNT) {
    throw new Error(`Generated save has the wrong ${itemId} balance`);
  }
}

const envelope = {
  format: "fluxloom-save-export",
  exportVersion: 1,
  slotName: "火种时代 · 满物资",
  save: JSON.parse(canonical) as unknown
};

await mkdir(dirname(OUTPUT_PATH), { recursive: true });
await writeFile(OUTPUT_PATH, `${JSON.stringify(envelope, null, 2)}\n`, "utf8");
console.log(JSON.stringify({
  outputPath: OUTPUT_PATH,
  schemaVersion: 12,
  eraId: restored.civilizationSnapshot()?.activeEraId ?? null,
  amountPerItem: FULL_AMOUNT,
  itemIds: FIRESEED_ITEM_IDS
}, null, 2));
