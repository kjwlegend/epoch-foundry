import { validateTechnologyPathCatalog } from "../validation/technology-path-catalog-validation";
import { TECHNOLOGY_PATH_AUTHORITY_V1 } from "./technology-path-authority-v1";
import type { TechnologyResearchCatalog } from "@fluxloom/sim";
import {
  FIRESEED_CURRENT_SPEED_EFFECTS_CATALOG_VERSION,
  FIRESEED_TECHNOLOGY_COST_PROGRESSION_V1_SHA256,
  FIRESEED_TECHNOLOGY_DEFINITIONS
} from "../eras/fireseed/technology-current-executable";
import {
  FIRESEED_FRONTIER_CURRENT_EXECUTABLE_V1_SHA256,
  FRONTIER_TECHNOLOGY_DEFINITIONS
} from "../eras/frontier/technology-current-executable";
import {
  STEAM_CURRENT_EXECUTABLE_REPAIR_SHA256,
  STEAM_TECHNOLOGY_DEFINITIONS
} from "../eras/steam/technology-current-executable";
import {
  ELECTRIC_CURRENT_EXECUTABLE_SHA256,
  ELECTRIC_TECHNOLOGY_DEFINITIONS
} from "../eras/electric/technology-current-executable";
import {
  AUTOMATION_CURRENT_EXECUTABLE_SHA256,
  AUTOMATION_TECHNOLOGY_DEFINITIONS
} from "../eras/automation/technology-current-executable";
import {
  PLANETARY_CURRENT_EXECUTABLE_SHA256,
  PLANETARY_HELD_TECHNOLOGY_IDS,
  PLANETARY_TECHNOLOGY_DEFINITIONS
} from "../eras/planetary/technology-current-executable";
import {
  STARSEED_CURRENT_EXECUTABLE_SHA256,
  STARSEED_HELD_TECHNOLOGY_IDS,
  STARSEED_TECHNOLOGY_DEFINITIONS
} from "../eras/starseed/technology-current-executable";
import {
  TECHNOLOGY_BRANCH_IDS_V3,
  TECHNOLOGY_BRANCH_LABELS_V3,
  TECHNOLOGY_BRANCH_TAXONOMY_V3_SHA256,
  isRetiredTechnologyV3,
  technologyBranchIdV3,
  technologyPrerequisiteIdsV3
} from "./technology-branch-taxonomy-v3";

const PUBLICATION = validateTechnologyPathCatalog(
  TECHNOLOGY_PATH_AUTHORITY_V1
);

export const TECHNOLOGY_CURRENT_EXECUTABLE_V2_SHA256 =
  "2d82aee6b54cbeda35d6c5463faed5757856d7f80c0d85eec599b67ce0ae43d2";

const CURRENT_EXECUTABLE = new Map(
  [
    ...FIRESEED_TECHNOLOGY_DEFINITIONS,
    ...FRONTIER_TECHNOLOGY_DEFINITIONS,
    ...STEAM_TECHNOLOGY_DEFINITIONS,
    ...ELECTRIC_TECHNOLOGY_DEFINITIONS,
    ...AUTOMATION_TECHNOLOGY_DEFINITIONS,
    ...PLANETARY_TECHNOLOGY_DEFINITIONS,
    ...STARSEED_TECHNOLOGY_DEFINITIONS
  ].map((definition) => [definition.id, definition])
);

const CURRENT_HELD = new Set<string>([
  ...PLANETARY_HELD_TECHNOLOGY_IDS,
  ...STARSEED_HELD_TECHNOLOGY_IDS
]);

export { FIRESEED_FRONTIER_CURRENT_EXECUTABLE_V1_SHA256 };
export {
  STEAM_CURRENT_EXECUTABLE_REPAIR_SHA256,
  ELECTRIC_CURRENT_EXECUTABLE_SHA256,
  AUTOMATION_CURRENT_EXECUTABLE_SHA256,
  PLANETARY_CURRENT_EXECUTABLE_SHA256,
  STARSEED_CURRENT_EXECUTABLE_SHA256
};

