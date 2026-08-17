import {
  validateTechnologyResearchCatalog,
  type TechnologyAuthorityTier,
  type TechnologyBranchId,
  type TechnologyEraId,
  type TechnologyResearchCatalog
} from "@fluxloom/sim";
import type {
  TechnologyCatalogPublication,
  TechnologyPathCatalog,
  TechnologyPathNode
} from "../technologies/technology-path-model";
import { currentResearchDurationTicks } from "../technologies/research-time-current-v1";
import {
  RETIRED_FIRESEED_COMBAT_TECHNOLOGY_IDS,
  TECHNOLOGY_BRANCH_IDS_V3,
  TECHNOLOGY_BRANCH_TAXONOMY_V3_SHA256,
  TECHNOLOGY_ERA_BRANCH_POLICY_V3
} from "../technologies/technology-branch-taxonomy-v3";

const AUTHORITY_SHA256 =
  "914af0f563fe9b3d5d90d4e69c11ced5654112af5c6545c8f2a37b43100be45b";
const ERA_IDS = [
  "era.fireseed",
  "era.frontier",
  "era.steam",
  "era.electric",
  "era.automation",
  "era.planetary",
  "era.starseed"
] as const satisfies readonly TechnologyEraId[];
const BRANCH_IDS = [
  "gathering",
  "construction",
  "research",
  "combat"
] as const satisfies readonly TechnologyBranchId[];
const BASE_TIER_COUNTS = {
  "CURRENT-EXECUTABLE": 1,
  "ROADMAP-VISIBLE": 132,
  HOLD: 63
} as const satisfies Readonly<Record<TechnologyAuthorityTier, number>>;
const CURRENT_V2_TIER_COUNTS = {
  "CURRENT-EXECUTABLE": 8,
  "ROADMAP-VISIBLE": 127,
  HOLD: 61
} as const satisfies Readonly<Record<TechnologyAuthorityTier, number>>;
const CURRENT_V2_STATUS = "accepted-current-executable-overlay-v2";
const FIRESEED_FRONTIER_STATUS =
  "accepted-current-executable-fireseed-frontier-v1";
const FIRESEED_FRONTIER_TIER_COUNTS = {
  "CURRENT-EXECUTABLE": 29,
  "ROADMAP-VISIBLE": 108,
  HOLD: 59
} as const satisfies Readonly<Record<TechnologyAuthorityTier, number>>;
const FIRESEED_FRONTIER_STEAM_ELECTRIC_STATUS =
  "accepted-current-executable-fireseed-frontier-steam-electric-v1";
const FIRESEED_FRONTIER_STEAM_ELECTRIC_TIER_COUNTS = {
  "CURRENT-EXECUTABLE": 68,
  "ROADMAP-VISIBLE": 72,
  HOLD: 56
} as const satisfies Readonly<Record<TechnologyAuthorityTier, number>>;
const FIRESEED_FRONTIER_STEAM_ELECTRIC_AUTOMATION_STATUS =
  "accepted-current-executable-fireseed-frontier-steam-electric-automation-v1";
const FIRESEED_FRONTIER_STEAM_ELECTRIC_AUTOMATION_TIER_COUNTS = {
  "CURRENT-EXECUTABLE": 86,
  "ROADMAP-VISIBLE": 55,
  HOLD: 55
} as const satisfies Readonly<Record<TechnologyAuthorityTier, number>>;
const FIRESEED_FRONTIER_STEAM_ELECTRIC_AUTOMATION_PLANETARY_STATUS =
  "accepted-current-executable-fireseed-frontier-steam-electric-automation-planetary-v1";
const FIRESEED_FRONTIER_STEAM_ELECTRIC_AUTOMATION_PLANETARY_TIER_COUNTS = {
  "CURRENT-EXECUTABLE": 104,
  "ROADMAP-VISIBLE": 36,
  HOLD: 56
} as const satisfies Readonly<Record<TechnologyAuthorityTier, number>>;
const FIRESEED_FRONTIER_STEAM_ELECTRIC_AUTOMATION_PLANETARY_STARSEED_STATUS =
  "accepted-current-executable-fireseed-frontier-steam-electric-automation-planetary-starseed-v1";
