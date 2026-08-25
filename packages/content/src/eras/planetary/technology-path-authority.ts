import type { TechnologyPathNode } from "../../technologies/technology-path-model";

export const PLANETARY_TECHNOLOGY_PATH_NODES:
  readonly TechnologyPathNode[] = [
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
];