const CURRENT_PATH_NODES = Object.freeze(
  PUBLICATION.pathCatalog.nodes
  .filter((node) => !isRetiredTechnologyV3(node.technologyId))
  .map((node, deterministicOrder) => {
    const executableDefinition = CURRENT_EXECUTABLE.get(node.technologyId);
    const branchId = technologyBranchIdV3(
      node.technologyId,
      executableDefinition?.branchId ?? node.branchId,
      node.tier
    );
    const prerequisiteIds = technologyPrerequisiteIdsV3(
      node.technologyId,
      executableDefinition?.prerequisiteIds ?? node.prerequisiteIds
    );
    const taxonomyNode = {
      ...node,
      deterministicOrder,
      branchId,
      branchLabel: TECHNOLOGY_BRANCH_LABELS_V3[branchId],
      prerequisiteIds
    };
    if (executableDefinition) {
      return Object.freeze({
          ...taxonomyNode,
          materialCosts: executableDefinition.materialCosts,
          grants: executableDefinition.grants,
          authorityTier: executableDefinition.authorityTier,
          blockers: Object.freeze([]),
          runtimePublicationAllowed:
            executableDefinition.runtimePublicationAllowed
        });
    }
    return CURRENT_HELD.has(node.technologyId)
      ? Object.freeze({
          ...taxonomyNode,
          authorityTier: "HOLD" as const,
          runtimePublicationAllowed: false
        })
      : Object.freeze(taxonomyNode);
  })
);

const CURRENT_AUTHORITY_TIER_COUNTS = Object.freeze(
  CURRENT_PATH_NODES.reduce(
    (counts, node) => {
      counts[node.authorityTier] += 1;
      return counts;
    },
    {
      "CURRENT-EXECUTABLE": 0,
      "ROADMAP-VISIBLE": 0,
      HOLD: 0
    }
  )
);

export const TECHNOLOGY_PATH_CATALOG = Object.freeze({
  ...PUBLICATION.pathCatalog,
  authorityId: "technology-branch-taxonomy.v3" as const,
  authoritySha256: TECHNOLOGY_BRANCH_TAXONOMY_V3_SHA256,
  costAuthoritySha256: FIRESEED_TECHNOLOGY_COST_PROGRESSION_V1_SHA256,
  status: "accepted-current-executable-starseed-taxonomy-v3",
  deterministicOrder: Object.freeze({
    ...PUBLICATION.pathCatalog.deterministicOrder,
    branch: TECHNOLOGY_BRANCH_IDS_V3
  }),
  authorityTierCounts: CURRENT_AUTHORITY_TIER_COUNTS,
  nodes: CURRENT_PATH_NODES
});

export const TECHNOLOGY_RESEARCH_CATALOG: TechnologyResearchCatalog =
  Object.freeze({
    version: FIRESEED_CURRENT_SPEED_EFFECTS_CATALOG_VERSION,
    initialSelectedTechnologyId:
      PUBLICATION.researchCatalog.initialSelectedTechnologyId,
    definitions: Object.freeze(
      CURRENT_PATH_NODES.map((node) => {
        const executable = CURRENT_EXECUTABLE.get(node.technologyId);
        return Object.freeze({
          id: node.technologyId,
          deterministicOrder: node.deterministicOrder,
          eraId: node.eraId,
          branchId: node.branchId,
          tier: node.tier,
          prerequisiteIds: node.prerequisiteIds,
          materialCosts: executable?.materialCosts ?? node.materialCosts,
          durationTicks: executable?.durationTicks ?? null,
          grants: executable?.grants ?? node.grants,
          authorityTier: node.authorityTier,
          runtimePublicationAllowed: node.runtimePublicationAllowed
        });
      })
    )
  });

export function technologyPathNode(technologyId: string) {
  return (
    TECHNOLOGY_PATH_CATALOG.nodes.find(
      (node) => node.technologyId === technologyId
    ) ?? null
  );
}
