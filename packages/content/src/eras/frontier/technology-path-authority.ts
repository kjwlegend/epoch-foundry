import type { TechnologyPathNode } from "../../technologies/technology-path-model";

export const FRONTIER_TECHNOLOGY_PATH_NODES:
  readonly TechnologyPathNode[] = [
    {
      "deterministicOrder": 28,
      "technologyId": "technology.frontier.gather.01-surface-prospecting",
      "localizationKey": "content.technology.frontier.gather.01-surface-prospecting.name",
      "labels": {
        "zh-CN": "地表勘探",
        "en": null
      },
      "eraId": "era.frontier",
      "eraLabel": {
        "zh-CN": "拓荒",
        "en": null
      },
      "branchId": "gathering",
      "branchLabel": {
        "zh-CN": "采集",
        "en": null
      },
      "tier": 1,
      "prerequisiteIds": [
        "technology.fireseed.gather.07-fireseed-resource-science"
      ],
      "revealCondition": {
        "zh-CN": "拓荒时代激活后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.frontier.limestone",
          "amount": 4
        },
        {
          "itemId": "item.iron-ore",
          "amount": 6
        }
      ],
      "grants": {
        "buildingIds": [
          "building.extractor.surface-mine"
        ],
        "recipeIds": [],
        "itemIds": [
          "item.frontier.limestone",
          "item.iron-ore"
        ],
        "capabilityIds": [
          "capability.frontier.gather.01"
        ],
        "projectIds": [],
        "objectiveIds": [],
        "settlementIds": []
      },
      "authorityTier": "HOLD",
      "blockers": [
        "era-bootstrap-material-self-cycle"
      ],
      "runtimePublicationAllowed": false,
      "source": {
        "workbookSheet": "科技清单",
        "workbookRow": 33,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样稳定取得拓荒时代更稀有或更难覆盖的资源？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 29,
      "technologyId": "technology.frontier.gather.02-iron-recognition",
      "localizationKey": "content.technology.frontier.gather.02-iron-recognition.name",
      "labels": {
        "zh-CN": "铁矿识别",
        "en": null
      },
      "eraId": "era.frontier",
      "eraLabel": {
        "zh-CN": "拓荒",
        "en": null
      },
      "branchId": "gathering",
      "branchLabel": {
        "zh-CN": "采集",
        "en": null
      },
      "tier": 2,
      "prerequisiteIds": [
        "technology.frontier.gather.01-surface-prospecting"
      ],
      "revealCondition": {
        "zh-CN": "完成地表勘探后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.iron-ore",
          "amount": 6
        },
        {
          "itemId": "item.frontier.limestone",
          "amount": 8
        }
      ],
      "grants": {
        "buildingIds": [
          "building.frontier.extractor-quartz-sand"
        ],
        "recipeIds": [],
        "itemIds": [
          "item.frontier.quartz-sand"
        ],
        "capabilityIds": [
          "capability.frontier.gather.02"
        ],
        "projectIds": [],
        "objectiveIds": [],
        "settlementIds": []
      },
      "authorityTier": "ROADMAP-VISIBLE",
      "blockers": [
        "research-command-unavailable",
        "runtime-technology-definition-unavailable"
      ],
      "runtimePublicationAllowed": false,
      "source": {
        "workbookSheet": "科技清单",
        "workbookRow": 34,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样稳定取得拓荒时代更稀有或更难覆盖的资源？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 30,
      "technologyId": "technology.frontier.gather.03-limestone-quarrying",
      "localizationKey": "content.technology.frontier.gather.03-limestone-quarrying.name",
      "labels": {
        "zh-CN": "石灰岩采掘",
        "en": null
      },
      "eraId": "era.frontier",
      "eraLabel": {
        "zh-CN": "拓荒",
        "en": null
      },
      "branchId": "gathering",
      "branchLabel": {
        "zh-CN": "采集",
        "en": null
      },
      "tier": 3,
      "prerequisiteIds": [
        "technology.frontier.gather.02-iron-recognition"
      ],
      "revealCondition": {
        "zh-CN": "完成铁矿识别后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.frontier.mechanical-part",
          "amount": 8
        },
        {
          "itemId": "item.frontier.quartz-sand",
          "amount": 10
        }
      ],
      "grants": {
        "buildingIds": [
          "building.frontier.extractor-sulfur-clay"
        ],
        "recipeIds": [],
        "itemIds": [
          "item.frontier.sulfur-clay"
        ],
        "capabilityIds": [
          "capability.frontier.gather.03"
        ],
        "projectIds": [],
        "objectiveIds": [],
        "settlementIds": []
      },
      "authorityTier": "ROADMAP-VISIBLE",
      "blockers": [
        "research-command-unavailable",
        "runtime-technology-definition-unavailable"
      ],
      "runtimePublicationAllowed": false,
      "source": {
        "workbookSheet": "科技清单",
        "workbookRow": 35,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样稳定取得拓荒时代更稀有或更难覆盖的资源？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 31,
      "technologyId": "technology.frontier.gather.04-quartz-screening",
      "localizationKey": "content.technology.frontier.gather.04-quartz-screening.name",
      "labels": {
        "zh-CN": "石英砂筛选",
        "en": null
      },
      "eraId": "era.frontier",
      "eraLabel": {
        "zh-CN": "拓荒",
        "en": null
      },
      "branchId": "gathering",
      "branchLabel": {
        "zh-CN": "采集",
        "en": null
      },
      "tier": 4,
      "prerequisiteIds": [
        "technology.frontier.gather.03-limestone-quarrying",
        "technology.frontier.research.03-glass-forming"
      ],
      "revealCondition": {
        "zh-CN": "完成石灰岩采掘后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.frontier.sulfur-compound",
          "amount": 10
        },
        {
          "itemId": "item.frontier.bearing-set",
          "amount": 12
        }
      ],
      "grants": {
        "buildingIds": [
          "building.frontier.extractor-hardwood",
          "building.frontier.frontier-quarry"
        ],
        "recipeIds": [],
        "itemIds": [
          "item.frontier.hardwood"
        ],
        "capabilityIds": [
          "capability.frontier.gather.04"
        ],
        "projectIds": [],
        "objectiveIds": [],
        "settlementIds": []
      },
      "authorityTier": "ROADMAP-VISIBLE",
      "blockers": [
        "research-command-unavailable",
        "runtime-technology-definition-unavailable"
      ],
      "runtimePublicationAllowed": false,
      "source": {
        "workbookSheet": "科技清单",
        "workbookRow": 36,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样稳定取得拓荒时代更稀有或更难覆盖的资源？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 32,
      "technologyId": "technology.frontier.gather.05-sulfur-clay-handling",
      "localizationKey": "content.technology.frontier.gather.05-sulfur-clay-handling.name",
      "labels": {
        "zh-CN": "硫质黏土处理",
        "en": null
      },
      "eraId": "era.frontier",
      "eraLabel": {
        "zh-CN": "拓荒",
        "en": null
      },
      "branchId": "gathering",
      "branchLabel": {
        "zh-CN": "采集",
        "en": null
      },
      "tier": 5,
      "prerequisiteIds": [
        "technology.frontier.gather.04-quartz-screening"
      ],
      "revealCondition": {
        "zh-CN": "完成石英砂筛选后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.frontier.quicklime",
          "amount": 12
        },
        {
          "itemId": "item.frontier.glass-tube",
          "amount": 14
        },
        {
          "itemId": "item.frontier.reinforced-panel",
          "amount": 16
        }
      ],
      "grants": {
        "buildingIds": [
          "building.frontier.extractor-mineral-fiber"
        ],
        "recipeIds": [],
        "itemIds": [
          "item.frontier.mineral-fiber"
        ],
        "capabilityIds": [
          "capability.frontier.gather.05"
        ],
        "projectIds": [],
        "objectiveIds": [],
        "settlementIds": []
      },
      "authorityTier": "ROADMAP-VISIBLE",
      "blockers": [
        "research-command-unavailable",
        "runtime-technology-definition-unavailable"
      ],
      "runtimePublicationAllowed": false,
      "source": {
        "workbookSheet": "科技清单",
        "workbookRow": 37,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样稳定取得拓荒时代更稀有或更难覆盖的资源？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 33,
      "technologyId": "technology.frontier.gather.06-hardwood-management",
      "localizationKey": "content.technology.frontier.gather.06-hardwood-management.name",
      "labels": {
        "zh-CN": "硬木经营",
        "en": null
      },
      "eraId": "era.frontier",
      "eraLabel": {
        "zh-CN": "拓荒",
        "en": null
      },
      "branchId": "gathering",
      "branchLabel": {
        "zh-CN": "采集",
        "en": null
      },
      "tier": 6,
      "prerequisiteIds": [
        "technology.frontier.gather.05-sulfur-clay-handling"
      ],
      "revealCondition": {
        "zh-CN": "完成硫质黏土处理后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.frontier.mineral-fiber",
          "amount": 14
        },
        {
          "itemId": "item.frontier.glass-tube",
          "amount": 16
        },
        {
          "itemId": "item.frontier.pump-core",
          "amount": 18
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [],
        "itemIds": [],
        "capabilityIds": [
          "capability.frontier.gather.06"
        ],
        "projectIds": [],
        "objectiveIds": [],
        "settlementIds": []
      },
      "authorityTier": "ROADMAP-VISIBLE",
      "blockers": [
        "research-command-unavailable",
        "runtime-technology-definition-unavailable"
      ],
      "runtimePublicationAllowed": false,
      "source": {
        "workbookSheet": "科技清单",
        "workbookRow": 38,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样稳定取得拓荒时代更稀有或更难覆盖的资源？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 34,
      "technologyId": "technology.frontier.gather.07-frontier-resource-atlas",
      "localizationKey": "content.technology.frontier.gather.07-frontier-resource-atlas.name",
      "labels": {
        "zh-CN": "拓荒资源谱",
        "en": null
      },
      "eraId": "era.frontier",
      "eraLabel": {
        "zh-CN": "拓荒",
        "en": null
      },
      "branchId": "gathering",
      "branchLabel": {
        "zh-CN": "采集",
        "en": null
      },
      "tier": 7,
      "prerequisiteIds": [
        "technology.frontier.build.06-regional-storage",
        "technology.frontier.gather.06-hardwood-management"
      ],
      "revealCondition": {
        "zh-CN": "完成硬木经营后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.frontier.iron-plate",
          "amount": 16
        },
        {
          "itemId": "item.frontier.fastener-set",
          "amount": 18
        },
        {
          "itemId": "item.frontier.survey-lens",
          "amount": 20
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [],
        "itemIds": [],
        "capabilityIds": [
          "capability.frontier.gather.07"
        ],
        "projectIds": [],
        "objectiveIds": [],
        "settlementIds": []
      },
      "authorityTier": "ROADMAP-VISIBLE",
      "blockers": [
        "research-command-unavailable",
        "runtime-technology-definition-unavailable"
      ],
      "runtimePublicationAllowed": false,
      "source": {
        "workbookSheet": "科技清单",
        "workbookRow": 39,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样稳定取得拓荒时代更稀有或更难覆盖的资源？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 35,
      "technologyId": "technology.frontier.build.01-buffered-transport",
      "localizationKey": "content.technology.frontier.build.01-buffered-transport.name",
      "labels": {
        "zh-CN": "缓冲运输",
        "en": null
      },
      "eraId": "era.frontier",
      "eraLabel": {
        "zh-CN": "拓荒",
        "en": null
      },
      "branchId": "construction",
      "branchLabel": {
        "zh-CN": "建造",
        "en": null
      },
      "tier": 1,
      "prerequisiteIds": [
        "technology.fireseed.build.07-headquarters-engineering"
      ],
      "revealCondition": {
        "zh-CN": "拓荒时代激活后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.iron-ore",
          "amount": 4
        },
        {
          "itemId": "item.frontier.limestone",
          "amount": 6
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [],
        "itemIds": [],
        "capabilityIds": [
          "capability.frontier.build.01"
        ],
        "projectIds": [],
        "objectiveIds": [],
        "settlementIds": []
      },
      "authorityTier": "ROADMAP-VISIBLE",
      "blockers": [
        "research-command-unavailable",
        "runtime-technology-definition-unavailable"
      ],
      "runtimePublicationAllowed": false,
      "source": {
        "workbookSheet": "科技清单",
        "workbookRow": 40,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把拓荒时代的物流、设施与工程扩展成可复用网络？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 36,
      "technologyId": "technology.frontier.build.02-flow-splitting",
      "localizationKey": "content.technology.frontier.build.02-flow-splitting.name",
      "labels": {
        "zh-CN": "分流规划",
        "en": null
      },
      "eraId": "era.frontier",
      "eraLabel": {
        "zh-CN": "拓荒",
        "en": null
      },
      "branchId": "construction",
      "branchLabel": {
        "zh-CN": "建造",
        "en": null
      },
      "tier": 2,
      "prerequisiteIds": [
        "technology.frontier.build.01-buffered-transport"
      ],
      "revealCondition": {
        "zh-CN": "完成缓冲运输后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.frontier.quicklime",
          "amount": 6
        },
        {
          "itemId": "item.iron-ore",
          "amount": 8
        }
      ],
      "grants": {
        "buildingIds": [
          "building.frontier.frame-assembler"
        ],
        "recipeIds": [
          "recipe.frontier.mechanical-part",
          "recipe.frontier.structural-frame"
        ],
        "itemIds": [
          "item.frontier.mechanical-part",
          "item.frontier.structural-frame"
        ],
        "capabilityIds": [
          "capability.frontier.build.02"
        ],
        "projectIds": [],
        "objectiveIds": [],
        "settlementIds": []
      },
      "authorityTier": "ROADMAP-VISIBLE",
      "blockers": [
        "research-command-unavailable",
        "runtime-technology-definition-unavailable"
      ],
      "runtimePublicationAllowed": false,
      "source": {
        "workbookSheet": "科技清单",
        "workbookRow": 41,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把拓荒时代的物流、设施与工程扩展成可复用网络？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 37,
      "technologyId": "technology.frontier.build.03-roadbed-engineering",
      "localizationKey": "content.technology.frontier.build.03-roadbed-engineering.name",
      "labels": {
        "zh-CN": "道路基床",
        "en": null
      },
      "eraId": "era.frontier",
      "eraLabel": {
        "zh-CN": "拓荒",
        "en": null
      },
      "branchId": "construction",
      "branchLabel": {
        "zh-CN": "建造",
        "en": null
      },
      "tier": 3,
      "prerequisiteIds": [
        "technology.frontier.build.02-flow-splitting"
      ],
      "revealCondition": {
        "zh-CN": "完成分流规划后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.frontier.quartz-sand",
          "amount": 8
        },
        {
          "itemId": "item.frontier.glass-blank",
          "amount": 10
        }
      ],
      "grants": {
        "buildingIds": [
          "building.frontier.mechanical-workshop"
        ],
        "recipeIds": [
          "recipe.frontier.bearing-set",
          "recipe.frontier.glass-tube"
        ],
        "itemIds": [
          "item.frontier.bearing-set",
          "item.frontier.glass-tube"
        ],
        "capabilityIds": [
          "capability.frontier.build.03"
        ],
        "projectIds": [],
        "objectiveIds": [],
        "settlementIds": []
      },
      "authorityTier": "ROADMAP-VISIBLE",
      "blockers": [
        "research-command-unavailable",
        "runtime-technology-definition-unavailable"
      ],
      "runtimePublicationAllowed": false,
      "source": {
        "workbookSheet": "科技清单",
        "workbookRow": 42,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把拓荒时代的物流、设施与工程扩展成可复用网络？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 38,
      "technologyId": "technology.frontier.build.04-settlement-framing",
      "localizationKey": "content.technology.frontier.build.04-settlement-framing.name",
      "labels": {
        "zh-CN": "聚居地框架",
        "en": null
      },
      "eraId": "era.frontier",
      "eraLabel": {
        "zh-CN": "拓荒",
        "en": null
      },
      "branchId": "construction",
      "branchLabel": {
        "zh-CN": "建造",
        "en": null
      },
      "tier": 4,
      "prerequisiteIds": [
        "technology.frontier.build.03-roadbed-engineering",
        "technology.frontier.gather.03-limestone-quarrying"
      ],
      "revealCondition": {
        "zh-CN": "完成道路基床后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.frontier.mechanical-part",
          "amount": 10
        },
        {
          "itemId": "item.iron-ore",
          "amount": 12
        }
      ],
      "grants": {
        "buildingIds": [
          "building.frontier.precision-bench"
        ],
        "recipeIds": [
          "recipe.frontier.fastener-set",
          "recipe.frontier.reinforced-panel"
        ],
        "itemIds": [
          "item.frontier.fastener-set",
          "item.frontier.reinforced-panel"
        ],
        "capabilityIds": [
          "capability.frontier.build.04"
        ],
        "projectIds": [],
        "objectiveIds": [],
        "settlementIds": []
      },
      "authorityTier": "ROADMAP-VISIBLE",
      "blockers": [
        "research-command-unavailable",
        "runtime-technology-definition-unavailable"
      ],
      "runtimePublicationAllowed": false,
      "source": {
        "workbookSheet": "科技清单",
        "workbookRow": 43,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把拓荒时代的物流、设施与工程扩展成可复用网络？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 39,
      "technologyId": "technology.frontier.build.05-service-conduits",
      "localizationKey": "content.technology.frontier.build.05-service-conduits.name",
      "labels": {
        "zh-CN": "服务管线",
        "en": null
      },
      "eraId": "era.frontier",
      "eraLabel": {
        "zh-CN": "拓荒",
        "en": null
      },
      "branchId": "construction",
      "branchLabel": {
        "zh-CN": "建造",
        "en": null
      },
      "tier": 5,
      "prerequisiteIds": [
        "technology.frontier.build.04-settlement-framing"
      ],
      "revealCondition": {
        "zh-CN": "完成聚居地框架后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.frontier.hardwood-plank",
          "amount": 12
        },
        {
          "itemId": "item.frontier.reinforced-panel",
          "amount": 14
        },
        {
          "itemId": "item.frontier.pressure-seal",
          "amount": 16
        }
      ],
      "grants": {
        "buildingIds": [
          "building.frontier.enclosed-lantern",
          "building.frontier.settlement-depot"
        ],
        "recipeIds": [
          "recipe.frontier.alternate-structural-frame",
          "recipe.frontier.service-conduit",
          "recipe.frontier.settlement-beam"
        ],
        "itemIds": [
          "item.frontier.service-conduit",
          "item.frontier.settlement-beam"
        ],
        "capabilityIds": [
          "capability.frontier.build.05"
        ],
        "projectIds": [],
        "objectiveIds": [],
        "settlementIds": []
      },
      "authorityTier": "HOLD",
      "blockers": [
        "passive-lighting-building-kind-unavailable"
      ],
      "runtimePublicationAllowed": false,
      "source": {
        "workbookSheet": "科技清单",
        "workbookRow": 44,
        "workbookStatus": "[V5提案] 原科技节点；照明建筑grant为[待定] HOLD，未进入Content/Runtime",
        "workbookPlayerProblemZhCN": "怎样把拓荒时代的物流、设施与工程扩展成可复用网络？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 40,
      "technologyId": "technology.frontier.build.06-regional-storage",
      "localizationKey": "content.technology.frontier.build.06-regional-storage.name",
      "labels": {
        "zh-CN": "区域仓储",
        "en": null
      },
      "eraId": "era.frontier",
      "eraLabel": {
        "zh-CN": "拓荒",
        "en": null
      },
      "branchId": "construction",
      "branchLabel": {
        "zh-CN": "建造",
        "en": null
      },
      "tier": 6,
      "prerequisiteIds": [
        "technology.frontier.build.05-service-conduits"
      ],
      "revealCondition": {
        "zh-CN": "完成服务管线后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.frontier.glass-blank",
          "amount": 14
        },
        {
          "itemId": "item.frontier.reinforced-panel",
          "amount": 16
        },
        {
          "itemId": "item.frontier.survey-lens",
          "amount": 18
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [
          "recipe.frontier.water-tank"
        ],
        "itemIds": [
          "item.frontier.water-tank"
        ],
        "capabilityIds": [
          "capability.frontier.build.06"
        ],
        "projectIds": [],
        "objectiveIds": [],
        "settlementIds": []
      },
      "authorityTier": "ROADMAP-VISIBLE",
      "blockers": [
        "research-command-unavailable",
        "runtime-technology-definition-unavailable"
      ],
      "runtimePublicationAllowed": false,
      "source": {
        "workbookSheet": "科技清单",
        "workbookRow": 45,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把拓荒时代的物流、设施与工程扩展成可复用网络？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 41,
      "technologyId": "technology.frontier.build.07-settlement-engineering",
      "localizationKey": "content.technology.frontier.build.07-settlement-engineering.name",
      "labels": {
        "zh-CN": "聚居地工程",
        "en": null
      },
      "eraId": "era.frontier",
      "eraLabel": {
        "zh-CN": "拓荒",
        "en": null
      },
      "branchId": "construction",
      "branchLabel": {
        "zh-CN": "建造",
        "en": null
      },
      "tier": 7,
      "prerequisiteIds": [
        "technology.frontier.build.06-regional-storage",
        "technology.frontier.research.06-water-machinery"
      ],
      "revealCondition": {
        "zh-CN": "完成区域仓储后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.frontier.sulfur-compound",
          "amount": 16
        },
        {
          "itemId": "item.frontier.gear-train",
          "amount": 18
        },
        {
          "itemId": "item.frontier.settlement-beam",
          "amount": 20
        }
      ],
      "grants": {
        "buildingIds": [
          "building.frontier.frontier-civic-hall"
        ],
        "recipeIds": [
          "recipe.frontier.settlement-archive"
        ],
        "itemIds": [
          "item.frontier.settlement-archive"
        ],
        "capabilityIds": [
          "capability.frontier.build.07"
        ],
        "projectIds": [],
        "objectiveIds": [],
        "settlementIds": []
      },
      "authorityTier": "ROADMAP-VISIBLE",
      "blockers": [
        "research-command-unavailable",
        "runtime-technology-definition-unavailable"
      ],
      "runtimePublicationAllowed": false,
      "source": {
        "workbookSheet": "科技清单",
        "workbookRow": 46,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把拓荒时代的物流、设施与工程扩展成可复用网络？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 42,
      "technologyId": "technology.frontier.research.01-ore-refining",
      "localizationKey": "content.technology.frontier.research.01-ore-refining.name",
      "labels": {
        "zh-CN": "矿石冶炼",
        "en": null
      },
      "eraId": "era.frontier",
      "eraLabel": {
        "zh-CN": "拓荒",
        "en": null
      },
      "branchId": "research",
      "branchLabel": {
        "zh-CN": "科研",
        "en": null
      },
      "tier": 1,
      "prerequisiteIds": [
        "technology.fireseed.research.07-fireseed-knowledge-compilation"
      ],
      "revealCondition": {
        "zh-CN": "拓荒时代激活后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.frontier.limestone",
          "amount": 4
        },
        {
          "itemId": "item.iron-ore",
          "amount": 6
        }
      ],
      "grants": {
        "buildingIds": [
          "building.frontier.ore-smelter"
        ],
        "recipeIds": [
          "recipe.frontier.iron-plate",
          "recipe.frontier.quicklime"
        ],
        "itemIds": [
          "item.frontier.iron-plate",
          "item.frontier.quicklime"
        ],
        "capabilityIds": [
          "capability.frontier.research.01"
        ],
        "projectIds": [],
        "objectiveIds": [],
        "settlementIds": []
      },
      "authorityTier": "ROADMAP-VISIBLE",
      "blockers": [
        "research-command-unavailable",
        "runtime-technology-definition-unavailable"
      ],
      "runtimePublicationAllowed": false,
      "source": {
        "workbookSheet": "科技清单",
        "workbookRow": 47,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把新原料转化为拓荒时代可组装的材料与器件？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 43,
      "technologyId": "technology.frontier.research.02-lime-burning",
      "localizationKey": "content.technology.frontier.research.02-lime-burning.name",
      "labels": {
        "zh-CN": "石灰烧制",
        "en": null
      },
      "eraId": "era.frontier",
      "eraLabel": {
        "zh-CN": "拓荒",
        "en": null
      },
      "branchId": "research",
      "branchLabel": {
        "zh-CN": "科研",
        "en": null
      },
      "tier": 2,
      "prerequisiteIds": [
        "technology.frontier.research.01-ore-refining"
      ],
      "revealCondition": {
        "zh-CN": "完成矿石冶炼后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.frontier.iron-plate",
          "amount": 6
        },
        {
          "itemId": "item.frontier.quicklime",
          "amount": 8
        }
      ],
      "grants": {
        "buildingIds": [
          "building.frontier.lime-kiln"
        ],
        "recipeIds": [
          "recipe.frontier.glass-blank",
          "recipe.frontier.sulfur-compound"
        ],
        "itemIds": [
          "item.frontier.glass-blank",
          "item.frontier.sulfur-compound"
        ],
        "capabilityIds": [
          "capability.frontier.research.02"
        ],
        "projectIds": [],
        "objectiveIds": [],
        "settlementIds": []
      },
      "authorityTier": "ROADMAP-VISIBLE",
      "blockers": [
        "research-command-unavailable",
        "runtime-technology-definition-unavailable"
      ],
      "runtimePublicationAllowed": false,
      "source": {
        "workbookSheet": "科技清单",
        "workbookRow": 48,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把新原料转化为拓荒时代可组装的材料与器件？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 44,
      "technologyId": "technology.frontier.research.03-glass-forming",
      "localizationKey": "content.technology.frontier.research.03-glass-forming.name",
      "labels": {
        "zh-CN": "玻璃成形",
        "en": null
      },
      "eraId": "era.frontier",
      "eraLabel": {
        "zh-CN": "拓荒",
        "en": null
      },
      "branchId": "research",
      "branchLabel": {
        "zh-CN": "科研",
        "en": null
      },
      "tier": 3,
      "prerequisiteIds": [
        "technology.frontier.research.02-lime-burning"
      ],
      "revealCondition": {
        "zh-CN": "完成石灰烧制后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.frontier.glass-blank",
          "amount": 8
        },
        {
          "itemId": "item.frontier.mechanical-part",
          "amount": 10
        }
      ],
      "grants": {
        "buildingIds": [
          "building.frontier.glassworks"
        ],
        "recipeIds": [
          "recipe.frontier.gear-train",
          "recipe.frontier.hardwood-plank",
          "recipe.frontier.pump-core"
        ],
        "itemIds": [
          "item.frontier.gear-train",
          "item.frontier.hardwood-plank",
          "item.frontier.pump-core"
        ],
        "capabilityIds": [
          "capability.frontier.research.03"
        ],
        "projectIds": [],
        "objectiveIds": [],
        "settlementIds": []
      },
      "authorityTier": "ROADMAP-VISIBLE",
      "blockers": [
        "research-command-unavailable",
        "runtime-technology-definition-unavailable"
      ],
      "runtimePublicationAllowed": false,
      "source": {
        "workbookSheet": "科技清单",
        "workbookRow": 49,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把新原料转化为拓荒时代可组装的材料与器件？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 45,
      "technologyId": "technology.frontier.research.04-mechanical-design",
      "localizationKey": "content.technology.frontier.research.04-mechanical-design.name",
      "labels": {
        "zh-CN": "机械设计",
        "en": null
      },
      "eraId": "era.frontier",
      "eraLabel": {
        "zh-CN": "拓荒",
        "en": null
      },
      "branchId": "research",
      "branchLabel": {
        "zh-CN": "科研",
        "en": null
      },
      "tier": 4,
      "prerequisiteIds": [
        "technology.frontier.build.03-roadbed-engineering",
        "technology.frontier.research.03-glass-forming"
      ],
      "revealCondition": {
        "zh-CN": "完成玻璃成形后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.frontier.pump-core",
          "amount": 10
        },
        {
          "itemId": "item.frontier.sulfur-clay",
          "amount": 12
        }
      ],
      "grants": {
        "buildingIds": [
          "building.frontier.fiber-loom"
        ],
        "recipeIds": [
          "recipe.frontier.pressure-seal",
          "recipe.frontier.survey-lens",
          "recipe.frontier.woven-mineral-cloth"
        ],
        "itemIds": [
          "item.frontier.pressure-seal",
          "item.frontier.survey-lens",
          "item.frontier.woven-mineral-cloth"
        ],
        "capabilityIds": [
          "capability.frontier.research.04"
        ],
        "projectIds": [],
        "objectiveIds": [],
        "settlementIds": []
      },
      "authorityTier": "ROADMAP-VISIBLE",
      "blockers": [
        "research-command-unavailable",
        "runtime-technology-definition-unavailable"
      ],
      "runtimePublicationAllowed": false,
      "source": {
        "workbookSheet": "科技清单",
        "workbookRow": 50,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把新原料转化为拓荒时代可组装的材料与器件？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 46,
      "technologyId": "technology.frontier.research.05-bearings-and-fasteners",
      "localizationKey": "content.technology.frontier.research.05-bearings-and-fasteners.name",
      "labels": {
        "zh-CN": "轴承与紧固",
        "en": null
      },
      "eraId": "era.frontier",
      "eraLabel": {
        "zh-CN": "拓荒",
        "en": null
      },
      "branchId": "research",
      "branchLabel": {
        "zh-CN": "科研",
        "en": null
      },
      "tier": 5,
      "prerequisiteIds": [
        "technology.frontier.research.04-mechanical-design"
      ],
      "revealCondition": {
        "zh-CN": "完成机械设计后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.frontier.mechanical-part",
          "amount": 12
        },
        {
          "itemId": "item.frontier.pressure-seal",
          "amount": 14
        },
        {
          "itemId": "item.frontier.limestone",
          "amount": 16
        }
      ],
      "grants": {
        "buildingIds": [
          "building.frontier.frontier-laboratory"
        ],
        "recipeIds": [
          "recipe.frontier.alternate-iron-plate",
          "recipe.frontier.buffer-cassette",
          "recipe.frontier.outpost-service-kit"
        ],
        "itemIds": [
          "item.frontier.buffer-cassette",
          "item.frontier.outpost-service-kit"
        ],
        "capabilityIds": [
          "capability.frontier.research.05"
        ],
        "projectIds": [],
        "objectiveIds": [],
        "settlementIds": []
      },
      "authorityTier": "ROADMAP-VISIBLE",
      "blockers": [
        "research-command-unavailable",
        "runtime-technology-definition-unavailable"
      ],
      "runtimePublicationAllowed": false,
      "source": {
        "workbookSheet": "科技清单",
        "workbookRow": 51,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把新原料转化为拓荒时代可组装的材料与器件？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 47,
      "technologyId": "technology.frontier.research.06-water-machinery",
      "localizationKey": "content.technology.frontier.research.06-water-machinery.name",
      "labels": {
        "zh-CN": "水务机械",
        "en": null
      },
      "eraId": "era.frontier",
      "eraLabel": {
        "zh-CN": "拓荒",
        "en": null
      },
      "branchId": "research",
      "branchLabel": {
        "zh-CN": "科研",
        "en": null
      },
      "tier": 6,
      "prerequisiteIds": [
        "technology.frontier.research.05-bearings-and-fasteners"
      ],
      "revealCondition": {
        "zh-CN": "完成轴承与紧固后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.frontier.woven-mineral-cloth",
          "amount": 14
        },
        {
          "itemId": "item.frontier.pressure-seal",
          "amount": 16
        },
        {
          "itemId": "item.frontier.settlement-beam",
          "amount": 18
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [
          "recipe.frontier.alternate-pump-core",
          "recipe.frontier.frontier-charter"
        ],
        "itemIds": [
          "item.frontier.frontier-charter"
        ],
        "capabilityIds": [
          "capability.frontier.research.06"
        ],
        "projectIds": [],
        "objectiveIds": [],
        "settlementIds": []
      },
      "authorityTier": "ROADMAP-VISIBLE",
      "blockers": [
        "research-command-unavailable",
        "runtime-technology-definition-unavailable"
      ],
      "runtimePublicationAllowed": false,
      "source": {
        "workbookSheet": "科技清单",
        "workbookRow": 52,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把新原料转化为拓荒时代可组装的材料与器件？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 48,
      "technologyId": "technology.frontier.research.07-frontier-process-integration",
      "localizationKey": "content.technology.frontier.research.07-frontier-process-integration.name",
      "labels": {
        "zh-CN": "拓荒工艺总成",
        "en": null
      },
      "eraId": "era.frontier",
      "eraLabel": {
        "zh-CN": "拓荒",
        "en": null
      },
      "branchId": "research",
      "branchLabel": {
        "zh-CN": "科研",
        "en": null
      },
      "tier": 7,
      "prerequisiteIds": [
        "technology.frontier.gather.06-hardwood-management",
        "technology.frontier.research.06-water-machinery"
      ],
      "revealCondition": {
        "zh-CN": "完成水务机械后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.frontier.structural-frame",
          "amount": 16
        },
        {
          "itemId": "item.frontier.buffer-cassette",
          "amount": 18
        },
        {
          "itemId": "item.frontier.roadbed-slab",
          "amount": 20
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [
          "recipe.frontier.workshop-permit"
        ],
        "itemIds": [
          "item.frontier.workshop-permit"
        ],
        "capabilityIds": [
          "capability.frontier.research.07"
        ],
        "projectIds": [],
        "objectiveIds": [],
        "settlementIds": []
      },
      "authorityTier": "ROADMAP-VISIBLE",
      "blockers": [
        "research-command-unavailable",
        "runtime-technology-definition-unavailable"
      ],
      "runtimePublicationAllowed": false,
      "source": {
        "workbookSheet": "科技清单",
        "workbookRow": 53,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把新原料转化为拓荒时代可组装的材料与器件？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 49,
      "technologyId": "technology.frontier.battle.01-perimeter-inspection",
      "localizationKey": "content.technology.frontier.battle.01-perimeter-inspection.name",
      "labels": {
        "zh-CN": "周界巡检",
        "en": null
      },
      "eraId": "era.frontier",
      "eraLabel": {
        "zh-CN": "拓荒",
        "en": null
      },
      "branchId": "combat",
      "branchLabel": {
        "zh-CN": "战斗",
        "en": null
      },
      "tier": 1,
      "prerequisiteIds": [
        "technology.fireseed.battle.07-recovery-protocols"
      ],
      "revealCondition": {
        "zh-CN": "拓荒时代激活后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.iron-ore",
          "amount": 4
        },
        {
          "itemId": "item.frontier.limestone",
          "amount": 6
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [],
        "itemIds": [],
        "capabilityIds": [
          "capability.frontier.battle.01"
        ],
        "projectIds": [],
        "objectiveIds": [],
        "settlementIds": []
      },
      "authorityTier": "HOLD",
      "blockers": [
        "combat-mechanics-unaccepted"
      ],
      "runtimePublicationAllowed": false,
      "source": {
        "workbookSheet": "科技清单",
        "workbookRow": 54,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样让拓荒时代的工厂在风险、断供或故障后安全恢复？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 50,
      "technologyId": "technology.frontier.battle.02-tool-supply",
      "localizationKey": "content.technology.frontier.battle.02-tool-supply.name",
      "labels": {
        "zh-CN": "工具补给",
        "en": null
      },
      "eraId": "era.frontier",
      "eraLabel": {
        "zh-CN": "拓荒",
        "en": null
      },
      "branchId": "combat",
      "branchLabel": {
        "zh-CN": "战斗",
        "en": null
      },
      "tier": 2,
      "prerequisiteIds": [
        "technology.frontier.battle.01-perimeter-inspection"
      ],
      "revealCondition": {
        "zh-CN": "完成周界巡检后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.frontier.limestone",
          "amount": 6
        },
        {
          "itemId": "item.frontier.iron-plate",
          "amount": 8
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [],
        "itemIds": [],
        "capabilityIds": [
          "capability.frontier.battle.02"
        ],
        "projectIds": [],
        "objectiveIds": [],
        "settlementIds": []
      },
      "authorityTier": "HOLD",
      "blockers": [
        "combat-mechanics-unaccepted"
      ],
      "runtimePublicationAllowed": false,
      "source": {
        "workbookSheet": "科技清单",
        "workbookRow": 55,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样让拓荒时代的工厂在风险、断供或故障后安全恢复？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 51,
      "technologyId": "technology.frontier.battle.03-water-safety",
      "localizationKey": "content.technology.frontier.battle.03-water-safety.name",
      "labels": {
        "zh-CN": "水务安全",
        "en": null
      },
      "eraId": "era.frontier",
      "eraLabel": {
        "zh-CN": "拓荒",
        "en": null
      },
      "branchId": "combat",
      "branchLabel": {
        "zh-CN": "战斗",
        "en": null
      },
      "tier": 3,
      "prerequisiteIds": [
        "technology.frontier.battle.02-tool-supply"
      ],
      "revealCondition": {
        "zh-CN": "完成工具补给后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.frontier.mechanical-part",
          "amount": 8
        },
        {
          "itemId": "item.frontier.quartz-sand",
          "amount": 10
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [],
        "itemIds": [],
        "capabilityIds": [
          "capability.frontier.battle.03"
        ],
        "projectIds": [],
        "objectiveIds": [],
        "settlementIds": []
      },
      "authorityTier": "HOLD",
      "blockers": [
        "combat-mechanics-unaccepted"
      ],
      "runtimePublicationAllowed": false,
      "source": {
        "workbookSheet": "科技清单",
        "workbookRow": 56,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样让拓荒时代的工厂在风险、断供或故障后安全恢复？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 52,
      "technologyId": "technology.frontier.battle.04-dust-isolation",
      "localizationKey": "content.technology.frontier.battle.04-dust-isolation.name",
      "labels": {
        "zh-CN": "粉尘隔离",
        "en": null
      },
      "eraId": "era.frontier",
      "eraLabel": {
        "zh-CN": "拓荒",
        "en": null
      },
      "branchId": "combat",
      "branchLabel": {
        "zh-CN": "战斗",
        "en": null
      },
      "tier": 4,
      "prerequisiteIds": [
        "technology.frontier.battle.03-water-safety",
        "technology.frontier.research.03-glass-forming"
      ],
      "revealCondition": {
        "zh-CN": "完成水务安全后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.frontier.limestone",
          "amount": 10
        },
        {
          "itemId": "item.frontier.glass-blank",
          "amount": 12
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [],
        "itemIds": [],
        "capabilityIds": [
          "capability.frontier.battle.04"
        ],
        "projectIds": [],
        "objectiveIds": [],
        "settlementIds": []
      },
      "authorityTier": "HOLD",
      "blockers": [
        "combat-mechanics-unaccepted"
      ],
      "runtimePublicationAllowed": false,
      "source": {
        "workbookSheet": "科技清单",
        "workbookRow": 57,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样让拓荒时代的工厂在风险、断供或故障后安全恢复？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 53,
      "technologyId": "technology.frontier.battle.05-site-emergency-repair",
      "localizationKey": "content.technology.frontier.battle.05-site-emergency-repair.name",
      "labels": {
        "zh-CN": "工地急修",
        "en": null
      },
      "eraId": "era.frontier",
      "eraLabel": {
        "zh-CN": "拓荒",
        "en": null
      },
      "branchId": "combat",
      "branchLabel": {
        "zh-CN": "战斗",
        "en": null
      },
      "tier": 5,
      "prerequisiteIds": [
        "technology.frontier.battle.04-dust-isolation"
      ],
      "revealCondition": {
        "zh-CN": "完成粉尘隔离后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.frontier.fastener-set",
          "amount": 12
        },
        {
          "itemId": "item.frontier.limestone",
          "amount": 14
        },
        {
          "itemId": "item.frontier.hardwood",
          "amount": 16
        }
      ],
      "grants": {
        "buildingIds": [
          "building.frontier.roadworks-yard"
        ],
        "recipeIds": [
          "recipe.frontier.roadbed-slab"
        ],
        "itemIds": [
          "item.frontier.roadbed-slab"
        ],
        "capabilityIds": [
          "capability.frontier.battle.05"
        ],
        "projectIds": [],
        "objectiveIds": [],
        "settlementIds": []
      },
      "authorityTier": "HOLD",
      "blockers": [
        "combat-mechanics-unaccepted"
      ],
      "runtimePublicationAllowed": false,
      "source": {
        "workbookSheet": "科技清单",
        "workbookRow": 58,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样让拓荒时代的工厂在风险、断供或故障后安全恢复？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 54,
      "technologyId": "technology.frontier.battle.06-medical-logistics",
      "localizationKey": "content.technology.frontier.battle.06-medical-logistics.name",
      "labels": {
        "zh-CN": "医疗物资",
        "en": null
      },
      "eraId": "era.frontier",
      "eraLabel": {
        "zh-CN": "拓荒",
        "en": null
      },
      "branchId": "combat",
      "branchLabel": {
        "zh-CN": "战斗",
        "en": null
      },
      "tier": 6,
      "prerequisiteIds": [
        "technology.frontier.battle.05-site-emergency-repair"
      ],
      "revealCondition": {
        "zh-CN": "完成工地急修后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.frontier.glass-tube",
          "amount": 14
        },
        {
          "itemId": "item.frontier.outpost-service-kit",
          "amount": 16
        },
        {
          "itemId": "item.iron-ore",
          "amount": 18
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [
          "recipe.frontier.alternate-settlement-beam",
          "recipe.frontier.land-survey-map",
          "recipe.frontier.repair-crate"
        ],
        "itemIds": [
          "item.frontier.land-survey-map",
          "item.frontier.repair-crate"
        ],
        "capabilityIds": [
          "capability.frontier.battle.06"
        ],
        "projectIds": [],
        "objectiveIds": [],
        "settlementIds": []
      },
      "authorityTier": "HOLD",
      "blockers": [
        "combat-mechanics-unaccepted"
      ],
      "runtimePublicationAllowed": false,
      "source": {
        "workbookSheet": "科技清单",
        "workbookRow": 59,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样让拓荒时代的工厂在风险、断供或故障后安全恢复？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 55,
      "technologyId": "technology.frontier.battle.07-settlement-resilience",
      "localizationKey": "content.technology.frontier.battle.07-settlement-resilience.name",
      "labels": {
        "zh-CN": "聚居地韧性",
        "en": null
      },
      "eraId": "era.frontier",
      "eraLabel": {
        "zh-CN": "拓荒",
        "en": null
      },
      "branchId": "combat",
      "branchLabel": {
        "zh-CN": "战斗",
        "en": null
      },
      "tier": 7,
      "prerequisiteIds": [
        "technology.frontier.battle.06-medical-logistics",
        "technology.frontier.build.06-regional-storage"
      ],
      "revealCondition": {
        "zh-CN": "完成医疗物资后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.frontier.bearing-set",
          "amount": 16
        },
        {
          "itemId": "item.frontier.service-conduit",
          "amount": 18
        },
        {
          "itemId": "item.frontier.land-survey-map",
          "amount": 20
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [
          "recipe.frontier.field-medicine-kit"
        ],
        "itemIds": [
          "item.frontier.field-medicine-kit"
        ],
        "capabilityIds": [
          "capability.frontier.battle.07"
        ],
        "projectIds": [],
        "objectiveIds": [],
        "settlementIds": []
      },
      "authorityTier": "HOLD",
      "blockers": [
        "combat-mechanics-unaccepted"
      ],
      "runtimePublicationAllowed": false,
      "source": {
        "workbookSheet": "科技清单",
        "workbookRow": 60,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样让拓荒时代的工厂在风险、断供或故障后安全恢复？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
];
