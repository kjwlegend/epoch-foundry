import {
  TECHNOLOGY_BRANCH_IDS_V3,
  TECHNOLOGY_BRANCH_LABELS_V3,
  TECHNOLOGY_ERA_BRANCH_POLICY_V3,
  validateTechnologyPathCatalog,
  type TechnologyPathCatalog
} from "@fluxloom/content";
import type {
  TechnologyBranchId,
  TechnologyEraId,
  TechnologyId,
  TechnologyItemId
} from "@fluxloom/sim";

export type TechnologyAuthorityTier =
  TechnologyPathCatalog["nodes"][number]["authorityTier"];

export type TechnologyAuthorityGrantSet =
  TechnologyPathCatalog["nodes"][number]["grants"];

export interface TechnologyAuthorityNode {
  readonly deterministicOrder: number;
  readonly technologyId: TechnologyId;
  readonly localizationKey: string;
  readonly labelZhCN: string;
  readonly labelEn: string | null;
  readonly eraId: TechnologyEraId;
  readonly eraLabelZhCN: string;
  readonly branchId: TechnologyBranchId;
  readonly branchLabelZhCN: string;
  readonly tier: number;
  readonly prerequisiteIds: readonly TechnologyId[];
  readonly revealConditionZhCN: string;
  readonly materialCosts: readonly {
    readonly itemId: TechnologyItemId;
    readonly amount: number;
  }[];
  readonly grants: TechnologyAuthorityGrantSet;
  readonly authorityTier: TechnologyAuthorityTier;
  readonly blockers: readonly string[];
  readonly runtimePublicationAllowed: boolean;
  readonly playerProblemZhCN: string;
}

export interface TechnologyPathAuthority {
  readonly authorityId: "technology-branch-taxonomy.v3";
  readonly packetIsNotRuntimeUnlockAuthority: true;
  readonly workbookSha256: string;
  readonly eraIds: readonly TechnologyEraId[];
  readonly branchIds: readonly TechnologyBranchId[];
  readonly branchLabelsById: typeof TECHNOLOGY_BRANCH_LABELS_V3;
  readonly branchIdsByEra: Readonly<
    Record<TechnologyEraId, readonly TechnologyBranchId[]>
  >;
  readonly initialSelectedTechnologyId: TechnologyId;
  readonly nodes: readonly TechnologyAuthorityNode[];
  readonly tierCounts: Readonly<Record<TechnologyAuthorityTier, number>>;
}

/**
 * Adapt the versioned Content root-public catalog into the Web presentation
 * shape. This function deliberately owns no technology facts of its own.
 */
export function parseTechnologyPathAuthority(value: unknown): TechnologyPathAuthority {
  const publication = validateTechnologyPathCatalog(value as TechnologyPathCatalog);
  const catalog = publication.pathCatalog;
  if (catalog.authorityId !== "technology-branch-taxonomy.v3") {
    throw new Error("Technology tree requires branch taxonomy v3");
  }
  if (catalog.deterministicOrder.branch.length !== TECHNOLOGY_BRANCH_IDS_V3.length ||
    catalog.deterministicOrder.branch.some(
      (branchId, index) => branchId !== TECHNOLOGY_BRANCH_IDS_V3[index]
    )) {
    throw new Error("Technology branch order does not match public taxonomy v3");
  }
  if (catalog.nodes.some((node) => node.labels.en !== null)) {
    throw new Error("Technology path authority cannot invent English labels");
  }
  const branchIdsByEra = Object.fromEntries(catalog.deterministicOrder.era.map(
    (eraId) => {
      const branchIds = TECHNOLOGY_ERA_BRANCH_POLICY_V3.branchIdsByEra[
        eraId as keyof typeof TECHNOLOGY_ERA_BRANCH_POLICY_V3.branchIdsByEra
      ];
      if (!branchIds || catalog.nodes.some(
        (node) => node.eraId === eraId && !branchIds.includes(node.branchId)
      )) {
        throw new Error(`Technology era branch policy is incomplete: ${eraId}`);
      }
      return [eraId, Object.freeze([...branchIds])] as const;
    }
  )) as Record<TechnologyEraId, readonly TechnologyBranchId[]>;
  return Object.freeze({
    authorityId: catalog.authorityId,
    packetIsNotRuntimeUnlockAuthority:
      catalog.authority.packetIsNotRuntimeUnlockAuthority,
    workbookSha256: catalog.authority.workbookSha256,
    eraIds: Object.freeze([...catalog.deterministicOrder.era]),
    branchIds: Object.freeze([...catalog.deterministicOrder.branch]),
    branchLabelsById: TECHNOLOGY_BRANCH_LABELS_V3,
    branchIdsByEra: Object.freeze(branchIdsByEra),
    initialSelectedTechnologyId: catalog.initialSelectedTechnologyId,
    nodes: Object.freeze(catalog.nodes.map((node) => Object.freeze({
      deterministicOrder: node.deterministicOrder,
      technologyId: node.technologyId,
      localizationKey: node.localizationKey,
      labelZhCN: node.labels["zh-CN"],
      labelEn: node.labels.en,
      eraId: node.eraId,
      eraLabelZhCN: node.eraLabel["zh-CN"],
      branchId: node.branchId,
      branchLabelZhCN: node.branchLabel["zh-CN"],
      tier: node.tier,
      prerequisiteIds: node.prerequisiteIds,
      revealConditionZhCN: node.revealCondition["zh-CN"],
      materialCosts: node.materialCosts,
      grants: node.grants,
      authorityTier: node.authorityTier,
      blockers: node.blockers,
      runtimePublicationAllowed: node.runtimePublicationAllowed,
      playerProblemZhCN: node.source.workbookPlayerProblemZhCN
    }))),
    tierCounts: catalog.authorityTierCounts
  });
}
