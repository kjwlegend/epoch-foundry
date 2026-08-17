import {
  TECHNOLOGY_PATH_CATALOG,
  type ContentCatalog,
  type TechnologyPathNode
} from "@fluxloom/content";
import type {
  ResourceNodeSnapshot,
  ResourceSourceBehaviorId
} from "@fluxloom/sim";
import {
  materialResourceSymbolForNode,
  type MaterialResourceTone
} from "../assets/material-resource-symbol-model";

export interface ResourceNodeInspectorModel {
  readonly resourceNode: ResourceNodeSnapshot;
  readonly nameKey: string;
  readonly descriptionKey: string;
  readonly outputItem: {
    readonly nameKey: string;
    readonly descriptionKey: string;
    readonly iconAssetId: string | null;
    readonly tone: MaterialResourceTone;
  };
  readonly extractionUnlocked: boolean;
  readonly behavior: ResourceSourceBehaviorId;
  readonly unlockTechnology: TechnologyPathNode | null;
  readonly extractionProfiles: readonly {
    readonly buildingNameKey: string;
    readonly intervalTicks: number;
    readonly outputAmount: number;
  }[];
}

export function projectResourceNodeInspector(
  resourceNode: ResourceNodeSnapshot,
  catalog: ContentCatalog
): ResourceNodeInspectorModel | null {
  const definition = catalog.resourceNodes.find(
    ({ id }) => id === resourceNode.resourceNodeId
  );
  if (!definition) return null;
  const item = catalog.items.find(
    ({ id }) => id === definition.outputItemId
  );
  const symbol = materialResourceSymbolForNode(resourceNode.resourceNodeId);
  if (!item || !symbol) return null;
  const profiles = definition.extractionProfiles.flatMap((profile) => {
    const building = catalog.buildings.find(
      ({ id }) => id === profile.buildingId
    );
    return building
      ? [{
          buildingNameKey: building.nameKey,
          intervalTicks: profile.intervalTicks,
          outputAmount: profile.outputAmount
        }]
      : [];
  });
  if (profiles.length === 0) return null;
  return {
    resourceNode,
    nameKey: definition.nameKey,
    descriptionKey: definition.descriptionKey,
    outputItem: {
      nameKey: item.nameKey,
      descriptionKey: item.descriptionKey,
      iconAssetId: item.iconAssetId,
      tone: symbol.tone
    },
    extractionUnlocked: resourceNode.extractionUnlocked === true,
    behavior: definition.behavior,
    unlockTechnology: TECHNOLOGY_PATH_CATALOG.nodes.find(
      ({ technologyId }) => technologyId === definition.unlockTechnologyId
    ) ?? null,
    extractionProfiles: profiles
  };
}
