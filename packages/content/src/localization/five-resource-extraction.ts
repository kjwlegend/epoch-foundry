export const FIVE_RESOURCE_EXTRACTION_MESSAGES = {
  "zh-CN": {
    "content.building.extractor.forestry.name": "林场",
    "content.building.extractor.forestry.description":
      "2×2 专用采集设备；覆盖一处林地，每 60 tick 收获 3 个木材。",
    "content.building.extractor.surface-mine.name": "地表矿机",
    "content.building.extractor.surface-mine.description":
      "1×2 专用采集设备；覆盖一至两处同类铁、铜或煤资源并汇入单一出口。",
    "content.building.fireseed.extractor-river-clay.name": "河床采泥器",
    "content.building.fireseed.extractor-river-clay.description": "1×1 火种时代采集器，每 60 tick 产出 1 个河床黏土。",
    "content.building.fireseed.extractor-flint.name": "燧石采集架",
    "content.building.fireseed.extractor-flint.description": "1×2 火种时代采集器，每 70 tick 产出 1 个燧石。",
    "content.building.fireseed.extractor-moss-gel.name": "苔藓胶采集槽",
    "content.building.fireseed.extractor-moss-gel.description": "1×2 火种时代采集器，每 100 tick 产出 2 个苔藓胶。",
    "content.building.fireseed.extractor-salt-crystal.name": "盐晶采集台",
    "content.building.fireseed.extractor-salt-crystal.description": "2×2 火种时代采集器，每 120 tick 产出 1 个浅层盐晶。",
    "content.building.fireseed.torch.name": "火把",
    "content.building.fireseed.torch.description": "可放置的表现层照明载体；黄昏和夜间提供 4 格径向光照，不消耗燃料或电力。",
    "content.building.fireseed.campfire.name": "篝火",
    "content.building.fireseed.campfire.description": "2×2 可放置表现层照明载体；黄昏和夜间提供 7 格径向光照，不消耗燃料或电力。"
  },
  en: {
    "content.building.extractor.forestry.name": "Forestry rig",
    "content.building.extractor.forestry.description":
      "A 2×2 specialist that covers one forest and harvests 3 wood every 60 ticks.",
    "content.building.extractor.surface-mine.name": "Surface mine",
    "content.building.extractor.surface-mine.description":
      "A 1×2 specialist that combines one or two matching iron, copper, or coal sources into one output.",
    "content.building.fireseed.extractor-river-clay.name": "River-clay collector",
    "content.building.fireseed.extractor-river-clay.description": "A 1×1 Fireseed extractor producing 1 river clay every 60 ticks.",
    "content.building.fireseed.extractor-flint.name": "Flint collector",
    "content.building.fireseed.extractor-flint.description": "A 1×2 Fireseed extractor producing 1 flint every 70 ticks.",
    "content.building.fireseed.extractor-moss-gel.name": "Moss-gel trough",
    "content.building.fireseed.extractor-moss-gel.description": "A 1×2 Fireseed extractor producing 2 moss gel every 100 ticks.",
    "content.building.fireseed.extractor-salt-crystal.name": "Salt-crystal table",
    "content.building.fireseed.extractor-salt-crystal.description": "A 2×2 Fireseed extractor producing 1 salt crystal every 120 ticks.",
    "content.building.fireseed.torch.name": "Torch",
    "content.building.fireseed.torch.description": "A placeable presentation light carrier with a four-cell radial dusk and night light; it consumes no fuel or power.",
    "content.building.fireseed.campfire.name": "Campfire",
    "content.building.fireseed.campfire.description": "A 2×2 placeable presentation light carrier with a seven-cell radial dusk and night light; it consumes no fuel or power."
  }
} as const;

export type FiveResourceExtractionLocale =
  keyof typeof FIVE_RESOURCE_EXTRACTION_MESSAGES;