const FIRESEED_FRONTIER_STEAM_ELECTRIC_AUTOMATION_PLANETARY_STARSEED_TIER_COUNTS = {
  "CURRENT-EXECUTABLE": 124,
  "ROADMAP-VISIBLE": 17,
  HOLD: 55
} as const satisfies Readonly<Record<TechnologyAuthorityTier, number>>;
const TAXONOMY_V3_STATUS =
  "accepted-current-executable-starseed-taxonomy-v3";
const TAXONOMY_V3_TIER_COUNTS = {
  "CURRENT-EXECUTABLE": 124,
  "ROADMAP-VISIBLE": 17,
  HOLD: 48
} as const satisfies Readonly<Record<TechnologyAuthorityTier, number>>;

export function validateTechnologyPathCatalog(
  value: TechnologyPathCatalog
): TechnologyCatalogPublication {
  const isTaxonomyV3 = value?.authorityId === "technology-branch-taxonomy.v3";
  if (
    !value ||
    typeof value !== "object" ||
    value.schemaVersion !== 1 ||
    (isTaxonomyV3
      ? value.authoritySha256 !== TECHNOLOGY_BRANCH_TAXONOMY_V3_SHA256
      : value.authorityId !== "technology-path-authority.v1" ||
        value.authoritySha256 !== AUTHORITY_SHA256) ||
    value.authority.packetIsNotRuntimeUnlockAuthority !== true ||
    !Array.isArray(value.nodes) ||
    value.nodes.length !== (isTaxonomyV3 ? 189 : 196)
  ) {
    throw new Error("Technology path authority header is invalid");
  }
  if (
    JSON.stringify(value.deterministicOrder.era) !== JSON.stringify(ERA_IDS) ||
    JSON.stringify(value.deterministicOrder.branch) !==
      JSON.stringify(isTaxonomyV3 ? TECHNOLOGY_BRANCH_IDS_V3 : BRANCH_IDS)
  ) {
    throw new Error("Technology path authority ordering is invalid");
  }
  const expectedTierCounts =
    value.status === TAXONOMY_V3_STATUS
      ? TAXONOMY_V3_TIER_COUNTS
      : value.status === FIRESEED_FRONTIER_STEAM_ELECTRIC_AUTOMATION_PLANETARY_STARSEED_STATUS
      ? FIRESEED_FRONTIER_STEAM_ELECTRIC_AUTOMATION_PLANETARY_STARSEED_TIER_COUNTS
      : value.status === FIRESEED_FRONTIER_STEAM_ELECTRIC_AUTOMATION_PLANETARY_STATUS
      ? FIRESEED_FRONTIER_STEAM_ELECTRIC_AUTOMATION_PLANETARY_TIER_COUNTS
      : value.status === FIRESEED_FRONTIER_STEAM_ELECTRIC_AUTOMATION_STATUS
      ? FIRESEED_FRONTIER_STEAM_ELECTRIC_AUTOMATION_TIER_COUNTS
      : value.status === FIRESEED_FRONTIER_STEAM_ELECTRIC_STATUS
        ? FIRESEED_FRONTIER_STEAM_ELECTRIC_TIER_COUNTS
        : value.status === FIRESEED_FRONTIER_STATUS
      ? FIRESEED_FRONTIER_TIER_COUNTS
      : value.status === CURRENT_V2_STATUS
        ? CURRENT_V2_TIER_COUNTS
        : BASE_TIER_COUNTS;
  if (JSON.stringify(value.authorityTierCounts) !==
      JSON.stringify(expectedTierCounts)) {
    throw new Error("Technology path authority tier counts are invalid");
  }

  const nodes = value.nodes.map(cloneNode);
  if (
    nodes.some(
      (node, index) =>
        node.deterministicOrder !== index ||
        node.eraId.includes("interstellar") ||
        node.technologyId.includes("interstellar")
    )
  ) {
    throw new Error("Technology path authority contains unstable ordering or era");
  }
  const tierCounts = nodes.reduce<Record<TechnologyAuthorityTier, number>>(
    (counts, node) => {
      counts[node.authorityTier] += 1;
      return counts;
    },
    { "CURRENT-EXECUTABLE": 0, "ROADMAP-VISIBLE": 0, HOLD: 0 }
  );
  if (JSON.stringify(tierCounts) !== JSON.stringify(expectedTierCounts)) {
    throw new Error("Technology path node tiers do not match the authority header");
  }
  if (isTaxonomyV3) assertTaxonomyV3(nodes);

  const researchCatalog = validateTechnologyResearchCatalog({
    version: value.authorityId,
    initialSelectedTechnologyId: value.initialSelectedTechnologyId,
    definitions: nodes.map((node) => ({
      id: node.technologyId,
      deterministicOrder: node.deterministicOrder,
      eraId: node.eraId,
      branchId: node.branchId,
      tier: node.tier,
      prerequisiteIds: node.prerequisiteIds,
      materialCosts: node.materialCosts,
      durationTicks:
        node.authorityTier === "CURRENT-EXECUTABLE"
          ? executableDurationTicks(
              { id: node.technologyId, eraId: node.eraId, tier: node.tier },
              value.status
            )
          : null,
      grants: node.grants,
      authorityTier: node.authorityTier,
      runtimePublicationAllowed: node.runtimePublicationAllowed
    }))
  });
  assertCurrentExecutable(researchCatalog, value.status);
  const pathCatalog = Object.freeze({
    ...value,
    deterministicOrder: Object.freeze({
      era: Object.freeze([...value.deterministicOrder.era]),
      branch: Object.freeze([...value.deterministicOrder.branch]),
      withinBranch: value.deterministicOrder.withinBranch
    }),
    authorityTierCounts: Object.freeze({ ...value.authorityTierCounts }),
    checks: Object.freeze({ ...value.checks }),
    nodes: Object.freeze(nodes)
  });
  return Object.freeze({ pathCatalog, researchCatalog });
}

