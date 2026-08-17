import type {
  BuildCatalogEntryDefinition
} from "../build-catalog/build-catalog-model";
import type {
  AssetId,
  BuildingDefinition,
  LocalizationKey
} from "../content-model";

const MATERIAL_ITEM_IDS = [
  "item.wood",
  "item.fireseed.fiber-grass",
  "item.fireseed.river-clay",
  "item.fireseed.flint",
  "item.fireseed.moss-gel",
  "item.fireseed.salt-crystal",
  "item.iron-ore",
  "item.copper-ore",
  "item.coal",
  "item.gold-ore",
  "item.wood-plank"
] as const;

export const PRECISION_SPLITTER_CANDIDATE:
  BuildingDefinition = {
    id: "building.test.precision-splitter",
    runtimeKind: "splitter",
    behavior: "transport.round-robin-splitter-v1",
    placeable: true,
    nameKey:
      "content.building.test.precision-splitter.name",
    loreNameKey: null,
    descriptionKey:
      "content.building.test.precision-splitter.description",
    footprint: [{ right: 0, back: 0 }],
    ports: [
      {
        id: "input.back",
        kind: "input",
        side: "back",
        offset: { right: 0, back: 1 },
        acceptsItemIds: MATERIAL_ITEM_IDS
      },
      {
        id: "output.left",
        kind: "output",
        side: "left",
        offset: { right: -1, back: 0 },
        acceptsItemIds: MATERIAL_ITEM_IDS
      },
      {
        id: "output.right",
        kind: "output",
        side: "right",
        offset: { right: 1, back: 0 },
        acceptsItemIds: MATERIAL_ITEM_IDS
      }
    ],
    supportedRecipeIds: [],
    assetSetId:
      "asset.building.test.precision-splitter",
    unlockId: "unlock.precision-routing",
    stats: { progressPerTick: 145 }
  };

export const PRECISION_SPLITTER_CATALOG_ENTRY:
  BuildCatalogEntryDefinition = {
    buildingId: PRECISION_SPLITTER_CANDIDATE.id,
    groupId: "build-group.logistics.distribution",
    order: 30,
    revealPolicy: "preview"
  };

export const PRECISION_SPLITTER_TECHNOLOGY_ID =
  "tech.precision-routing" as const;

export const PRECISION_SPLITTER_CANDIDATE_ASSET_PLAN = {
  id: "asset.building.test.precision-splitter",
  directions: ["north", "east", "south", "west"],
  states: [
    "placement-valid",
    "placement-invalid",
    "waiting-input",
    "moving",
    "next-left",
    "next-right",
    "left-degraded",
    "right-degraded",
    "both-disconnected",
    "output-blocked",
    "wrong-input",
    "selected",
    "demolish-preview"
  ]
} as const satisfies {
  readonly id: AssetId;
  readonly directions: readonly string[];
  readonly states: readonly string[];
};

export const PRECISION_SPLITTER_CANDIDATE_MESSAGES = {
  "zh-CN": {
    "content.building.test.precision-splitter.name":
      "精确分流器",
    "content.building.test.precision-splitter.description":
      "一路输入，左右轮流输出；首选支路不可接收时尝试另一支路。"
  },
  en: {
    "content.building.test.precision-splitter.name":
      "Precision splitter",
    "content.building.test.precision-splitter.description":
      "One input alternates between left and right; if the preferred branch cannot receive, it tries the other."
  }
} as const satisfies Readonly<
  Record<string, Readonly<Record<LocalizationKey, string>>>
>;

export interface InactivePrecisionSplitterCandidateDefinitions {
  readonly building: BuildingDefinition;
  readonly catalogEntry: BuildCatalogEntryDefinition;
  readonly technologyId: `tech.${string}`;
  readonly assetPlan: {
    readonly id: AssetId;
    readonly directions: readonly string[];
    readonly states: readonly string[];
  };
  readonly messages: Readonly<
    Record<string, Readonly<Record<string, string>>>
  >;
}

export const INACTIVE_PRECISION_SPLITTER_DEFINITIONS:
  InactivePrecisionSplitterCandidateDefinitions = {
    building: PRECISION_SPLITTER_CANDIDATE,
    catalogEntry: PRECISION_SPLITTER_CATALOG_ENTRY,
    technologyId: PRECISION_SPLITTER_TECHNOLOGY_ID,
    assetPlan: PRECISION_SPLITTER_CANDIDATE_ASSET_PLAN,
    messages: PRECISION_SPLITTER_CANDIDATE_MESSAGES
  };
