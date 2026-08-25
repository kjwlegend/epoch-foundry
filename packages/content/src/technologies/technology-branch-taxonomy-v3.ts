import type {
  TechnologyBranchId,
  TechnologyEraId,
  TechnologyId
} from "@fluxloom/sim";
import {
  isCurrentEraId,
  type CurrentEraId
} from "../catalog/era-registry";

export const TECHNOLOGY_BRANCH_TAXONOMY_V3_SHA256 =
  "2e5cd36437a75f471e72351a9e10179b3879a9965aaf7befe688556053c1871e";

export const TECHNOLOGY_BRANCH_IDS_V3 = Object.freeze([
  "gathering",
  "construction",
  "materials",
  "logistics",
  "research",
  "combat"
] as const satisfies readonly TechnologyBranchId[]);

export const TECHNOLOGY_BRANCH_LABELS_V3 = Object.freeze({
  gathering: Object.freeze({ "zh-CN": "采集", en: "Gathering" }),
  construction: Object.freeze({ "zh-CN": "建造", en: "Construction" }),
  materials: Object.freeze({ "zh-CN": "材料", en: "Materials" }),
  logistics: Object.freeze({ "zh-CN": "物流", en: "Logistics" }),
  research: Object.freeze({ "zh-CN": "科研", en: "Research" }),
  combat: Object.freeze({ "zh-CN": "战斗", en: "Combat" })
} satisfies Readonly<
  Record<TechnologyBranchId, Readonly<{ "zh-CN": string; en: string }>>
>);

export type CurrentTechnologyEraId = CurrentEraId;

export interface TechnologyEraBranchPolicy {
  readonly schemaVersion: 1;
  readonly authorityId: "technology-branch-taxonomy.v3";
  readonly authoritySha256: string;
  readonly branchIdsByEra: Readonly<
    Record<CurrentTechnologyEraId, readonly TechnologyBranchId[]>
  >;
}

const LATER_ERA_BRANCH_IDS = TECHNOLOGY_BRANCH_IDS_V3;
const FIRESEED_BRANCH_IDS = Object.freeze([
  "gathering",
  "construction",
  "materials",
  "logistics",
  "research"
] as const satisfies readonly TechnologyBranchId[]);
const NO_BRANCH_IDS = Object.freeze(
  [] as const satisfies readonly TechnologyBranchId[]
);

/** Root-public branch availability. Web must not infer lanes from node names. */
export const TECHNOLOGY_ERA_BRANCH_POLICY_V3: TechnologyEraBranchPolicy =
  Object.freeze({
    schemaVersion: 1,
    authorityId: "technology-branch-taxonomy.v3",
    authoritySha256: TECHNOLOGY_BRANCH_TAXONOMY_V3_SHA256,
    branchIdsByEra: Object.freeze({
      "era.fireseed": FIRESEED_BRANCH_IDS,
      "era.frontier": LATER_ERA_BRANCH_IDS,
      "era.steam": LATER_ERA_BRANCH_IDS,
      "era.electric": LATER_ERA_BRANCH_IDS,
      "era.automation": LATER_ERA_BRANCH_IDS,
      "era.planetary": LATER_ERA_BRANCH_IDS,
      "era.starseed": LATER_ERA_BRANCH_IDS
    })
  });

export const RETIRED_FIRESEED_COMBAT_TECHNOLOGY_IDS = Object.freeze([
  "technology.fireseed.battle.01-safe-operation",
  "technology.fireseed.battle.02-blockage-diagnosis",
  "technology.fireseed.battle.03-shortage-diagnosis",
  "technology.fireseed.battle.04-manual-bypass",
  "technology.fireseed.battle.05-repair-tools",
  "technology.fireseed.battle.06-outpost-emergency-supply",
  "technology.fireseed.battle.07-recovery-protocols"
] as const satisfies readonly TechnologyId[]);

const LOGISTICS_TECHNOLOGY_IDS = new Set<TechnologyId>([
  "technology.fireseed.build.02-single-line-transport",
  "technology.fireseed.build.04-basic-storage",
  "technology.fireseed.build.06-supply-node",
  "technology.frontier.build.01-buffered-transport",
  "technology.frontier.build.02-flow-splitting",
  "technology.frontier.build.03-roadbed-engineering",
  "technology.frontier.build.05-service-conduits",
  "technology.frontier.build.06-regional-storage",
  "technology.steam.build.01-batch-storage",
  "technology.steam.build.03-pipe-networks",
  "technology.steam.build.04-rail-coupling",
  "technology.electric.build.01-insulated-wiring",
  "technology.electric.build.02-regional-distribution",
  "technology.electric.build.05-precision-routing",
  "technology.automation.build.01-programmable-sorting",
  "technology.automation.build.02-servo-handling",
  "technology.automation.build.03-automated-storage",
  "technology.automation.build.04-data-trunks",
  "technology.automation.build.06-remote-maintenance",
  "technology.planetary.build.01-interregional-logistics",
  "technology.planetary.build.04-cargo-capsule-routing",
  "technology.planetary.build.05-planetary-relays",
  "technology.starseed.build.04-command-spire",
  "technology.starseed.build.06-launch-manifold"
]);

const FRONTIER_COMBAT_ROOT_ID: TechnologyId =
  "technology.frontier.battle.01-perimeter-inspection";
const FRONTIER_COMBAT_ROOT_PREREQUISITES = Object.freeze([
  "technology.fireseed.build.07-headquarters-engineering",
  "technology.fireseed.research.07-fireseed-knowledge-compilation"
] as const satisfies readonly TechnologyId[]);

export function technologyBranchIdV3(
  technologyId: TechnologyId,
  legacyBranchId: TechnologyBranchId,
  tier: number
): TechnologyBranchId {
  if (legacyBranchId === "gathering" || legacyBranchId === "combat") {
    return legacyBranchId;
  }
  if (legacyBranchId === "research" || legacyBranchId === "materials") {
    return tier <= 4 ? "materials" : "research";
  }
  if (legacyBranchId === "logistics") return "logistics";
  return LOGISTICS_TECHNOLOGY_IDS.has(technologyId)
    ? "logistics"
    : "construction";
}

export function technologyPrerequisiteIdsV3(
  technologyId: TechnologyId,
  prerequisiteIds: readonly TechnologyId[]
): readonly TechnologyId[] {
  return technologyId === FRONTIER_COMBAT_ROOT_ID
    ? FRONTIER_COMBAT_ROOT_PREREQUISITES
    : prerequisiteIds;
}

export function isRetiredTechnologyV3(technologyId: TechnologyId): boolean {
  return (RETIRED_FIRESEED_COMBAT_TECHNOLOGY_IDS as readonly TechnologyId[])
    .includes(technologyId);
}

export function eraBranchIdsV3(
  eraId: TechnologyEraId
): readonly TechnologyBranchId[] {
  return isCurrentEraId(eraId)
    ? TECHNOLOGY_ERA_BRANCH_POLICY_V3.branchIdsByEra[eraId]
    : NO_BRANCH_IDS;
}
