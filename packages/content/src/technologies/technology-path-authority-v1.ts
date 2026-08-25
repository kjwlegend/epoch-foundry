import type { TechnologyPathCatalog } from "./technology-path-model";
import { CURRENT_ERA_IDS } from "../catalog/era-registry";
import { FIRESEED_TECHNOLOGY_PATH_NODES } from "../eras/fireseed/technology-path-authority";
import { FRONTIER_TECHNOLOGY_PATH_NODES } from "../eras/frontier/technology-path-authority";
import { STEAM_TECHNOLOGY_PATH_NODES } from "../eras/steam/technology-path-authority";
import { ELECTRIC_TECHNOLOGY_PATH_NODES } from "../eras/electric/technology-path-authority";
import { AUTOMATION_TECHNOLOGY_PATH_NODES } from "../eras/automation/technology-path-authority";
import { PLANETARY_TECHNOLOGY_PATH_NODES } from "../eras/planetary/technology-path-authority";
import { STARSEED_TECHNOLOGY_PATH_NODES } from "../eras/starseed/technology-path-authority";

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
    "era": CURRENT_ERA_IDS,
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
    ...FIRESEED_TECHNOLOGY_PATH_NODES,
    ...FRONTIER_TECHNOLOGY_PATH_NODES,
    ...STEAM_TECHNOLOGY_PATH_NODES,
    ...ELECTRIC_TECHNOLOGY_PATH_NODES,
    ...AUTOMATION_TECHNOLOGY_PATH_NODES,
    ...PLANETARY_TECHNOLOGY_PATH_NODES,
    ...STARSEED_TECHNOLOGY_PATH_NODES,
  ],
  "authoritySha256": "914af0f563fe9b3d5d90d4e69c11ced5654112af5c6545c8f2a37b43100be45b"
} as const satisfies TechnologyPathCatalog;
