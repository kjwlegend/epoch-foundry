import {
  buildingFixture,
  nodeFixture,
  requiredCoverage,
  type BrokenCatalogFixture
} from "./five-resource-extraction-broken-fixture-support";

export const FIVE_RESOURCE_EXTRACTION_COMPATIBILITY_BROKEN_CATALOGS:
  readonly BrokenCatalogFixture[] = [
    nodeFixture(
      "surface mine on forest",
      "resource-node.forest",
      (node) => ({
        ...node,
        extractionProfiles: [
          ...node.extractionProfiles,
          {
            buildingId: "building.extractor.surface-mine",
            intervalTicks: 60,
            outputAmount: 1
          }
        ]
      }),
      /resource-node\.forest\.extractionProfiles\[2\]\.buildingId building\.extractor\.surface-mine does not support extraction-group\.renewable-forest/
    ),
    nodeFixture(
      "surface mine on salt crystal",
      "resource-node.fireseed.salt-crystal",
      (node) => ({
        ...node,
        extractionProfiles: [
          ...node.extractionProfiles,
          {
            buildingId: "building.extractor.surface-mine",
            intervalTicks: 60,
            outputAmount: 1
          }
        ]
      }),
      /resource-node\.fireseed\.salt-crystal\.extractionProfiles\[1\]\.buildingId building\.extractor\.surface-mine does not support extraction-group\.fireseed-salt-crystal/
    ),
    nodeFixture(
      "forestry on non-forest",
      "resource-node.iron-surface",
      (node) => ({
        ...node,
        extractionProfiles: [
          ...node.extractionProfiles,
          {
            buildingId: "building.extractor.forestry",
            intervalTicks: 60,
            outputAmount: 1
          }
        ]
      }),
      /resource-node\.iron-surface\.extractionProfiles\[1\]\.buildingId building\.extractor\.forestry does not support extraction-group\.frontier-iron/
    ),
    buildingFixture(
      "unknown supported extraction group",
      "building.extractor.forestry",
      (building) => ({
        ...building,
        extractionCoverage: {
          ...requiredCoverage(building),
          supportedGroupIds: [
            ...requiredCoverage(building).supportedGroupIds,
            "extraction-group.typo"
          ]
        }
      }),
      /building\.extractor\.forestry\.extractionCoverage\.supportedGroupIds\[1\] references unknown extraction group extraction-group\.typo/
    ),
    buildingFixture(
      "supported group without complete profiles",
      "building.extractor.surface-mine",
      (building) => ({
        ...building,
        extractionCoverage: {
          ...requiredCoverage(building),
          supportedGroupIds: [
            ...requiredCoverage(building).supportedGroupIds,
            "extraction-group.fireseed-salt-crystal"
          ]
        }
      }),
      /building\.extractor\.surface-mine\.extractionCoverage\.supportedGroupIds\[1\] requires resource-node\.fireseed\.salt-crystal\.extractionProfiles to include building\.extractor\.surface-mine/
    ),
    nodeFixture(
      "orphan placeable extractor",
      "resource-node.forest",
      (node) => ({
        ...node,
        extractionProfiles: node.extractionProfiles.filter(
          (profile) =>
            profile.buildingId !==
            "building.extractor.forestry"
        )
      }),
      "building.extractor.forestry.extractionCoverage has no matching resourceNodes[*].extractionProfiles"
    )
  ];
