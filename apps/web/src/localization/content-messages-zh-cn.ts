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

const materialTutorialZh: Readonly<Record<string, string>> = {
  ...Object.fromEntries(materialTutorialIds.flatMap((id) => [
    [`content.tutorial.material.${id}.hint-1`, "按当前步骤完成一次真实操作即可继续。"],
    [`content.tutorial.material.${id}.hint-2`, "观察高亮按钮、格位预览和状态提示。"],
    [`content.tutorial.material.${id}.hint-3`, "如果线路没有运行，检查建筑方向和相邻连接。"],
    [`content.tutorial.material.${id}.hint-4`, "打开检查工具，确认最近建筑或资源点的状态。"]
  ])),
  "content.tutorial.material.open-build-catalog.instruction":
    "把资源采集后送回大本营。先按 B 打开建造目录。",
  "content.tutorial.material.open-build-catalog.hint-1":
    "主操作栏左侧的锤子按钮也能打开建造目录。",
  "content.tutorial.material.choose-extractor.instruction":
    "选择基础采集器，准备建立第一处采集点。",
  "content.tutorial.material.choose-extractor.hint-1":
    "在采集分类中选择基础采集器。",
  "content.tutorial.material.place-extractor.instruction":
    "把基础采集器放在一个已发现的资源点上。",
  "content.tutorial.material.place-extractor.hint-1":
    "采集器必须覆盖资源点，绿色预览表示可以放置。",
  "content.tutorial.material.place-belt.instruction":
    "打开建造目录，进入“物流”分类选择运输轨（传送带），在采集器出口旁放下第一段；也可以直接按 1 快速选择。",
  "content.tutorial.material.place-belt.hint-1":
    "目录路径是“物流 → 运输”；数字键 1 会直接选择运输轨，箭头表示物资移动方向。",
  "content.tutorial.material.drag-belt.instruction":
    "按住并拖动运输轨，快速铺出连续线路。",
  "content.tutorial.material.drag-belt.hint-1":
    "从已有运输轨开始拖向大本营，线路会连续延伸。",
  "content.tutorial.material.rotate-building.instruction":
    "选中运输轨，按 R 调整箭头方向。采集器也可用 R 旋转。",
  "content.tutorial.material.rotate-building.hint-1":
    "让采集器出口和运输轨箭头朝向下一格。",
  "content.tutorial.material.deliver-wood.instruction":
    "让运输轨连续指向大本营，送达第一份木材。",
  "content.tutorial.material.deliver-wood.hint-1":
    "如果木材停住，检查每一段运输轨的箭头和出口。",
  "content.tutorial.material.open-assets.instruction":
    "按 A 打开文明物资库，查看库存、产线与资源状态。",
  "content.tutorial.material.open-assets.hint-1":
    "文明物资库会区分库存、预留和累计交付。",
  "content.tutorial.material.open-technology.instruction":
    "按 T 打开科技树，查看火种时代的研究路线。",
  "content.tutorial.material.open-technology.hint-1":
    "科技需要大本营库存中的真实物资和研究时间。",
  "content.tutorial.material.research-wood.instruction":
    "选择并完成第一项科技：生境辨识。",
  "content.tutorial.material.research-wood.hint-1":
    "先选择生境辨识；缺少的木材和纤维草会从大本营库存预留。",
  "content.tutorial.material.research-wood.hint-2":
    "研究只在模拟运行时推进，暂停游戏也会暂停研究。",
  "content.tutorial.material.explore.instruction":
    "第一条补给线已经建立，继续探索并扩张你的工厂。"
};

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
