import type {
  AchievementBackfillPolicy,
  AchievementCatalog,
  AchievementCategoryId,
  AchievementConditionDefinition,
  AchievementDefinition,
  AchievementId
} from "@fluxloom/sim";
import { validateAchievementCatalog } from "../validation/achievement-catalog-validation";

const FIRST = "achievement-category.first-spark" as const;
const FLOW = "achievement-category.flowing-world" as const;
const EARTH = "achievement-category.earth-gifts" as const;
const ENGINEERING = "achievement-category.engineering-web" as const;
const DIAGNOSE = "achievement-category.diagnose-and-recover" as const;
const KNOWLEDGE = "achievement-category.knowledge-fire" as const;

const DEFINITIONS: readonly AchievementDefinition[] = [
  achievement("achievement.first.belt-placed", 1, "第一条脉络", "First Thread", "first-belt-placed", "第一段传送带让物资第一次拥有了自己的道路。", FIRST, event("event.building-placed", { buildingId: "building.belt" }), "current-state-only"),
  achievement("achievement.first.extractor-placed", 2, "向大地伸手", "Reaching into the Earth", "first-extractor-placed", "第一台采集器落下，文明开始主动索取世界的馈赠。", FIRST, event("event.building-placed", { runtimeKind: "extractor" }), "current-state-only"),
  achievement("achievement.first.item-extracted", 3, "第一捧原料", "First Raw Material", "first-item-extracted", "机器第一次替人类从大地中取回原料。", FIRST, event("event.item-extracted"), "no-backfill"),
  achievement("achievement.first.item-delivered", 4, "抵达之物", "The First Arrival", "first-item-delivered", "第一件物资抵达需求端，线路第一次拥有了目的。", FIRST, event("event.item-delivered"), "current-state-only"),
  achievement("achievement.first.processor-placed", 5, "火边的工位", "A Workbench by the Fire", "first-processor-placed", "第一台加工设备宣告原料不必保持它原来的模样。", FIRST, event("event.building-placed", { runtimeKind: "tuner" }), "current-state-only"),
  achievement("achievement.first.recipe-started", 6, "配方开始转动", "Recipe in Motion", "first-recipe-started", "机器吞入第一份原料，新的材料正在形成。", FIRST, event("event.recipe-started"), "no-backfill"),
  achievement("achievement.first.recipe-completed", 7, "造物初成", "First Making", "first-recipe-completed", "第一道加工完成，文明第一次制造了自然界没有直接交付的东西。", FIRST, event("event.recipe-completed"), "no-backfill"),
  achievement("achievement.first.building-rotated", 9, "转向世界", "Turn toward the World", "first-building-rotated", "一次转向让端口与道路重新对齐。", FIRST, event("event.building-rotated"), "no-backfill"),
  achievement("achievement.first.output-recovered", 12, "重新流动", "Flow Restored", "first-output-recovered", "堵住的出口再次流动，故障第一次被理解而不是被绕开。", FIRST, condition("state-transition", "transition.output-blocked-to-unblocked"), "no-backfill"),
  achievement("achievement.first.research-selected", 14, "选择一个问题", "Choose a Question", "first-research-selected", "文明第一次决定下一束知识之火应照向何处。", FIRST, event("event.technology-selection-changed"), "current-state-only"),
  achievement("achievement.first.research-contribution", 15, "知识有了重量", "Knowledge Has Weight", "first-research-contribution", "第一份材料被投入研究，知识开始拥有真实成本。", FIRST, event("event.technology-contribution-accepted"), "current-state-only"),
  achievement("achievement.first.technology-completed", 16, "第一束知识之火", "First Flame of Knowledge", "first-technology-completed", "第一项研究完成，文明开始主动改变自己的可能性。", FIRST, event("event.technology-completed"), "current-state-only"),
  achievement("achievement.first.content-unlocked", 17, "新的可能", "A New Possibility", "first-content-unlocked", "新的建筑或能力第一次因知识而进入文明的手中。", FIRST, event("event.content-unlocked", { excludeInitiallyUnlocked: true }), "current-state-only"),
  achievement("achievement.first.hq-awakened", 18, "火种核心苏醒", "The Fireseed Awakens", "first-hq-awakened", "总部第一次回应供给，沉睡的文明核心重新发出光。", FIRST, event("event.headquarters-level-completed", { levelId: "headquarters-level.fireseed.awakened" }), "current-state-only"),
  achievement("achievement.first.construction-started", 19, "第一处工地", "First Construction", "first-construction-started", "文明第一次把物资承诺变成尚未完成的世界结构。", FIRST, event("event.construction-started"), "current-state-only"),
  achievement("achievement.first.outpost-established", 20, "远方有了名字", "A Name in the Distance", "first-outpost-established", "第一座前哨完成，地图上的远方开始属于一条真实供给线。", FIRST, event("event.settlement-stage-completed", { settlementId: "settlement.mvp.outpost-01" }), "current-state-only"),
  achievement("achievement.first.supply-qualified", 21, "供给成为承诺", "Supply Becomes a Promise", "first-supply-qualified", "一次交付变成持续供给，聚落第一次可以依赖工厂。", FIRST, event("event.settlement-supply-qualified"), "current-state-only"),
  achievement("achievement.first.era-qualified", 22, "站在时代门前", "At the Threshold", "first-era-qualified", "所有自动事实第一次同时成立，但迈步仍等待玩家确认。", FIRST, event("event.era-qualified", { eraId: "era.frontier" }), "current-state-only"),
  achievement("achievement.first.era-authorized", 23, "亲手翻过一页", "Turn the Page", "first-era-authorized", "玩家亲自确认，文明才把资格变成决定。", FIRST, event("event.era-transition-authorized", { fromEraId: "era.fireseed", toEraId: "era.frontier" }), "current-state-only"),
  achievement("achievement.first.frontier-activated", 24, "拓荒时代", "The Frontier Age", "first-frontier-activated", "火种、总部、前哨与供给在同一刻汇成了新的时代。", FIRST, event("event.era-activated", { eraId: "era.frontier" }), "current-state-only"),
  achievement("achievement.logistics.belt-world-peak.1", 25, "第一条脉络", "World Belt Peak 1", "logistics-belt-world-peak-1", "同一座工厂中，1段有效传送带把分散的生产变成一张可依赖的网络。", FLOW, threshold("peak-threshold", "stats.peak-valid-building-count-by-id", 1, "belt-segments", { buildingId: "building.belt" }), "current-state-only"),
  achievement("achievement.logistics.belt-world-peak.10", 26, "火种相连", "World Belt Peak 10", "logistics-belt-world-peak-10", "同一座工厂中，10段有效传送带把分散的生产变成一张可依赖的网络。", FLOW, threshold("peak-threshold", "stats.peak-valid-building-count-by-id", 10, "belt-segments", { buildingId: "building.belt" }), "current-state-only"),
  achievement("achievement.logistics.belt-world-peak.50", 27, "林间长线", "World Belt Peak 50", "logistics-belt-world-peak-50", "同一座工厂中，50段有效传送带把分散的生产变成一张可依赖的网络。", FLOW, threshold("peak-threshold", "stats.peak-valid-building-count-by-id", 50, "belt-segments", { buildingId: "building.belt" }), "current-state-only"),
  achievement("achievement.logistics.belt-world-peak.100", 28, "百格工路", "World Belt Peak 100", "logistics-belt-world-peak-100", "同一座工厂中，100段有效传送带把分散的生产变成一张可依赖的网络。", FLOW, threshold("peak-threshold", "stats.peak-valid-building-count-by-id", 100, "belt-segments", { buildingId: "building.belt" }), "current-state-only"),
  achievement("achievement.logistics.delivered-total.1", 39, "第一件抵达", "Delivered 1", "logistics-delivered-total-1", "需求端累计接收了1件真实物资，工厂的规模开始由结果而非机器数量说明。", FLOW, threshold("counter-threshold", "stats.delivered-total", 1, "items"), "current-state-only"),
  achievement("achievement.logistics.delivered-total.100", 40, "交付 100", "Delivered 100", "logistics-delivered-total-100", "需求端累计接收了100件真实物资，工厂的规模开始由结果而非机器数量说明。", FLOW, threshold("counter-threshold", "stats.delivered-total", 100, "items"), "current-state-only"),
  achievement("achievement.logistics.delivered-total.1000", 41, "交付 1,000", "Delivered 1000", "logistics-delivered-total-1000", "需求端累计接收了1,000件真实物资，工厂的规模开始由结果而非机器数量说明。", FLOW, threshold("counter-threshold", "stats.delivered-total", 1000, "items"), "current-state-only"),
  achievement("achievement.logistics.delivered-distinct.2", 44, "2种抵达", "2 Delivered Materials", "logistics-delivered-distinct-2", "2种不同物资都找到了合法需求端，物流开始承担材料之间的差异。", FLOW, threshold("set-completion", "stats.distinct-delivered-item-ids", 2, "item-types"), "current-state-only"),
  achievement("achievement.logistics.delivered-distinct.3", 45, "3种抵达", "3 Delivered Materials", "logistics-delivered-distinct-3", "3种不同物资都找到了合法需求端，物流开始承担材料之间的差异。", FLOW, threshold("set-completion", "stats.distinct-delivered-item-ids", 3, "item-types"), "current-state-only"),
  achievement("achievement.logistics.delivered-distinct.6", 46, "6种抵达", "6 Delivered Materials", "logistics-delivered-distinct-6", "6种不同物资都找到了合法需求端，物流开始承担材料之间的差异。", FLOW, threshold("set-completion", "stats.distinct-delivered-item-ids", 6, "item-types"), "current-state-only"),
  achievement("achievement.gather.item-wood.1", 51, "初识木材", "Wood 1", "gather-item-wood-1", "第一份木材离开自然节点，进入文明的材料循环。", EARTH, extracted("item.wood"), "no-backfill"),
  achievement("achievement.gather.fiber-grass.1", 55, "初识纤维草", "Fiber Grass 1", "gather-fiber-grass-1", "第一份纤维草离开自然节点，进入文明的材料循环。", EARTH, extracted("item.fireseed.fiber-grass"), "no-backfill"),
  achievement("achievement.gather.river-clay.1", 59, "初识河床黏土", "River Clay 1", "gather-river-clay-1", "第一份河床黏土离开自然节点，进入文明的材料循环。", EARTH, extracted("item.fireseed.river-clay"), "no-backfill"),
  achievement("achievement.gather.flint.1", 63, "初识燧石", "Flint 1", "gather-flint-1", "第一份燧石离开自然节点，进入文明的材料循环。", EARTH, extracted("item.fireseed.flint"), "no-backfill"),
  achievement("achievement.gather.moss-gel.1", 67, "初识苔藓胶", "Moss Gel 1", "gather-moss-gel-1", "第一份苔藓胶离开自然节点，进入文明的材料循环。", EARTH, extracted("item.fireseed.moss-gel"), "no-backfill"),
  achievement("achievement.gather.salt-crystal.1", 71, "初识盐晶", "Salt Crystal 1", "gather-salt-crystal-1", "第一份盐晶离开自然节点，进入文明的材料循环。", EARTH, extracted("item.fireseed.salt-crystal"), "no-backfill"),
  achievement("achievement.gather.fireseed-six-set.1", 75, "六种大地馈赠", "Six Fireseed Materials 1 Each", "gather-fireseed-six-set-1", "火种时代的六种自然原料都至少被采集1份，地图从未知变成了资源知识。", EARTH, threshold("set-completion", "stats.item-extracted-set-min", 1, "minimum-each", { itemIds: ["item.wood", "item.fireseed.fiber-grass", "item.fireseed.river-clay", "item.fireseed.flint", "item.fireseed.moss-gel", "item.fireseed.salt-crystal"] }), "no-backfill"),
  achievement("achievement.engineering.building-diversity.3", 126, "3类建筑协作", "3 Building Types", "engineering-building-diversity-3", "3种不同建筑在同一世界共同工作，工厂开始形成分工。", ENGINEERING, threshold("set-completion", "state.distinct-valid-building-definition-ids", 3, "building-types"), "current-state-only", "cross-era"),
  achievement("achievement.diagnose.no-block-400", 152, "连续畅通 20 秒", "Twenty Seconds Clear", "diagnose-no-block-400", "产线在 20 秒观察期内保持真实产出，且没有发生输出堵塞。", DIAGNOSE, { ...condition("qualified-window", "window.no-output-blocked"), durationTicks: 400, resetOn: ["building.output-blocked", "no-output-in-window"], filter: { requiresAtLeastOneOutputInWindow: true }, unit: "qualified-window" }, "no-backfill"),
  achievement("achievement.technology.switch-retains-progress", 159, "知识不会遗失", "Knowledge Retained", "technology-switch-retains-progress", "知识不会遗失让科技树成为材料、选择与时间共同构成的道路。", KNOWLEDGE, { ...condition("compound", "sequence.research-switch-progress-retained", { requiresContributedSourceTechnology: true, requiresDifferentTargetTechnology: true }), unit: "boolean" }, "no-backfill")
];

