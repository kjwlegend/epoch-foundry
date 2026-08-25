import type { TechnologyPathNode } from "../../technologies/technology-path-model";

export const ELECTRIC_TECHNOLOGY_PATH_NODES:
  readonly TechnologyPathNode[] = [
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
];