function assertCurrentExecutable(
  catalog: TechnologyResearchCatalog,
  status: string
): void {
  const executable = catalog.definitions.filter(
    ({ authorityTier }) => authorityTier === "CURRENT-EXECUTABLE"
  );
  if (executable.some((definition) =>
    definition.durationTicks !== executableDurationTicks(definition, status)
  )) {
    throw new Error("Current executable technology duration authority is invalid");
  }
  if (
    status === FIRESEED_FRONTIER_STEAM_ELECTRIC_STATUS ||
    status === FIRESEED_FRONTIER_STEAM_ELECTRIC_AUTOMATION_STATUS ||
    status === FIRESEED_FRONTIER_STEAM_ELECTRIC_AUTOMATION_PLANETARY_STATUS ||
    status === FIRESEED_FRONTIER_STEAM_ELECTRIC_AUTOMATION_PLANETARY_STARSEED_STATUS ||
    status === TAXONOMY_V3_STATUS
  ) {
    const expectedEraCounts = status === FIRESEED_FRONTIER_STEAM_ELECTRIC_STATUS
      ? { fireseed: 8, frontier: 21, steam: 20, electric: 19, automation: 0 }
      : status === FIRESEED_FRONTIER_STEAM_ELECTRIC_AUTOMATION_STATUS
        ? { fireseed: 8, frontier: 21, steam: 20, electric: 19, automation: 18, planetary: 0 }
        : status === FIRESEED_FRONTIER_STEAM_ELECTRIC_AUTOMATION_PLANETARY_STATUS
          ? { fireseed: 8, frontier: 21, steam: 20, electric: 19, automation: 18, planetary: 18 }
          : { fireseed: 8, frontier: 21, steam: 20, electric: 19, automation: 18, planetary: 18, starseed: 20 };
    for (const [era, expected] of Object.entries(expectedEraCounts)) {
      if (executable.filter(({ eraId }) => eraId === `era.${era}`).length !== expected) {
        throw new Error("Current executable era coverage is invalid");
      }
    }
    if (executable.some(({ branchId }) => branchId === "combat")) {
      throw new Error("Current executable publication includes held combat technology");
    }
    return;
  }
  if (status === FIRESEED_FRONTIER_STATUS) {
    const frontier = executable.filter(
      ({ eraId }) => eraId === "era.frontier"
    );
    if (
      executable.length !== 29 ||
      frontier.length !== 21 ||
      frontier.some(({ branchId }) => branchId === "combat") ||
      frontier[0]?.id !==
        "technology.frontier.gather.01-surface-prospecting" ||
      frontier.at(-1)?.id !==
        "technology.frontier.research.07-frontier-process-integration" ||
      JSON.stringify(frontier[0]?.grants.buildingIds) !==
        JSON.stringify(["building.extractor.surface-mine"])
    ) {
      throw new Error(
        "Fireseed to Frontier executable technology overlay is invalid"
      );
    }
    return;
  }
  if (status === CURRENT_V2_STATUS) {
    const expectedIds = [
      "technology.fireseed.gather.01-habitat-reading",
      "technology.fireseed.gather.02-hand-sampling",
      "technology.fireseed.gather.03-forestry",
      "technology.fireseed.gather.04-shallow-extraction",
      "technology.fireseed.gather.05-resource-marking",
      "technology.fireseed.basic-construction",
      "technology.fireseed.build.02-single-line-transport",
      "technology.fireseed.build.03-timber-structure"
    ];
    if (JSON.stringify(executable.map(({ id }) => id)) !==
        JSON.stringify(expectedIds)) {
      throw new Error("Current executable technology overlay is invalid");
    }
    const basic = executable.find(
      ({ id }) => id === "technology.fireseed.basic-construction"
    );
    const build02 = executable.find(
      ({ id }) => id === "technology.fireseed.build.02-single-line-transport"
    );
    const build03 = executable.find(
      ({ id }) => id === "technology.fireseed.build.03-timber-structure"
    );
    if (
      JSON.stringify(basic?.grants.buildingIds) !== "[]" ||
      JSON.stringify(basic?.grants.projectIds) !==
        JSON.stringify(["construction-project.headquarters.fireseed-awakening"]) ||
      JSON.stringify(build02?.grants.buildingIds) !==
        JSON.stringify([
          "building.logistics.three-phase-splitter"
        ]) ||
      JSON.stringify(build02?.grants.capabilityIds) !==
        JSON.stringify(["capability.fireseed.build.02"]) ||
      JSON.stringify(build03?.grants.buildingIds) !==
        JSON.stringify([
          "building.fireseed.campfire",
          "building.fireseed.palisade-fence",
          "building.fireseed.scouting-outpost",
          "building.fireseed.torch",
          "building.logistics.four-phase-splitter"
        ])
    ) {
      throw new Error("Current executable technology grants are invalid");
    }
    return;
  }
  const node = executable[0];
  if (
    executable.length !== 1 ||
    node?.id !== "technology.fireseed.basic-construction" ||
    node.eraId !== "era.fireseed" ||
    node.branchId !== "construction" ||
    JSON.stringify(node.materialCosts) !==
      JSON.stringify([{ itemId: "item.wood", amount: 6 }]) ||
    JSON.stringify(node.grants.projectIds) !==
      JSON.stringify(["construction-project.headquarters.fireseed-awakening"])
  ) {
    throw new Error("Current executable technology does not match MVP authority");
  }
}

