import type { TechnologyPathNode } from "../../technologies/technology-path-model";

export const STEAM_TECHNOLOGY_PATH_NODES:
  readonly TechnologyPathNode[] = [
    {
      "deterministicOrder": 56,
      "technologyId": "technology.steam.gather.01-coal-seam-mapping",
      "localizationKey": "content.technology.steam.gather.01-coal-seam-mapping.name",
      "labels": {
        "zh-CN": "煤层测绘",
        "en": null
      },
      "eraId": "era.steam",
      "eraLabel": {
        "zh-CN": "蒸汽",
        "en": null
      },
      "branchId": "gathering",
      "branchLabel": {
        "zh-CN": "采集",
        "en": null
      },
      "tier": 1,
      "prerequisiteIds": [
        "technology.frontier.gather.07-frontier-resource-atlas"
      ],
      "revealCondition": {
        "zh-CN": "蒸汽时代激活后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.coal",
          "amount": 4
        },
        {
          "itemId": "item.steam.tar-sand",
          "amount": 6
        }
      ],
      "grants": {
        "buildingIds": [
          "building.steam.heavy-extractor"
        ],
        "recipeIds": [],
        "itemIds": [
          "item.coal",
          "item.steam.tar-sand"
        ],
        "capabilityIds": [
          "capability.steam.gather.01"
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
        "workbookRow": 61,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样稳定取得蒸汽时代更稀有或更难覆盖的资源？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 57,
      "technologyId": "technology.steam.gather.02-heavy-extraction",
      "localizationKey": "content.technology.steam.gather.02-heavy-extraction.name",
      "labels": {
        "zh-CN": "重型采掘",
        "en": null
      },
      "eraId": "era.steam",
      "eraLabel": {
        "zh-CN": "蒸汽",
        "en": null
      },
      "branchId": "gathering",
      "branchLabel": {
        "zh-CN": "采集",
        "en": null
      },
      "tier": 2,
      "prerequisiteIds": [
        "technology.steam.gather.01-coal-seam-mapping"
      ],
      "revealCondition": {
        "zh-CN": "完成煤层测绘后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.steam.tar-sand",
          "amount": 6
        },
        {
          "itemId": "item.steam.coke",
          "amount": 8
        }
      ],
      "grants": {
        "buildingIds": [
          "building.steam.extractor-graphite"
        ],
        "recipeIds": [],
        "itemIds": [
          "item.steam.graphite"
        ],
        "capabilityIds": [
          "capability.steam.gather.02"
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
        "workbookRow": 62,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样稳定取得蒸汽时代更稀有或更难覆盖的资源？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 58,
      "technologyId": "technology.steam.gather.03-tar-sand-handling",
      "localizationKey": "content.technology.steam.gather.03-tar-sand-handling.name",
      "labels": {
        "zh-CN": "焦油砂处理",
        "en": null
      },
      "eraId": "era.steam",
      "eraLabel": {
        "zh-CN": "蒸汽",
        "en": null
      },
      "branchId": "gathering",
      "branchLabel": {
        "zh-CN": "采集",
        "en": null
      },
      "tier": 3,
      "prerequisiteIds": [
        "technology.steam.gather.02-heavy-extraction"
      ],
      "revealCondition": {
        "zh-CN": "完成重型采掘后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.coal",
          "amount": 8
        },
        {
          "itemId": "item.steam.coke",
          "amount": 10
        }
      ],
      "grants": {
        "buildingIds": [
          "building.steam.extractor-sulfur-crystal"
        ],
        "recipeIds": [],
        "itemIds": [
          "item.steam.sulfur-crystal"
        ],
        "capabilityIds": [
          "capability.steam.gather.03"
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
        "workbookRow": 63,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样稳定取得蒸汽时代更稀有或更难覆盖的资源？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 59,
      "technologyId": "technology.steam.gather.04-graphite-grading",
      "localizationKey": "content.technology.steam.gather.04-graphite-grading.name",
      "labels": {
        "zh-CN": "石墨分级",
        "en": null
      },
      "eraId": "era.steam",
      "eraLabel": {
        "zh-CN": "蒸汽",
        "en": null
      },
      "branchId": "gathering",
      "branchLabel": {
        "zh-CN": "采集",
        "en": null
      },
      "tier": 4,
      "prerequisiteIds": [
        "technology.steam.gather.03-tar-sand-handling",
        "technology.steam.research.03-catalytic-carbonization"
      ],
      "revealCondition": {
        "zh-CN": "完成焦油砂处理后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.steam.steam-oil",
          "amount": 10
        },
        {
          "itemId": "item.steam.steam-engine-core",
          "amount": 12
        }
      ],
      "grants": {
        "buildingIds": [
          "building.steam.brine-pump",
          "building.steam.extractor-hot-spring-brine"
        ],
        "recipeIds": [],
        "itemIds": [
          "item.steam.hot-spring-brine"
        ],
        "capabilityIds": [
          "capability.steam.gather.04"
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
        "workbookRow": 64,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样稳定取得蒸汽时代更稀有或更难覆盖的资源？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 60,
      "technologyId": "technology.steam.gather.05-thermal-brine-pumping",
      "localizationKey": "content.technology.steam.gather.05-thermal-brine-pumping.name",
      "labels": {
        "zh-CN": "热泉盐水抽取",
        "en": null
      },
      "eraId": "era.steam",
      "eraLabel": {
        "zh-CN": "蒸汽",
        "en": null
      },
      "branchId": "gathering",
      "branchLabel": {
        "zh-CN": "采集",
        "en": null
      },
      "tier": 5,
      "prerequisiteIds": [
        "technology.steam.gather.04-graphite-grading"
      ],
      "revealCondition": {
        "zh-CN": "完成石墨分级后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.steam.enzyme-catalyst",
          "amount": 12
        },
        {
          "itemId": "item.steam.steam-valve",
          "amount": 14
        },
        {
          "itemId": "item.steam.steam-engine-core",
          "amount": 16
        }
      ],
      "grants": {
        "buildingIds": [
          "building.steam.extractor-iron-rich-clay"
        ],
        "recipeIds": [],
        "itemIds": [
          "item.steam.iron-rich-clay"
        ],
        "capabilityIds": [
          "capability.steam.gather.05"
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
        "workbookRow": 65,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样稳定取得蒸汽时代更稀有或更难覆盖的资源？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 61,
      "technologyId": "technology.steam.gather.06-refractory-clay-blending",
      "localizationKey": "content.technology.steam.gather.06-refractory-clay-blending.name",
      "labels": {
        "zh-CN": "耐火土配比",
        "en": null
      },
      "eraId": "era.steam",
      "eraLabel": {
        "zh-CN": "蒸汽",
        "en": null
      },
      "branchId": "gathering",
      "branchLabel": {
        "zh-CN": "采集",
        "en": null
      },
      "tier": 6,
      "prerequisiteIds": [
        "technology.steam.gather.05-thermal-brine-pumping"
      ],
      "revealCondition": {
        "zh-CN": "完成热泉盐水抽取后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.steam.coke",
          "amount": 14
        },
        {
          "itemId": "item.steam.steam-valve",
          "amount": 16
        },
        {
          "itemId": "item.steam.heat-exchanger",
          "amount": 18
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [],
        "itemIds": [],
        "capabilityIds": [
          "capability.steam.gather.06"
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
        "workbookRow": 66,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样稳定取得蒸汽时代更稀有或更难覆盖的资源？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 62,
      "technologyId": "technology.steam.gather.07-thermal-resource-coordination",
      "localizationKey": "content.technology.steam.gather.07-thermal-resource-coordination.name",
      "labels": {
        "zh-CN": "热工资源统筹",
        "en": null
      },
      "eraId": "era.steam",
      "eraLabel": {
        "zh-CN": "蒸汽",
        "en": null
      },
      "branchId": "gathering",
      "branchLabel": {
        "zh-CN": "采集",
        "en": null
      },
      "tier": 7,
      "prerequisiteIds": [
        "technology.steam.build.06-heavy-industry",
        "technology.steam.gather.06-refractory-clay-blending"
      ],
      "revealCondition": {
        "zh-CN": "完成耐火土配比后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.steam.carbon-fuel",
          "amount": 16
        },
        {
          "itemId": "item.steam.insulation-felt",
          "amount": 18
        },
        {
          "itemId": "item.steam.pressure-gauge",
          "amount": 20
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [],
        "itemIds": [],
        "capabilityIds": [
          "capability.steam.gather.07"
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
        "workbookRow": 67,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样稳定取得蒸汽时代更稀有或更难覆盖的资源？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 63,
      "technologyId": "technology.steam.build.01-batch-storage",
      "localizationKey": "content.technology.steam.build.01-batch-storage.name",
      "labels": {
        "zh-CN": "批次仓储",
        "en": null
      },
      "eraId": "era.steam",
      "eraLabel": {
        "zh-CN": "蒸汽",
        "en": null
      },
      "branchId": "construction",
      "branchLabel": {
        "zh-CN": "建造",
        "en": null
      },
      "tier": 1,
      "prerequisiteIds": [
        "technology.frontier.build.07-settlement-engineering"
      ],
      "revealCondition": {
        "zh-CN": "蒸汽时代激活后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.steam.tar-sand",
          "amount": 4
        },
        {
          "itemId": "item.coal",
          "amount": 6
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [],
        "itemIds": [],
        "capabilityIds": [
          "capability.steam.build.01"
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
        "workbookRow": 68,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把蒸汽时代的物流、设施与工程扩展成可复用网络？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 64,
      "technologyId": "technology.steam.build.02-boiler-construction",
      "localizationKey": "content.technology.steam.build.02-boiler-construction.name",
      "labels": {
        "zh-CN": "锅炉施工",
        "en": null
      },
      "eraId": "era.steam",
      "eraLabel": {
        "zh-CN": "蒸汽",
        "en": null
      },
      "branchId": "construction",
      "branchLabel": {
        "zh-CN": "建造",
        "en": null
      },
      "tier": 2,
      "prerequisiteIds": [
        "technology.steam.build.01-batch-storage"
      ],
      "revealCondition": {
        "zh-CN": "完成批次仓储后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.coal",
          "amount": 6
        },
        {
          "itemId": "item.steam.tar-sand",
          "amount": 8
        }
      ],
      "grants": {
        "buildingIds": [
          "building.steam.heavy-press"
        ],
        "recipeIds": [
          "recipe.steam.boiler-tube",
          "recipe.steam.pressure-vessel"
        ],
        "itemIds": [
          "item.steam.boiler-tube",
          "item.steam.pressure-vessel"
        ],
        "capabilityIds": [
          "capability.steam.build.02"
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
        "workbookRow": 69,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把蒸汽时代的物流、设施与工程扩展成可复用网络？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 65,
      "technologyId": "technology.steam.build.03-pipe-networks",
      "localizationKey": "content.technology.steam.build.03-pipe-networks.name",
      "labels": {
        "zh-CN": "管路网络",
        "en": null
      },
      "eraId": "era.steam",
      "eraLabel": {
        "zh-CN": "蒸汽",
        "en": null
      },
      "branchId": "construction",
      "branchLabel": {
        "zh-CN": "建造",
        "en": null
      },
      "tier": 3,
      "prerequisiteIds": [
        "technology.steam.build.02-boiler-construction"
      ],
      "revealCondition": {
        "zh-CN": "完成锅炉施工后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.steam.coke",
          "amount": 8
        },
        {
          "itemId": "item.steam.bio-carbon",
          "amount": 10
        }
      ],
      "grants": {
        "buildingIds": [
          "building.steam.boiler-works"
        ],
        "recipeIds": [
          "recipe.steam.piston-ring",
          "recipe.steam.steam-valve"
        ],
        "itemIds": [
          "item.steam.piston-ring",
          "item.steam.steam-valve"
        ],
        "capabilityIds": [
          "capability.steam.build.03"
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
        "workbookRow": 70,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把蒸汽时代的物流、设施与工程扩展成可复用网络？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 66,
      "technologyId": "technology.steam.build.04-rail-coupling",
      "localizationKey": "content.technology.steam.build.04-rail-coupling.name",
      "labels": {
        "zh-CN": "轨道联接",
        "en": null
      },
      "eraId": "era.steam",
      "eraLabel": {
        "zh-CN": "蒸汽",
        "en": null
      },
      "branchId": "construction",
      "branchLabel": {
        "zh-CN": "建造",
        "en": null
      },
      "tier": 4,
      "prerequisiteIds": [
        "technology.steam.build.03-pipe-networks",
        "technology.steam.gather.03-tar-sand-handling"
      ],
      "revealCondition": {
        "zh-CN": "完成管路网络后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.steam.piston-ring",
          "amount": 10
        },
        {
          "itemId": "item.steam.tar-sand",
          "amount": 12
        }
      ],
      "grants": {
        "buildingIds": [
          "building.steam.turbine-shop"
        ],
        "recipeIds": [
          "recipe.steam.insulation-felt",
          "recipe.steam.thermal-bearing"
        ],
        "itemIds": [
          "item.steam.insulation-felt",
          "item.steam.thermal-bearing"
        ],
        "capabilityIds": [
          "capability.steam.build.04"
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
        "workbookRow": 71,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把蒸汽时代的物流、设施与工程扩展成可复用网络？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 67,
      "technologyId": "technology.steam.build.05-heat-zoning",
      "localizationKey": "content.technology.steam.build.05-heat-zoning.name",
      "labels": {
        "zh-CN": "热力分区",
        "en": null
      },
      "eraId": "era.steam",
      "eraLabel": {
        "zh-CN": "蒸汽",
        "en": null
      },
      "branchId": "construction",
      "branchLabel": {
        "zh-CN": "建造",
        "en": null
      },
      "tier": 5,
      "prerequisiteIds": [
        "technology.steam.build.04-rail-coupling"
      ],
      "revealCondition": {
        "zh-CN": "完成轨道联接后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.steam.refractory-brick",
          "amount": 12
        },
        {
          "itemId": "item.steam.steam-engine-core",
          "amount": 14
        },
        {
          "itemId": "item.steam.pump-governor",
          "amount": 16
        }
      ],
      "grants": {
        "buildingIds": [
          "building.steam.batch-warehouse",
          "building.steam.pressure-lamp"
        ],
        "recipeIds": [
          "recipe.steam.alternate-pressure-vessel",
          "recipe.steam.boiler-module",
          "recipe.steam.rail-coupler"
        ],
        "itemIds": [
          "item.steam.boiler-module",
          "item.steam.rail-coupler"
        ],
        "capabilityIds": [
          "capability.steam.build.05"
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
        "workbookRow": 72,
        "workbookStatus": "[V5提案] 原科技节点；照明建筑grant为[待定] HOLD，未进入Content/Runtime",
        "workbookPlayerProblemZhCN": "怎样把蒸汽时代的物流、设施与工程扩展成可复用网络？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 68,
      "technologyId": "technology.steam.build.06-heavy-industry",
      "localizationKey": "content.technology.steam.build.06-heavy-industry.name",
      "labels": {
        "zh-CN": "重型工造",
        "en": null
      },
      "eraId": "era.steam",
      "eraLabel": {
        "zh-CN": "蒸汽",
        "en": null
      },
      "branchId": "construction",
      "branchLabel": {
        "zh-CN": "建造",
        "en": null
      },
      "tier": 6,
      "prerequisiteIds": [
        "technology.steam.build.05-heat-zoning"
      ],
      "revealCondition": {
        "zh-CN": "完成热力分区后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.steam.bio-carbon",
          "amount": 14
        },
        {
          "itemId": "item.steam.steam-engine-core",
          "amount": 16
        },
        {
          "itemId": "item.steam.pressure-gauge",
          "amount": 18
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [
          "recipe.steam.batch-drum"
        ],
        "itemIds": [
          "item.steam.batch-drum"
        ],
        "capabilityIds": [
          "capability.steam.build.06"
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
        "workbookRow": 73,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把蒸汽时代的物流、设施与工程扩展成可复用网络？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 69,
      "technologyId": "technology.steam.build.07-town-power-engineering",
      "localizationKey": "content.technology.steam.build.07-town-power-engineering.name",
      "labels": {
        "zh-CN": "城镇动力工程",
        "en": null
      },
      "eraId": "era.steam",
      "eraLabel": {
        "zh-CN": "蒸汽",
        "en": null
      },
      "branchId": "construction",
      "branchLabel": {
        "zh-CN": "建造",
        "en": null
      },
      "tier": 7,
      "prerequisiteIds": [
        "technology.steam.build.06-heavy-industry",
        "technology.steam.research.06-steam-mechanisms"
      ],
      "revealCondition": {
        "zh-CN": "完成重型工造后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.steam.steam-oil",
          "amount": 16
        },
        {
          "itemId": "item.steam.turbine-blade",
          "amount": 18
        },
        {
          "itemId": "item.steam.rail-coupler",
          "amount": 20
        }
      ],
      "grants": {
        "buildingIds": [
          "building.steam.steam-power-house"
        ],
        "recipeIds": [
          "recipe.steam.steam-era-codex"
        ],
        "itemIds": [
          "item.steam.steam-era-codex"
        ],
        "capabilityIds": [
          "capability.steam.build.07"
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
        "workbookRow": 74,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把蒸汽时代的物流、设施与工程扩展成可复用网络？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 70,
      "technologyId": "technology.steam.research.01-coking-process",
      "localizationKey": "content.technology.steam.research.01-coking-process.name",
      "labels": {
        "zh-CN": "焦化工艺",
        "en": null
      },
      "eraId": "era.steam",
      "eraLabel": {
        "zh-CN": "蒸汽",
        "en": null
      },
      "branchId": "research",
      "branchLabel": {
        "zh-CN": "科研",
        "en": null
      },
      "tier": 1,
      "prerequisiteIds": [
        "technology.frontier.research.07-frontier-process-integration"
      ],
      "revealCondition": {
        "zh-CN": "蒸汽时代激活后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.coal",
          "amount": 4
        },
        {
          "itemId": "item.steam.tar-sand",
          "amount": 6
        }
      ],
      "grants": {
        "buildingIds": [
          "building.steam.coking-oven"
        ],
        "recipeIds": [
          "recipe.steam.carbon-fuel",
          "recipe.steam.coke"
        ],
        "itemIds": [
          "item.steam.carbon-fuel",
          "item.steam.coke"
        ],
        "capabilityIds": [
          "capability.steam.research.01"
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
        "workbookRow": 75,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把新原料转化为蒸汽时代可组装的材料与器件？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 71,
      "technologyId": "technology.steam.research.02-enzyme-cultivation",
      "localizationKey": "content.technology.steam.research.02-enzyme-cultivation.name",
      "labels": {
        "zh-CN": "酶培养",
        "en": null
      },
      "eraId": "era.steam",
      "eraLabel": {
        "zh-CN": "蒸汽",
        "en": null
      },
      "branchId": "research",
      "branchLabel": {
        "zh-CN": "科研",
        "en": null
      },
      "tier": 2,
      "prerequisiteIds": [
        "technology.steam.research.01-coking-process"
      ],
      "revealCondition": {
        "zh-CN": "完成焦化工艺后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.steam.carbon-fuel",
          "amount": 6
        },
        {
          "itemId": "item.coal",
          "amount": 8
        }
      ],
      "grants": {
        "buildingIds": [
          "building.steam.enzyme-vat"
        ],
        "recipeIds": [
          "recipe.steam.bio-carbon",
          "recipe.steam.enzyme-catalyst"
        ],
        "itemIds": [
          "item.steam.bio-carbon",
          "item.steam.enzyme-catalyst"
        ],
        "capabilityIds": [
          "capability.steam.research.02"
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
        "workbookRow": 76,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把新原料转化为蒸汽时代可组装的材料与器件？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 72,
      "technologyId": "technology.steam.research.03-catalytic-carbonization",
      "localizationKey": "content.technology.steam.research.03-catalytic-carbonization.name",
      "labels": {
        "zh-CN": "催化碳化",
        "en": null
      },
      "eraId": "era.steam",
      "eraLabel": {
        "zh-CN": "蒸汽",
        "en": null
      },
      "branchId": "research",
      "branchLabel": {
        "zh-CN": "科研",
        "en": null
      },
      "tier": 3,
      "prerequisiteIds": [
        "technology.steam.research.02-enzyme-cultivation"
      ],
      "revealCondition": {
        "zh-CN": "完成酶培养后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.steam.bio-carbon",
          "amount": 8
        },
        {
          "itemId": "item.coal",
          "amount": 10
        }
      ],
      "grants": {
        "buildingIds": [
          "building.steam.catalytic-carbonizer"
        ],
        "recipeIds": [
          "recipe.steam.heat-exchanger",
          "recipe.steam.steam-engine-core",
          "recipe.steam.steam-oil"
        ],
        "itemIds": [
          "item.steam.heat-exchanger",
          "item.steam.steam-engine-core",
          "item.steam.steam-oil"
        ],
        "capabilityIds": [
          "capability.steam.research.03"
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
        "workbookRow": 77,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把新原料转化为蒸汽时代可组装的材料与器件？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 73,
      "technologyId": "technology.steam.research.04-refractory-materials",
      "localizationKey": "content.technology.steam.research.04-refractory-materials.name",
      "labels": {
        "zh-CN": "耐火材料",
        "en": null
      },
      "eraId": "era.steam",
      "eraLabel": {
        "zh-CN": "蒸汽",
        "en": null
      },
      "branchId": "research",
      "branchLabel": {
        "zh-CN": "科研",
        "en": null
      },
      "tier": 4,
      "prerequisiteIds": [
        "technology.steam.build.03-pipe-networks",
        "technology.steam.research.03-catalytic-carbonization"
      ],
      "revealCondition": {
        "zh-CN": "完成催化碳化后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.steam.heat-exchanger",
          "amount": 10
        },
        {
          "itemId": "item.steam.coke",
          "amount": 12
        }
      ],
      "grants": {
        "buildingIds": [
          "building.steam.refractory-kiln"
        ],
        "recipeIds": [
          "recipe.steam.pump-governor",
          "recipe.steam.refractory-brick",
          "recipe.steam.turbine-blade"
        ],
        "itemIds": [
          "item.steam.pump-governor",
          "item.steam.refractory-brick",
          "item.steam.turbine-blade"
        ],
        "capabilityIds": [
          "capability.steam.research.04"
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
        "workbookRow": 78,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把新原料转化为蒸汽时代可组装的材料与器件？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 74,
      "technologyId": "technology.steam.research.05-pressure-vessels",
      "localizationKey": "content.technology.steam.research.05-pressure-vessels.name",
      "labels": {
        "zh-CN": "压力容器",
        "en": null
      },
      "eraId": "era.steam",
      "eraLabel": {
        "zh-CN": "蒸汽",
        "en": null
      },
      "branchId": "research",
      "branchLabel": {
        "zh-CN": "科研",
        "en": null
      },
      "tier": 5,
      "prerequisiteIds": [
        "technology.steam.research.04-refractory-materials"
      ],
      "revealCondition": {
        "zh-CN": "完成耐火材料后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.steam.piston-ring",
          "amount": 12
        },
        {
          "itemId": "item.steam.pump-governor",
          "amount": 14
        },
        {
          "itemId": "item.steam.graphite",
          "amount": 16
        }
      ],
      "grants": {
        "buildingIds": [
          "building.steam.thermal-institute"
        ],
        "recipeIds": [
          "recipe.steam.alternate-coke",
          "recipe.steam.catalytic-bed",
          "recipe.steam.pressure-gauge"
        ],
        "itemIds": [
          "item.steam.catalytic-bed",
          "item.steam.pressure-gauge"
        ],
        "capabilityIds": [
          "capability.steam.research.05"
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
        "workbookRow": 79,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把新原料转化为蒸汽时代可组装的材料与器件？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 75,
      "technologyId": "technology.steam.research.06-steam-mechanisms",
      "localizationKey": "content.technology.steam.research.06-steam-mechanisms.name",
      "labels": {
        "zh-CN": "蒸汽机构",
        "en": null
      },
      "eraId": "era.steam",
      "eraLabel": {
        "zh-CN": "蒸汽",
        "en": null
      },
      "branchId": "research",
      "branchLabel": {
        "zh-CN": "科研",
        "en": null
      },
      "tier": 6,
      "prerequisiteIds": [
        "technology.steam.research.05-pressure-vessels"
      ],
      "revealCondition": {
        "zh-CN": "完成压力容器后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.steam.pressure-vessel",
          "amount": 14
        },
        {
          "itemId": "item.steam.pump-governor",
          "amount": 16
        },
        {
          "itemId": "item.steam.rail-coupler",
          "amount": 18
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [
          "recipe.steam.alternate-steam-engine-core",
          "recipe.steam.steam-process-manual"
        ],
        "itemIds": [
          "item.steam.steam-process-manual"
        ],
        "capabilityIds": [
          "capability.steam.research.06"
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
        "workbookRow": 80,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把新原料转化为蒸汽时代可组装的材料与器件？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 76,
      "technologyId": "technology.steam.research.07-thermal-science-integration",
      "localizationKey": "content.technology.steam.research.07-thermal-science-integration.name",
      "labels": {
        "zh-CN": "热工科学总成",
        "en": null
      },
      "eraId": "era.steam",
      "eraLabel": {
        "zh-CN": "蒸汽",
        "en": null
      },
      "branchId": "research",
      "branchLabel": {
        "zh-CN": "科研",
        "en": null
      },
      "tier": 7,
      "prerequisiteIds": [
        "technology.steam.gather.06-refractory-clay-blending",
        "technology.steam.research.06-steam-mechanisms"
      ],
      "revealCondition": {
        "zh-CN": "完成蒸汽机构后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.steam.boiler-tube",
          "amount": 16
        },
        {
          "itemId": "item.steam.catalytic-bed",
          "amount": 18
        },
        {
          "itemId": "item.steam.safety-manifold",
          "amount": 20
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [
          "recipe.steam.emergency-steam-pack"
        ],
        "itemIds": [
          "item.steam.emergency-steam-pack"
        ],
        "capabilityIds": [
          "capability.steam.research.07"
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
        "workbookRow": 81,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把新原料转化为蒸汽时代可组装的材料与器件？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 77,
      "technologyId": "technology.steam.battle.01-pressure-monitoring",
      "localizationKey": "content.technology.steam.battle.01-pressure-monitoring.name",
      "labels": {
        "zh-CN": "压力监测",
        "en": null
      },
      "eraId": "era.steam",
      "eraLabel": {
        "zh-CN": "蒸汽",
        "en": null
      },
      "branchId": "combat",
      "branchLabel": {
        "zh-CN": "战斗",
        "en": null
      },
      "tier": 1,
      "prerequisiteIds": [
        "technology.frontier.battle.07-settlement-resilience"
      ],
      "revealCondition": {
        "zh-CN": "蒸汽时代激活后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.steam.tar-sand",
          "amount": 4
        },
        {
          "itemId": "item.coal",
          "amount": 6
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [],
        "itemIds": [],
        "capabilityIds": [
          "capability.steam.battle.01"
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
        "workbookRow": 82,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样让蒸汽时代的工厂在风险、断供或故障后安全恢复？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 78,
      "technologyId": "technology.steam.battle.02-relief-valves",
      "localizationKey": "content.technology.steam.battle.02-relief-valves.name",
      "labels": {
        "zh-CN": "泄压阀组",
        "en": null
      },
      "eraId": "era.steam",
      "eraLabel": {
        "zh-CN": "蒸汽",
        "en": null
      },
      "branchId": "combat",
      "branchLabel": {
        "zh-CN": "战斗",
        "en": null
      },
      "tier": 2,
      "prerequisiteIds": [
        "technology.steam.battle.01-pressure-monitoring"
      ],
      "revealCondition": {
        "zh-CN": "完成压力监测后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.steam.coke",
          "amount": 6
        },
        {
          "itemId": "item.steam.carbon-fuel",
          "amount": 8
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [],
        "itemIds": [],
        "capabilityIds": [
          "capability.steam.battle.02"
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
        "workbookRow": 83,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样让蒸汽时代的工厂在风险、断供或故障后安全恢复？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 79,
      "technologyId": "technology.steam.battle.03-smoke-filtration",
      "localizationKey": "content.technology.steam.battle.03-smoke-filtration.name",
      "labels": {
        "zh-CN": "烟气过滤",
        "en": null
      },
      "eraId": "era.steam",
      "eraLabel": {
        "zh-CN": "蒸汽",
        "en": null
      },
      "branchId": "combat",
      "branchLabel": {
        "zh-CN": "战斗",
        "en": null
      },
      "tier": 3,
      "prerequisiteIds": [
        "technology.steam.battle.02-relief-valves"
      ],
      "revealCondition": {
        "zh-CN": "完成泄压阀组后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.coal",
          "amount": 8
        },
        {
          "itemId": "item.steam.coke",
          "amount": 10
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [],
        "itemIds": [],
        "capabilityIds": [
          "capability.steam.battle.03"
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
        "workbookRow": 84,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样让蒸汽时代的工厂在风险、断供或故障后安全恢复？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 80,
      "technologyId": "technology.steam.battle.04-boiler-isolation",
      "localizationKey": "content.technology.steam.battle.04-boiler-isolation.name",
      "labels": {
        "zh-CN": "锅炉隔离",
        "en": null
      },
      "eraId": "era.steam",
      "eraLabel": {
        "zh-CN": "蒸汽",
        "en": null
      },
      "branchId": "combat",
      "branchLabel": {
        "zh-CN": "战斗",
        "en": null
      },
      "tier": 4,
      "prerequisiteIds": [
        "technology.steam.battle.03-smoke-filtration",
        "technology.steam.research.03-catalytic-carbonization"
      ],
      "revealCondition": {
        "zh-CN": "完成烟气过滤后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.steam.graphite",
          "amount": 10
        },
        {
          "itemId": "item.steam.bio-carbon",
          "amount": 12
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [],
        "itemIds": [],
        "capabilityIds": [
          "capability.steam.battle.04"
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
        "workbookRow": 85,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样让蒸汽时代的工厂在风险、断供或故障后安全恢复？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 81,
      "technologyId": "technology.steam.battle.05-emergency-steam",
      "localizationKey": "content.technology.steam.battle.05-emergency-steam.name",
      "labels": {
        "zh-CN": "应急蒸汽",
        "en": null
      },
      "eraId": "era.steam",
      "eraLabel": {
        "zh-CN": "蒸汽",
        "en": null
      },
      "branchId": "combat",
      "branchLabel": {
        "zh-CN": "战斗",
        "en": null
      },
      "tier": 5,
      "prerequisiteIds": [
        "technology.steam.battle.04-boiler-isolation"
      ],
      "revealCondition": {
        "zh-CN": "完成锅炉隔离后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.steam.insulation-felt",
          "amount": 12
        },
        {
          "itemId": "item.steam.graphite",
          "amount": 14
        },
        {
          "itemId": "item.steam.coke",
          "amount": 16
        }
      ],
      "grants": {
        "buildingIds": [
          "building.steam.safety-station"
        ],
        "recipeIds": [
          "recipe.steam.smoke-filter"
        ],
        "itemIds": [
          "item.steam.smoke-filter"
        ],
        "capabilityIds": [
          "capability.steam.battle.05"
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
        "workbookRow": 86,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样让蒸汽时代的工厂在风险、断供或故障后安全恢复？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 82,
      "technologyId": "technology.steam.battle.06-town-heat-reserve",
      "localizationKey": "content.technology.steam.battle.06-town-heat-reserve.name",
      "labels": {
        "zh-CN": "城镇热备",
        "en": null
      },
      "eraId": "era.steam",
      "eraLabel": {
        "zh-CN": "蒸汽",
        "en": null
      },
      "branchId": "combat",
      "branchLabel": {
        "zh-CN": "战斗",
        "en": null
      },
      "tier": 6,
      "prerequisiteIds": [
        "technology.steam.battle.05-emergency-steam"
      ],
      "revealCondition": {
        "zh-CN": "完成应急蒸汽后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.steam.steam-valve",
          "amount": 14
        },
        {
          "itemId": "item.steam.boiler-module",
          "amount": 16
        },
        {
          "itemId": "item.steam.tar-sand",
          "amount": 18
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [
          "recipe.steam.alternate-boiler-module",
          "recipe.steam.safety-manifold",
          "recipe.steam.town-heat-certificate"
        ],
        "itemIds": [
          "item.steam.safety-manifold",
          "item.steam.town-heat-certificate"
        ],
        "capabilityIds": [
          "capability.steam.battle.06"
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
        "workbookRow": 87,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样让蒸汽时代的工厂在风险、断供或故障后安全恢复？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 83,
      "technologyId": "technology.steam.battle.07-pressure-safety-protocols",
      "localizationKey": "content.technology.steam.battle.07-pressure-safety-protocols.name",
      "labels": {
        "zh-CN": "压力安全规程",
        "en": null
      },
      "eraId": "era.steam",
      "eraLabel": {
        "zh-CN": "蒸汽",
        "en": null
      },
      "branchId": "combat",
      "branchLabel": {
        "zh-CN": "战斗",
        "en": null
      },
      "tier": 7,
      "prerequisiteIds": [
        "technology.steam.battle.06-town-heat-reserve",
        "technology.steam.build.06-heavy-industry"
      ],
      "revealCondition": {
        "zh-CN": "完成城镇热备后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.steam.thermal-bearing",
          "amount": 16
        },
        {
          "itemId": "item.steam.batch-drum",
          "amount": 18
        },
        {
          "itemId": "item.coal",
          "amount": 20
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [
          "recipe.steam.guild-foundry-seal"
        ],
        "itemIds": [
          "item.steam.guild-foundry-seal"
        ],
        "capabilityIds": [
          "capability.steam.battle.07"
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
        "workbookRow": 88,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样让蒸汽时代的工厂在风险、断供或故障后安全恢复？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
];
