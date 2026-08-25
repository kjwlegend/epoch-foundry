import type { TechnologyPathNode } from "../../technologies/technology-path-model";

export const STARSEED_TECHNOLOGY_PATH_NODES:
  readonly TechnologyPathNode[] = [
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
];
