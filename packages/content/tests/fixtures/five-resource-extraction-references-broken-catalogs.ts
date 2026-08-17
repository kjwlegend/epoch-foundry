import type { ResourceNodeDefinition } from "../../src/content-model";
import {
  buildingFixture,
  EXTRACTION_CATALOG,
  nodeFixture,
  type BrokenCatalogFixture
} from "./five-resource-extraction-broken-fixture-support";

export const FIVE_RESOURCE_EXTRACTION_REFERENCE_BROKEN_CATALOGS:
  readonly BrokenCatalogFixture[] = [
    nodeFixture(
      "unknown profile building",
      "resource-node.forest",
      (node) => ({
        ...node,
        extractionProfiles: [
          ...node.extractionProfiles,
          {
            buildingId: "building.extractor.missing",
            intervalTicks: 60,
            outputAmount: 1
          }
        ]
      }),
      /references unknown ID building\.extractor\.missing/
    ),
    nodeFixture(
      "unknown output item",
      "resource-node.frontier.limestone",
      (node) => ({
        ...node,
        outputItemId: "item.missing"
      }),
      /references unknown ID item\.missing/
    ),
    nodeFixture(
      "unknown source behavior",
      "resource-node.frontier.limestone",
      (node) => ({
        ...node,
        behavior: "source.remote-script"
      }) as unknown as ResourceNodeDefinition,
      /behavior has unknown behavior source\.remote-script/
    ),
    {
      name: "unknown asset",
      catalog: {
        ...EXTRACTION_CATALOG,
        assetIds: EXTRACTION_CATALOG.assetIds.filter(
          (assetId) =>
            assetId !== "asset.building.extractor.surface-mine"
        )
      },
      error:
        "building.extractor.surface-mine.assetSetId references unknown asset asset.building.extractor.surface-mine"
    },
    buildingFixture(
      "unknown unlock reference",
      "building.extractor.forestry",
      (building) => {
        const { unlockTechnologyId: _unlockTechnologyId, ...withoutTechnology } =
          building;
        return {
          ...withoutTechnology,
          unlockId: "unlock.extraction.missing"
        };
      },
      /building\.extractor\.forestry\.unlockId references unknown ID unlock\.extraction\.missing/
    ),
    {
      name: "multiple acquisition paths",
      catalog: {
        ...EXTRACTION_CATALOG,
        initiallyUnlockedContentIds: [
          ...EXTRACTION_CATALOG.initiallyUnlockedContentIds,
          "building.extractor.forestry"
        ]
      },
      error:
        "building.extractor.forestry.unlockTechnologyId and initiallyUnlockedContentIds define multiple acquisition paths"
    },
    {
      name: "unknown distributed resource",
      catalog: {
        ...EXTRACTION_CATALOG,
        resourceDistribution: {
          ...EXTRACTION_CATALOG.resourceDistribution,
          fixedPlacements:
            EXTRACTION_CATALOG.resourceDistribution.fixedPlacements.map(
              (placement, index) =>
                index === 0
                  ? {
                      ...placement,
                      resourceNodeId: "resource-node.missing"
                    }
                  : placement
            )
        }
      },
      error: /references unknown ID resource-node\.missing/
    }
  ];
