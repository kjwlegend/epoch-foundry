import type { TechnologyPathNode } from "../../technologies/technology-path-model";

export const AUTOMATION_TECHNOLOGY_PATH_NODES:
  readonly TechnologyPathNode[] = [
    {
      "deterministicOrder": 112,
      "technologyId": "technology.automation.gather.01-deep-scanning",
      "localizationKey": "content.technology.automation.gather.01-deep-scanning.name",
      "labels": {
        "zh-CN": "深层扫描",
        "en": null
      },
      "eraId": "era.automation",
      "eraLabel": {
        "zh-CN": "自动化",
        "en": null
      },
      "branchId": "gathering",
      "branchLabel": {
        "zh-CN": "采集",
        "en": null
      },
      "tier": 1,
      "prerequisiteIds": [
        "technology.electric.gather.07-electrical-resource-atlas"
      ],
      "revealCondition": {
        "zh-CN": "自动化时代激活后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.gold-ore",
          "amount": 4
        },
        {
          "itemId": "item.automation.rare-earth-ore",
          "amount": 6
        }
      ],
      "grants": {
        "buildingIds": [
          "building.extractor.deep-mine"
        ],
        "recipeIds": [],
        "itemIds": [
          "item.automation.rare-earth-ore",
          "item.gold-ore"
        ],
        "capabilityIds": [
          "capability.automation.gather.01"
        ],
        "projectIds": [],
        "objectiveIds": [],
        "settlementIds": []
      },
      "authorityTier": "HOLD",
      "blockers": [
        "deep-mine-rare-earth-only-hold",
        "era-bootstrap-material-self-cycle"
      ],
      "runtimePublicationAllowed": false,
      "source": {
        "workbookSheet": "科技清单",
        "workbookRow": 117,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样稳定取得自动化时代更稀有或更难覆盖的资源？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 113,
      "technologyId": "technology.automation.gather.02-gold-selective-mining",
      "localizationKey": "content.technology.automation.gather.02-gold-selective-mining.name",
      "labels": {
        "zh-CN": "金矿精采",
        "en": null
      },
      "eraId": "era.automation",
      "eraLabel": {
        "zh-CN": "自动化",
        "en": null
      },
      "branchId": "gathering",
      "branchLabel": {
        "zh-CN": "采集",
        "en": null
      },
      "tier": 2,
      "prerequisiteIds": [
        "technology.automation.gather.01-deep-scanning"
      ],
      "revealCondition": {
        "zh-CN": "完成深层扫描后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.automation.rare-earth-magnet",
          "amount": 6
        },
        {
          "itemId": "item.gold-ore",
          "amount": 8
        }
      ],
      "grants": {
        "buildingIds": [
          "building.automation.extractor-cobalt-ore"
        ],
        "recipeIds": [],
        "itemIds": [
          "item.automation.cobalt-ore"
        ],
        "capabilityIds": [
          "capability.automation.gather.02"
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
        "workbookRow": 118,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样稳定取得自动化时代更稀有或更难覆盖的资源？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 114,
      "technologyId": "technology.automation.gather.03-rare-earth-sorting",
      "localizationKey": "content.technology.automation.gather.03-rare-earth-sorting.name",
      "labels": {
        "zh-CN": "稀土分选",
        "en": null
      },
      "eraId": "era.automation",
      "eraLabel": {
        "zh-CN": "自动化",
        "en": null
      },
      "branchId": "gathering",
      "branchLabel": {
        "zh-CN": "采集",
        "en": null
      },
      "tier": 3,
      "prerequisiteIds": [
        "technology.automation.gather.02-gold-selective-mining"
      ],
      "revealCondition": {
        "zh-CN": "完成金矿精采后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.automation.cobalt-ore",
          "amount": 8
        },
        {
          "itemId": "item.automation.cobalt-alloy",
          "amount": 10
        }
      ],
      "grants": {
        "buildingIds": [
          "building.automation.extractor-lithium-brine"
        ],
        "recipeIds": [],
        "itemIds": [
          "item.automation.lithium-brine"
        ],
        "capabilityIds": [
          "capability.automation.gather.03"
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
        "workbookRow": 119,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样稳定取得自动化时代更稀有或更难覆盖的资源？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 115,
      "technologyId": "technology.automation.gather.04-cobalt-alloying",
      "localizationKey": "content.technology.automation.gather.04-cobalt-alloying.name",
      "labels": {
        "zh-CN": "钴矿合金",
        "en": null
      },
      "eraId": "era.automation",
      "eraLabel": {
        "zh-CN": "自动化",
        "en": null
      },
      "branchId": "gathering",
      "branchLabel": {
        "zh-CN": "采集",
        "en": null
      },
      "tier": 4,
      "prerequisiteIds": [
        "technology.automation.gather.03-rare-earth-sorting",
        "technology.automation.research.03-battery-chemistry"
      ],
      "revealCondition": {
        "zh-CN": "完成稀土分选后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.automation.sensor-module",
          "amount": 10
        },
        {
          "itemId": "item.gold-ore",
          "amount": 12
        }
      ],
      "grants": {
        "buildingIds": [
          "building.automation.chemical-well",
          "building.automation.extractor-optical-crystal"
        ],
        "recipeIds": [],
        "itemIds": [
          "item.automation.optical-crystal"
        ],
        "capabilityIds": [
          "capability.automation.gather.04"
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
        "workbookRow": 120,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样稳定取得自动化时代更稀有或更难覆盖的资源？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 116,
      "technologyId": "technology.automation.gather.05-lithium-extraction",
      "localizationKey": "content.technology.automation.gather.05-lithium-extraction.name",
      "labels": {
        "zh-CN": "锂盐提取",
        "en": null
      },
      "eraId": "era.automation",
      "eraLabel": {
        "zh-CN": "自动化",
        "en": null
      },
      "branchId": "gathering",
      "branchLabel": {
        "zh-CN": "采集",
        "en": null
      },
      "tier": 5,
      "prerequisiteIds": [
        "technology.automation.gather.04-cobalt-alloying"
      ],
      "revealCondition": {
        "zh-CN": "完成钴矿合金后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.automation.optical-glass",
          "amount": 12
        },
        {
          "itemId": "item.automation.actuator-joint",
          "amount": 14
        },
        {
          "itemId": "item.automation.programmable-sorter-core",
          "amount": 16
        }
      ],
      "grants": {
        "buildingIds": [
          "building.automation.extractor-polymer-feedstock"
        ],
        "recipeIds": [],
        "itemIds": [
          "item.automation.polymer-feedstock"
        ],
        "capabilityIds": [
          "capability.automation.gather.05"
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
        "workbookRow": 121,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样稳定取得自动化时代更稀有或更难覆盖的资源？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 117,
      "technologyId": "technology.automation.gather.06-optical-crystals",
      "localizationKey": "content.technology.automation.gather.06-optical-crystals.name",
      "labels": {
        "zh-CN": "光学晶体",
        "en": null
      },
      "eraId": "era.automation",
      "eraLabel": {
        "zh-CN": "自动化",
        "en": null
      },
      "branchId": "gathering",
      "branchLabel": {
        "zh-CN": "采集",
        "en": null
      },
      "tier": 6,
      "prerequisiteIds": [
        "technology.automation.gather.05-lithium-extraction"
      ],
      "revealCondition": {
        "zh-CN": "完成锂盐提取后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.automation.cobalt-alloy",
          "amount": 14
        },
        {
          "itemId": "item.automation.actuator-joint",
          "amount": 16
        },
        {
          "itemId": "item.automation.maintenance-drone-kit",
          "amount": 18
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [],
        "itemIds": [],
        "capabilityIds": [
          "capability.automation.gather.06"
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
        "workbookRow": 122,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样稳定取得自动化时代更稀有或更难覆盖的资源？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 118,
      "technologyId": "technology.automation.gather.07-automation-resource-model",
      "localizationKey": "content.technology.automation.gather.07-automation-resource-model.name",
      "labels": {
        "zh-CN": "自动化资源模型",
        "en": null
      },
      "eraId": "era.automation",
      "eraLabel": {
        "zh-CN": "自动化",
        "en": null
      },
      "branchId": "gathering",
      "branchLabel": {
        "zh-CN": "采集",
        "en": null
      },
      "tier": 7,
      "prerequisiteIds": [
        "technology.automation.build.06-remote-maintenance",
        "technology.automation.gather.06-optical-crystals"
      ],
      "revealCondition": {
        "zh-CN": "完成光学晶体后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.automation.lithium-cell",
          "amount": 16
        },
        {
          "itemId": "item.automation.machine-vision-core",
          "amount": 18
        },
        {
          "itemId": "item.automation.control-cabinet",
          "amount": 20
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [],
        "itemIds": [],
        "capabilityIds": [
          "capability.automation.gather.07"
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
        "workbookRow": 123,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样稳定取得自动化时代更稀有或更难覆盖的资源？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 119,
      "technologyId": "technology.automation.build.01-programmable-sorting",
      "localizationKey": "content.technology.automation.build.01-programmable-sorting.name",
      "labels": {
        "zh-CN": "可编程分拣",
        "en": null
      },
      "eraId": "era.automation",
      "eraLabel": {
        "zh-CN": "自动化",
        "en": null
      },
      "branchId": "construction",
      "branchLabel": {
        "zh-CN": "建造",
        "en": null
      },
      "tier": 1,
      "prerequisiteIds": [
        "technology.electric.build.07-regional-electrification"
      ],
      "revealCondition": {
        "zh-CN": "自动化时代激活后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.automation.rare-earth-ore",
          "amount": 4
        },
        {
          "itemId": "item.gold-ore",
          "amount": 6
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [],
        "itemIds": [],
        "capabilityIds": [
          "capability.automation.build.01"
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
        "workbookRow": 124,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把自动化时代的物流、设施与工程扩展成可复用网络？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 120,
      "technologyId": "technology.automation.build.02-servo-handling",
      "localizationKey": "content.technology.automation.build.02-servo-handling.name",
      "labels": {
        "zh-CN": "伺服搬运",
        "en": null
      },
      "eraId": "era.automation",
      "eraLabel": {
        "zh-CN": "自动化",
        "en": null
      },
      "branchId": "construction",
      "branchLabel": {
        "zh-CN": "建造",
        "en": null
      },
      "tier": 2,
      "prerequisiteIds": [
        "technology.automation.build.01-programmable-sorting"
      ],
      "revealCondition": {
        "zh-CN": "完成可编程分拣后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.automation.gold-contact",
          "amount": 6
        },
        {
          "itemId": "item.automation.rare-earth-magnet",
          "amount": 8
        }
      ],
      "grants": {
        "buildingIds": [
          "building.automation.circuit-assembler"
        ],
        "recipeIds": [
          "recipe.automation.control-circuit",
          "recipe.automation.sensor-module"
        ],
        "itemIds": [
          "item.automation.control-circuit",
          "item.automation.sensor-module"
        ],
        "capabilityIds": [
          "capability.automation.build.02"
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
        "workbookRow": 125,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把自动化时代的物流、设施与工程扩展成可复用网络？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 121,
      "technologyId": "technology.automation.build.03-automated-storage",
      "localizationKey": "content.technology.automation.build.03-automated-storage.name",
      "labels": {
        "zh-CN": "自动仓储",
        "en": null
      },
      "eraId": "era.automation",
      "eraLabel": {
        "zh-CN": "自动化",
        "en": null
      },
      "branchId": "construction",
      "branchLabel": {
        "zh-CN": "建造",
        "en": null
      },
      "tier": 3,
      "prerequisiteIds": [
        "technology.automation.build.02-servo-handling"
      ],
      "revealCondition": {
        "zh-CN": "完成伺服搬运后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.automation.cobalt-alloy",
          "amount": 8
        },
        {
          "itemId": "item.automation.sensor-module",
          "amount": 10
        }
      ],
      "grants": {
        "buildingIds": [
          "building.automation.mechatronics-bay"
        ],
        "recipeIds": [
          "recipe.automation.logic-array",
          "recipe.automation.servo-motor"
        ],
        "itemIds": [
          "item.automation.logic-array",
          "item.automation.servo-motor"
        ],
        "capabilityIds": [
          "capability.automation.build.03"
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
        "workbookRow": 126,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把自动化时代的物流、设施与工程扩展成可复用网络？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 122,
      "technologyId": "technology.automation.build.04-data-trunks",
      "localizationKey": "content.technology.automation.build.04-data-trunks.name",
      "labels": {
        "zh-CN": "数据干线",
        "en": null
      },
      "eraId": "era.automation",
      "eraLabel": {
        "zh-CN": "自动化",
        "en": null
      },
      "branchId": "construction",
      "branchLabel": {
        "zh-CN": "建造",
        "en": null
      },
      "tier": 4,
      "prerequisiteIds": [
        "technology.automation.build.03-automated-storage",
        "technology.automation.gather.03-rare-earth-sorting"
      ],
      "revealCondition": {
        "zh-CN": "完成自动仓储后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.automation.robot-chassis",
          "amount": 10
        },
        {
          "itemId": "item.automation.lithium-brine",
          "amount": 12
        }
      ],
      "grants": {
        "buildingIds": [
          "building.automation.knowledge-compiler"
        ],
        "recipeIds": [
          "recipe.automation.actuator-joint",
          "recipe.automation.memory-wafer"
        ],
        "itemIds": [
          "item.automation.actuator-joint",
          "item.automation.memory-wafer"
        ],
        "capabilityIds": [
          "capability.automation.build.04"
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
        "workbookRow": 127,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把自动化时代的物流、设施与工程扩展成可复用网络？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 123,
      "technologyId": "technology.automation.build.05-blueprint-construction",
      "localizationKey": "content.technology.automation.build.05-blueprint-construction.name",
      "labels": {
        "zh-CN": "蓝图施工",
        "en": null
      },
      "eraId": "era.automation",
      "eraLabel": {
        "zh-CN": "自动化",
        "en": null
      },
      "branchId": "construction",
      "branchLabel": {
        "zh-CN": "建造",
        "en": null
      },
      "tier": 5,
      "prerequisiteIds": [
        "technology.automation.build.04-data-trunks"
      ],
      "revealCondition": {
        "zh-CN": "完成数据干线后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.automation.sensor-module",
          "amount": 12
        },
        {
          "itemId": "item.automation.programmable-sorter-core",
          "amount": 14
        },
        {
          "itemId": "item.automation.rare-earth-ore",
          "amount": 16
        }
      ],
      "grants": {
        "buildingIds": [
          "building.automation.automated-depot"
        ],
        "recipeIds": [
          "recipe.automation.alternate-control-circuit",
          "recipe.automation.control-cabinet",
          "recipe.automation.data-trunk"
        ],
        "itemIds": [
          "item.automation.control-cabinet",
          "item.automation.data-trunk"
        ],
        "capabilityIds": [
          "capability.automation.build.05"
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
        "workbookRow": 128,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把自动化时代的物流、设施与工程扩展成可复用网络？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 124,
      "technologyId": "technology.automation.build.06-remote-maintenance",
      "localizationKey": "content.technology.automation.build.06-remote-maintenance.name",
      "labels": {
        "zh-CN": "远程维护",
        "en": null
      },
      "eraId": "era.automation",
      "eraLabel": {
        "zh-CN": "自动化",
        "en": null
      },
      "branchId": "construction",
      "branchLabel": {
        "zh-CN": "建造",
        "en": null
      },
      "tier": 6,
      "prerequisiteIds": [
        "technology.automation.build.05-blueprint-construction"
      ],
      "revealCondition": {
        "zh-CN": "完成蓝图施工后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.automation.polymer-resin",
          "amount": 14
        },
        {
          "itemId": "item.automation.programmable-sorter-core",
          "amount": 16
        },
        {
          "itemId": "item.automation.control-cabinet",
          "amount": 18
        }
      ],
      "grants": {
        "buildingIds": [
          "building.automation.adaptive-light-mast"
        ],
        "recipeIds": [
          "recipe.automation.automated-warehouse-pod"
        ],
        "itemIds": [
          "item.automation.automated-warehouse-pod"
        ],
        "capabilityIds": [
          "capability.automation.build.06"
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
        "workbookRow": 129,
        "workbookStatus": "[V5提案] 原科技节点；照明建筑grant为[待定] HOLD，未进入Content/Runtime",
        "workbookPlayerProblemZhCN": "怎样把自动化时代的物流、设施与工程扩展成可复用网络？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 125,
      "technologyId": "technology.automation.build.07-unattended-region-engineering",
      "localizationKey": "content.technology.automation.build.07-unattended-region-engineering.name",
      "labels": {
        "zh-CN": "无人区域工程",
        "en": null
      },
      "eraId": "era.automation",
      "eraLabel": {
        "zh-CN": "自动化",
        "en": null
      },
      "branchId": "construction",
      "branchLabel": {
        "zh-CN": "建造",
        "en": null
      },
      "tier": 7,
      "prerequisiteIds": [
        "technology.automation.build.06-remote-maintenance",
        "technology.automation.research.06-machine-vision"
      ],
      "revealCondition": {
        "zh-CN": "完成远程维护后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.automation.control-circuit",
          "amount": 16
        },
        {
          "itemId": "item.automation.knowledge-carrier",
          "amount": 18
        },
        {
          "itemId": "item.automation.diagnostic-relay",
          "amount": 20
        }
      ],
      "grants": {
        "buildingIds": [
          "building.automation.autonomy-command"
        ],
        "recipeIds": [
          "recipe.automation.unattended-zone-license"
        ],
        "itemIds": [
          "item.automation.unattended-zone-license"
        ],
        "capabilityIds": [
          "capability.automation.build.07"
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
        "workbookRow": 130,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把自动化时代的物流、设施与工程扩展成可复用网络？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 126,
      "technologyId": "technology.automation.research.01-precision-refining",
      "localizationKey": "content.technology.automation.research.01-precision-refining.name",
      "labels": {
        "zh-CN": "精密精炼",
        "en": null
      },
      "eraId": "era.automation",
      "eraLabel": {
        "zh-CN": "自动化",
        "en": null
      },
      "branchId": "research",
      "branchLabel": {
        "zh-CN": "科研",
        "en": null
      },
      "tier": 1,
      "prerequisiteIds": [
        "technology.electric.research.07-electrical-science-integration"
      ],
      "revealCondition": {
        "zh-CN": "自动化时代激活后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.gold-ore",
          "amount": 4
        },
        {
          "itemId": "item.automation.rare-earth-ore",
          "amount": 6
        }
      ],
      "grants": {
        "buildingIds": [
          "building.automation.precision-refiner"
        ],
        "recipeIds": [
          "recipe.automation.gold-contact",
          "recipe.automation.rare-earth-magnet"
        ],
        "itemIds": [
          "item.automation.gold-contact",
          "item.automation.rare-earth-magnet"
        ],
        "capabilityIds": [
          "capability.automation.research.01"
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
        "workbookRow": 131,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把新原料转化为自动化时代可组装的材料与器件？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 127,
      "technologyId": "technology.automation.research.02-magnetic-sintering",
      "localizationKey": "content.technology.automation.research.02-magnetic-sintering.name",
      "labels": {
        "zh-CN": "磁材烧结",
        "en": null
      },
      "eraId": "era.automation",
      "eraLabel": {
        "zh-CN": "自动化",
        "en": null
      },
      "branchId": "research",
      "branchLabel": {
        "zh-CN": "科研",
        "en": null
      },
      "tier": 2,
      "prerequisiteIds": [
        "technology.automation.research.01-precision-refining"
      ],
      "revealCondition": {
        "zh-CN": "完成精密精炼后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.automation.rare-earth-ore",
          "amount": 6
        },
        {
          "itemId": "item.automation.gold-contact",
          "amount": 8
        }
      ],
      "grants": {
        "buildingIds": [
          "building.automation.magnet-sinterer"
        ],
        "recipeIds": [
          "recipe.automation.cobalt-alloy",
          "recipe.automation.lithium-cell"
        ],
        "itemIds": [
          "item.automation.cobalt-alloy",
          "item.automation.lithium-cell"
        ],
        "capabilityIds": [
          "capability.automation.research.02"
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
        "workbookRow": 132,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把新原料转化为自动化时代可组装的材料与器件？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 128,
      "technologyId": "technology.automation.research.03-battery-chemistry",
      "localizationKey": "content.technology.automation.research.03-battery-chemistry.name",
      "labels": {
        "zh-CN": "电池化学",
        "en": null
      },
      "eraId": "era.automation",
      "eraLabel": {
        "zh-CN": "自动化",
        "en": null
      },
      "branchId": "research",
      "branchLabel": {
        "zh-CN": "科研",
        "en": null
      },
      "tier": 3,
      "prerequisiteIds": [
        "technology.automation.research.02-magnetic-sintering"
      ],
      "revealCondition": {
        "zh-CN": "完成磁材烧结后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.automation.sensor-module",
          "amount": 8
        },
        {
          "itemId": "item.automation.cobalt-ore",
          "amount": 10
        }
      ],
      "grants": {
        "buildingIds": [
          "building.automation.cell-plant"
        ],
        "recipeIds": [
          "recipe.automation.machine-vision-core",
          "recipe.automation.optical-glass",
          "recipe.automation.robot-chassis"
        ],
        "itemIds": [
          "item.automation.machine-vision-core",
          "item.automation.optical-glass",
          "item.automation.robot-chassis"
        ],
        "capabilityIds": [
          "capability.automation.research.03"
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
        "workbookRow": 133,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把新原料转化为自动化时代可组装的材料与器件？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 129,
      "technologyId": "technology.automation.research.04-polymer-reactions",
      "localizationKey": "content.technology.automation.research.04-polymer-reactions.name",
      "labels": {
        "zh-CN": "聚合物反应",
        "en": null
      },
      "eraId": "era.automation",
      "eraLabel": {
        "zh-CN": "自动化",
        "en": null
      },
      "branchId": "research",
      "branchLabel": {
        "zh-CN": "科研",
        "en": null
      },
      "tier": 4,
      "prerequisiteIds": [
        "technology.automation.build.03-automated-storage",
        "technology.automation.research.03-battery-chemistry"
      ],
      "revealCondition": {
        "zh-CN": "完成电池化学后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.automation.rare-earth-ore",
          "amount": 10
        },
        {
          "itemId": "item.automation.cobalt-alloy",
          "amount": 12
        }
      ],
      "grants": {
        "buildingIds": [
          "building.automation.polymer-reactor"
        ],
        "recipeIds": [
          "recipe.automation.maintenance-drone-kit",
          "recipe.automation.polymer-resin",
          "recipe.automation.programmable-sorter-core"
        ],
        "itemIds": [
          "item.automation.maintenance-drone-kit",
          "item.automation.polymer-resin",
          "item.automation.programmable-sorter-core"
        ],
        "capabilityIds": [
          "capability.automation.research.04"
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
        "workbookRow": 134,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把新原料转化为自动化时代可组装的材料与器件？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 130,
      "technologyId": "technology.automation.research.05-circuit-fabrication",
      "localizationKey": "content.technology.automation.research.05-circuit-fabrication.name",
      "labels": {
        "zh-CN": "线路制造",
        "en": null
      },
      "eraId": "era.automation",
      "eraLabel": {
        "zh-CN": "自动化",
        "en": null
      },
      "branchId": "research",
      "branchLabel": {
        "zh-CN": "科研",
        "en": null
      },
      "tier": 5,
      "prerequisiteIds": [
        "technology.automation.research.04-polymer-reactions"
      ],
      "revealCondition": {
        "zh-CN": "完成聚合物反应后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.automation.memory-wafer",
          "amount": 12
        },
        {
          "itemId": "item.automation.rare-earth-ore",
          "amount": 14
        },
        {
          "itemId": "item.automation.optical-crystal",
          "amount": 16
        }
      ],
      "grants": {
        "buildingIds": [
          "building.automation.control-center"
        ],
        "recipeIds": [
          "recipe.automation.alternate-gold-contact",
          "recipe.automation.blueprint-matrix",
          "recipe.automation.knowledge-carrier"
        ],
        "itemIds": [
          "item.automation.blueprint-matrix",
          "item.automation.knowledge-carrier"
        ],
        "capabilityIds": [
          "capability.automation.research.05"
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
        "workbookRow": 135,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把新原料转化为自动化时代可组装的材料与器件？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 131,
      "technologyId": "technology.automation.research.06-machine-vision",
      "localizationKey": "content.technology.automation.research.06-machine-vision.name",
      "labels": {
        "zh-CN": "机器视觉",
        "en": null
      },
      "eraId": "era.automation",
      "eraLabel": {
        "zh-CN": "自动化",
        "en": null
      },
      "branchId": "research",
      "branchLabel": {
        "zh-CN": "科研",
        "en": null
      },
      "tier": 6,
      "prerequisiteIds": [
        "technology.automation.research.05-circuit-fabrication"
      ],
      "revealCondition": {
        "zh-CN": "完成线路制造后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.automation.servo-motor",
          "amount": 14
        },
        {
          "itemId": "item.automation.blueprint-matrix",
          "amount": 16
        },
        {
          "itemId": "item.gold-ore",
          "amount": 18
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [
          "recipe.automation.alternate-robot-chassis",
          "recipe.automation.autonomy-protocol"
        ],
        "itemIds": [
          "item.automation.autonomy-protocol"
        ],
        "capabilityIds": [
          "capability.automation.research.06"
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
        "workbookRow": 136,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把新原料转化为自动化时代可组装的材料与器件？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 132,
      "technologyId": "technology.automation.research.07-control-science-integration",
      "localizationKey": "content.technology.automation.research.07-control-science-integration.name",
      "labels": {
        "zh-CN": "控制科学总成",
        "en": null
      },
      "eraId": "era.automation",
      "eraLabel": {
        "zh-CN": "自动化",
        "en": null
      },
      "branchId": "research",
      "branchLabel": {
        "zh-CN": "科研",
        "en": null
      },
      "tier": 7,
      "prerequisiteIds": [
        "technology.automation.gather.06-optical-crystals",
        "technology.automation.research.06-machine-vision"
      ],
      "revealCondition": {
        "zh-CN": "完成机器视觉后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.automation.logic-array",
          "amount": 16
        },
        {
          "itemId": "item.automation.data-trunk",
          "amount": 18
        },
        {
          "itemId": "item.automation.safety-model-capsule",
          "amount": 20
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [
          "recipe.automation.production-genome"
        ],
        "itemIds": [
          "item.automation.production-genome"
        ],
        "capabilityIds": [
          "capability.automation.research.07"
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
        "workbookRow": 137,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把新原料转化为自动化时代可组装的材料与器件？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 133,
      "technologyId": "technology.automation.battle.01-anomaly-detection",
      "localizationKey": "content.technology.automation.battle.01-anomaly-detection.name",
      "labels": {
        "zh-CN": "异常检测",
        "en": null
      },
      "eraId": "era.automation",
      "eraLabel": {
        "zh-CN": "自动化",
        "en": null
      },
      "branchId": "combat",
      "branchLabel": {
        "zh-CN": "战斗",
        "en": null
      },
      "tier": 1,
      "prerequisiteIds": [
        "technology.electric.battle.07-grid-protection-protocols"
      ],
      "revealCondition": {
        "zh-CN": "自动化时代激活后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.automation.rare-earth-ore",
          "amount": 4
        },
        {
          "itemId": "item.gold-ore",
          "amount": 6
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [],
        "itemIds": [],
        "capabilityIds": [
          "capability.automation.battle.01"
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
        "workbookRow": 138,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样让自动化时代的工厂在风险、断供或故障后安全恢复？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 134,
      "technologyId": "technology.automation.battle.02-fault-classification",
      "localizationKey": "content.technology.automation.battle.02-fault-classification.name",
      "labels": {
        "zh-CN": "故障分类",
        "en": null
      },
      "eraId": "era.automation",
      "eraLabel": {
        "zh-CN": "自动化",
        "en": null
      },
      "branchId": "combat",
      "branchLabel": {
        "zh-CN": "战斗",
        "en": null
      },
      "tier": 2,
      "prerequisiteIds": [
        "technology.automation.battle.01-anomaly-detection"
      ],
      "revealCondition": {
        "zh-CN": "完成异常检测后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.gold-ore",
          "amount": 6
        },
        {
          "itemId": "item.automation.rare-earth-ore",
          "amount": 8
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [],
        "itemIds": [],
        "capabilityIds": [
          "capability.automation.battle.02"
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
        "workbookRow": 139,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样让自动化时代的工厂在风险、断供或故障后安全恢复？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 135,
      "technologyId": "technology.automation.battle.03-predictive-maintenance",
      "localizationKey": "content.technology.automation.battle.03-predictive-maintenance.name",
      "labels": {
        "zh-CN": "预测维护",
        "en": null
      },
      "eraId": "era.automation",
      "eraLabel": {
        "zh-CN": "自动化",
        "en": null
      },
      "branchId": "combat",
      "branchLabel": {
        "zh-CN": "战斗",
        "en": null
      },
      "tier": 3,
      "prerequisiteIds": [
        "technology.automation.battle.02-fault-classification"
      ],
      "revealCondition": {
        "zh-CN": "完成故障分类后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.automation.cobalt-ore",
          "amount": 8
        },
        {
          "itemId": "item.automation.cobalt-alloy",
          "amount": 10
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [],
        "itemIds": [],
        "capabilityIds": [
          "capability.automation.battle.03"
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
        "workbookRow": 140,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样让自动化时代的工厂在风险、断供或故障后安全恢复？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 136,
      "technologyId": "technology.automation.battle.04-repair-drones",
      "localizationKey": "content.technology.automation.battle.04-repair-drones.name",
      "labels": {
        "zh-CN": "维修无人机",
        "en": null
      },
      "eraId": "era.automation",
      "eraLabel": {
        "zh-CN": "自动化",
        "en": null
      },
      "branchId": "combat",
      "branchLabel": {
        "zh-CN": "战斗",
        "en": null
      },
      "tier": 4,
      "prerequisiteIds": [
        "technology.automation.battle.03-predictive-maintenance",
        "technology.automation.research.03-battery-chemistry"
      ],
      "revealCondition": {
        "zh-CN": "完成预测维护后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.automation.gold-contact",
          "amount": 10
        },
        {
          "itemId": "item.automation.control-circuit",
          "amount": 12
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [],
        "itemIds": [],
        "capabilityIds": [
          "capability.automation.battle.04"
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
        "workbookRow": 141,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样让自动化时代的工厂在风险、断供或故障后安全恢复？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 137,
      "technologyId": "technology.automation.battle.05-safety-models",
      "localizationKey": "content.technology.automation.battle.05-safety-models.name",
      "labels": {
        "zh-CN": "安全模型",
        "en": null
      },
      "eraId": "era.automation",
      "eraLabel": {
        "zh-CN": "自动化",
        "en": null
      },
      "branchId": "combat",
      "branchLabel": {
        "zh-CN": "战斗",
        "en": null
      },
      "tier": 5,
      "prerequisiteIds": [
        "technology.automation.battle.04-repair-drones"
      ],
      "revealCondition": {
        "zh-CN": "完成维修无人机后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.automation.machine-vision-core",
          "amount": 12
        },
        {
          "itemId": "item.automation.optical-crystal",
          "amount": 14
        },
        {
          "itemId": "item.automation.cobalt-alloy",
          "amount": 16
        }
      ],
      "grants": {
        "buildingIds": [
          "building.automation.remote-maintenance-hub"
        ],
        "recipeIds": [
          "recipe.automation.diagnostic-relay"
        ],
        "itemIds": [
          "item.automation.diagnostic-relay"
        ],
        "capabilityIds": [
          "capability.automation.battle.05"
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
        "workbookRow": 142,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样让自动化时代的工厂在风险、断供或故障后安全恢复？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 138,
      "technologyId": "technology.automation.battle.06-autonomous-reset",
      "localizationKey": "content.technology.automation.battle.06-autonomous-reset.name",
      "labels": {
        "zh-CN": "自主复位",
        "en": null
      },
      "eraId": "era.automation",
      "eraLabel": {
        "zh-CN": "自动化",
        "en": null
      },
      "branchId": "combat",
      "branchLabel": {
        "zh-CN": "战斗",
        "en": null
      },
      "tier": 6,
      "prerequisiteIds": [
        "technology.automation.battle.05-safety-models"
      ],
      "revealCondition": {
        "zh-CN": "完成安全模型后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.automation.actuator-joint",
          "amount": 14
        },
        {
          "itemId": "item.automation.diagnostic-relay",
          "amount": 16
        },
        {
          "itemId": "item.automation.lithium-brine",
          "amount": 18
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [
          "recipe.automation.alternate-control-cabinet",
          "recipe.automation.remote-repair-package",
          "recipe.automation.safety-model-capsule"
        ],
        "itemIds": [
          "item.automation.remote-repair-package",
          "item.automation.safety-model-capsule"
        ],
        "capabilityIds": [
          "capability.automation.battle.06"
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
        "workbookRow": 143,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样让自动化时代的工厂在风险、断供或故障后安全恢复？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 139,
      "technologyId": "technology.automation.battle.07-autonomous-recovery-protocols",
      "localizationKey": "content.technology.automation.battle.07-autonomous-recovery-protocols.name",
      "labels": {
        "zh-CN": "自主恢复规程",
        "en": null
      },
      "eraId": "era.automation",
      "eraLabel": {
        "zh-CN": "自动化",
        "en": null
      },
      "branchId": "combat",
      "branchLabel": {
        "zh-CN": "战斗",
        "en": null
      },
      "tier": 7,
      "prerequisiteIds": [
        "technology.automation.battle.06-autonomous-reset",
        "technology.automation.build.06-remote-maintenance"
      ],
      "revealCondition": {
        "zh-CN": "完成自主复位后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.automation.robot-chassis",
          "amount": 16
        },
        {
          "itemId": "item.automation.remote-repair-package",
          "amount": 18
        },
        {
          "itemId": "item.automation.cobalt-ore",
          "amount": 20
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [
          "recipe.automation.regional-control-key"
        ],
        "itemIds": [
          "item.automation.regional-control-key"
        ],
        "capabilityIds": [
          "capability.automation.battle.07"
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
        "workbookRow": 144,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样让自动化时代的工厂在风险、断供或故障后安全恢复？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
];
