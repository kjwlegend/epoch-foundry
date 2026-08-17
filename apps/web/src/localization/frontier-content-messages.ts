const FRONTIER_ITEM_NAMES = {
  limestone: ["石灰岩", "Limestone"],
  "quartz-sand": ["石英砂", "Quartz sand"],
  "sulfur-clay": ["硫质黏土", "Sulfur clay"],
  hardwood: ["硬木", "Hardwood"],
  "mineral-fiber": ["矿物纤维", "Mineral fiber"],
  "iron-plate": ["铁板", "Iron plate"],
  quicklime: ["生石灰", "Quicklime"],
  "glass-blank": ["玻璃坯", "Glass blank"],
  "sulfur-compound": ["硫化合物", "Sulfur compound"],
  "hardwood-plank": ["硬木板", "Hardwood plank"],
  "woven-mineral-cloth": ["矿物织布", "Woven mineral cloth"],
  "structural-frame": ["结构框架", "Structural frame"],
  "mechanical-part": ["机械部件", "Mechanical part"],
  "glass-tube": ["玻璃管", "Glass tube"],
  "bearing-set": ["轴承组", "Bearing set"],
  "fastener-set": ["紧固件组", "Fastener set"],
  "reinforced-panel": ["加固面板", "Reinforced panel"],
  "pump-core": ["泵芯", "Pump core"],
  "gear-train": ["齿轮组", "Gear train"],
  "pressure-seal": ["压力密封件", "Pressure seal"],
  "survey-lens": ["勘测镜组", "Survey lens"],
  "buffer-cassette": ["缓冲匣", "Buffer cassette"],
  "outpost-service-kit": ["前哨服务包", "Outpost service kit"],
  "settlement-beam": ["聚居地梁架", "Settlement beam"],
  "service-conduit": ["服务管线", "Service conduit"],
  "water-tank": ["蓄水罐", "Water tank"],
  "roadbed-slab": ["路基层板", "Roadbed slab"],
  "repair-crate": ["维修物资箱", "Repair crate"],
  "frontier-charter": ["拓荒宪章", "Frontier charter"],
  "land-survey-map": ["土地勘测图", "Land survey map"],
  "workshop-permit": ["工坊许可", "Workshop permit"],
  "field-medicine-kit": ["野外医疗包", "Field medicine kit"],
  "settlement-archive": ["聚居地档案", "Settlement archive"]
} as const;

const FRONTIER_NODE_NAMES = {
  limestone: ["石灰岩台地", "Limestone deposit"],
  "quartz-sand": ["石英砂床", "Quartz-sand bed"],
  "sulfur-clay": ["硫质黏土床", "Sulfur-clay bed"],
  hardwood: ["硬木林", "Hardwood grove"],
  "mineral-fiber": ["矿物纤维脉", "Mineral-fiber vein"]
} as const;

const FRONTIER_BUILDING_NAMES = {
  "frontier-quarry": ["拓荒采石场", "Frontier quarry"],
  "ore-smelter": ["矿石冶炼炉", "Ore smelter"],
  "lime-kiln": ["石灰窑", "Lime kiln"],
  glassworks: ["玻璃工坊", "Glassworks"],
  "fiber-loom": ["矿纤织机", "Mineral-fiber loom"],
  "frame-assembler": ["框架组装机", "Frame assembler"],
  "mechanical-workshop": ["机械工坊", "Mechanical workshop"],
  "precision-bench": ["精密工作台", "Precision bench"],
  "frontier-laboratory": ["拓荒实验室", "Frontier laboratory"],
  "roadworks-yard": ["道路工程场", "Roadworks yard"],
  "frontier-civic-hall": ["拓荒议事厅", "Frontier civic hall"],
  "extractor-quartz-sand": ["石英砂专用采集站", "Quartz-sand extractor"],
  "extractor-sulfur-clay": ["硫质黏土专用采集站", "Sulfur-clay extractor"],
  "extractor-hardwood": ["硬木专用采集站", "Hardwood extractor"],
  "extractor-mineral-fiber": ["矿物纤维专用采集站", "Mineral-fiber extractor"],
  "enclosed-lantern": ["封火风灯", "Enclosed lantern"]
} as const;

export const FRONTIER_CONTENT_MESSAGES = Object.freeze({
  "zh-CN": frontierMessages(0),
  en: frontierMessages(1)
});

function frontierMessages(localeIndex: 0 | 1): Readonly<Record<string, string>> {
  const entries: Array<readonly [string, string]> = [];
  for (const [slug, names] of Object.entries(FRONTIER_ITEM_NAMES)) {
    const name = names[localeIndex];
    entries.push(
      [`content.item.frontier.${slug}.name`, name],
      [`content.item.frontier.${slug}.description`, localeIndex === 0
        ? `拓荒时代生产网络中的${name}。`
        : `${name} in the Frontier production network.`],
      [`content.recipe.frontier.${slug}.name`, localeIndex === 0
        ? `制造${name}`
        : `Produce ${name}`]
    );
  }
  for (const [slug, names] of Object.entries(FRONTIER_NODE_NAMES)) {
    const nodeName = names[localeIndex];
    const itemName = FRONTIER_ITEM_NAMES[
      slug as keyof typeof FRONTIER_NODE_NAMES
    ][localeIndex];
    entries.push(
      [`content.resource-node.frontier.${slug}.name`, nodeName],
      [`content.resource-node.frontier.${slug}.description`, localeIndex === 0
        ? `可由匹配的采集建筑开采并产出${itemName}。`
        : `Yields ${itemName} through its matching extractor.`]
    );
  }
  for (const [slug, names] of Object.entries(FRONTIER_BUILDING_NAMES)) {
    const name = names[localeIndex];
    entries.push(
      [`content.building.frontier.${slug}.name`, name],
      [`content.building.frontier.${slug}.description`, localeIndex === 0
        ? `${name}；占格、端口和可选配方均以当前公开内容为准。`
        : `${name}; footprint, ports, and recipes follow the current public content.`]
    );
  }
  return Object.freeze(Object.fromEntries(entries));
}
