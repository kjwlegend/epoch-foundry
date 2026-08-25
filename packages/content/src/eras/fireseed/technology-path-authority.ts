import type { TechnologyPathNode } from "../../technologies/technology-path-model";

export const FIRESEED_TECHNOLOGY_PATH_NODES:
  readonly TechnologyPathNode[] = [
    {
      "deterministicOrder": 0,
      "technologyId": "technology.fireseed.gather.01-habitat-reading",
      "localizationKey": "content.technology.fireseed.gather.01-habitat-reading.name",
      "labels": {
        "zh-CN": "生境辨识",
        "en": null
      },
      "eraId": "era.fireseed",
      "eraLabel": {
        "zh-CN": "火种",
        "en": null
      },
      "branchId": "gathering",
      "branchLabel": {
        "zh-CN": "采集",
        "en": null
      },
      "tier": 1,
      "prerequisiteIds": [],
      "revealCondition": {
        "zh-CN": "火种时代激活后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.wood",
          "amount": 4
        },
        {
          "itemId": "item.fireseed.fiber-grass",
          "amount": 6
        }
      ],
      "grants": {
        "buildingIds": [
          "building.extractor"
        ],
        "recipeIds": [],
        "itemIds": [
          "item.fireseed.fiber-grass",
          "item.wood"
        ],
        "capabilityIds": [
          "capability.fireseed.gather.01"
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
        "workbookRow": 5,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样稳定取得火种时代更稀有或更难覆盖的资源？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 1,
      "technologyId": "technology.fireseed.gather.02-hand-sampling",
      "localizationKey": "content.technology.fireseed.gather.02-hand-sampling.name",
      "labels": {
        "zh-CN": "手工取样",
        "en": null
      },
      "eraId": "era.fireseed",
      "eraLabel": {
        "zh-CN": "火种",
        "en": null
      },
      "branchId": "gathering",
      "branchLabel": {
        "zh-CN": "采集",
        "en": null
      },
      "tier": 2,
      "prerequisiteIds": [
        "technology.fireseed.gather.01-habitat-reading"
      ],
      "revealCondition": {
        "zh-CN": "完成生境辨识后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.fireseed.wood-pulp",
          "amount": 6
        },
        {
          "itemId": "item.wood",
          "amount": 8
        }
      ],
      "grants": {
        "buildingIds": [
          "building.fireseed.extractor-river-clay"
        ],
        "recipeIds": [],
        "itemIds": [
          "item.fireseed.river-clay"
        ],
        "capabilityIds": [
          "capability.fireseed.gather.02"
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
        "workbookRow": 6,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样稳定取得火种时代更稀有或更难覆盖的资源？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 2,
      "technologyId": "technology.fireseed.gather.03-forestry",
      "localizationKey": "content.technology.fireseed.gather.03-forestry.name",
      "labels": {
        "zh-CN": "林地采集",
        "en": null
      },
      "eraId": "era.fireseed",
      "eraLabel": {
        "zh-CN": "火种",
        "en": null
      },
      "branchId": "gathering",
      "branchLabel": {
        "zh-CN": "采集",
        "en": null
      },
      "tier": 3,
      "prerequisiteIds": [
        "technology.fireseed.gather.02-hand-sampling"
      ],
      "revealCondition": {
        "zh-CN": "完成手工取样后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.fireseed.timber-beam",
          "amount": 8
        },
        {
          "itemId": "item.fireseed.fiber-grass",
          "amount": 10
        }
      ],
      "grants": {
        "buildingIds": [
          "building.fireseed.extractor-flint"
        ],
        "recipeIds": [],
        "itemIds": [
          "item.fireseed.flint"
        ],
        "capabilityIds": [
          "capability.fireseed.gather.03"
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
        "workbookRow": 7,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样稳定取得火种时代更稀有或更难覆盖的资源？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 3,
      "technologyId": "technology.fireseed.gather.04-shallow-extraction",
      "localizationKey": "content.technology.fireseed.gather.04-shallow-extraction.name",
      "labels": {
        "zh-CN": "浅层采掘",
        "en": null
      },
      "eraId": "era.fireseed",
      "eraLabel": {
        "zh-CN": "火种",
        "en": null
      },
      "branchId": "gathering",
      "branchLabel": {
        "zh-CN": "采集",
        "en": null
      },
      "tier": 4,
      "prerequisiteIds": [
        "technology.fireseed.gather.03-forestry",
        "technology.fireseed.research.03-fiber-and-clay"
      ],
      "revealCondition": {
        "zh-CN": "完成林地采集后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.fireseed.fired-ceramic",
          "amount": 10
        },
        {
          "itemId": "item.fireseed.ceramic-pipe",
          "amount": 12
        }
      ],
      "grants": {
        "buildingIds": [
          "building.extractor.forestry",
          "building.fireseed.extractor-moss-gel"
        ],
        "recipeIds": [],
        "itemIds": [
          "item.fireseed.moss-gel"
        ],
        "capabilityIds": [
          "capability.fireseed.gather.04"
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
        "workbookRow": 8,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样稳定取得火种时代更稀有或更难覆盖的资源？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 4,
      "technologyId": "technology.fireseed.gather.05-resource-marking",
      "localizationKey": "content.technology.fireseed.gather.05-resource-marking.name",
      "labels": {
        "zh-CN": "资源标记",
        "en": null
      },
      "eraId": "era.fireseed",
      "eraLabel": {
        "zh-CN": "火种",
        "en": null
      },
      "branchId": "gathering",
      "branchLabel": {
        "zh-CN": "采集",
        "en": null
      },
      "tier": 5,
      "prerequisiteIds": [
        "technology.fireseed.gather.04-shallow-extraction"
      ],
      "revealCondition": {
        "zh-CN": "完成浅层采掘后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.wood-plank",
          "amount": 12
        },
        {
          "itemId": "item.fireseed.braided-rope",
          "amount": 14
        },
        {
          "itemId": "item.fireseed.sealing-mud",
          "amount": 16
        }
      ],
      "grants": {
        "buildingIds": [
          "building.fireseed.extractor-salt-crystal"
        ],
        "recipeIds": [],
        "itemIds": [
          "item.fireseed.salt-crystal"
        ],
        "capabilityIds": [
          "capability.fireseed.gather.05"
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
        "workbookRow": 9,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样稳定取得火种时代更稀有或更难覆盖的资源？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 5,
      "technologyId": "technology.fireseed.gather.06-steady-extraction",
      "localizationKey": "content.technology.fireseed.gather.06-steady-extraction.name",
      "labels": {
        "zh-CN": "稳态采集",
        "en": null
      },
      "eraId": "era.fireseed",
      "eraLabel": {
        "zh-CN": "火种",
        "en": null
      },
      "branchId": "gathering",
      "branchLabel": {
        "zh-CN": "采集",
        "en": null
      },
      "tier": 6,
      "prerequisiteIds": [
        "technology.fireseed.gather.05-resource-marking"
      ],
      "revealCondition": {
        "zh-CN": "完成资源标记后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.fireseed.moss-gel",
          "amount": 14
        },
        {
          "itemId": "item.fireseed.braided-rope",
          "amount": 16
        },
        {
          "itemId": "item.fireseed.filter-mat",
          "amount": 18
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [],
        "itemIds": [],
        "capabilityIds": [
          "capability.fireseed.gather.06"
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
        "workbookRow": 10,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样稳定取得火种时代更稀有或更难覆盖的资源？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 6,
      "technologyId": "technology.fireseed.gather.07-fireseed-resource-science",
      "localizationKey": "content.technology.fireseed.gather.07-fireseed-resource-science.name",
      "labels": {
        "zh-CN": "火种资源学",
        "en": null
      },
      "eraId": "era.fireseed",
      "eraLabel": {
        "zh-CN": "火种",
        "en": null
      },
      "branchId": "gathering",
      "branchLabel": {
        "zh-CN": "采集",
        "en": null
      },
      "tier": 7,
      "prerequisiteIds": [
        "technology.fireseed.build.06-supply-node",
        "technology.fireseed.gather.06-steady-extraction"
      ],
      "revealCondition": {
        "zh-CN": "完成稳态采集后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.fireseed.salt-crystal",
          "amount": 16
        },
        {
          "itemId": "item.fireseed.flint-blade",
          "amount": 18
        },
        {
          "itemId": "item.fireseed.fireseed-filter",
          "amount": 20
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [],
        "itemIds": [],
        "capabilityIds": [
          "capability.fireseed.gather.07"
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
        "workbookRow": 11,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样稳定取得火种时代更稀有或更难覆盖的资源？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 7,
      "technologyId": "technology.fireseed.basic-construction",
      "localizationKey": "content.technology.fireseed.basic-construction.name",
      "labels": {
        "zh-CN": "营地构筑",
        "en": null
      },
      "eraId": "era.fireseed",
      "eraLabel": {
        "zh-CN": "火种",
        "en": null
      },
      "branchId": "construction",
      "branchLabel": {
        "zh-CN": "建造",
        "en": null
      },
      "tier": 1,
      "prerequisiteIds": [],
      "revealCondition": {
        "zh-CN": "火种时代激活后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.wood",
          "amount": 6
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [],
        "itemIds": [],
        "capabilityIds": [],
        "projectIds": [
          "construction-project.headquarters.fireseed-awakening"
        ],
        "objectiveIds": [],
        "settlementIds": []
      },
      "authorityTier": "CURRENT-EXECUTABLE",
      "blockers": [
        "interactive-research-command-unavailable"
      ],
      "runtimePublicationAllowed": true,
      "source": {
        "workbookSheet": "科技清单",
        "workbookRow": 12,
        "workbookStatus": "[原型事实] 基础构筑投影已实现",
        "workbookPlayerProblemZhCN": "怎样把火种时代的物流、设施与工程扩展成可复用网络？",
        "workbookCostDrift": {
          "workbook": [
            {
              "itemId": "item.fireseed.fiber-grass",
              "amount": 4
            },
            {
              "itemId": "item.wood",
              "amount": 6
            }
          ],
          "currentExecutable": [
            {
              "itemId": "item.wood",
              "amount": 6
            }
          ]
        },
        "workbookGrantDrift": {
          "workbookCapabilityIds": [
            "capability.fireseed.build.01"
          ],
          "currentExecutableProjectIds": [
            "construction-project.headquarters.fireseed-awakening"
          ]
        }
      }
    },
    {
      "deterministicOrder": 8,
      "technologyId": "technology.fireseed.build.02-single-line-transport",
      "localizationKey": "content.technology.fireseed.build.02-single-line-transport.name",
      "labels": {
        "zh-CN": "单线运输",
        "en": null
      },
      "eraId": "era.fireseed",
      "eraLabel": {
        "zh-CN": "火种",
        "en": null
      },
      "branchId": "construction",
      "branchLabel": {
        "zh-CN": "建造",
        "en": null
      },
      "tier": 2,
      "prerequisiteIds": [
        "technology.fireseed.basic-construction"
      ],
      "revealCondition": {
        "zh-CN": "完成营地构筑后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.wood-plank",
          "amount": 6
        },
        {
          "itemId": "item.fireseed.wood-pulp",
          "amount": 8
        }
      ],
      "grants": {
        "buildingIds": [
          "building.belt",
          "building.fireseed.basic-assembler"
        ],
        "recipeIds": [
          "recipe.fireseed.braided-rope",
          "recipe.fireseed.timber-beam"
        ],
        "itemIds": [
          "item.fireseed.braided-rope",
          "item.fireseed.timber-beam"
        ],
        "capabilityIds": [
          "capability.fireseed.build.02"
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
        "workbookRow": 13,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把火种时代的物流、设施与工程扩展成可复用网络？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 9,
      "technologyId": "technology.fireseed.build.03-timber-structure",
      "localizationKey": "content.technology.fireseed.build.03-timber-structure.name",
      "labels": {
        "zh-CN": "木工结构",
        "en": null
      },
      "eraId": "era.fireseed",
      "eraLabel": {
        "zh-CN": "火种",
        "en": null
      },
      "branchId": "construction",
      "branchLabel": {
        "zh-CN": "建造",
        "en": null
      },
      "tier": 3,
      "prerequisiteIds": [
        "technology.fireseed.build.02-single-line-transport"
      ],
      "revealCondition": {
        "zh-CN": "完成单线运输后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.fireseed.fiber-grass",
          "amount": 8
        },
        {
          "itemId": "item.fireseed.wood-pulp",
          "amount": 10
        }
      ],
      "grants": {
        "buildingIds": [
          "building.fireseed.campfire",
          "building.fireseed.mechanism-bench",
          "building.fireseed.torch"
        ],
        "recipeIds": [
          "recipe.fireseed.ceramic-pipe",
          "recipe.fireseed.flint-blade"
        ],
        "itemIds": [
          "item.fireseed.ceramic-pipe",
          "item.fireseed.flint-blade"
        ],
        "capabilityIds": [
          "capability.fireseed.build.03"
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
        "workbookRow": 14,
        "workbookStatus": "[V5提案] 原科技节点；照明建筑grant为[待定] HOLD，未进入Content/Runtime",
        "workbookPlayerProblemZhCN": "怎样把火种时代的物流、设施与工程扩展成可复用网络？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 10,
      "technologyId": "technology.fireseed.build.04-basic-storage",
      "localizationKey": "content.technology.fireseed.build.04-basic-storage.name",
      "labels": {
        "zh-CN": "基础储存",
        "en": null
      },
      "eraId": "era.fireseed",
      "eraLabel": {
        "zh-CN": "火种",
        "en": null
      },
      "branchId": "construction",
      "branchLabel": {
        "zh-CN": "建造",
        "en": null
      },
      "tier": 4,
      "prerequisiteIds": [
        "technology.fireseed.build.03-timber-structure",
        "technology.fireseed.gather.03-forestry"
      ],
      "revealCondition": {
        "zh-CN": "完成木工结构后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.fireseed.timber-beam",
          "amount": 10
        },
        {
          "itemId": "item.fireseed.simple-valve",
          "amount": 12
        }
      ],
      "grants": {
        "buildingIds": [
          "building.fireseed.supply-workbench"
        ],
        "recipeIds": [
          "recipe.fireseed.filter-mat",
          "recipe.fireseed.sealing-mud"
        ],
        "itemIds": [
          "item.fireseed.filter-mat",
          "item.fireseed.sealing-mud"
        ],
        "capabilityIds": [
          "capability.fireseed.build.04"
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
        "workbookRow": 15,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把火种时代的物流、设施与工程扩展成可复用网络？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 11,
      "technologyId": "technology.fireseed.build.05-outpost-construction",
      "localizationKey": "content.technology.fireseed.build.05-outpost-construction.name",
      "labels": {
        "zh-CN": "前哨施工",
        "en": null
      },
      "eraId": "era.fireseed",
      "eraLabel": {
        "zh-CN": "火种",
        "en": null
      },
      "branchId": "construction",
      "branchLabel": {
        "zh-CN": "建造",
        "en": null
      },
      "tier": 5,
      "prerequisiteIds": [
        "technology.fireseed.build.04-basic-storage"
      ],
      "revealCondition": {
        "zh-CN": "完成基础储存后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.fireseed.stone-powder",
          "amount": 12
        },
        {
          "itemId": "item.fireseed.sealing-mud",
          "amount": 14
        },
        {
          "itemId": "item.fireseed.simple-valve",
          "amount": 16
        }
      ],
      "grants": {
        "buildingIds": [
          "building.fireseed.camp-depot"
        ],
        "recipeIds": [
          "recipe.fireseed.alternate-timber-beam",
          "recipe.fireseed.camp-frame",
          "recipe.fireseed.outpost-foundation"
        ],
        "itemIds": [
          "item.fireseed.camp-frame",
          "item.fireseed.outpost-foundation"
        ],
        "capabilityIds": [
          "capability.fireseed.build.05"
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
        "workbookRow": 16,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把火种时代的物流、设施与工程扩展成可复用网络？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 12,
      "technologyId": "technology.fireseed.build.06-supply-node",
      "localizationKey": "content.technology.fireseed.build.06-supply-node.name",
      "labels": {
        "zh-CN": "供给节点",
        "en": null
      },
      "eraId": "era.fireseed",
      "eraLabel": {
        "zh-CN": "火种",
        "en": null
      },
      "branchId": "construction",
      "branchLabel": {
        "zh-CN": "建造",
        "en": null
      },
      "tier": 6,
      "prerequisiteIds": [
        "technology.fireseed.build.05-outpost-construction"
      ],
      "revealCondition": {
        "zh-CN": "完成前哨施工后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.fireseed.wood-pulp",
          "amount": 14
        },
        {
          "itemId": "item.fireseed.sealing-mud",
          "amount": 16
        },
        {
          "itemId": "item.fireseed.fireseed-filter",
          "amount": 18
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [
          "recipe.fireseed.fireseed-thermal-core"
        ],
        "itemIds": [
          "item.fireseed.fireseed-thermal-core"
        ],
        "capabilityIds": [
          "capability.fireseed.build.06"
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
        "workbookRow": 17,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把火种时代的物流、设施与工程扩展成可复用网络？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 13,
      "technologyId": "technology.fireseed.build.07-headquarters-engineering",
      "localizationKey": "content.technology.fireseed.build.07-headquarters-engineering.name",
      "labels": {
        "zh-CN": "火种总部工程",
        "en": null
      },
      "eraId": "era.fireseed",
      "eraLabel": {
        "zh-CN": "火种",
        "en": null
      },
      "branchId": "construction",
      "branchLabel": {
        "zh-CN": "建造",
        "en": null
      },
      "tier": 7,
      "prerequisiteIds": [
        "technology.fireseed.build.06-supply-node",
        "technology.fireseed.research.06-sample-science"
      ],
      "revealCondition": {
        "zh-CN": "完成供给节点后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.fireseed.fired-ceramic",
          "amount": 16
        },
        {
          "itemId": "item.fireseed.crank-shaft",
          "amount": 18
        },
        {
          "itemId": "item.fireseed.fire-lining",
          "amount": 20
        }
      ],
      "grants": {
        "buildingIds": [
          "building.hub"
        ],
        "recipeIds": [
          "recipe.fireseed.settlement-token"
        ],
        "itemIds": [
          "item.fireseed.settlement-token"
        ],
        "capabilityIds": [
          "capability.fireseed.build.07"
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
        "workbookRow": 18,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把火种时代的物流、设施与工程扩展成可复用网络？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 14,
      "technologyId": "technology.fireseed.research.01-material-observation",
      "localizationKey": "content.technology.fireseed.research.01-material-observation.name",
      "labels": {
        "zh-CN": "材料观察",
        "en": null
      },
      "eraId": "era.fireseed",
      "eraLabel": {
        "zh-CN": "火种",
        "en": null
      },
      "branchId": "research",
      "branchLabel": {
        "zh-CN": "科研",
        "en": null
      },
      "tier": 1,
      "prerequisiteIds": [],
      "revealCondition": {
        "zh-CN": "火种时代激活后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.wood",
          "amount": 4
        },
        {
          "itemId": "item.fireseed.fiber-grass",
          "amount": 6
        }
      ],
      "grants": {
        "buildingIds": [
          "building.processor.material-converter"
        ],
        "recipeIds": [
          "recipe.fireseed.wood-plank",
          "recipe.fireseed.wood-pulp"
        ],
        "itemIds": [
          "item.fireseed.wood-pulp",
          "item.wood-plank"
        ],
        "capabilityIds": [
          "capability.fireseed.research.01"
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
        "workbookRow": 19,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把新原料转化为火种时代可组装的材料与器件？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 15,
      "technologyId": "technology.fireseed.research.02-wood-conversion",
      "localizationKey": "content.technology.fireseed.research.02-wood-conversion.name",
      "labels": {
        "zh-CN": "木材转换",
        "en": null
      },
      "eraId": "era.fireseed",
      "eraLabel": {
        "zh-CN": "火种",
        "en": null
      },
      "branchId": "research",
      "branchLabel": {
        "zh-CN": "科研",
        "en": null
      },
      "tier": 2,
      "prerequisiteIds": [
        "technology.fireseed.research.01-material-observation"
      ],
      "revealCondition": {
        "zh-CN": "完成材料观察后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.fireseed.fiber-grass",
          "amount": 6
        },
        {
          "itemId": "item.wood-plank",
          "amount": 8
        }
      ],
      "grants": {
        "buildingIds": [
          "building.fireseed.fiber-vat"
        ],
        "recipeIds": [
          "recipe.fireseed.fired-ceramic",
          "recipe.fireseed.stone-powder"
        ],
        "itemIds": [
          "item.fireseed.fired-ceramic",
          "item.fireseed.stone-powder"
        ],
        "capabilityIds": [
          "capability.fireseed.research.02"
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
        "workbookRow": 20,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把新原料转化为火种时代可组装的材料与器件？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 16,
      "technologyId": "technology.fireseed.research.03-fiber-and-clay",
      "localizationKey": "content.technology.fireseed.research.03-fiber-and-clay.name",
      "labels": {
        "zh-CN": "纤维与黏土",
        "en": null
      },
      "eraId": "era.fireseed",
      "eraLabel": {
        "zh-CN": "火种",
        "en": null
      },
      "branchId": "research",
      "branchLabel": {
        "zh-CN": "科研",
        "en": null
      },
      "tier": 3,
      "prerequisiteIds": [
        "technology.fireseed.research.02-wood-conversion"
      ],
      "revealCondition": {
        "zh-CN": "完成木材转换后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.fireseed.wood-pulp",
          "amount": 8
        },
        {
          "itemId": "item.fireseed.timber-beam",
          "amount": 10
        }
      ],
      "grants": {
        "buildingIds": [
          "building.fireseed.clay-kiln"
        ],
        "recipeIds": [
          "recipe.fireseed.crank-shaft",
          "recipe.fireseed.plant-resin",
          "recipe.fireseed.simple-valve"
        ],
        "itemIds": [
          "item.fireseed.crank-shaft",
          "item.fireseed.plant-resin",
          "item.fireseed.simple-valve"
        ],
        "capabilityIds": [
          "capability.fireseed.research.03"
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
        "workbookRow": 21,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把新原料转化为火种时代可组装的材料与器件？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 17,
      "technologyId": "technology.fireseed.research.04-simple-mechanisms",
      "localizationKey": "content.technology.fireseed.research.04-simple-mechanisms.name",
      "labels": {
        "zh-CN": "简易机构",
        "en": null
      },
      "eraId": "era.fireseed",
      "eraLabel": {
        "zh-CN": "火种",
        "en": null
      },
      "branchId": "research",
      "branchLabel": {
        "zh-CN": "科研",
        "en": null
      },
      "tier": 4,
      "prerequisiteIds": [
        "technology.fireseed.build.03-timber-structure",
        "technology.fireseed.research.03-fiber-and-clay"
      ],
      "revealCondition": {
        "zh-CN": "完成纤维与黏土后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.fireseed.flint-blade",
          "amount": 10
        },
        {
          "itemId": "item.fireseed.river-clay",
          "amount": 12
        }
      ],
      "grants": {
        "buildingIds": [
          "building.fireseed.stone-mill"
        ],
        "recipeIds": [
          "recipe.fireseed.brine",
          "recipe.fireseed.feed-tray",
          "recipe.fireseed.fireseed-filter"
        ],
        "itemIds": [
          "item.fireseed.brine",
          "item.fireseed.feed-tray",
          "item.fireseed.fireseed-filter"
        ],
        "capabilityIds": [
          "capability.fireseed.research.04"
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
        "workbookRow": 22,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把新原料转化为火种时代可组装的材料与器件？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 18,
      "technologyId": "technology.fireseed.research.05-filtration-and-sealing",
      "localizationKey": "content.technology.fireseed.research.05-filtration-and-sealing.name",
      "labels": {
        "zh-CN": "过滤与密封",
        "en": null
      },
      "eraId": "era.fireseed",
      "eraLabel": {
        "zh-CN": "火种",
        "en": null
      },
      "branchId": "research",
      "branchLabel": {
        "zh-CN": "科研",
        "en": null
      },
      "tier": 5,
      "prerequisiteIds": [
        "technology.fireseed.research.04-simple-mechanisms"
      ],
      "revealCondition": {
        "zh-CN": "完成简易机构后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.fireseed.timber-beam",
          "amount": 12
        },
        {
          "itemId": "item.fireseed.simple-valve",
          "amount": 14
        },
        {
          "itemId": "item.wood",
          "amount": 16
        }
      ],
      "grants": {
        "buildingIds": [
          "building.fireseed.research-hearth"
        ],
        "recipeIds": [
          "recipe.fireseed.alternate-wood-plank",
          "recipe.fireseed.fire-lining",
          "recipe.fireseed.sample-cassette"
        ],
        "itemIds": [
          "item.fireseed.fire-lining",
          "item.fireseed.sample-cassette"
        ],
        "capabilityIds": [
          "capability.fireseed.research.05"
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
        "workbookRow": 23,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把新原料转化为火种时代可组装的材料与器件？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 19,
      "technologyId": "technology.fireseed.research.06-sample-science",
      "localizationKey": "content.technology.fireseed.research.06-sample-science.name",
      "labels": {
        "zh-CN": "研究样本学",
        "en": null
      },
      "eraId": "era.fireseed",
      "eraLabel": {
        "zh-CN": "火种",
        "en": null
      },
      "branchId": "research",
      "branchLabel": {
        "zh-CN": "科研",
        "en": null
      },
      "tier": 6,
      "prerequisiteIds": [
        "technology.fireseed.research.05-filtration-and-sealing"
      ],
      "revealCondition": {
        "zh-CN": "完成过滤与密封后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.fireseed.plant-resin",
          "amount": 14
        },
        {
          "itemId": "item.fireseed.simple-valve",
          "amount": 16
        },
        {
          "itemId": "item.fireseed.fire-lining",
          "amount": 18
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [
          "recipe.fireseed.alternate-crank-shaft",
          "recipe.fireseed.fireseed-core-shell"
        ],
        "itemIds": [
          "item.fireseed.fireseed-core-shell"
        ],
        "capabilityIds": [
          "capability.fireseed.research.06"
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
        "workbookRow": 24,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把新原料转化为火种时代可组装的材料与器件？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 20,
      "technologyId": "technology.fireseed.research.07-fireseed-knowledge-compilation",
      "localizationKey": "content.technology.fireseed.research.07-fireseed-knowledge-compilation.name",
      "labels": {
        "zh-CN": "火种知识汇编",
        "en": null
      },
      "eraId": "era.fireseed",
      "eraLabel": {
        "zh-CN": "火种",
        "en": null
      },
      "branchId": "research",
      "branchLabel": {
        "zh-CN": "科研",
        "en": null
      },
      "tier": 7,
      "prerequisiteIds": [
        "technology.fireseed.gather.06-steady-extraction",
        "technology.fireseed.research.06-sample-science"
      ],
      "revealCondition": {
        "zh-CN": "完成研究样本学后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.fireseed.brine",
          "amount": 16
        },
        {
          "itemId": "item.fireseed.feed-tray",
          "amount": 18
        },
        {
          "itemId": "item.fireseed.fireseed-thermal-core",
          "amount": 20
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [
          "recipe.fireseed.memory-shard"
        ],
        "itemIds": [
          "item.fireseed.memory-shard"
        ],
        "capabilityIds": [
          "capability.fireseed.research.07"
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
        "workbookRow": 25,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把新原料转化为火种时代可组装的材料与器件？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 21,
      "technologyId": "technology.fireseed.battle.01-safe-operation",
      "localizationKey": "content.technology.fireseed.battle.01-safe-operation.name",
      "labels": {
        "zh-CN": "安全操作",
        "en": null
      },
      "eraId": "era.fireseed",
      "eraLabel": {
        "zh-CN": "火种",
        "en": null
      },
      "branchId": "combat",
      "branchLabel": {
        "zh-CN": "战斗",
        "en": null
      },
      "tier": 1,
      "prerequisiteIds": [],
      "revealCondition": {
        "zh-CN": "火种时代激活后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.fireseed.fiber-grass",
          "amount": 4
        },
        {
          "itemId": "item.wood",
          "amount": 6
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [],
        "itemIds": [],
        "capabilityIds": [
          "capability.fireseed.battle.01"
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
        "workbookRow": 26,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样让火种时代的工厂在风险、断供或故障后安全恢复？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 22,
      "technologyId": "technology.fireseed.battle.02-blockage-diagnosis",
      "localizationKey": "content.technology.fireseed.battle.02-blockage-diagnosis.name",
      "labels": {
        "zh-CN": "堵塞诊断",
        "en": null
      },
      "eraId": "era.fireseed",
      "eraLabel": {
        "zh-CN": "火种",
        "en": null
      },
      "branchId": "combat",
      "branchLabel": {
        "zh-CN": "战斗",
        "en": null
      },
      "tier": 2,
      "prerequisiteIds": [
        "technology.fireseed.battle.01-safe-operation"
      ],
      "revealCondition": {
        "zh-CN": "完成安全操作后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.wood",
          "amount": 6
        },
        {
          "itemId": "item.fireseed.fiber-grass",
          "amount": 8
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [],
        "itemIds": [],
        "capabilityIds": [
          "capability.fireseed.battle.02"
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
        "workbookRow": 27,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样让火种时代的工厂在风险、断供或故障后安全恢复？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 23,
      "technologyId": "technology.fireseed.battle.03-shortage-diagnosis",
      "localizationKey": "content.technology.fireseed.battle.03-shortage-diagnosis.name",
      "labels": {
        "zh-CN": "缺料诊断",
        "en": null
      },
      "eraId": "era.fireseed",
      "eraLabel": {
        "zh-CN": "火种",
        "en": null
      },
      "branchId": "combat",
      "branchLabel": {
        "zh-CN": "战斗",
        "en": null
      },
      "tier": 3,
      "prerequisiteIds": [
        "technology.fireseed.battle.02-blockage-diagnosis"
      ],
      "revealCondition": {
        "zh-CN": "完成堵塞诊断后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.fireseed.timber-beam",
          "amount": 8
        },
        {
          "itemId": "item.fireseed.fiber-grass",
          "amount": 10
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [],
        "itemIds": [],
        "capabilityIds": [
          "capability.fireseed.battle.03"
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
        "workbookRow": 28,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样让火种时代的工厂在风险、断供或故障后安全恢复？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 24,
      "technologyId": "technology.fireseed.battle.04-manual-bypass",
      "localizationKey": "content.technology.fireseed.battle.04-manual-bypass.name",
      "labels": {
        "zh-CN": "手动旁路",
        "en": null
      },
      "eraId": "era.fireseed",
      "eraLabel": {
        "zh-CN": "火种",
        "en": null
      },
      "branchId": "combat",
      "branchLabel": {
        "zh-CN": "战斗",
        "en": null
      },
      "tier": 4,
      "prerequisiteIds": [
        "technology.fireseed.battle.03-shortage-diagnosis",
        "technology.fireseed.research.03-fiber-and-clay"
      ],
      "revealCondition": {
        "zh-CN": "完成缺料诊断后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.wood",
          "amount": 10
        },
        {
          "itemId": "item.fireseed.wood-pulp",
          "amount": 12
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [],
        "itemIds": [],
        "capabilityIds": [
          "capability.fireseed.battle.04"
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
        "workbookRow": 29,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样让火种时代的工厂在风险、断供或故障后安全恢复？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 25,
      "technologyId": "technology.fireseed.battle.05-repair-tools",
      "localizationKey": "content.technology.fireseed.battle.05-repair-tools.name",
      "labels": {
        "zh-CN": "修复工具",
        "en": null
      },
      "eraId": "era.fireseed",
      "eraLabel": {
        "zh-CN": "火种",
        "en": null
      },
      "branchId": "combat",
      "branchLabel": {
        "zh-CN": "战斗",
        "en": null
      },
      "tier": 5,
      "prerequisiteIds": [
        "technology.fireseed.battle.04-manual-bypass"
      ],
      "revealCondition": {
        "zh-CN": "完成手动旁路后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.fireseed.flint-blade",
          "amount": 12
        },
        {
          "itemId": "item.wood",
          "amount": 14
        },
        {
          "itemId": "item.fireseed.flint",
          "amount": 16
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [
          "recipe.fireseed.water-pouch-module"
        ],
        "itemIds": [
          "item.fireseed.water-pouch-module"
        ],
        "capabilityIds": [
          "capability.fireseed.battle.05"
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
        "workbookRow": 30,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样让火种时代的工厂在风险、断供或故障后安全恢复？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 26,
      "technologyId": "technology.fireseed.battle.06-outpost-emergency-supply",
      "localizationKey": "content.technology.fireseed.battle.06-outpost-emergency-supply.name",
      "labels": {
        "zh-CN": "前哨应急补给",
        "en": null
      },
      "eraId": "era.fireseed",
      "eraLabel": {
        "zh-CN": "火种",
        "en": null
      },
      "branchId": "combat",
      "branchLabel": {
        "zh-CN": "战斗",
        "en": null
      },
      "tier": 6,
      "prerequisiteIds": [
        "technology.fireseed.battle.05-repair-tools"
      ],
      "revealCondition": {
        "zh-CN": "完成修复工具后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.fireseed.braided-rope",
          "amount": 14
        },
        {
          "itemId": "item.fireseed.sample-cassette",
          "amount": 16
        },
        {
          "itemId": "item.fireseed.water-pouch-module",
          "amount": 18
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [
          "recipe.fireseed.alternate-camp-frame",
          "recipe.fireseed.frontier-chart",
          "recipe.fireseed.storage-chest-shell"
        ],
        "itemIds": [
          "item.fireseed.frontier-chart",
          "item.fireseed.storage-chest-shell"
        ],
        "capabilityIds": [
          "capability.fireseed.battle.06"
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
        "workbookRow": 31,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样让火种时代的工厂在风险、断供或故障后安全恢复？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 27,
      "technologyId": "technology.fireseed.battle.07-recovery-protocols",
      "localizationKey": "content.technology.fireseed.battle.07-recovery-protocols.name",
      "labels": {
        "zh-CN": "故障恢复规程",
        "en": null
      },
      "eraId": "era.fireseed",
      "eraLabel": {
        "zh-CN": "火种",
        "en": null
      },
      "branchId": "combat",
      "branchLabel": {
        "zh-CN": "战斗",
        "en": null
      },
      "tier": 7,
      "prerequisiteIds": [
        "technology.fireseed.battle.06-outpost-emergency-supply",
        "technology.fireseed.build.06-supply-node"
      ],
      "revealCondition": {
        "zh-CN": "完成前哨应急补给后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.fireseed.ceramic-pipe",
          "amount": 16
        },
        {
          "itemId": "item.fireseed.camp-frame",
          "amount": 18
        },
        {
          "itemId": "item.fireseed.fireseed-core-shell",
          "amount": 20
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [
          "recipe.fireseed.basic-repair-kit"
        ],
        "itemIds": [
          "item.fireseed.basic-repair-kit"
        ],
        "capabilityIds": [
          "capability.fireseed.battle.07"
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
        "workbookRow": 32,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样让火种时代的工厂在风险、断供或故障后安全恢复？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
];
