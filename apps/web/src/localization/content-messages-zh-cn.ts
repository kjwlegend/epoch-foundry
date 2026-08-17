import {
  FIRESEED_SIX_RESOURCE_MESSAGES,
  FIVE_RESOURCE_EXTRACTION_MESSAGES,
  MATERIAL_BUILD_CATALOG_MESSAGES
} from "@fluxloom/content";
import { ADVANCED_ERA_CONTENT_MESSAGES } from "./advanced-era-content-messages";
import { FRONTIER_CONTENT_MESSAGES } from "./frontier-content-messages";

const materialTutorialZh = Object.fromEntries(
  [
    ["choose-extractor", "选择采集器，并辨认不同轮廓的资源点。"],
    ["place-extractor", "在木材或铁矿资源点上放置采集器。"],
    ["deliver-wood", "用运输轨把木材送入研究核心。"],
    ["research-wood", "持续交付 6 个木材，完成第一项材料科技。"],
    ["explore", "向外扩张，寻找铜矿、煤层与金矿。"]
  ].flatMap(([id, instruction]) => [
    [`content.tutorial.material.${id}.instruction`, instruction],
    [`content.tutorial.material.${id}.hint-1`, "先观察资源图案和功能名称。"],
    [`content.tutorial.material.${id}.hint-2`, "采集器必须直接放在资源点上。"],
    [`content.tutorial.material.${id}.hint-3`, "运输轨箭头需要连续朝向研究核心。"],
    [`content.tutorial.material.${id}.hint-4`, "检查最近的机器，修正断路或堵塞。"]
  ])
);

export const CONTENT_MESSAGES_ZH_CN: Readonly<
  Record<string, string>
> = {
  ...ADVANCED_ERA_CONTENT_MESSAGES["zh-CN"],
  "content.item.wood.name": "木材",
  "content.item.wood.description":
    "用于早期建造与林业科技，之后可加工为木板。",
  "content.item.iron-ore.name": "铁矿",
  "content.item.iron-ore.description":
    "用于矿业、运输与储存科技，之后可加工为铁板。",
  "content.item.copper-ore.name": "铜矿",
  "content.item.copper-ore.description":
    "用于精密物流科技，之后可加工为铜线圈。",
  "content.item.coal.name": "煤",
  "content.item.coal.description":
    "按批次取得，用于缓冲、转换与深层采集科技。",
  "content.item.gold-ore.name": "金矿",
  "content.item.gold-ore.description":
    "低流量精密原料，用于高级自动化与组装科技。",
  "content.item.wood-plank.name": "木板",
  "content.item.wood-plank.description":
    "由木材厂加工木材得到的基础结构件。",
  ...FIRESEED_SIX_RESOURCE_MESSAGES["zh-CN"],
  ...FRONTIER_CONTENT_MESSAGES["zh-CN"],
  "content.resource-node.forest.name": "林地",
  "content.resource-node.forest.description":
    "每 80 tick 再生并产出 2 个木材；基础采集器可采集。",
  "content.resource-node.iron-surface.name": "地表铁矿",
  "content.resource-node.iron-surface.description":
    "每 24 tick 连续产出 1 个铁矿；基础采集器可采集。",
  "content.resource-node.copper-vein.name": "铜矿脉",
  "content.resource-node.copper-vein.description":
    "每 40 tick 连续产出 1 个铜矿；基础采集器可采集。",
  "content.resource-node.coal-layer.name": "煤层",
  "content.resource-node.coal-layer.description":
    "每 100 tick 产出一批 3 个煤；基础采集器可采集。",
  "content.resource-node.gold-surface.name": "金矿",
  "content.resource-node.gold-surface.description":
    "每 120 tick 连续产出 1 个金矿；基础采集器可低速采集。",
  "content.building.belt.name": "运输轨",
  "content.building.belt.lore-name": "材料输送轨",
  "content.building.belt.description":
    "沿箭头方向运输木材、矿物和加工部件。",
  "content.building.extractor.name": "基础采集器",
  "content.building.extractor.lore-name": "通用采集器",
  "content.building.extractor.description":
    "直接放在林地或地表资源点上，按资源自身周期和批量采集。",
  "content.building.material-converter.name": "木材厂",
  "content.building.material-converter.description":
    "把原木锯切成木板的火种时代基础加工建筑。",
  "content.building.research-core.name": "研究核心",
  "content.building.research-core.description":
    "消耗送入的基础材料，推进当前材料科技。",
  "content.recipe.saw-wood-plank.name": "锯切木板",
  "content.objective.research.wood.title": "基础构筑",
  "content.objective.research.wood.description":
    "向研究核心交付 6 个木材，为营地构筑研究提供材料。",
  "content.objective.research.wood.progress": "木材",
  "content.objective.research.iron.title": "机械基础",
  "content.objective.research.iron.description":
    "建立铁矿线路，向研究核心交付并消耗 8 个铁矿。",
  "content.objective.research.iron.progress": "铁矿",
  "content.objective.research.copper.title": "精密物流",
  "content.objective.research.copper.description":
    "扩张到铜矿脉，交付并消耗 6 个铜矿。",
  "content.objective.research.copper.progress": "铜矿",
  "content.objective.research.coal.title": "批次储存",
  "content.objective.research.coal.description":
    "观察批次供给，交付并消耗 9 个煤。",
  "content.objective.research.coal.progress": "煤",
  "content.objective.research.gold.title": "高级自动化",
  "content.objective.research.gold.description":
    "建立远端金矿线路，交付并消耗 3 个金矿。",
  "content.objective.research.gold.progress": "金矿",
  ...FIVE_RESOURCE_EXTRACTION_MESSAGES["zh-CN"],
  ...MATERIAL_BUILD_CATALOG_MESSAGES["zh-CN"],
  ...materialTutorialZh
};