function assertTaxonomyV3(nodes: readonly TechnologyPathNode[]): void {
  const retiredIds = new Set<string>(
    RETIRED_FIRESEED_COMBAT_TECHNOLOGY_IDS
  );
  if (nodes.some(({ technologyId }) => retiredIds.has(technologyId))) {
    throw new Error("Technology taxonomy publishes retired Fireseed combat");
  }
  const expectedBranchCounts: Readonly<Record<TechnologyBranchId, number>> = {
    gathering: 49,
    construction: 25,
    materials: 28,
    logistics: 24,
    research: 21,
    combat: 42
  };
  for (const branchId of TECHNOLOGY_BRANCH_IDS_V3) {
    if (nodes.filter((node) => node.branchId === branchId).length !==
        expectedBranchCounts[branchId]) {
      throw new Error("Technology taxonomy branch counts are invalid");
    }
  }
  for (const eraId of ERA_IDS) {
    const eraNodes = nodes.filter((node) => node.eraId === eraId);
    if (eraNodes.length !== (eraId === "era.fireseed" ? 21 : 28)) {
      throw new Error("Technology taxonomy era counts are invalid");
    }
    const publishedBranches = TECHNOLOGY_BRANCH_IDS_V3.filter((branchId) =>
      eraNodes.some((node) => node.branchId === branchId)
    );
    if (
      JSON.stringify(publishedBranches) !==
      JSON.stringify(
        TECHNOLOGY_ERA_BRANCH_POLICY_V3.branchIdsByEra[eraId]
      )
    ) {
      throw new Error("Technology taxonomy era branch policy is invalid");
    }
  }
  const frontierCombatRoot = nodes.find(
    ({ technologyId }) =>
      technologyId === "technology.frontier.battle.01-perimeter-inspection"
  );
  if (
    JSON.stringify(frontierCombatRoot?.prerequisiteIds) !==
    JSON.stringify([
      "technology.fireseed.build.07-headquarters-engineering",
      "technology.fireseed.research.07-fireseed-knowledge-compilation"
    ])
  ) {
    throw new Error("Technology taxonomy Frontier combat root is invalid");
  }
}

