import type {
  BuildingBehaviorId,
  BuildingDefinitionRuntimeKind,
  BuildingDefinitionId,
  ExtractionCoverageDefinition,
  ExtractionGroupId,
  GridOffset,
  ItemId,
  ObjectiveId,
  RelativePortDefinition,
  ResourceDistributionDefinition,
  ResourceSourceBehaviorId,
  ResourceNodeId,
  SimObjectiveDefinition,
  SimBuildingStats,
  SimTutorialStepDefinition,
  TutorialStepId
} from "@fluxloom/sim";
import type {
  BuildCatalogCategoryDefinition,
  BuildCatalogEntryDefinition,
  BuildCatalogGroupDefinition
} from "./build-catalog/build-catalog-model";
import type {
  AssetId,
  LocalizationKey
} from "./catalog/content-definition-model";

export type {
  AssetId,
  LocalizationKey
} from "./catalog/content-definition-model";

export interface ItemDefinition {
  readonly id: ItemId;
  readonly nameKey: LocalizationKey;
  readonly descriptionKey: LocalizationKey;
  readonly iconAssetId: AssetId | null;
  readonly worldAssetId: AssetId | null;
  readonly silhouette:
    | "single-core"
    | "double-core"
    | "log"
    | "faceted-block"
    | "branch"
    | "porous-cluster"
    | "contact"
    | "plank"
    | "fiber"
    | "clay"
    | "shard"
    | "gel"
    | "crystal";
  readonly tags: readonly string[];
}

export interface ResourceNodeDefinition {
  readonly id: ResourceNodeId;
  readonly nameKey: LocalizationKey;
  readonly descriptionKey: LocalizationKey;
  readonly outputItemId: ItemId;
  readonly behavior: ResourceSourceBehaviorId;
  readonly extractionGroupId: ExtractionGroupId;
  readonly extractionProfiles: readonly {
    readonly buildingId: BuildingDefinitionId;
    readonly intervalTicks: number;
    readonly outputAmount: number;
  }[];
  readonly revealTechnologyId: `technology.${string}` | null;
  readonly revealEraId?: `era.${string}`;
  readonly unlockTechnologyId: `technology.${string}` | null;
  readonly unlockEraId?: `era.${string}`;
  readonly bootstrapPolicy: import("@fluxloom/sim").ResourceBootstrapPolicy;
  readonly assetSetId: AssetId | null;
  readonly contactShadowAssetId: AssetId | null;
  readonly compactIconAssetId: AssetId | null;
}

export interface PlaceableLightingCarrierDefinition {
  readonly profileId: `lighting-profile.${string}`;
  readonly shape: "radial";
  readonly rangeCells: number;
  readonly clarityPermille: number;
  readonly colorTemperatureKelvin: number;
  readonly activePhaseIds: readonly (
    | "calendar-phase.dusk"
    | "calendar-phase.night"
  )[];
  readonly authorityMode: "presentation-always-on";
  readonly fuelCost: null;
  readonly powerCost: null;
  readonly manualSwitch: false;
}

export interface PortDefinition extends RelativePortDefinition {
  readonly acceptsItemIds: readonly ItemId[];
}

export interface BuildingStats extends SimBuildingStats {
  readonly progressPerTick?: number;
  readonly [statId: string]: number | undefined;
}

export interface BuildingDefinition {
  readonly id: BuildingDefinitionId;
  readonly runtimeKind: BuildingDefinitionRuntimeKind;
  readonly placeable: boolean;
  readonly nameKey: LocalizationKey;
  readonly loreNameKey: LocalizationKey | null;
  readonly descriptionKey: LocalizationKey;
  readonly footprint: readonly GridOffset[];
  readonly ports: readonly PortDefinition[];
  readonly extractionCoverage?: ExtractionCoverageDefinition;
  readonly behavior: BuildingBehaviorId;
  readonly supportedRecipeIds: readonly string[];
  readonly assetSetId: AssetId | null;
  readonly unlockId: string | null;
  readonly unlockTechnologyId?: `technology.${string}`;
  readonly unlockEraId?: `era.${string}`;
  readonly directional?: boolean;
  readonly rotatable?: boolean;
  /** Allows the Web build tool to place this building along an orthogonal drag path. */
  readonly continuousPlacement?: "orthogonal-line";
  readonly buildCost?: readonly ItemStackDefinition[];
  readonly lightingCarrier?: PlaceableLightingCarrierDefinition;
  /** Square reveal radius around this building's anchor. */
  readonly explorationRevealRadiusCells?: number;
  readonly stats: BuildingStats;
}

export interface RecipeDefinition {
  readonly id: string;
  readonly nameKey: LocalizationKey;
  readonly input: readonly ItemStackDefinition[];
  readonly output: readonly ItemStackDefinition[];
  readonly durationTicks: number;
  readonly processorBuildingIds: readonly BuildingDefinitionId[];
}

export interface ItemStackDefinition {
  readonly itemId: ItemId;
  readonly amount: number;
}

export type ObjectiveDefinition = SimObjectiveDefinition & {
  readonly titleKey: LocalizationKey;
  readonly descriptionKey: LocalizationKey;
  readonly progressKey: LocalizationKey;
  readonly order: number;
};

export interface UnlockDefinition {
  readonly id: string;
  readonly afterObjectiveId: ObjectiveId;
  readonly grantedContentIds: readonly string[];
}

export interface TutorialStepDefinition
  extends SimTutorialStepDefinition {
  readonly id: TutorialStepId;
  readonly instructionKey: LocalizationKey;
  readonly hintKeys: readonly [
    LocalizationKey,
    LocalizationKey,
    LocalizationKey,
    LocalizationKey
  ];
  readonly focusTarget:
    | "resource"
    | "extractor"
    | "route"
    | "hub"
    | "converter"
    | "converter-input"
    | "converter-output"
    | "throughput";
}

export interface ContentCatalog {
  readonly contentVersion: string;
  readonly items: readonly ItemDefinition[];
  readonly resourceNodes: readonly ResourceNodeDefinition[];
  readonly resourceDistribution: ResourceDistributionDefinition;
  readonly buildings: readonly BuildingDefinition[];
  readonly buildCatalogCategories:
    readonly BuildCatalogCategoryDefinition[];
  readonly buildCatalogGroups:
    readonly BuildCatalogGroupDefinition[];
  readonly buildCatalogEntries:
    readonly BuildCatalogEntryDefinition[];
  readonly recipes: readonly RecipeDefinition[];
  readonly objectives: readonly ObjectiveDefinition[];
  readonly unlocks: readonly UnlockDefinition[];
  readonly tutorialSteps: readonly TutorialStepDefinition[];
  readonly initiallyUnlockedContentIds: readonly string[];
  readonly assetIds: readonly AssetId[];
}
