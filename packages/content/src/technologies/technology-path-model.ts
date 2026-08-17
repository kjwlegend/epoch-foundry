import type {
  TechnologyAuthorityTier,
  TechnologyBranchId,
  TechnologyEraId,
  TechnologyGrantSet,
  TechnologyId,
  TechnologyItemStack,
  TechnologyResearchCatalog
} from "@fluxloom/sim";

export interface TechnologyLocalizedText {
  readonly "zh-CN": string;
  readonly en: string | null;
}

export interface TechnologyPathSource {
  readonly workbookSheet: string;
  readonly workbookRow: number;
  readonly workbookStatus: string;
  readonly workbookPlayerProblemZhCN: string;
  readonly workbookCostDrift: unknown;
  readonly workbookGrantDrift: unknown;
}

export interface TechnologyPathNode {
  readonly deterministicOrder: number;
  readonly technologyId: TechnologyId;
  readonly localizationKey: string;
  readonly labels: TechnologyLocalizedText;
  readonly eraId: TechnologyEraId;
  readonly eraLabel: TechnologyLocalizedText;
  readonly branchId: TechnologyBranchId;
  readonly branchLabel: TechnologyLocalizedText;
  readonly tier: number;
  readonly prerequisiteIds: readonly TechnologyId[];
  readonly revealCondition: TechnologyLocalizedText;
  readonly materialCosts: readonly TechnologyItemStack[];
  readonly grants: TechnologyGrantSet;
  readonly authorityTier: TechnologyAuthorityTier;
  readonly blockers: readonly string[];
  readonly runtimePublicationAllowed: boolean;
  readonly source: TechnologyPathSource;
}

export interface TechnologyPathCatalog {
  readonly schemaVersion: 1;
  readonly authorityId:
    | "technology-path-authority.v1"
    | "technology-branch-taxonomy.v3";
  readonly authoritySha256: string;
  readonly status: string;
  readonly authority: {
    readonly workbookPath: string;
    readonly workbookSha256: string;
    readonly workbookSheet: string;
    readonly documentPath: string;
    readonly packetIsNotRuntimeUnlockAuthority: true;
  };
  readonly deterministicOrder: {
    readonly era: readonly TechnologyEraId[];
    readonly branch: readonly TechnologyBranchId[];
    readonly withinBranch: string;
  };
  readonly initialSelectedTechnologyId: TechnologyId;
  readonly authorityTierCounts: Readonly<Record<TechnologyAuthorityTier, number>>;
  readonly checks: Readonly<Record<string, unknown>>;
  readonly nodes: readonly TechnologyPathNode[];
}

export interface TechnologyCatalogPublication {
  readonly pathCatalog: TechnologyPathCatalog;
  readonly researchCatalog: TechnologyResearchCatalog;
}