function executableDurationTicks(
  definition: Pick<TechnologyResearchCatalog["definitions"][number], "id" | "eraId" | "tier">,
  status: string
): number {
  if (
    status === FIRESEED_FRONTIER_STEAM_ELECTRIC_STATUS ||
    status === FIRESEED_FRONTIER_STEAM_ELECTRIC_AUTOMATION_STATUS ||
    status === FIRESEED_FRONTIER_STEAM_ELECTRIC_AUTOMATION_PLANETARY_STATUS ||
    status === FIRESEED_FRONTIER_STEAM_ELECTRIC_AUTOMATION_PLANETARY_STARSEED_STATUS ||
    status === TAXONOMY_V3_STATUS
  ) {
    const durationsByEra: Readonly<Record<string, readonly number[]>> = {
      "era.steam": [2400, 3000, 3600, 4800, 6000, 7200, 9000],
      "era.electric": [3600, 4800, 6000, 7200, 8400, 9600, 12000],
      "era.automation": [4800, 6000, 7200, 8400, 9600, 12000, 14400],
      "era.planetary": [6000, 7200, 8400, 9600, 12000, 14400, 18000],
      "era.starseed": [7200, 8400, 9600, 12000, 14400, 18000, 21600]
    };
    const durations = durationsByEra[definition.eraId];
    const duration = durations?.[definition.tier - 1];
    if (duration !== undefined) return duration;
  }
  const duration = currentResearchDurationTicks(definition.id);
  if (duration === null) {
    throw new Error(`Missing executable duration for ${definition.id}`);
  }
  return duration;
}

function cloneNode(value: TechnologyPathNode): TechnologyPathNode {
  return Object.freeze({
    ...value,
    labels: Object.freeze({ ...value.labels }),
    eraLabel: Object.freeze({ ...value.eraLabel }),
    branchLabel: Object.freeze({ ...value.branchLabel }),
    revealCondition: Object.freeze({ ...value.revealCondition }),
    prerequisiteIds: Object.freeze([...value.prerequisiteIds]),
    materialCosts: Object.freeze(
      value.materialCosts.map((stack) => Object.freeze({ ...stack }))
    ),
    grants: Object.freeze({
      buildingIds: Object.freeze([...value.grants.buildingIds]),
      recipeIds: Object.freeze([...value.grants.recipeIds]),
      itemIds: Object.freeze([...value.grants.itemIds]),
      capabilityIds: Object.freeze([...value.grants.capabilityIds]),
      projectIds: Object.freeze([...value.grants.projectIds]),
      objectiveIds: Object.freeze([...value.grants.objectiveIds]),
      settlementIds: Object.freeze([...value.grants.settlementIds])
    }),
    blockers: Object.freeze([...value.blockers]),
    source: Object.freeze({ ...value.source })
  });
}