export const ACHIEVEMENT_CURRENT_EXECUTABLE_V1: AchievementCatalog =
  validateAchievementCatalog({
    version: "achievement.current-executable.v1",
    categories: [
      category(FIRST, "achievement.category.first-spark", 1, 20),
      category(FLOW, "achievement.category.flowing-world", 2, 10),
      category(EARTH, "achievement.category.earth-gifts", 3, 7),
      category(ENGINEERING, "achievement.category.engineering-web", 5, 1),
      category(DIAGNOSE, "achievement.category.diagnose-and-recover", 6, 1),
      category(KNOWLEDGE, "achievement.category.knowledge-fire", 7, 1)
    ],
    definitions: DEFINITIONS
  });

export const MVP_SIMULATION_ACHIEVEMENT_OPTIONS = Object.freeze({
  catalog: ACHIEVEMENT_CURRENT_EXECUTABLE_V1
});

function achievement(
  achievementId: AchievementId,
  deterministicOrder: number,
  zhCN: string,
  en: string,
  key: string,
  chronicle: string,
  categoryId: AchievementCategoryId,
  achievementCondition: AchievementConditionDefinition,
  backfillPolicy: AchievementBackfillPolicy,
  eraId = "era.fireseed"
): AchievementDefinition {
  return Object.freeze({
    achievementId,
    deterministicOrder,
    labels: Object.freeze({ zhCN, en }),
    localizationKey: `achievement.${key}.name`,
    chronicleEntryKey: `achievement.${key}.chronicle`,
    chronicleText: Object.freeze({ zhCN: chronicle, en: null }),
    categoryId,
    eraId,
    scope: "world",
    visibility: "revealed",
    authorityTier: "CURRENT-EXECUTABLE",
    condition: Object.freeze(achievementCondition),
    backfillPolicy
  });
}

function category(
  categoryId: AchievementCategoryId,
  localizationKey: string,
  deterministicOrder: number,
  definitionCount: number
) {
  return Object.freeze({ categoryId, localizationKey, deterministicOrder, definitionCount });
}

function condition(
  conditionKind: AchievementConditionDefinition["conditionKind"],
  metricId: string,
  filter: Readonly<Record<string, unknown>> = {}
): AchievementConditionDefinition {
  return { conditionKind, metricId, source: metricId, filter, threshold: 1, unit: "count" };
}

function event(metricId: string, filter: Readonly<Record<string, unknown>> = {}) {
  return condition("event-first", metricId, filter);
}

function threshold(
  conditionKind: AchievementConditionDefinition["conditionKind"],
  metricId: string,
  value: number,
  unit: string,
  filter: Readonly<Record<string, unknown>> = {}
): AchievementConditionDefinition {
  return { conditionKind, metricId, source: metricId, filter, threshold: value, unit };
}

function extracted(itemId: string) {
  return threshold("counter-threshold", "stats.item-extracted-by-item", 1, "items", { itemId });
}
