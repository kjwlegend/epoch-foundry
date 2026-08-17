import type { TechnologyPathCatalog } from "./technology-path-model";

export const TECHNOLOGY_PATH_AUTHORITY_V1 = {
  "schemaVersion": 1,
  "authorityId": "technology-path-authority.v1",
  "status": "V5-DRAFT-IMPLEMENTATION-FREEZE",
  "authority": {
    "workbookPath": "outputs/v5-tech-tree-master-20260812/V5-全量材料科技建筑与配方总表.xlsx",
    "workbookSha256": "6dd44a99da419d733dcf93d68ceaeb87cdbc64b9682c9316c1ac384767eedbc4",
    "workbookSheet": "科技清单",
    "documentPath": "docs/game-design/v5/04-technology-tree.md",
    "packetIsNotRuntimeUnlockAuthority": true
  },
  "deterministicOrder": {
    "era": [
      "era.fireseed",
      "era.frontier",
      "era.steam",
      "era.electric",
      "era.automation",
      "era.planetary",
      "era.starseed"
    ],
    "branch": [
      "gathering",
      "construction",
      "research",
      "combat"
    ],
    "withinBranch": "tier-ascending-then-technologyId-ASCII"
  },
  "initialSelectedTechnologyId": "technology.fireseed.basic-construction",
  "authorityTierCounts": {
    "CURRENT-EXECUTABLE": 1,
    "ROADMAP-VISIBLE": 132,
    "HOLD": 63
  },
  "checks": {
    "technologyCount": 196,
    "eraCount": 7,
    "branchCount": 4,
    "eraBranchCounts": {
      "era.fireseed": {
        "gathering": 7,
        "construction": 7,
        "research": 7,
        "combat": 7
      },
      "era.frontier": {
        "gathering": 7,
        "construction": 7,
        "research": 7,
        "combat": 7
      },
      "era.steam": {
        "gathering": 7,
        "construction": 7,
        "research": 7,
        "combat": 7
      },
      "era.electric": {
        "gathering": 7,
        "construction": 7,
        "research": 7,
        "combat": 7
      },
      "era.automation": {
        "gathering": 7,
        "construction": 7,
        "research": 7,
        "combat": 7
      },
      "era.planetary": {
        "gathering": 7,
        "construction": 7,
        "research": 7,
        "combat": 7
      },
      "era.starseed": {
        "gathering": 7,
        "construction": 7,
        "research": 7,
        "combat": 7
      }
    },
    "uniqueTechnologyIds": true,
    "allPrerequisitesResolve": true,
    "prerequisiteGraphAcyclic": true,
    "missingCostItemIds": 0,
    "missingWorkbookBuildingGrantIds": 0,
    "missingWorkbookRecipeGrantIds": 0,
    "missingWorkbookItemGrantIds": 0
  },
  "nodes": [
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
    {
      "deterministicOrder": 84,
      "technologyId": "technology.electric.gather.01-conductive-prospecting",
      "localizationKey": "content.technology.electric.gather.01-conductive-prospecting.name",
      "labels": {
        "zh-CN": "导电勘探",
        "en": null
      },
      "eraId": "era.electric",
      "eraLabel": {
        "zh-CN": "电气",
        "en": null
      },
      "branchId": "gathering",
      "branchLabel": {
        "zh-CN": "采集",
        "en": null
      },
      "tier": 1,
      "prerequisiteIds": [
        "technology.steam.gather.07-thermal-resource-coordination"
      ],
      "revealCondition": {
        "zh-CN": "电气时代激活后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.electric.zinc-ore",
          "amount": 4
        },
        {
          "itemId": "item.copper-ore",
          "amount": 6
        }
      ],
      "grants": {
        "buildingIds": [
          "building.electric.conductive-mine"
        ],
        "recipeIds": [],
        "itemIds": [
          "item.copper-ore",
          "item.electric.zinc-ore"
        ],
        "capabilityIds": [
          "capability.electric.gather.01"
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
        "workbookRow": 89,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样稳定取得电气时代更稀有或更难覆盖的资源？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 85,
      "technologyId": "technology.electric.gather.02-copper-selective-mining",
      "localizationKey": "content.technology.electric.gather.02-copper-selective-mining.name",
      "labels": {
        "zh-CN": "铜矿精采",
        "en": null
      },
      "eraId": "era.electric",
      "eraLabel": {
        "zh-CN": "电气",
        "en": null
      },
      "branchId": "gathering",
      "branchLabel": {
        "zh-CN": "采集",
        "en": null
      },
      "tier": 2,
      "prerequisiteIds": [
        "technology.electric.gather.01-conductive-prospecting"
      ],
      "revealCondition": {
        "zh-CN": "完成导电勘探后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.electric.copper-wire",
          "amount": 6
        },
        {
          "itemId": "item.electric.zinc-plate",
          "amount": 8
        }
      ],
      "grants": {
        "buildingIds": [
          "building.electric.extractor-nickel-ore"
        ],
        "recipeIds": [],
        "itemIds": [
          "item.electric.nickel-ore"
        ],
        "capabilityIds": [
          "capability.electric.gather.02"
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
        "workbookRow": 90,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样稳定取得电气时代更稀有或更难覆盖的资源？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 86,
      "technologyId": "technology.electric.gather.03-zinc-nickel-sorting",
      "localizationKey": "content.technology.electric.gather.03-zinc-nickel-sorting.name",
      "labels": {
        "zh-CN": "锌镍分选",
        "en": null
      },
      "eraId": "era.electric",
      "eraLabel": {
        "zh-CN": "电气",
        "en": null
      },
      "branchId": "gathering",
      "branchLabel": {
        "zh-CN": "采集",
        "en": null
      },
      "tier": 3,
      "prerequisiteIds": [
        "technology.electric.gather.02-copper-selective-mining"
      ],
      "revealCondition": {
        "zh-CN": "完成铜矿精采后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.electric.zinc-ore",
          "amount": 8
        },
        {
          "itemId": "item.electric.zinc-plate",
          "amount": 10
        }
      ],
      "grants": {
        "buildingIds": [
          "building.electric.extractor-mica"
        ],
        "recipeIds": [],
        "itemIds": [
          "item.electric.mica"
        ],
        "capabilityIds": [
          "capability.electric.gather.03"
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
        "workbookRow": 91,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样稳定取得电气时代更稀有或更难覆盖的资源？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 87,
      "technologyId": "technology.electric.gather.04-mica-cleaving",
      "localizationKey": "content.technology.electric.gather.04-mica-cleaving.name",
      "labels": {
        "zh-CN": "云母剥离",
        "en": null
      },
      "eraId": "era.electric",
      "eraLabel": {
        "zh-CN": "电气",
        "en": null
      },
      "branchId": "gathering",
      "branchLabel": {
        "zh-CN": "采集",
        "en": null
      },
      "tier": 4,
      "prerequisiteIds": [
        "technology.electric.gather.03-zinc-nickel-sorting",
        "technology.electric.research.03-wafer-firing"
      ],
      "revealCondition": {
        "zh-CN": "完成锌镍分选后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.electric.copper-coil",
          "amount": 10
        },
        {
          "itemId": "item.electric.motor-stator",
          "amount": 12
        }
      ],
      "grants": {
        "buildingIds": [
          "building.electric.crystal-quarry",
          "building.electric.extractor-silver-sand"
        ],
        "recipeIds": [],
        "itemIds": [
          "item.electric.silver-sand"
        ],
        "capabilityIds": [
          "capability.electric.gather.04"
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
        "workbookRow": 92,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样稳定取得电气时代更稀有或更难覆盖的资源？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 88,
      "technologyId": "technology.electric.gather.05-silver-sand-refining",
      "localizationKey": "content.technology.electric.gather.05-silver-sand-refining.name",
      "labels": {
        "zh-CN": "银砂精选",
        "en": null
      },
      "eraId": "era.electric",
      "eraLabel": {
        "zh-CN": "电气",
        "en": null
      },
      "branchId": "gathering",
      "branchLabel": {
        "zh-CN": "采集",
        "en": null
      },
      "tier": 5,
      "prerequisiteIds": [
        "technology.electric.gather.04-mica-cleaving"
      ],
      "revealCondition": {
        "zh-CN": "完成云母剥离后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.electric.mica-sheet",
          "amount": 12
        },
        {
          "itemId": "item.electric.relay-core",
          "amount": 14
        },
        {
          "itemId": "item.electric.motor-stator",
          "amount": 16
        }
      ],
      "grants": {
        "buildingIds": [
          "building.electric.extractor-quartz-crystal"
        ],
        "recipeIds": [],
        "itemIds": [
          "item.electric.quartz-crystal"
        ],
        "capabilityIds": [
          "capability.electric.gather.05"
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
        "workbookRow": 93,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样稳定取得电气时代更稀有或更难覆盖的资源？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 89,
      "technologyId": "technology.electric.gather.06-crystal-purification",
      "localizationKey": "content.technology.electric.gather.06-crystal-purification.name",
      "labels": {
        "zh-CN": "晶体提纯",
        "en": null
      },
      "eraId": "era.electric",
      "eraLabel": {
        "zh-CN": "电气",
        "en": null
      },
      "branchId": "gathering",
      "branchLabel": {
        "zh-CN": "采集",
        "en": null
      },
      "tier": 6,
      "prerequisiteIds": [
        "technology.electric.gather.05-silver-sand-refining"
      ],
      "revealCondition": {
        "zh-CN": "完成银砂精选后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.electric.zinc-plate",
          "amount": 14
        },
        {
          "itemId": "item.electric.relay-core",
          "amount": 16
        },
        {
          "itemId": "item.electric.transformer-core",
          "amount": 18
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [],
        "itemIds": [],
        "capabilityIds": [
          "capability.electric.gather.06"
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
        "workbookRow": 94,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样稳定取得电气时代更稀有或更难覆盖的资源？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 90,
      "technologyId": "technology.electric.gather.07-electrical-resource-atlas",
      "localizationKey": "content.technology.electric.gather.07-electrical-resource-atlas.name",
      "labels": {
        "zh-CN": "电气资源图谱",
        "en": null
      },
      "eraId": "era.electric",
      "eraLabel": {
        "zh-CN": "电气",
        "en": null
      },
      "branchId": "gathering",
      "branchLabel": {
        "zh-CN": "采集",
        "en": null
      },
      "tier": 7,
      "prerequisiteIds": [
        "technology.electric.build.06-city-lighting",
        "technology.electric.gather.06-crystal-purification"
      ],
      "revealCondition": {
        "zh-CN": "完成晶体提纯后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.electric.nickel-ingot",
          "amount": 16
        },
        {
          "itemId": "item.electric.power-unit",
          "amount": 18
        },
        {
          "itemId": "item.electric.grid-meter",
          "amount": 20
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [],
        "itemIds": [],
        "capabilityIds": [
          "capability.electric.gather.07"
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
        "workbookRow": 95,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样稳定取得电气时代更稀有或更难覆盖的资源？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 91,
      "technologyId": "technology.electric.build.01-insulated-wiring",
      "localizationKey": "content.technology.electric.build.01-insulated-wiring.name",
      "labels": {
        "zh-CN": "绝缘布线",
        "en": null
      },
      "eraId": "era.electric",
      "eraLabel": {
        "zh-CN": "电气",
        "en": null
      },
      "branchId": "construction",
      "branchLabel": {
        "zh-CN": "建造",
        "en": null
      },
      "tier": 1,
      "prerequisiteIds": [
        "technology.steam.build.07-town-power-engineering"
      ],
      "revealCondition": {
        "zh-CN": "电气时代激活后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.copper-ore",
          "amount": 4
        },
        {
          "itemId": "item.electric.zinc-ore",
          "amount": 6
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [],
        "itemIds": [],
        "capabilityIds": [
          "capability.electric.build.01"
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
        "workbookRow": 96,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把电气时代的物流、设施与工程扩展成可复用网络？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 92,
      "technologyId": "technology.electric.build.02-regional-distribution",
      "localizationKey": "content.technology.electric.build.02-regional-distribution.name",
      "labels": {
        "zh-CN": "区域配电",
        "en": null
      },
      "eraId": "era.electric",
      "eraLabel": {
        "zh-CN": "电气",
        "en": null
      },
      "branchId": "construction",
      "branchLabel": {
        "zh-CN": "建造",
        "en": null
      },
      "tier": 2,
      "prerequisiteIds": [
        "technology.electric.build.01-insulated-wiring"
      ],
      "revealCondition": {
        "zh-CN": "完成绝缘布线后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.electric.zinc-ore",
          "amount": 6
        },
        {
          "itemId": "item.electric.copper-wire",
          "amount": 8
        }
      ],
      "grants": {
        "buildingIds": [
          "building.electric.coil-winder"
        ],
        "recipeIds": [
          "recipe.electric.capacitor-cell",
          "recipe.electric.copper-coil"
        ],
        "itemIds": [
          "item.electric.capacitor-cell",
          "item.electric.copper-coil"
        ],
        "capabilityIds": [
          "capability.electric.build.02"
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
        "workbookRow": 97,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把电气时代的物流、设施与工程扩展成可复用网络？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 93,
      "technologyId": "technology.electric.build.03-substation-construction",
      "localizationKey": "content.technology.electric.build.03-substation-construction.name",
      "labels": {
        "zh-CN": "变电站施工",
        "en": null
      },
      "eraId": "era.electric",
      "eraLabel": {
        "zh-CN": "电气",
        "en": null
      },
      "branchId": "construction",
      "branchLabel": {
        "zh-CN": "建造",
        "en": null
      },
      "tier": 3,
      "prerequisiteIds": [
        "technology.electric.build.02-regional-distribution"
      ],
      "revealCondition": {
        "zh-CN": "完成区域配电后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.electric.zinc-plate",
          "amount": 8
        },
        {
          "itemId": "item.electric.copper-coil",
          "amount": 10
        }
      ],
      "grants": {
        "buildingIds": [
          "building.electric.power-assembler"
        ],
        "recipeIds": [
          "recipe.electric.insulated-cable",
          "recipe.electric.resistor-pack"
        ],
        "itemIds": [
          "item.electric.insulated-cable",
          "item.electric.resistor-pack"
        ],
        "capabilityIds": [
          "capability.electric.build.03"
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
        "workbookRow": 98,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把电气时代的物流、设施与工程扩展成可复用网络？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 94,
      "technologyId": "technology.electric.build.04-battery-arrays",
      "localizationKey": "content.technology.electric.build.04-battery-arrays.name",
      "labels": {
        "zh-CN": "蓄电阵列",
        "en": null
      },
      "eraId": "era.electric",
      "eraLabel": {
        "zh-CN": "电气",
        "en": null
      },
      "branchId": "construction",
      "branchLabel": {
        "zh-CN": "建造",
        "en": null
      },
      "tier": 4,
      "prerequisiteIds": [
        "technology.electric.build.03-substation-construction",
        "technology.electric.gather.03-zinc-nickel-sorting"
      ],
      "revealCondition": {
        "zh-CN": "完成变电站施工后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.electric.insulated-cable",
          "amount": 10
        },
        {
          "itemId": "item.electric.nickel-ore",
          "amount": 12
        }
      ],
      "grants": {
        "buildingIds": [
          "building.electric.switchgear-shop"
        ],
        "recipeIds": [
          "recipe.electric.rectifier-plate",
          "recipe.electric.relay-core"
        ],
        "itemIds": [
          "item.electric.rectifier-plate",
          "item.electric.relay-core"
        ],
        "capabilityIds": [
          "capability.electric.build.04"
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
        "workbookRow": 99,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把电气时代的物流、设施与工程扩展成可复用网络？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 95,
      "technologyId": "technology.electric.build.05-precision-routing",
      "localizationKey": "content.technology.electric.build.05-precision-routing.name",
      "labels": {
        "zh-CN": "精密路由",
        "en": null
      },
      "eraId": "era.electric",
      "eraLabel": {
        "zh-CN": "电气",
        "en": null
      },
      "branchId": "construction",
      "branchLabel": {
        "zh-CN": "建造",
        "en": null
      },
      "tier": 5,
      "prerequisiteIds": [
        "technology.electric.build.04-battery-arrays"
      ],
      "revealCondition": {
        "zh-CN": "完成蓄电阵列后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.electric.copper-coil",
          "amount": 12
        },
        {
          "itemId": "item.electric.motor-stator",
          "amount": 14
        },
        {
          "itemId": "item.copper-ore",
          "amount": 16
        }
      ],
      "grants": {
        "buildingIds": [
          "building.electric.battery-station"
        ],
        "recipeIds": [
          "recipe.electric.alternate-copper-coil",
          "recipe.electric.battery-rack",
          "recipe.electric.power-conduit"
        ],
        "itemIds": [
          "item.electric.battery-rack",
          "item.electric.power-conduit"
        ],
        "capabilityIds": [
          "capability.electric.build.05"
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
        "workbookRow": 100,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把电气时代的物流、设施与工程扩展成可复用网络？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 96,
      "technologyId": "technology.electric.build.06-city-lighting",
      "localizationKey": "content.technology.electric.build.06-city-lighting.name",
      "labels": {
        "zh-CN": "城市照明",
        "en": null
      },
      "eraId": "era.electric",
      "eraLabel": {
        "zh-CN": "电气",
        "en": null
      },
      "branchId": "construction",
      "branchLabel": {
        "zh-CN": "建造",
        "en": null
      },
      "tier": 6,
      "prerequisiteIds": [
        "technology.electric.build.05-precision-routing"
      ],
      "revealCondition": {
        "zh-CN": "完成精密路由后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.electric.silver-contact",
          "amount": 14
        },
        {
          "itemId": "item.electric.motor-stator",
          "amount": 16
        },
        {
          "itemId": "item.electric.grid-meter",
          "amount": 18
        }
      ],
      "grants": {
        "buildingIds": [
          "building.electric.searchlight",
          "building.electric.street-lamp"
        ],
        "recipeIds": [
          "recipe.electric.substation-busbar"
        ],
        "itemIds": [
          "item.electric.substation-busbar"
        ],
        "capabilityIds": [
          "capability.electric.build.06"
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
        "workbookRow": 101,
        "workbookStatus": "[V5提案] 原科技节点；照明建筑grant为[待定] HOLD，未进入Content/Runtime",
        "workbookPlayerProblemZhCN": "怎样把电气时代的物流、设施与工程扩展成可复用网络？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 97,
      "technologyId": "technology.electric.build.07-regional-electrification",
      "localizationKey": "content.technology.electric.build.07-regional-electrification.name",
      "labels": {
        "zh-CN": "区域电气化",
        "en": null
      },
      "eraId": "era.electric",
      "eraLabel": {
        "zh-CN": "电气",
        "en": null
      },
      "branchId": "construction",
      "branchLabel": {
        "zh-CN": "建造",
        "en": null
      },
      "tier": 7,
      "prerequisiteIds": [
        "technology.electric.build.06-city-lighting",
        "technology.electric.research.06-power-units"
      ],
      "revealCondition": {
        "zh-CN": "完成城市照明后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.electric.silicon-wafer",
          "amount": 16
        },
        {
          "itemId": "item.electric.switchgear-module",
          "amount": 18
        },
        {
          "itemId": "item.electric.substation-busbar",
          "amount": 20
        }
      ],
      "grants": {
        "buildingIds": [
          "building.electric.electrification-hall"
        ],
        "recipeIds": [
          "recipe.electric.electrification-charter"
        ],
        "itemIds": [
          "item.electric.electrification-charter"
        ],
        "capabilityIds": [
          "capability.electric.build.07"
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
        "workbookRow": 102,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把电气时代的物流、设施与工程扩展成可复用网络？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 98,
      "technologyId": "technology.electric.research.01-wire-drawing",
      "localizationKey": "content.technology.electric.research.01-wire-drawing.name",
      "labels": {
        "zh-CN": "拉线工艺",
        "en": null
      },
      "eraId": "era.electric",
      "eraLabel": {
        "zh-CN": "电气",
        "en": null
      },
      "branchId": "research",
      "branchLabel": {
        "zh-CN": "科研",
        "en": null
      },
      "tier": 1,
      "prerequisiteIds": [
        "technology.steam.research.07-thermal-science-integration"
      ],
      "revealCondition": {
        "zh-CN": "电气时代激活后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.electric.zinc-ore",
          "amount": 4
        },
        {
          "itemId": "item.copper-ore",
          "amount": 6
        }
      ],
      "grants": {
        "buildingIds": [
          "building.electric.wire-mill"
        ],
        "recipeIds": [
          "recipe.electric.copper-wire",
          "recipe.electric.zinc-plate"
        ],
        "itemIds": [
          "item.electric.copper-wire",
          "item.electric.zinc-plate"
        ],
        "capabilityIds": [
          "capability.electric.research.01"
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
        "workbookRow": 103,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把新原料转化为电气时代可组装的材料与器件？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 99,
      "technologyId": "technology.electric.research.02-electroplating",
      "localizationKey": "content.technology.electric.research.02-electroplating.name",
      "labels": {
        "zh-CN": "电镀技术",
        "en": null
      },
      "eraId": "era.electric",
      "eraLabel": {
        "zh-CN": "电气",
        "en": null
      },
      "branchId": "research",
      "branchLabel": {
        "zh-CN": "科研",
        "en": null
      },
      "tier": 2,
      "prerequisiteIds": [
        "technology.electric.research.01-wire-drawing"
      ],
      "revealCondition": {
        "zh-CN": "完成拉线工艺后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.copper-ore",
          "amount": 6
        },
        {
          "itemId": "item.electric.zinc-ore",
          "amount": 8
        }
      ],
      "grants": {
        "buildingIds": [
          "building.electric.electroplating-bath"
        ],
        "recipeIds": [
          "recipe.electric.mica-sheet",
          "recipe.electric.nickel-ingot"
        ],
        "itemIds": [
          "item.electric.mica-sheet",
          "item.electric.nickel-ingot"
        ],
        "capabilityIds": [
          "capability.electric.research.02"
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
        "workbookRow": 104,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把新原料转化为电气时代可组装的材料与器件？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 100,
      "technologyId": "technology.electric.research.03-wafer-firing",
      "localizationKey": "content.technology.electric.research.03-wafer-firing.name",
      "labels": {
        "zh-CN": "硅片烧制",
        "en": null
      },
      "eraId": "era.electric",
      "eraLabel": {
        "zh-CN": "电气",
        "en": null
      },
      "branchId": "research",
      "branchLabel": {
        "zh-CN": "科研",
        "en": null
      },
      "tier": 3,
      "prerequisiteIds": [
        "technology.electric.research.02-electroplating"
      ],
      "revealCondition": {
        "zh-CN": "完成电镀技术后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.electric.copper-coil",
          "amount": 8
        },
        {
          "itemId": "item.electric.zinc-ore",
          "amount": 10
        }
      ],
      "grants": {
        "buildingIds": [
          "building.electric.wafer-furnace"
        ],
        "recipeIds": [
          "recipe.electric.motor-stator",
          "recipe.electric.power-unit",
          "recipe.electric.silver-contact"
        ],
        "itemIds": [
          "item.electric.motor-stator",
          "item.electric.power-unit",
          "item.electric.silver-contact"
        ],
        "capabilityIds": [
          "capability.electric.research.03"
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
        "workbookRow": 105,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把新原料转化为电气时代可组装的材料与器件？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 101,
      "technologyId": "technology.electric.research.04-coil-engineering",
      "localizationKey": "content.technology.electric.research.04-coil-engineering.name",
      "labels": {
        "zh-CN": "线圈工程",
        "en": null
      },
      "eraId": "era.electric",
      "eraLabel": {
        "zh-CN": "电气",
        "en": null
      },
      "branchId": "research",
      "branchLabel": {
        "zh-CN": "科研",
        "en": null
      },
      "tier": 4,
      "prerequisiteIds": [
        "technology.electric.build.03-substation-construction",
        "technology.electric.research.03-wafer-firing"
      ],
      "revealCondition": {
        "zh-CN": "完成硅片烧制后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.copper-ore",
          "amount": 10
        },
        {
          "itemId": "item.electric.zinc-plate",
          "amount": 12
        }
      ],
      "grants": {
        "buildingIds": [
          "building.electric.insulation-press"
        ],
        "recipeIds": [
          "recipe.electric.silicon-wafer",
          "recipe.electric.switchgear-module",
          "recipe.electric.transformer-core"
        ],
        "itemIds": [
          "item.electric.silicon-wafer",
          "item.electric.switchgear-module",
          "item.electric.transformer-core"
        ],
        "capabilityIds": [
          "capability.electric.research.04"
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
        "workbookRow": 106,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把新原料转化为电气时代可组装的材料与器件？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 102,
      "technologyId": "technology.electric.research.05-capacitors-and-relays",
      "localizationKey": "content.technology.electric.research.05-capacitors-and-relays.name",
      "labels": {
        "zh-CN": "电容与继电",
        "en": null
      },
      "eraId": "era.electric",
      "eraLabel": {
        "zh-CN": "电气",
        "en": null
      },
      "branchId": "research",
      "branchLabel": {
        "zh-CN": "科研",
        "en": null
      },
      "tier": 5,
      "prerequisiteIds": [
        "technology.electric.research.04-coil-engineering"
      ],
      "revealCondition": {
        "zh-CN": "完成线圈工程后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.electric.insulated-cable",
          "amount": 12
        },
        {
          "itemId": "item.copper-ore",
          "amount": 14
        },
        {
          "itemId": "item.electric.mica",
          "amount": 16
        }
      ],
      "grants": {
        "buildingIds": [
          "building.electric.electrical-lab"
        ],
        "recipeIds": [
          "recipe.electric.alternate-copper-wire",
          "recipe.electric.grid-meter",
          "recipe.electric.sensor-probe"
        ],
        "itemIds": [
          "item.electric.grid-meter",
          "item.electric.sensor-probe"
        ],
        "capabilityIds": [
          "capability.electric.research.05"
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
        "workbookRow": 107,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把新原料转化为电气时代可组装的材料与器件？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 103,
      "technologyId": "technology.electric.research.06-power-units",
      "localizationKey": "content.technology.electric.research.06-power-units.name",
      "labels": {
        "zh-CN": "动力单元",
        "en": null
      },
      "eraId": "era.electric",
      "eraLabel": {
        "zh-CN": "电气",
        "en": null
      },
      "branchId": "research",
      "branchLabel": {
        "zh-CN": "科研",
        "en": null
      },
      "tier": 6,
      "prerequisiteIds": [
        "technology.electric.research.05-capacitors-and-relays"
      ],
      "revealCondition": {
        "zh-CN": "完成电容与继电后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.electric.capacitor-cell",
          "amount": 14
        },
        {
          "itemId": "item.electric.sensor-probe",
          "amount": 16
        },
        {
          "itemId": "item.electric.lighting-module",
          "amount": 18
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [
          "recipe.electric.alternate-power-unit",
          "recipe.electric.circuit-textbook"
        ],
        "itemIds": [
          "item.electric.circuit-textbook"
        ],
        "capabilityIds": [
          "capability.electric.research.06"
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
        "workbookRow": 108,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把新原料转化为电气时代可组装的材料与器件？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 104,
      "technologyId": "technology.electric.research.07-electrical-science-integration",
      "localizationKey": "content.technology.electric.research.07-electrical-science-integration.name",
      "labels": {
        "zh-CN": "电气科学总成",
        "en": null
      },
      "eraId": "era.electric",
      "eraLabel": {
        "zh-CN": "电气",
        "en": null
      },
      "branchId": "research",
      "branchLabel": {
        "zh-CN": "科研",
        "en": null
      },
      "tier": 7,
      "prerequisiteIds": [
        "technology.electric.gather.06-crystal-purification",
        "technology.electric.research.06-power-units"
      ],
      "revealCondition": {
        "zh-CN": "完成动力单元后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.electric.resistor-pack",
          "amount": 16
        },
        {
          "itemId": "item.electric.power-conduit",
          "amount": 18
        },
        {
          "itemId": "item.electric.circuit-textbook",
          "amount": 20
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [
          "recipe.electric.city-signal-beacon"
        ],
        "itemIds": [
          "item.electric.city-signal-beacon"
        ],
        "capabilityIds": [
          "capability.electric.research.07"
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
        "workbookRow": 109,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把新原料转化为电气时代可组装的材料与器件？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 105,
      "technologyId": "technology.electric.battle.01-overcurrent-detection",
      "localizationKey": "content.technology.electric.battle.01-overcurrent-detection.name",
      "labels": {
        "zh-CN": "过流检测",
        "en": null
      },
      "eraId": "era.electric",
      "eraLabel": {
        "zh-CN": "电气",
        "en": null
      },
      "branchId": "combat",
      "branchLabel": {
        "zh-CN": "战斗",
        "en": null
      },
      "tier": 1,
      "prerequisiteIds": [
        "technology.steam.battle.07-pressure-safety-protocols"
      ],
      "revealCondition": {
        "zh-CN": "电气时代激活后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.copper-ore",
          "amount": 4
        },
        {
          "itemId": "item.electric.zinc-ore",
          "amount": 6
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [],
        "itemIds": [],
        "capabilityIds": [
          "capability.electric.battle.01"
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
        "workbookRow": 110,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样让电气时代的工厂在风险、断供或故障后安全恢复？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 106,
      "technologyId": "technology.electric.battle.02-surge-absorption",
      "localizationKey": "content.technology.electric.battle.02-surge-absorption.name",
      "labels": {
        "zh-CN": "浪涌吸收",
        "en": null
      },
      "eraId": "era.electric",
      "eraLabel": {
        "zh-CN": "电气",
        "en": null
      },
      "branchId": "combat",
      "branchLabel": {
        "zh-CN": "战斗",
        "en": null
      },
      "tier": 2,
      "prerequisiteIds": [
        "technology.electric.battle.01-overcurrent-detection"
      ],
      "revealCondition": {
        "zh-CN": "完成过流检测后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.electric.zinc-plate",
          "amount": 6
        },
        {
          "itemId": "item.copper-ore",
          "amount": 8
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [],
        "itemIds": [],
        "capabilityIds": [
          "capability.electric.battle.02"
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
        "workbookRow": 111,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样让电气时代的工厂在风险、断供或故障后安全恢复？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 107,
      "technologyId": "technology.electric.battle.03-arc-isolation",
      "localizationKey": "content.technology.electric.battle.03-arc-isolation.name",
      "labels": {
        "zh-CN": "电弧隔离",
        "en": null
      },
      "eraId": "era.electric",
      "eraLabel": {
        "zh-CN": "电气",
        "en": null
      },
      "branchId": "combat",
      "branchLabel": {
        "zh-CN": "战斗",
        "en": null
      },
      "tier": 3,
      "prerequisiteIds": [
        "technology.electric.battle.02-surge-absorption"
      ],
      "revealCondition": {
        "zh-CN": "完成浪涌吸收后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.electric.zinc-ore",
          "amount": 8
        },
        {
          "itemId": "item.electric.zinc-plate",
          "amount": 10
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [],
        "itemIds": [],
        "capabilityIds": [
          "capability.electric.battle.03"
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
        "workbookRow": 112,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样让电气时代的工厂在风险、断供或故障后安全恢复？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 108,
      "technologyId": "technology.electric.battle.04-sectional-shutdown",
      "localizationKey": "content.technology.electric.battle.04-sectional-shutdown.name",
      "labels": {
        "zh-CN": "分区断电",
        "en": null
      },
      "eraId": "era.electric",
      "eraLabel": {
        "zh-CN": "电气",
        "en": null
      },
      "branchId": "combat",
      "branchLabel": {
        "zh-CN": "战斗",
        "en": null
      },
      "tier": 4,
      "prerequisiteIds": [
        "technology.electric.battle.03-arc-isolation",
        "technology.electric.research.03-wafer-firing"
      ],
      "revealCondition": {
        "zh-CN": "完成电弧隔离后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.electric.mica",
          "amount": 10
        },
        {
          "itemId": "item.electric.silver-contact",
          "amount": 12
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [],
        "itemIds": [],
        "capabilityIds": [
          "capability.electric.battle.04"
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
        "workbookRow": 113,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样让电气时代的工厂在风险、断供或故障后安全恢复？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 109,
      "technologyId": "technology.electric.battle.05-emergency-power",
      "localizationKey": "content.technology.electric.battle.05-emergency-power.name",
      "labels": {
        "zh-CN": "应急电源",
        "en": null
      },
      "eraId": "era.electric",
      "eraLabel": {
        "zh-CN": "电气",
        "en": null
      },
      "branchId": "combat",
      "branchLabel": {
        "zh-CN": "战斗",
        "en": null
      },
      "tier": 5,
      "prerequisiteIds": [
        "technology.electric.battle.04-sectional-shutdown"
      ],
      "revealCondition": {
        "zh-CN": "完成分区断电后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.electric.power-unit",
          "amount": 12
        },
        {
          "itemId": "item.electric.mica",
          "amount": 14
        },
        {
          "itemId": "item.electric.zinc-plate",
          "amount": 16
        }
      ],
      "grants": {
        "buildingIds": [
          "building.electric.substation"
        ],
        "recipeIds": [
          "recipe.electric.lighting-module"
        ],
        "itemIds": [
          "item.electric.lighting-module"
        ],
        "capabilityIds": [
          "capability.electric.battle.05"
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
        "workbookRow": 114,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样让电气时代的工厂在风险、断供或故障后安全恢复？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 110,
      "technologyId": "technology.electric.battle.06-grid-reset",
      "localizationKey": "content.technology.electric.battle.06-grid-reset.name",
      "labels": {
        "zh-CN": "电网复位",
        "en": null
      },
      "eraId": "era.electric",
      "eraLabel": {
        "zh-CN": "电气",
        "en": null
      },
      "branchId": "combat",
      "branchLabel": {
        "zh-CN": "战斗",
        "en": null
      },
      "tier": 6,
      "prerequisiteIds": [
        "technology.electric.battle.05-emergency-power"
      ],
      "revealCondition": {
        "zh-CN": "完成应急电源后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.electric.relay-core",
          "amount": 14
        },
        {
          "itemId": "item.electric.battery-rack",
          "amount": 16
        },
        {
          "itemId": "item.electric.nickel-ore",
          "amount": 18
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [
          "recipe.electric.alternate-power-conduit",
          "recipe.electric.grid-permit",
          "recipe.electric.surge-arrestor"
        ],
        "itemIds": [
          "item.electric.grid-permit",
          "item.electric.surge-arrestor"
        ],
        "capabilityIds": [
          "capability.electric.battle.06"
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
        "workbookRow": 115,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样让电气时代的工厂在风险、断供或故障后安全恢复？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 111,
      "technologyId": "technology.electric.battle.07-grid-protection-protocols",
      "localizationKey": "content.technology.electric.battle.07-grid-protection-protocols.name",
      "labels": {
        "zh-CN": "电网保护规程",
        "en": null
      },
      "eraId": "era.electric",
      "eraLabel": {
        "zh-CN": "电气",
        "en": null
      },
      "branchId": "combat",
      "branchLabel": {
        "zh-CN": "战斗",
        "en": null
      },
      "tier": 7,
      "prerequisiteIds": [
        "technology.electric.battle.06-grid-reset",
        "technology.electric.build.06-city-lighting"
      ],
      "revealCondition": {
        "zh-CN": "完成电网复位后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.electric.rectifier-plate",
          "amount": 16
        },
        {
          "itemId": "item.electric.lighting-module",
          "amount": 18
        },
        {
          "itemId": "item.electric.zinc-ore",
          "amount": 20
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [
          "recipe.electric.emergency-power-pack"
        ],
        "itemIds": [
          "item.electric.emergency-power-pack"
        ],
        "capabilityIds": [
          "capability.electric.battle.07"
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
        "workbookRow": 116,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样让电气时代的工厂在风险、断供或故障后安全恢复？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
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
    {
      "deterministicOrder": 140,
      "technologyId": "technology.planetary.gather.01-remote-survey",
      "localizationKey": "content.technology.planetary.gather.01-remote-survey.name",
      "labels": {
        "zh-CN": "远端勘探",
        "en": null
      },
      "eraId": "era.planetary",
      "eraLabel": {
        "zh-CN": "行星",
        "en": null
      },
      "branchId": "gathering",
      "branchLabel": {
        "zh-CN": "采集",
        "en": null
      },
      "tier": 1,
      "prerequisiteIds": [
        "technology.automation.gather.07-automation-resource-model"
      ],
      "revealCondition": {
        "zh-CN": "行星时代激活后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.planetary.basalt-fiber",
          "amount": 4
        },
        {
          "itemId": "item.planetary.algae-biomass",
          "amount": 6
        }
      ],
      "grants": {
        "buildingIds": [
          "building.planetary.biosampler"
        ],
        "recipeIds": [],
        "itemIds": [
          "item.planetary.algae-biomass",
          "item.planetary.basalt-fiber"
        ],
        "capabilityIds": [
          "capability.planetary.gather.01"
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
        "workbookRow": 145,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样稳定取得行星时代更稀有或更难覆盖的资源？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 141,
      "technologyId": "technology.planetary.gather.02-biological-extraction",
      "localizationKey": "content.technology.planetary.gather.02-biological-extraction.name",
      "labels": {
        "zh-CN": "生物资源采集",
        "en": null
      },
      "eraId": "era.planetary",
      "eraLabel": {
        "zh-CN": "行星",
        "en": null
      },
      "branchId": "gathering",
      "branchLabel": {
        "zh-CN": "采集",
        "en": null
      },
      "tier": 2,
      "prerequisiteIds": [
        "technology.planetary.gather.01-remote-survey"
      ],
      "revealCondition": {
        "zh-CN": "完成远端勘探后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.planetary.algae-biomass",
          "amount": 6
        },
        {
          "itemId": "item.planetary.basalt-fiber",
          "amount": 8
        }
      ],
      "grants": {
        "buildingIds": [
          "building.planetary.extractor-titanium-sand"
        ],
        "recipeIds": [],
        "itemIds": [
          "item.planetary.titanium-sand"
        ],
        "capabilityIds": [
          "capability.planetary.gather.02"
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
        "workbookRow": 146,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样稳定取得行星时代更稀有或更难覆盖的资源？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 142,
      "technologyId": "technology.planetary.gather.03-atmospheric-harvesting",
      "localizationKey": "content.technology.planetary.gather.03-atmospheric-harvesting.name",
      "labels": {
        "zh-CN": "大气采集",
        "en": null
      },
      "eraId": "era.planetary",
      "eraLabel": {
        "zh-CN": "行星",
        "en": null
      },
      "branchId": "gathering",
      "branchLabel": {
        "zh-CN": "采集",
        "en": null
      },
      "tier": 3,
      "prerequisiteIds": [
        "technology.planetary.gather.02-biological-extraction"
      ],
      "revealCondition": {
        "zh-CN": "完成生物资源采集后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.planetary.bio-resin",
          "amount": 8
        },
        {
          "itemId": "item.planetary.ammonia",
          "amount": 10
        }
      ],
      "grants": {
        "buildingIds": [
          "building.planetary.extractor-atmospheric-nitrogen"
        ],
        "recipeIds": [],
        "itemIds": [
          "item.planetary.atmospheric-nitrogen"
        ],
        "capabilityIds": [
          "capability.planetary.gather.03"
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
        "workbookRow": 147,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样稳定取得行星时代更稀有或更难覆盖的资源？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 143,
      "technologyId": "technology.planetary.gather.04-titanium-mining",
      "localizationKey": "content.technology.planetary.gather.04-titanium-mining.name",
      "labels": {
        "zh-CN": "钛砂开采",
        "en": null
      },
      "eraId": "era.planetary",
      "eraLabel": {
        "zh-CN": "行星",
        "en": null
      },
      "branchId": "gathering",
      "branchLabel": {
        "zh-CN": "采集",
        "en": null
      },
      "tier": 4,
      "prerequisiteIds": [
        "technology.planetary.gather.03-atmospheric-harvesting",
        "technology.planetary.research.03-water-cycles"
      ],
      "revealCondition": {
        "zh-CN": "完成大气采集后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.planetary.life-support-membrane",
          "amount": 10
        },
        {
          "itemId": "item.planetary.basalt-fiber",
          "amount": 12
        }
      ],
      "grants": {
        "buildingIds": [
          "building.planetary.atmospheric-harvester",
          "building.planetary.extractor-saline-water"
        ],
        "recipeIds": [],
        "itemIds": [
          "item.planetary.saline-water"
        ],
        "capabilityIds": [
          "capability.planetary.gather.04"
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
        "workbookRow": 148,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样稳定取得行星时代更稀有或更难覆盖的资源？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 144,
      "technologyId": "technology.planetary.gather.05-saline-pumping",
      "localizationKey": "content.technology.planetary.gather.05-saline-pumping.name",
      "labels": {
        "zh-CN": "盐水抽取",
        "en": null
      },
      "eraId": "era.planetary",
      "eraLabel": {
        "zh-CN": "行星",
        "en": null
      },
      "branchId": "gathering",
      "branchLabel": {
        "zh-CN": "采集",
        "en": null
      },
      "tier": 5,
      "prerequisiteIds": [
        "technology.planetary.gather.04-titanium-mining"
      ],
      "revealCondition": {
        "zh-CN": "完成钛砂开采后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.planetary.nutrient-gel",
          "amount": 12
        },
        {
          "itemId": "item.planetary.ecological-substrate",
          "amount": 14
        },
        {
          "itemId": "item.planetary.water-recycler-core",
          "amount": 16
        }
      ],
      "grants": {
        "buildingIds": [
          "building.planetary.extractor-microbial-culture"
        ],
        "recipeIds": [],
        "itemIds": [
          "item.planetary.microbial-culture"
        ],
        "capabilityIds": [
          "capability.planetary.gather.05"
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
        "workbookRow": 149,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样稳定取得行星时代更稀有或更难覆盖的资源？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 145,
      "technologyId": "technology.planetary.gather.06-microbial-conservation",
      "localizationKey": "content.technology.planetary.gather.06-microbial-conservation.name",
      "labels": {
        "zh-CN": "微生物保育",
        "en": null
      },
      "eraId": "era.planetary",
      "eraLabel": {
        "zh-CN": "行星",
        "en": null
      },
      "branchId": "gathering",
      "branchLabel": {
        "zh-CN": "采集",
        "en": null
      },
      "tier": 6,
      "prerequisiteIds": [
        "technology.planetary.gather.05-saline-pumping"
      ],
      "revealCondition": {
        "zh-CN": "完成盐水抽取后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.planetary.ammonia",
          "amount": 14
        },
        {
          "itemId": "item.planetary.ecological-substrate",
          "amount": 16
        },
        {
          "itemId": "item.planetary.climate-regulator",
          "amount": 18
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [],
        "itemIds": [],
        "capabilityIds": [
          "capability.planetary.gather.06"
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
        "workbookRow": 150,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样稳定取得行星时代更稀有或更难覆盖的资源？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 146,
      "technologyId": "technology.planetary.gather.07-planetary-resource-coordination",
      "localizationKey": "content.technology.planetary.gather.07-planetary-resource-coordination.name",
      "labels": {
        "zh-CN": "行星资源协调",
        "en": null
      },
      "eraId": "era.planetary",
      "eraLabel": {
        "zh-CN": "行星",
        "en": null
      },
      "branchId": "gathering",
      "branchLabel": {
        "zh-CN": "采集",
        "en": null
      },
      "tier": 7,
      "prerequisiteIds": [
        "technology.planetary.build.06-orbital-yard",
        "technology.planetary.gather.06-microbial-conservation"
      ],
      "revealCondition": {
        "zh-CN": "完成微生物保育后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.planetary.purified-water",
          "amount": 16
        },
        {
          "itemId": "item.planetary.carbon-scrubber",
          "amount": 18
        },
        {
          "itemId": "item.planetary.habitat-module",
          "amount": 20
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [],
        "itemIds": [],
        "capabilityIds": [
          "capability.planetary.gather.07"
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
        "workbookRow": 151,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样稳定取得行星时代更稀有或更难覆盖的资源？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 147,
      "technologyId": "technology.planetary.build.01-interregional-logistics",
      "localizationKey": "content.technology.planetary.build.01-interregional-logistics.name",
      "labels": {
        "zh-CN": "跨区物流",
        "en": null
      },
      "eraId": "era.planetary",
      "eraLabel": {
        "zh-CN": "行星",
        "en": null
      },
      "branchId": "construction",
      "branchLabel": {
        "zh-CN": "建造",
        "en": null
      },
      "tier": 1,
      "prerequisiteIds": [
        "technology.automation.build.07-unattended-region-engineering"
      ],
      "revealCondition": {
        "zh-CN": "行星时代激活后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.planetary.algae-biomass",
          "amount": 4
        },
        {
          "itemId": "item.planetary.basalt-fiber",
          "amount": 6
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [],
        "itemIds": [],
        "capabilityIds": [
          "capability.planetary.build.01"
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
        "workbookRow": 152,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把行星时代的物流、设施与工程扩展成可复用网络？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 148,
      "technologyId": "technology.planetary.build.02-habitat-sealing",
      "localizationKey": "content.technology.planetary.build.02-habitat-sealing.name",
      "labels": {
        "zh-CN": "栖居地密封",
        "en": null
      },
      "eraId": "era.planetary",
      "eraLabel": {
        "zh-CN": "行星",
        "en": null
      },
      "branchId": "construction",
      "branchLabel": {
        "zh-CN": "建造",
        "en": null
      },
      "tier": 2,
      "prerequisiteIds": [
        "technology.planetary.build.01-interregional-logistics"
      ],
      "revealCondition": {
        "zh-CN": "完成跨区物流后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.planetary.composite-fiber",
          "amount": 6
        },
        {
          "itemId": "item.planetary.algae-biomass",
          "amount": 8
        }
      ],
      "grants": {
        "buildingIds": [
          "building.planetary.composite-press"
        ],
        "recipeIds": [
          "recipe.planetary.composite-panel",
          "recipe.planetary.habitat-seal"
        ],
        "itemIds": [
          "item.planetary.composite-panel",
          "item.planetary.habitat-seal"
        ],
        "capabilityIds": [
          "capability.planetary.build.02"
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
        "workbookRow": 153,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把行星时代的物流、设施与工程扩展成可复用网络？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 149,
      "technologyId": "technology.planetary.build.03-orbital-trusses",
      "localizationKey": "content.technology.planetary.build.03-orbital-trusses.name",
      "labels": {
        "zh-CN": "轨道桁架",
        "en": null
      },
      "eraId": "era.planetary",
      "eraLabel": {
        "zh-CN": "行星",
        "en": null
      },
      "branchId": "construction",
      "branchLabel": {
        "zh-CN": "建造",
        "en": null
      },
      "tier": 3,
      "prerequisiteIds": [
        "technology.planetary.build.02-habitat-sealing"
      ],
      "revealCondition": {
        "zh-CN": "完成栖居地密封后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.planetary.ammonia",
          "amount": 8
        },
        {
          "itemId": "item.planetary.algae-biomass",
          "amount": 10
        }
      ],
      "grants": {
        "buildingIds": [
          "building.planetary.life-support-assembler"
        ],
        "recipeIds": [
          "recipe.planetary.life-support-membrane",
          "recipe.planetary.orbital-ceramic"
        ],
        "itemIds": [
          "item.planetary.life-support-membrane",
          "item.planetary.orbital-ceramic"
        ],
        "capabilityIds": [
          "capability.planetary.build.03"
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
        "workbookRow": 154,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把行星时代的物流、设施与工程扩展成可复用网络？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 150,
      "technologyId": "technology.planetary.build.04-cargo-capsule-routing",
      "localizationKey": "content.technology.planetary.build.04-cargo-capsule-routing.name",
      "labels": {
        "zh-CN": "货运舱调度",
        "en": null
      },
      "eraId": "era.planetary",
      "eraLabel": {
        "zh-CN": "行星",
        "en": null
      },
      "branchId": "construction",
      "branchLabel": {
        "zh-CN": "建造",
        "en": null
      },
      "tier": 4,
      "prerequisiteIds": [
        "technology.planetary.build.03-orbital-trusses",
        "technology.planetary.gather.03-atmospheric-harvesting"
      ],
      "revealCondition": {
        "zh-CN": "完成轨道桁架后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.planetary.life-support-medium",
          "amount": 10
        },
        {
          "itemId": "item.planetary.bio-resin",
          "amount": 12
        }
      ],
      "grants": {
        "buildingIds": [
          "building.planetary.orbital-fabricator"
        ],
        "recipeIds": [
          "recipe.planetary.cryogenic-pipe",
          "recipe.planetary.radiation-laminate"
        ],
        "itemIds": [
          "item.planetary.cryogenic-pipe",
          "item.planetary.radiation-laminate"
        ],
        "capabilityIds": [
          "capability.planetary.build.04"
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
        "workbookRow": 155,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把行星时代的物流、设施与工程扩展成可复用网络？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 151,
      "technologyId": "technology.planetary.build.05-planetary-relays",
      "localizationKey": "content.technology.planetary.build.05-planetary-relays.name",
      "labels": {
        "zh-CN": "行星中继",
        "en": null
      },
      "eraId": "era.planetary",
      "eraLabel": {
        "zh-CN": "行星",
        "en": null
      },
      "branchId": "construction",
      "branchLabel": {
        "zh-CN": "建造",
        "en": null
      },
      "tier": 5,
      "prerequisiteIds": [
        "technology.planetary.build.04-cargo-capsule-routing"
      ],
      "revealCondition": {
        "zh-CN": "完成货运舱调度后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.planetary.life-support-membrane",
          "amount": 12
        },
        {
          "itemId": "item.planetary.water-recycler-core",
          "amount": 14
        },
        {
          "itemId": "item.planetary.titanium-sand",
          "amount": 16
        }
      ],
      "grants": {
        "buildingIds": [
          "building.planetary.area-light-tower",
          "building.planetary.interregional-terminal"
        ],
        "recipeIds": [
          "recipe.planetary.alternate-composite-panel",
          "recipe.planetary.habitat-module",
          "recipe.planetary.regional-cargo-capsule"
        ],
        "itemIds": [
          "item.planetary.habitat-module",
          "item.planetary.regional-cargo-capsule"
        ],
        "capabilityIds": [
          "capability.planetary.build.05"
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
        "workbookRow": 156,
        "workbookStatus": "[V5提案] 原科技节点；照明建筑grant为[待定] HOLD，未进入Content/Runtime",
        "workbookPlayerProblemZhCN": "怎样把行星时代的物流、设施与工程扩展成可复用网络？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 152,
      "technologyId": "technology.planetary.build.06-orbital-yard",
      "localizationKey": "content.technology.planetary.build.06-orbital-yard.name",
      "labels": {
        "zh-CN": "轨道工场",
        "en": null
      },
      "eraId": "era.planetary",
      "eraLabel": {
        "zh-CN": "行星",
        "en": null
      },
      "branchId": "construction",
      "branchLabel": {
        "zh-CN": "建造",
        "en": null
      },
      "tier": 6,
      "prerequisiteIds": [
        "technology.planetary.build.05-planetary-relays"
      ],
      "revealCondition": {
        "zh-CN": "完成行星中继后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.planetary.composite-panel",
          "amount": 14
        },
        {
          "itemId": "item.planetary.water-recycler-core",
          "amount": 16
        },
        {
          "itemId": "item.planetary.habitat-module",
          "amount": 18
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [
          "recipe.planetary.orbital-truss"
        ],
        "itemIds": [
          "item.planetary.orbital-truss"
        ],
        "capabilityIds": [
          "capability.planetary.build.06"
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
        "workbookRow": 157,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把行星时代的物流、设施与工程扩展成可复用网络？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 153,
      "technologyId": "technology.planetary.build.07-planetary-network-engineering",
      "localizationKey": "content.technology.planetary.build.07-planetary-network-engineering.name",
      "labels": {
        "zh-CN": "行星网络工程",
        "en": null
      },
      "eraId": "era.planetary",
      "eraLabel": {
        "zh-CN": "行星",
        "en": null
      },
      "branchId": "construction",
      "branchLabel": {
        "zh-CN": "建造",
        "en": null
      },
      "tier": 7,
      "prerequisiteIds": [
        "technology.planetary.build.06-orbital-yard",
        "technology.planetary.research.06-orbital-materials"
      ],
      "revealCondition": {
        "zh-CN": "完成轨道工场后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.planetary.habitat-seal",
          "amount": 16
        },
        {
          "itemId": "item.planetary.orbital-component",
          "amount": 18
        },
        {
          "itemId": "item.planetary.planetary-relay",
          "amount": 20
        }
      ],
      "grants": {
        "buildingIds": [
          "building.planetary.orbital-yard"
        ],
        "recipeIds": [
          "recipe.planetary.continuity-charter"
        ],
        "itemIds": [
          "item.planetary.continuity-charter"
        ],
        "capabilityIds": [
          "capability.planetary.build.07"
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
        "workbookRow": 158,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把行星时代的物流、设施与工程扩展成可复用网络？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 154,
      "technologyId": "technology.planetary.research.01-bio-resins",
      "localizationKey": "content.technology.planetary.research.01-bio-resins.name",
      "labels": {
        "zh-CN": "生物树脂",
        "en": null
      },
      "eraId": "era.planetary",
      "eraLabel": {
        "zh-CN": "行星",
        "en": null
      },
      "branchId": "research",
      "branchLabel": {
        "zh-CN": "科研",
        "en": null
      },
      "tier": 1,
      "prerequisiteIds": [
        "technology.automation.research.07-control-science-integration"
      ],
      "revealCondition": {
        "zh-CN": "行星时代激活后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.planetary.basalt-fiber",
          "amount": 4
        },
        {
          "itemId": "item.planetary.algae-biomass",
          "amount": 6
        }
      ],
      "grants": {
        "buildingIds": [
          "building.planetary.bioreactor"
        ],
        "recipeIds": [
          "recipe.planetary.bio-resin",
          "recipe.planetary.composite-fiber"
        ],
        "itemIds": [
          "item.planetary.bio-resin",
          "item.planetary.composite-fiber"
        ],
        "capabilityIds": [
          "capability.planetary.research.01"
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
        "workbookRow": 159,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把新原料转化为行星时代可组装的材料与器件？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 155,
      "technologyId": "technology.planetary.research.02-composite-engineering",
      "localizationKey": "content.technology.planetary.research.02-composite-engineering.name",
      "labels": {
        "zh-CN": "复合材料",
        "en": null
      },
      "eraId": "era.planetary",
      "eraLabel": {
        "zh-CN": "行星",
        "en": null
      },
      "branchId": "research",
      "branchLabel": {
        "zh-CN": "科研",
        "en": null
      },
      "tier": 2,
      "prerequisiteIds": [
        "technology.planetary.research.01-bio-resins"
      ],
      "revealCondition": {
        "zh-CN": "完成生物树脂后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.planetary.bio-resin",
          "amount": 6
        },
        {
          "itemId": "item.planetary.composite-fiber",
          "amount": 8
        }
      ],
      "grants": {
        "buildingIds": [
          "building.planetary.titanium-smelter"
        ],
        "recipeIds": [
          "recipe.planetary.ammonia",
          "recipe.planetary.titanium-plate"
        ],
        "itemIds": [
          "item.planetary.ammonia",
          "item.planetary.titanium-plate"
        ],
        "capabilityIds": [
          "capability.planetary.research.02"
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
        "workbookRow": 160,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把新原料转化为行星时代可组装的材料与器件？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 156,
      "technologyId": "technology.planetary.research.03-water-cycles",
      "localizationKey": "content.technology.planetary.research.03-water-cycles.name",
      "labels": {
        "zh-CN": "水循环",
        "en": null
      },
      "eraId": "era.planetary",
      "eraLabel": {
        "zh-CN": "行星",
        "en": null
      },
      "branchId": "research",
      "branchLabel": {
        "zh-CN": "科研",
        "en": null
      },
      "tier": 3,
      "prerequisiteIds": [
        "technology.planetary.research.02-composite-engineering"
      ],
      "revealCondition": {
        "zh-CN": "完成复合材料后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.planetary.algae-biomass",
          "amount": 8
        },
        {
          "itemId": "item.planetary.bio-resin",
          "amount": 10
        }
      ],
      "grants": {
        "buildingIds": [
          "building.planetary.water-purifier"
        ],
        "recipeIds": [
          "recipe.planetary.ecological-substrate",
          "recipe.planetary.life-support-medium",
          "recipe.planetary.purified-water"
        ],
        "itemIds": [
          "item.planetary.ecological-substrate",
          "item.planetary.life-support-medium",
          "item.planetary.purified-water"
        ],
        "capabilityIds": [
          "capability.planetary.research.03"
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
        "workbookRow": 161,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把新原料转化为行星时代可组装的材料与器件？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 157,
      "technologyId": "technology.planetary.research.04-nutrient-cultivation",
      "localizationKey": "content.technology.planetary.research.04-nutrient-cultivation.name",
      "labels": {
        "zh-CN": "营养培养",
        "en": null
      },
      "eraId": "era.planetary",
      "eraLabel": {
        "zh-CN": "行星",
        "en": null
      },
      "branchId": "research",
      "branchLabel": {
        "zh-CN": "科研",
        "en": null
      },
      "tier": 4,
      "prerequisiteIds": [
        "technology.planetary.build.03-orbital-trusses",
        "technology.planetary.research.03-water-cycles"
      ],
      "revealCondition": {
        "zh-CN": "完成水循环后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.planetary.titanium-sand",
          "amount": 10
        },
        {
          "itemId": "item.planetary.ammonia",
          "amount": 12
        }
      ],
      "grants": {
        "buildingIds": [
          "building.planetary.nutrient-cultivator"
        ],
        "recipeIds": [
          "recipe.planetary.carbon-scrubber",
          "recipe.planetary.nutrient-gel",
          "recipe.planetary.water-recycler-core"
        ],
        "itemIds": [
          "item.planetary.carbon-scrubber",
          "item.planetary.nutrient-gel",
          "item.planetary.water-recycler-core"
        ],
        "capabilityIds": [
          "capability.planetary.research.04"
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
        "workbookRow": 162,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把新原料转化为行星时代可组装的材料与器件？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 158,
      "technologyId": "technology.planetary.research.05-life-support-science",
      "localizationKey": "content.technology.planetary.research.05-life-support-science.name",
      "labels": {
        "zh-CN": "生命维持",
        "en": null
      },
      "eraId": "era.planetary",
      "eraLabel": {
        "zh-CN": "行星",
        "en": null
      },
      "branchId": "research",
      "branchLabel": {
        "zh-CN": "科研",
        "en": null
      },
      "tier": 5,
      "prerequisiteIds": [
        "technology.planetary.research.04-nutrient-cultivation"
      ],
      "revealCondition": {
        "zh-CN": "完成营养培养后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.planetary.cryogenic-pipe",
          "amount": 12
        },
        {
          "itemId": "item.planetary.titanium-sand",
          "amount": 14
        },
        {
          "itemId": "item.planetary.bio-resin",
          "amount": 16
        }
      ],
      "grants": {
        "buildingIds": [
          "building.planetary.ecological-institute"
        ],
        "recipeIds": [
          "recipe.planetary.alternate-bio-resin",
          "recipe.planetary.climate-regulator",
          "recipe.planetary.orbital-component"
        ],
        "itemIds": [
          "item.planetary.climate-regulator",
          "item.planetary.orbital-component"
        ],
        "capabilityIds": [
          "capability.planetary.research.05"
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
        "workbookRow": 163,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把新原料转化为行星时代可组装的材料与器件？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 159,
      "technologyId": "technology.planetary.research.06-orbital-materials",
      "localizationKey": "content.technology.planetary.research.06-orbital-materials.name",
      "labels": {
        "zh-CN": "轨道材料",
        "en": null
      },
      "eraId": "era.planetary",
      "eraLabel": {
        "zh-CN": "行星",
        "en": null
      },
      "branchId": "research",
      "branchLabel": {
        "zh-CN": "科研",
        "en": null
      },
      "tier": 6,
      "prerequisiteIds": [
        "technology.planetary.research.05-life-support-science"
      ],
      "revealCondition": {
        "zh-CN": "完成生命维持后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.planetary.orbital-ceramic",
          "amount": 14
        },
        {
          "itemId": "item.planetary.regional-cargo-capsule",
          "amount": 16
        },
        {
          "itemId": "item.planetary.basalt-fiber",
          "amount": 18
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [
          "recipe.planetary.alternate-ecological-substrate",
          "recipe.planetary.biosphere-seed-bank"
        ],
        "itemIds": [
          "item.planetary.biosphere-seed-bank"
        ],
        "capabilityIds": [
          "capability.planetary.research.06"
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
        "workbookRow": 164,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把新原料转化为行星时代可组装的材料与器件？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 160,
      "technologyId": "technology.planetary.research.07-ecological-systems-integration",
      "localizationKey": "content.technology.planetary.research.07-ecological-systems-integration.name",
      "labels": {
        "zh-CN": "生态系统总成",
        "en": null
      },
      "eraId": "era.planetary",
      "eraLabel": {
        "zh-CN": "行星",
        "en": null
      },
      "branchId": "research",
      "branchLabel": {
        "zh-CN": "科研",
        "en": null
      },
      "tier": 7,
      "prerequisiteIds": [
        "technology.planetary.gather.06-microbial-conservation",
        "technology.planetary.research.06-orbital-materials"
      ],
      "revealCondition": {
        "zh-CN": "完成轨道材料后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.planetary.radiation-laminate",
          "amount": 16
        },
        {
          "itemId": "item.planetary.orbital-truss",
          "amount": 18
        },
        {
          "itemId": "item.planetary.algae-biomass",
          "amount": 20
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [
          "recipe.planetary.planetary-census-core"
        ],
        "itemIds": [
          "item.planetary.planetary-census-core"
        ],
        "capabilityIds": [
          "capability.planetary.research.07"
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
        "workbookRow": 165,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把新原料转化为行星时代可组装的材料与器件？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 161,
      "technologyId": "technology.planetary.battle.01-ecological-alerting",
      "localizationKey": "content.technology.planetary.battle.01-ecological-alerting.name",
      "labels": {
        "zh-CN": "生态告警",
        "en": null
      },
      "eraId": "era.planetary",
      "eraLabel": {
        "zh-CN": "行星",
        "en": null
      },
      "branchId": "combat",
      "branchLabel": {
        "zh-CN": "战斗",
        "en": null
      },
      "tier": 1,
      "prerequisiteIds": [
        "technology.automation.battle.07-autonomous-recovery-protocols"
      ],
      "revealCondition": {
        "zh-CN": "行星时代激活后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.planetary.algae-biomass",
          "amount": 4
        },
        {
          "itemId": "item.planetary.basalt-fiber",
          "amount": 6
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [],
        "itemIds": [],
        "capabilityIds": [
          "capability.planetary.battle.01"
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
        "workbookRow": 166,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样让行星时代的工厂在风险、断供或故障后安全恢复？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 162,
      "technologyId": "technology.planetary.battle.02-radiation-shielding",
      "localizationKey": "content.technology.planetary.battle.02-radiation-shielding.name",
      "labels": {
        "zh-CN": "辐射屏蔽",
        "en": null
      },
      "eraId": "era.planetary",
      "eraLabel": {
        "zh-CN": "行星",
        "en": null
      },
      "branchId": "combat",
      "branchLabel": {
        "zh-CN": "战斗",
        "en": null
      },
      "tier": 2,
      "prerequisiteIds": [
        "technology.planetary.battle.01-ecological-alerting"
      ],
      "revealCondition": {
        "zh-CN": "完成生态告警后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.planetary.basalt-fiber",
          "amount": 6
        },
        {
          "itemId": "item.planetary.bio-resin",
          "amount": 8
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [],
        "itemIds": [],
        "capabilityIds": [
          "capability.planetary.battle.02"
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
        "workbookRow": 167,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样让行星时代的工厂在风险、断供或故障后安全恢复？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 163,
      "technologyId": "technology.planetary.battle.03-environmental-isolation",
      "localizationKey": "content.technology.planetary.battle.03-environmental-isolation.name",
      "labels": {
        "zh-CN": "环境隔离",
        "en": null
      },
      "eraId": "era.planetary",
      "eraLabel": {
        "zh-CN": "行星",
        "en": null
      },
      "branchId": "combat",
      "branchLabel": {
        "zh-CN": "战斗",
        "en": null
      },
      "tier": 3,
      "prerequisiteIds": [
        "technology.planetary.battle.02-radiation-shielding"
      ],
      "revealCondition": {
        "zh-CN": "完成辐射屏蔽后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.planetary.bio-resin",
          "amount": 8
        },
        {
          "itemId": "item.planetary.ammonia",
          "amount": 10
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [],
        "itemIds": [],
        "capabilityIds": [
          "capability.planetary.battle.03"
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
        "workbookRow": 168,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样让行星时代的工厂在风险、断供或故障后安全恢复？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 164,
      "technologyId": "technology.planetary.battle.04-city-redundancy",
      "localizationKey": "content.technology.planetary.battle.04-city-redundancy.name",
      "labels": {
        "zh-CN": "城市冗余",
        "en": null
      },
      "eraId": "era.planetary",
      "eraLabel": {
        "zh-CN": "行星",
        "en": null
      },
      "branchId": "combat",
      "branchLabel": {
        "zh-CN": "战斗",
        "en": null
      },
      "tier": 4,
      "prerequisiteIds": [
        "technology.planetary.battle.03-environmental-isolation",
        "technology.planetary.research.03-water-cycles"
      ],
      "revealCondition": {
        "zh-CN": "完成环境隔离后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.planetary.composite-fiber",
          "amount": 10
        },
        {
          "itemId": "item.planetary.habitat-seal",
          "amount": 12
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [],
        "itemIds": [],
        "capabilityIds": [
          "capability.planetary.battle.04"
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
        "workbookRow": 169,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样让行星时代的工厂在风险、断供或故障后安全恢复？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 165,
      "technologyId": "technology.planetary.battle.05-interregional-rescue",
      "localizationKey": "content.technology.planetary.battle.05-interregional-rescue.name",
      "labels": {
        "zh-CN": "跨区救援",
        "en": null
      },
      "eraId": "era.planetary",
      "eraLabel": {
        "zh-CN": "行星",
        "en": null
      },
      "branchId": "combat",
      "branchLabel": {
        "zh-CN": "战斗",
        "en": null
      },
      "tier": 5,
      "prerequisiteIds": [
        "technology.planetary.battle.04-city-redundancy"
      ],
      "revealCondition": {
        "zh-CN": "完成城市冗余后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.planetary.carbon-scrubber",
          "amount": 12
        },
        {
          "itemId": "item.planetary.bio-resin",
          "amount": 14
        },
        {
          "itemId": "item.planetary.ammonia",
          "amount": 16
        }
      ],
      "grants": {
        "buildingIds": [
          "building.planetary.planetary-relay-station"
        ],
        "recipeIds": [
          "recipe.planetary.launch-fuel-tank"
        ],
        "itemIds": [
          "item.planetary.launch-fuel-tank"
        ],
        "capabilityIds": [
          "capability.planetary.battle.05"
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
        "workbookRow": 170,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样让行星时代的工厂在风险、断供或故障后安全恢复？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 166,
      "technologyId": "technology.planetary.battle.06-network-restoration",
      "localizationKey": "content.technology.planetary.battle.06-network-restoration.name",
      "labels": {
        "zh-CN": "网络恢复",
        "en": null
      },
      "eraId": "era.planetary",
      "eraLabel": {
        "zh-CN": "行星",
        "en": null
      },
      "branchId": "combat",
      "branchLabel": {
        "zh-CN": "战斗",
        "en": null
      },
      "tier": 6,
      "prerequisiteIds": [
        "technology.planetary.battle.05-interregional-rescue"
      ],
      "revealCondition": {
        "zh-CN": "完成跨区救援后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.planetary.ecological-substrate",
          "amount": 14
        },
        {
          "itemId": "item.planetary.algae-biomass",
          "amount": 16
        },
        {
          "itemId": "item.planetary.saline-water",
          "amount": 18
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [
          "recipe.planetary.alternate-regional-cargo-capsule",
          "recipe.planetary.ecological-genome",
          "recipe.planetary.planetary-relay"
        ],
        "itemIds": [
          "item.planetary.ecological-genome",
          "item.planetary.planetary-relay"
        ],
        "capabilityIds": [
          "capability.planetary.battle.06"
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
        "workbookRow": 171,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样让行星时代的工厂在风险、断供或故障后安全恢复？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 167,
      "technologyId": "technology.planetary.battle.07-planetary-resilience-protocols",
      "localizationKey": "content.technology.planetary.battle.07-planetary-resilience-protocols.name",
      "labels": {
        "zh-CN": "行星韧性规程",
        "en": null
      },
      "eraId": "era.planetary",
      "eraLabel": {
        "zh-CN": "行星",
        "en": null
      },
      "branchId": "combat",
      "branchLabel": {
        "zh-CN": "战斗",
        "en": null
      },
      "tier": 7,
      "prerequisiteIds": [
        "technology.planetary.battle.06-network-restoration",
        "technology.planetary.build.06-orbital-yard"
      ],
      "revealCondition": {
        "zh-CN": "完成网络恢复后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.planetary.life-support-medium",
          "amount": 16
        },
        {
          "itemId": "item.planetary.biosphere-seed-bank",
          "amount": 18
        },
        {
          "itemId": "item.planetary.atmospheric-nitrogen",
          "amount": 20
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [
          "recipe.planetary.orbital-manifest"
        ],
        "itemIds": [
          "item.planetary.orbital-manifest"
        ],
        "capabilityIds": [
          "capability.planetary.battle.07"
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
        "workbookRow": 172,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样让行星时代的工厂在风险、断供或故障后安全恢复？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 168,
      "technologyId": "technology.starseed.gather.01-regolith-harvesting",
      "localizationKey": "content.technology.starseed.gather.01-regolith-harvesting.name",
      "labels": {
        "zh-CN": "星壤采集",
        "en": null
      },
      "eraId": "era.starseed",
      "eraLabel": {
        "zh-CN": "星种",
        "en": null
      },
      "branchId": "gathering",
      "branchLabel": {
        "zh-CN": "采集",
        "en": null
      },
      "tier": 1,
      "prerequisiteIds": [
        "technology.planetary.gather.07-planetary-resource-coordination"
      ],
      "revealCondition": {
        "zh-CN": "星种时代激活后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.starseed.regolith-simulant",
          "amount": 4
        },
        {
          "itemId": "item.starseed.helium-3",
          "amount": 6
        }
      ],
      "grants": {
        "buildingIds": [
          "building.starseed.regolith-harvester"
        ],
        "recipeIds": [],
        "itemIds": [
          "item.starseed.helium-3",
          "item.starseed.regolith-simulant"
        ],
        "capabilityIds": [
          "capability.starseed.gather.01"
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
        "workbookRow": 173,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样稳定取得星种时代更稀有或更难覆盖的资源？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 169,
      "technologyId": "technology.starseed.gather.02-helium-three-extraction",
      "localizationKey": "content.technology.starseed.gather.02-helium-three-extraction.name",
      "labels": {
        "zh-CN": "氦三提取",
        "en": null
      },
      "eraId": "era.starseed",
      "eraLabel": {
        "zh-CN": "星种",
        "en": null
      },
      "branchId": "gathering",
      "branchLabel": {
        "zh-CN": "采集",
        "en": null
      },
      "tier": 2,
      "prerequisiteIds": [
        "technology.starseed.gather.01-regolith-harvesting"
      ],
      "revealCondition": {
        "zh-CN": "完成星壤采集后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.starseed.helium-3",
          "amount": 6
        },
        {
          "itemId": "item.starseed.superconductor-strand",
          "amount": 8
        }
      ],
      "grants": {
        "buildingIds": [
          "building.starseed.extractor-superconductive-ore"
        ],
        "recipeIds": [],
        "itemIds": [
          "item.starseed.superconductive-ore"
        ],
        "capabilityIds": [
          "capability.starseed.gather.02"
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
        "workbookRow": 174,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样稳定取得星种时代更稀有或更难覆盖的资源？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 170,
      "technologyId": "technology.starseed.gather.03-superconductive-sorting",
      "localizationKey": "content.technology.starseed.gather.03-superconductive-sorting.name",
      "labels": {
        "zh-CN": "超导矿精选",
        "en": null
      },
      "eraId": "era.starseed",
      "eraLabel": {
        "zh-CN": "星种",
        "en": null
      },
      "branchId": "gathering",
      "branchLabel": {
        "zh-CN": "采集",
        "en": null
      },
      "tier": 3,
      "prerequisiteIds": [
        "technology.starseed.gather.02-helium-three-extraction"
      ],
      "revealCondition": {
        "zh-CN": "完成氦三提取后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.starseed.stellar-alloy",
          "amount": 8
        },
        {
          "itemId": "item.starseed.hull-lattice",
          "amount": 10
        }
      ],
      "grants": {
        "buildingIds": [
          "building.starseed.extractor-stellar-ice"
        ],
        "recipeIds": [],
        "itemIds": [
          "item.starseed.stellar-ice"
        ],
        "capabilityIds": [
          "capability.starseed.gather.03"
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
        "workbookRow": 175,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样稳定取得星种时代更稀有或更难覆盖的资源？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 171,
      "technologyId": "technology.starseed.gather.04-stellar-ice-drilling",
      "localizationKey": "content.technology.starseed.gather.04-stellar-ice-drilling.name",
      "labels": {
        "zh-CN": "恒星冰钻取",
        "en": null
      },
      "eraId": "era.starseed",
      "eraLabel": {
        "zh-CN": "星种",
        "en": null
      },
      "branchId": "gathering",
      "branchLabel": {
        "zh-CN": "采集",
        "en": null
      },
      "tier": 4,
      "prerequisiteIds": [
        "technology.starseed.gather.03-superconductive-sorting",
        "technology.starseed.research.03-fusion-fuel"
      ],
      "revealCondition": {
        "zh-CN": "完成超导矿精选后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.starseed.life-support-matrix",
          "amount": 10
        },
        {
          "itemId": "item.starseed.superconductive-ore",
          "amount": 12
        }
      ],
      "grants": {
        "buildingIds": [
          "building.starseed.extractor-vacuum-ceramic-dust",
          "building.starseed.stellar-ice-drill"
        ],
        "recipeIds": [],
        "itemIds": [
          "item.starseed.vacuum-ceramic-dust"
        ],
        "capabilityIds": [
          "capability.starseed.gather.04"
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
        "workbookRow": 176,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样稳定取得星种时代更稀有或更难覆盖的资源？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 172,
      "technologyId": "technology.starseed.gather.05-vacuum-ceramic-powder",
      "localizationKey": "content.technology.starseed.gather.05-vacuum-ceramic-powder.name",
      "labels": {
        "zh-CN": "真空陶瓷粉",
        "en": null
      },
      "eraId": "era.starseed",
      "eraLabel": {
        "zh-CN": "星种",
        "en": null
      },
      "branchId": "gathering",
      "branchLabel": {
        "zh-CN": "采集",
        "en": null
      },
      "tier": 5,
      "prerequisiteIds": [
        "technology.starseed.gather.04-stellar-ice-drilling"
      ],
      "revealCondition": {
        "zh-CN": "完成恒星冰钻取后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.starseed.hull-lattice",
          "amount": 12
        },
        {
          "itemId": "item.starseed.ark-propulsion-core",
          "amount": 14
        },
        {
          "itemId": "item.starseed.regolith-simulant",
          "amount": 16
        }
      ],
      "grants": {
        "buildingIds": [
          "building.starseed.extractor-archive-culture"
        ],
        "recipeIds": [],
        "itemIds": [
          "item.starseed.archive-culture"
        ],
        "capabilityIds": [
          "capability.starseed.gather.05"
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
        "workbookRow": 177,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样稳定取得星种时代更稀有或更难覆盖的资源？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 173,
      "technologyId": "technology.starseed.gather.06-archive-culture-conservation",
      "localizationKey": "content.technology.starseed.gather.06-archive-culture-conservation.name",
      "labels": {
        "zh-CN": "档案菌种保育",
        "en": null
      },
      "eraId": "era.starseed",
      "eraLabel": {
        "zh-CN": "星种",
        "en": null
      },
      "branchId": "gathering",
      "branchLabel": {
        "zh-CN": "采集",
        "en": null
      },
      "tier": 6,
      "prerequisiteIds": [
        "technology.starseed.gather.05-vacuum-ceramic-powder"
      ],
      "revealCondition": {
        "zh-CN": "完成真空陶瓷粉后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.starseed.vacuum-ceramic",
          "amount": 14
        },
        {
          "itemId": "item.starseed.ark-propulsion-core",
          "amount": 16
        },
        {
          "itemId": "item.starseed.launch-guidance-unit",
          "amount": 18
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [],
        "itemIds": [],
        "capabilityIds": [
          "capability.starseed.gather.06"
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
        "workbookRow": 178,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样稳定取得星种时代更稀有或更难覆盖的资源？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 174,
      "technologyId": "technology.starseed.gather.07-orbital-resource-coordination",
      "localizationKey": "content.technology.starseed.gather.07-orbital-resource-coordination.name",
      "labels": {
        "zh-CN": "轨道资源统筹",
        "en": null
      },
      "eraId": "era.starseed",
      "eraLabel": {
        "zh-CN": "星种",
        "en": null
      },
      "branchId": "gathering",
      "branchLabel": {
        "zh-CN": "采集",
        "en": null
      },
      "tier": 7,
      "prerequisiteIds": [
        "technology.starseed.build.06-launch-manifold",
        "technology.starseed.gather.06-archive-culture-conservation"
      ],
      "revealCondition": {
        "zh-CN": "完成档案菌种保育后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.starseed.genomic-substrate",
          "amount": 16
        },
        {
          "itemId": "item.starseed.ark-biosphere-capsule",
          "amount": 18
        },
        {
          "itemId": "item.starseed.engine-cluster",
          "amount": 20
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [],
        "itemIds": [],
        "capabilityIds": [
          "capability.starseed.gather.07"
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
        "workbookRow": 179,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样稳定取得星种时代更稀有或更难覆盖的资源？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 175,
      "technologyId": "technology.starseed.build.01-ark-keel",
      "localizationKey": "content.technology.starseed.build.01-ark-keel.name",
      "labels": {
        "zh-CN": "方舟龙骨",
        "en": null
      },
      "eraId": "era.starseed",
      "eraLabel": {
        "zh-CN": "星种",
        "en": null
      },
      "branchId": "construction",
      "branchLabel": {
        "zh-CN": "建造",
        "en": null
      },
      "tier": 1,
      "prerequisiteIds": [
        "technology.planetary.build.07-planetary-network-engineering"
      ],
      "revealCondition": {
        "zh-CN": "星种时代激活后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.starseed.helium-3",
          "amount": 4
        },
        {
          "itemId": "item.starseed.regolith-simulant",
          "amount": 6
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [],
        "itemIds": [],
        "capabilityIds": [
          "capability.starseed.build.01"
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
        "workbookRow": 180,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把星种时代的物流、设施与工程扩展成可复用网络？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 176,
      "technologyId": "technology.starseed.build.02-habitat-ring-assembly",
      "localizationKey": "content.technology.starseed.build.02-habitat-ring-assembly.name",
      "labels": {
        "zh-CN": "舱环组装",
        "en": null
      },
      "eraId": "era.starseed",
      "eraLabel": {
        "zh-CN": "星种",
        "en": null
      },
      "branchId": "construction",
      "branchLabel": {
        "zh-CN": "建造",
        "en": null
      },
      "tier": 2,
      "prerequisiteIds": [
        "technology.starseed.build.01-ark-keel"
      ],
      "revealCondition": {
        "zh-CN": "完成方舟龙骨后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.starseed.regolith-simulant",
          "amount": 6
        },
        {
          "itemId": "item.starseed.helium-3",
          "amount": 8
        }
      ],
      "grants": {
        "buildingIds": [
          "building.starseed.ark-module-dock"
        ],
        "recipeIds": [
          "recipe.starseed.field-coil",
          "recipe.starseed.hull-lattice"
        ],
        "itemIds": [
          "item.starseed.field-coil",
          "item.starseed.hull-lattice"
        ],
        "capabilityIds": [
          "capability.starseed.build.02"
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
        "workbookRow": 181,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把星种时代的物流、设施与工程扩展成可复用网络？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 177,
      "technologyId": "technology.starseed.build.03-engine-clusters",
      "localizationKey": "content.technology.starseed.build.03-engine-clusters.name",
      "labels": {
        "zh-CN": "引擎集群",
        "en": null
      },
      "eraId": "era.starseed",
      "eraLabel": {
        "zh-CN": "星种",
        "en": null
      },
      "branchId": "construction",
      "branchLabel": {
        "zh-CN": "建造",
        "en": null
      },
      "tier": 3,
      "prerequisiteIds": [
        "technology.starseed.build.02-habitat-ring-assembly"
      ],
      "revealCondition": {
        "zh-CN": "完成舱环组装后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.starseed.hull-lattice",
          "amount": 8
        },
        {
          "itemId": "item.starseed.helium-3",
          "amount": 10
        }
      ],
      "grants": {
        "buildingIds": [
          "building.starseed.propulsion-assembly"
        ],
        "recipeIds": [
          "recipe.starseed.life-support-matrix",
          "recipe.starseed.navigation-crystal"
        ],
        "itemIds": [
          "item.starseed.life-support-matrix",
          "item.starseed.navigation-crystal"
        ],
        "capabilityIds": [
          "capability.starseed.build.03"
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
        "workbookRow": 182,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把星种时代的物流、设施与工程扩展成可复用网络？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 178,
      "technologyId": "technology.starseed.build.04-command-spire",
      "localizationKey": "content.technology.starseed.build.04-command-spire.name",
      "labels": {
        "zh-CN": "指挥脊柱",
        "en": null
      },
      "eraId": "era.starseed",
      "eraLabel": {
        "zh-CN": "星种",
        "en": null
      },
      "branchId": "construction",
      "branchLabel": {
        "zh-CN": "建造",
        "en": null
      },
      "tier": 4,
      "prerequisiteIds": [
        "technology.starseed.build.03-engine-clusters",
        "technology.starseed.gather.03-superconductive-sorting"
      ],
      "revealCondition": {
        "zh-CN": "完成引擎集群后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.starseed.regolith-simulant",
          "amount": 10
        },
        {
          "itemId": "item.starseed.stellar-alloy",
          "amount": 12
        }
      ],
      "grants": {
        "buildingIds": [
          "building.starseed.archive-synthesizer"
        ],
        "recipeIds": [
          "recipe.starseed.archive-wafer",
          "recipe.starseed.radiation-shield"
        ],
        "itemIds": [
          "item.starseed.archive-wafer",
          "item.starseed.radiation-shield"
        ],
        "capabilityIds": [
          "capability.starseed.build.04"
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
        "workbookRow": 183,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把星种时代的物流、设施与工程扩展成可复用网络？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 179,
      "technologyId": "technology.starseed.build.05-seed-vault-construction",
      "localizationKey": "content.technology.starseed.build.05-seed-vault-construction.name",
      "labels": {
        "zh-CN": "种子库施工",
        "en": null
      },
      "eraId": "era.starseed",
      "eraLabel": {
        "zh-CN": "星种",
        "en": null
      },
      "branchId": "construction",
      "branchLabel": {
        "zh-CN": "建造",
        "en": null
      },
      "tier": 5,
      "prerequisiteIds": [
        "technology.starseed.build.04-command-spire"
      ],
      "revealCondition": {
        "zh-CN": "完成指挥脊柱后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.starseed.life-support-matrix",
          "amount": 12
        },
        {
          "itemId": "item.starseed.regolith-simulant",
          "amount": 14
        },
        {
          "itemId": "item.starseed.stellar-ice",
          "amount": 16
        }
      ],
      "grants": {
        "buildingIds": [
          "building.starseed.launch-manifold"
        ],
        "recipeIds": [
          "recipe.starseed.alternate-hull-lattice",
          "recipe.starseed.ark-keel-module",
          "recipe.starseed.habitat-ring-segment"
        ],
        "itemIds": [
          "item.starseed.ark-keel-module",
          "item.starseed.habitat-ring-segment"
        ],
        "capabilityIds": [
          "capability.starseed.build.05"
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
        "workbookRow": 184,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把星种时代的物流、设施与工程扩展成可复用网络？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 180,
      "technologyId": "technology.starseed.build.06-launch-manifold",
      "localizationKey": "content.technology.starseed.build.06-launch-manifold.name",
      "labels": {
        "zh-CN": "发射歧管",
        "en": null
      },
      "eraId": "era.starseed",
      "eraLabel": {
        "zh-CN": "星种",
        "en": null
      },
      "branchId": "construction",
      "branchLabel": {
        "zh-CN": "建造",
        "en": null
      },
      "tier": 6,
      "prerequisiteIds": [
        "technology.starseed.build.05-seed-vault-construction"
      ],
      "revealCondition": {
        "zh-CN": "完成种子库施工后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.starseed.field-coil",
          "amount": 14
        },
        {
          "itemId": "item.starseed.civilization-archive",
          "amount": 16
        },
        {
          "itemId": "item.starseed.command-spire",
          "amount": 18
        }
      ],
      "grants": {
        "buildingIds": [
          "building.starseed.guidance-beacon"
        ],
        "recipeIds": [
          "recipe.starseed.engine-cluster"
        ],
        "itemIds": [
          "item.starseed.engine-cluster"
        ],
        "capabilityIds": [
          "capability.starseed.build.06"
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
        "workbookRow": 185,
        "workbookStatus": "[V5提案] 原科技节点；照明建筑grant为[待定] HOLD，未进入Content/Runtime",
        "workbookPlayerProblemZhCN": "怎样把星种时代的物流、设施与工程扩展成可复用网络？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 181,
      "technologyId": "technology.starseed.build.07-starseed-ark-engineering",
      "localizationKey": "content.technology.starseed.build.07-starseed-ark-engineering.name",
      "labels": {
        "zh-CN": "星种方舟工程",
        "en": null
      },
      "eraId": "era.starseed",
      "eraLabel": {
        "zh-CN": "星种",
        "en": null
      },
      "branchId": "construction",
      "branchLabel": {
        "zh-CN": "建造",
        "en": null
      },
      "tier": 7,
      "prerequisiteIds": [
        "technology.starseed.build.06-launch-manifold",
        "technology.starseed.research.06-genomic-substrates"
      ],
      "revealCondition": {
        "zh-CN": "完成发射歧管后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.starseed.navigation-crystal",
          "amount": 16
        },
        {
          "itemId": "item.starseed.ark-keel-module",
          "amount": 18
        },
        {
          "itemId": "item.starseed.starseed-charter",
          "amount": 20
        }
      ],
      "grants": {
        "buildingIds": [
          "building.starseed.starseed-gantry"
        ],
        "recipeIds": [
          "recipe.starseed.civilization-seed"
        ],
        "itemIds": [
          "item.starseed.civilization-seed"
        ],
        "capabilityIds": [
          "capability.starseed.build.07"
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
        "workbookRow": 186,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把星种时代的物流、设施与工程扩展成可复用网络？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 182,
      "technologyId": "technology.starseed.research.01-superconductive-strands",
      "localizationKey": "content.technology.starseed.research.01-superconductive-strands.name",
      "labels": {
        "zh-CN": "超导线材",
        "en": null
      },
      "eraId": "era.starseed",
      "eraLabel": {
        "zh-CN": "星种",
        "en": null
      },
      "branchId": "research",
      "branchLabel": {
        "zh-CN": "科研",
        "en": null
      },
      "tier": 1,
      "prerequisiteIds": [
        "technology.planetary.research.07-ecological-systems-integration"
      ],
      "revealCondition": {
        "zh-CN": "星种时代激活后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.starseed.regolith-simulant",
          "amount": 4
        },
        {
          "itemId": "item.starseed.helium-3",
          "amount": 6
        }
      ],
      "grants": {
        "buildingIds": [
          "building.starseed.superconductor-foundry"
        ],
        "recipeIds": [
          "recipe.starseed.stellar-alloy",
          "recipe.starseed.superconductor-strand"
        ],
        "itemIds": [
          "item.starseed.stellar-alloy",
          "item.starseed.superconductor-strand"
        ],
        "capabilityIds": [
          "capability.starseed.research.01"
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
        "workbookRow": 187,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把新原料转化为星种时代可组装的材料与器件？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 183,
      "technologyId": "technology.starseed.research.02-starseed-alloys",
      "localizationKey": "content.technology.starseed.research.02-starseed-alloys.name",
      "labels": {
        "zh-CN": "星种合金",
        "en": null
      },
      "eraId": "era.starseed",
      "eraLabel": {
        "zh-CN": "星种",
        "en": null
      },
      "branchId": "research",
      "branchLabel": {
        "zh-CN": "科研",
        "en": null
      },
      "tier": 2,
      "prerequisiteIds": [
        "technology.starseed.research.01-superconductive-strands"
      ],
      "revealCondition": {
        "zh-CN": "完成超导线材后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.starseed.stellar-alloy",
          "amount": 6
        },
        {
          "itemId": "item.starseed.regolith-simulant",
          "amount": 8
        }
      ],
      "grants": {
        "buildingIds": [
          "building.starseed.fusion-pellet-plant"
        ],
        "recipeIds": [
          "recipe.starseed.cryogenic-gel",
          "recipe.starseed.fusion-fuel-pellet"
        ],
        "itemIds": [
          "item.starseed.cryogenic-gel",
          "item.starseed.fusion-fuel-pellet"
        ],
        "capabilityIds": [
          "capability.starseed.research.02"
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
        "workbookRow": 188,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把新原料转化为星种时代可组装的材料与器件？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 184,
      "technologyId": "technology.starseed.research.03-fusion-fuel",
      "localizationKey": "content.technology.starseed.research.03-fusion-fuel.name",
      "labels": {
        "zh-CN": "聚变燃料",
        "en": null
      },
      "eraId": "era.starseed",
      "eraLabel": {
        "zh-CN": "星种",
        "en": null
      },
      "branchId": "research",
      "branchLabel": {
        "zh-CN": "科研",
        "en": null
      },
      "tier": 3,
      "prerequisiteIds": [
        "technology.starseed.research.02-starseed-alloys"
      ],
      "revealCondition": {
        "zh-CN": "完成星种合金后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.starseed.helium-3",
          "amount": 8
        },
        {
          "itemId": "item.starseed.stellar-alloy",
          "amount": 10
        }
      ],
      "grants": {
        "buildingIds": [
          "building.starseed.vacuum-ceramic-furnace"
        ],
        "recipeIds": [
          "recipe.starseed.ark-hull-section",
          "recipe.starseed.ark-propulsion-core",
          "recipe.starseed.vacuum-ceramic"
        ],
        "itemIds": [
          "item.starseed.ark-hull-section",
          "item.starseed.ark-propulsion-core",
          "item.starseed.vacuum-ceramic"
        ],
        "capabilityIds": [
          "capability.starseed.research.03"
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
        "workbookRow": 189,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把新原料转化为星种时代可组装的材料与器件？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 185,
      "technologyId": "technology.starseed.research.04-cryogenic-gels",
      "localizationKey": "content.technology.starseed.research.04-cryogenic-gels.name",
      "labels": {
        "zh-CN": "低温凝胶",
        "en": null
      },
      "eraId": "era.starseed",
      "eraLabel": {
        "zh-CN": "星种",
        "en": null
      },
      "branchId": "research",
      "branchLabel": {
        "zh-CN": "科研",
        "en": null
      },
      "tier": 4,
      "prerequisiteIds": [
        "technology.starseed.build.03-engine-clusters",
        "technology.starseed.research.03-fusion-fuel"
      ],
      "revealCondition": {
        "zh-CN": "完成聚变燃料后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.starseed.stellar-ice",
          "amount": 10
        },
        {
          "itemId": "item.starseed.vacuum-ceramic",
          "amount": 12
        }
      ],
      "grants": {
        "buildingIds": [
          "building.starseed.genomic-weaver"
        ],
        "recipeIds": [
          "recipe.starseed.ark-biosphere-capsule",
          "recipe.starseed.ark-navigation-core",
          "recipe.starseed.genomic-substrate"
        ],
        "itemIds": [
          "item.starseed.ark-biosphere-capsule",
          "item.starseed.ark-navigation-core",
          "item.starseed.genomic-substrate"
        ],
        "capabilityIds": [
          "capability.starseed.research.04"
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
        "workbookRow": 190,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把新原料转化为星种时代可组装的材料与器件？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 186,
      "technologyId": "technology.starseed.research.05-vacuum-ceramics",
      "localizationKey": "content.technology.starseed.research.05-vacuum-ceramics.name",
      "labels": {
        "zh-CN": "真空陶瓷",
        "en": null
      },
      "eraId": "era.starseed",
      "eraLabel": {
        "zh-CN": "星种",
        "en": null
      },
      "branchId": "research",
      "branchLabel": {
        "zh-CN": "科研",
        "en": null
      },
      "tier": 5,
      "prerequisiteIds": [
        "technology.starseed.research.04-cryogenic-gels"
      ],
      "revealCondition": {
        "zh-CN": "完成低温凝胶后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.starseed.ark-hull-section",
          "amount": 12
        },
        {
          "itemId": "item.starseed.stellar-ice",
          "amount": 14
        },
        {
          "itemId": "item.starseed.stellar-alloy",
          "amount": 16
        }
      ],
      "grants": {
        "buildingIds": [
          "building.starseed.navigation-observatory"
        ],
        "recipeIds": [
          "recipe.starseed.alternate-superconductor-strand",
          "recipe.starseed.civilization-archive",
          "recipe.starseed.launch-guidance-unit"
        ],
        "itemIds": [
          "item.starseed.civilization-archive",
          "item.starseed.launch-guidance-unit"
        ],
        "capabilityIds": [
          "capability.starseed.research.05"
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
        "workbookRow": 191,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把新原料转化为星种时代可组装的材料与器件？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 187,
      "technologyId": "technology.starseed.research.06-genomic-substrates",
      "localizationKey": "content.technology.starseed.research.06-genomic-substrates.name",
      "labels": {
        "zh-CN": "基因基质",
        "en": null
      },
      "eraId": "era.starseed",
      "eraLabel": {
        "zh-CN": "星种",
        "en": null
      },
      "branchId": "research",
      "branchLabel": {
        "zh-CN": "科研",
        "en": null
      },
      "tier": 6,
      "prerequisiteIds": [
        "technology.starseed.research.05-vacuum-ceramics"
      ],
      "revealCondition": {
        "zh-CN": "完成真空陶瓷后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.starseed.archive-wafer",
          "amount": 14
        },
        {
          "itemId": "item.starseed.habitat-ring-segment",
          "amount": 16
        },
        {
          "itemId": "item.starseed.superconductive-ore",
          "amount": 18
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [
          "recipe.starseed.alternate-ark-hull-section",
          "recipe.starseed.starseed-charter"
        ],
        "itemIds": [
          "item.starseed.starseed-charter"
        ],
        "capabilityIds": [
          "capability.starseed.research.06"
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
        "workbookRow": 192,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把新原料转化为星种时代可组装的材料与器件？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 188,
      "technologyId": "technology.starseed.research.07-civilization-archive-science",
      "localizationKey": "content.technology.starseed.research.07-civilization-archive-science.name",
      "labels": {
        "zh-CN": "文明档案科学",
        "en": null
      },
      "eraId": "era.starseed",
      "eraLabel": {
        "zh-CN": "星种",
        "en": null
      },
      "branchId": "research",
      "branchLabel": {
        "zh-CN": "科研",
        "en": null
      },
      "tier": 7,
      "prerequisiteIds": [
        "technology.starseed.gather.06-archive-culture-conservation",
        "technology.starseed.research.06-genomic-substrates"
      ],
      "revealCondition": {
        "zh-CN": "完成基因基质后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.starseed.radiation-shield",
          "amount": 16
        },
        {
          "itemId": "item.starseed.command-spire",
          "amount": 18
        },
        {
          "itemId": "item.starseed.helium-3",
          "amount": 20
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [
          "recipe.starseed.destination-atlas"
        ],
        "itemIds": [
          "item.starseed.destination-atlas"
        ],
        "capabilityIds": [
          "capability.starseed.research.07"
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
        "workbookRow": 193,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样把新原料转化为星种时代可组装的材料与器件？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 189,
      "technologyId": "technology.starseed.battle.01-vacuum-leak-detection",
      "localizationKey": "content.technology.starseed.battle.01-vacuum-leak-detection.name",
      "labels": {
        "zh-CN": "真空泄漏检测",
        "en": null
      },
      "eraId": "era.starseed",
      "eraLabel": {
        "zh-CN": "星种",
        "en": null
      },
      "branchId": "combat",
      "branchLabel": {
        "zh-CN": "战斗",
        "en": null
      },
      "tier": 1,
      "prerequisiteIds": [
        "technology.planetary.battle.07-planetary-resilience-protocols"
      ],
      "revealCondition": {
        "zh-CN": "星种时代激活后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.starseed.helium-3",
          "amount": 4
        },
        {
          "itemId": "item.starseed.regolith-simulant",
          "amount": 6
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [],
        "itemIds": [],
        "capabilityIds": [
          "capability.starseed.battle.01"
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
        "workbookRow": 194,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样让星种时代的工厂在风险、断供或故障后安全恢复？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 190,
      "technologyId": "technology.starseed.battle.02-radiation-isolation",
      "localizationKey": "content.technology.starseed.battle.02-radiation-isolation.name",
      "labels": {
        "zh-CN": "辐射隔离",
        "en": null
      },
      "eraId": "era.starseed",
      "eraLabel": {
        "zh-CN": "星种",
        "en": null
      },
      "branchId": "combat",
      "branchLabel": {
        "zh-CN": "战斗",
        "en": null
      },
      "tier": 2,
      "prerequisiteIds": [
        "technology.starseed.battle.01-vacuum-leak-detection"
      ],
      "revealCondition": {
        "zh-CN": "完成真空泄漏检测后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.starseed.superconductor-strand",
          "amount": 6
        },
        {
          "itemId": "item.starseed.stellar-alloy",
          "amount": 8
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [],
        "itemIds": [],
        "capabilityIds": [
          "capability.starseed.battle.02"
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
        "workbookRow": 195,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样让星种时代的工厂在风险、断供或故障后安全恢复？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 191,
      "technologyId": "technology.starseed.battle.03-propulsion-redundancy",
      "localizationKey": "content.technology.starseed.battle.03-propulsion-redundancy.name",
      "labels": {
        "zh-CN": "推进冗余",
        "en": null
      },
      "eraId": "era.starseed",
      "eraLabel": {
        "zh-CN": "星种",
        "en": null
      },
      "branchId": "combat",
      "branchLabel": {
        "zh-CN": "战斗",
        "en": null
      },
      "tier": 3,
      "prerequisiteIds": [
        "technology.starseed.battle.02-radiation-isolation"
      ],
      "revealCondition": {
        "zh-CN": "完成辐射隔离后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.starseed.stellar-alloy",
          "amount": 8
        },
        {
          "itemId": "item.starseed.hull-lattice",
          "amount": 10
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [],
        "itemIds": [],
        "capabilityIds": [
          "capability.starseed.battle.03"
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
        "workbookRow": 196,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样让星种时代的工厂在风险、断供或故障后安全恢复？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 192,
      "technologyId": "technology.starseed.battle.04-navigation-validation",
      "localizationKey": "content.technology.starseed.battle.04-navigation-validation.name",
      "labels": {
        "zh-CN": "导航校验",
        "en": null
      },
      "eraId": "era.starseed",
      "eraLabel": {
        "zh-CN": "星种",
        "en": null
      },
      "branchId": "combat",
      "branchLabel": {
        "zh-CN": "战斗",
        "en": null
      },
      "tier": 4,
      "prerequisiteIds": [
        "technology.starseed.battle.03-propulsion-redundancy",
        "technology.starseed.research.03-fusion-fuel"
      ],
      "revealCondition": {
        "zh-CN": "完成推进冗余后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.starseed.fusion-fuel-pellet",
          "amount": 10
        },
        {
          "itemId": "item.starseed.navigation-crystal",
          "amount": 12
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [],
        "itemIds": [],
        "capabilityIds": [
          "capability.starseed.battle.04"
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
        "workbookRow": 197,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样让星种时代的工厂在风险、断供或故障后安全恢复？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 193,
      "technologyId": "technology.starseed.battle.05-biosphere-backup",
      "localizationKey": "content.technology.starseed.battle.05-biosphere-backup.name",
      "labels": {
        "zh-CN": "生物圈备份",
        "en": null
      },
      "eraId": "era.starseed",
      "eraLabel": {
        "zh-CN": "星种",
        "en": null
      },
      "branchId": "combat",
      "branchLabel": {
        "zh-CN": "战斗",
        "en": null
      },
      "tier": 5,
      "prerequisiteIds": [
        "technology.starseed.battle.04-navigation-validation"
      ],
      "revealCondition": {
        "zh-CN": "完成导航校验后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.starseed.ark-biosphere-capsule",
          "amount": 12
        },
        {
          "itemId": "item.starseed.stellar-alloy",
          "amount": 14
        },
        {
          "itemId": "item.starseed.vacuum-ceramic",
          "amount": 16
        }
      ],
      "grants": {
        "buildingIds": [
          "building.starseed.seed-vault-complex"
        ],
        "recipeIds": [
          "recipe.starseed.command-spire"
        ],
        "itemIds": [
          "item.starseed.command-spire"
        ],
        "capabilityIds": [
          "capability.starseed.battle.05"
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
        "workbookRow": 198,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样让星种时代的工厂在风险、断供或故障后安全恢复？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 194,
      "technologyId": "technology.starseed.battle.06-launch-recovery",
      "localizationKey": "content.technology.starseed.battle.06-launch-recovery.name",
      "labels": {
        "zh-CN": "发射恢复",
        "en": null
      },
      "eraId": "era.starseed",
      "eraLabel": {
        "zh-CN": "星种",
        "en": null
      },
      "branchId": "combat",
      "branchLabel": {
        "zh-CN": "战斗",
        "en": null
      },
      "tier": 6,
      "prerequisiteIds": [
        "technology.starseed.battle.05-biosphere-backup"
      ],
      "revealCondition": {
        "zh-CN": "完成生物圈备份后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.starseed.ark-propulsion-core",
          "amount": 14
        },
        {
          "itemId": "item.starseed.helium-3",
          "amount": 16
        },
        {
          "itemId": "item.starseed.archive-culture",
          "amount": 18
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [
          "recipe.starseed.alternate-ark-keel-module",
          "recipe.starseed.founder-memory-lattice",
          "recipe.starseed.seed-vault"
        ],
        "itemIds": [
          "item.starseed.founder-memory-lattice",
          "item.starseed.seed-vault"
        ],
        "capabilityIds": [
          "capability.starseed.battle.06"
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
        "workbookRow": 199,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样让星种时代的工厂在风险、断供或故障后安全恢复？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    },
    {
      "deterministicOrder": 195,
      "technologyId": "technology.starseed.battle.07-launch-safety-protocols",
      "localizationKey": "content.technology.starseed.battle.07-launch-safety-protocols.name",
      "labels": {
        "zh-CN": "发射安全规程",
        "en": null
      },
      "eraId": "era.starseed",
      "eraLabel": {
        "zh-CN": "星种",
        "en": null
      },
      "branchId": "combat",
      "branchLabel": {
        "zh-CN": "战斗",
        "en": null
      },
      "tier": 7,
      "prerequisiteIds": [
        "technology.starseed.battle.06-launch-recovery",
        "technology.starseed.build.06-launch-manifold"
      ],
      "revealCondition": {
        "zh-CN": "完成发射恢复后显示",
        "en": null
      },
      "materialCosts": [
        {
          "itemId": "item.starseed.ark-navigation-core",
          "amount": 16
        },
        {
          "itemId": "item.starseed.founder-memory-lattice",
          "amount": 18
        },
        {
          "itemId": "item.starseed.vacuum-ceramic-dust",
          "amount": 20
        }
      ],
      "grants": {
        "buildingIds": [],
        "recipeIds": [
          "recipe.starseed.launch-covenant"
        ],
        "itemIds": [
          "item.starseed.launch-covenant"
        ],
        "capabilityIds": [
          "capability.starseed.battle.07"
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
        "workbookRow": 200,
        "workbookStatus": "[V5提案]",
        "workbookPlayerProblemZhCN": "怎样让星种时代的工厂在风险、断供或故障后安全恢复？",
        "workbookCostDrift": null,
        "workbookGrantDrift": null
      }
    }
  ],
  "authoritySha256": "914af0f563fe9b3d5d90d4e69c11ced5654112af5c6545c8f2a37b43100be45b"
} as const satisfies TechnologyPathCatalog;
