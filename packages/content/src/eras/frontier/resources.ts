import type { ResourceNodeDefinition } from "../../content-model";

export const FRONTIER_RESOURCE_NODES: readonly ResourceNodeDefinition[] =
  Object.freeze([
    node({
      slug: "iron-surface",
      id: "resource-node.iron-surface",
      outputItemId: "item.iron-ore",
      behavior: "source.continuous",
      extractionGroupId: "extraction-group.frontier-iron",
      buildingId: "building.extractor.surface-mine",
      intervalTicks: 90,
      outputAmount: 1,
      revealTechnologyId:
        "technology.frontier.gather.01-surface-prospecting",
      unlockTechnologyId:
        "technology.frontier.gather.01-surface-prospecting",
      assetSetId: "asset.world.resource-node.iron-surface"
    }),
    node({
      slug: "frontier.limestone",
      id: "resource-node.frontier.limestone",
      outputItemId: "item.frontier.limestone",
      behavior: "source.continuous",
      extractionGroupId: "extraction-group.frontier-limestone",
      buildingId: "building.frontier.frontier-quarry",
      intervalTicks: 100,
      outputAmount: 2,
      revealTechnologyId:
        "technology.frontier.gather.02-iron-recognition",
      unlockTechnologyId:
        "technology.frontier.gather.03-limestone-quarrying",
      assetSetId: "asset.world.resource-node.frontier.limestone"
    }),
    node({
      slug: "frontier.quartz-sand",
      id: "resource-node.frontier.quartz-sand",
      outputItemId: "item.frontier.quartz-sand",
      behavior: "source.continuous",
      extractionGroupId: "extraction-group.frontier-quartz-sand",
      buildingId: "building.frontier.extractor-quartz-sand",
      intervalTicks: 80,
      outputAmount: 1,
      revealTechnologyId:
        "technology.frontier.gather.03-limestone-quarrying",
      unlockTechnologyId:
        "technology.frontier.gather.04-quartz-screening",
      assetSetId: "asset.world.resource-node.frontier.quartz-sand"
    }),
    node({
      slug: "frontier.sulfur-clay",
      id: "resource-node.frontier.sulfur-clay",
      outputItemId: "item.frontier.sulfur-clay",
      behavior: "source.continuous",
      extractionGroupId: "extraction-group.frontier-sulfur-clay",
      buildingId: "building.frontier.extractor-sulfur-clay",
      intervalTicks: 100,
      outputAmount: 1,
      revealTechnologyId:
        "technology.frontier.gather.04-quartz-screening",
      unlockTechnologyId:
        "technology.frontier.gather.05-sulfur-clay-handling",
      assetSetId: "asset.world.resource-node.frontier.sulfur-clay"
    }),
    node({
      slug: "frontier.hardwood",
      id: "resource-node.frontier.hardwood",
      outputItemId: "item.frontier.hardwood",
      behavior: "source.renewing-batch",
      extractionGroupId: "extraction-group.frontier-hardwood",
      buildingId: "building.frontier.extractor-hardwood",
      intervalTicks: 120,
      outputAmount: 2,
      revealTechnologyId:
        "technology.frontier.gather.05-sulfur-clay-handling",
      unlockTechnologyId:
        "technology.frontier.gather.06-hardwood-management",
      assetSetId: "asset.world.resource-node.frontier.hardwood"
    }),
    node({
      slug: "frontier.mineral-fiber",
      id: "resource-node.frontier.mineral-fiber",
      outputItemId: "item.frontier.mineral-fiber",
      behavior: "source.continuous",
      extractionGroupId: "extraction-group.frontier-mineral-fiber",
      buildingId: "building.frontier.extractor-mineral-fiber",
      intervalTicks: 140,
      outputAmount: 1,
      revealTechnologyId:
        "technology.frontier.gather.06-hardwood-management",
      unlockTechnologyId:
        "technology.frontier.gather.07-frontier-resource-atlas",
      assetSetId: "asset.world.resource-node.frontier.mineral-fiber"
    })
  ]);

interface NodeInput {
  readonly slug: string;
  readonly id: ResourceNodeDefinition["id"];
  readonly outputItemId: ResourceNodeDefinition["outputItemId"];
  readonly behavior: ResourceNodeDefinition["behavior"];
  readonly extractionGroupId: ResourceNodeDefinition["extractionGroupId"];
  readonly buildingId: `building.${string}`;
  readonly intervalTicks: number;
  readonly outputAmount: number;
  readonly revealTechnologyId: `technology.${string}`;
  readonly unlockTechnologyId: `technology.${string}`;
  readonly assetSetId: `asset.${string}`;
}

function node(input: NodeInput): ResourceNodeDefinition {
  return {
    id: input.id,
    nameKey: `content.resource-node.${input.slug}.name`,
    descriptionKey: `content.resource-node.${input.slug}.description`,
    outputItemId: input.outputItemId,
    behavior: input.behavior,
    extractionGroupId: input.extractionGroupId,
    extractionProfiles: [
      {
        buildingId: input.buildingId,
        intervalTicks: input.intervalTicks,
        outputAmount: input.outputAmount
      }
    ],
    revealTechnologyId: input.revealTechnologyId,
    unlockTechnologyId: input.unlockTechnologyId,
    bootstrapPolicy: "hidden-until-reveal-locked-until-technology",
    assetSetId: input.assetSetId,
    contactShadowAssetId: `${input.assetSetId}.contact-shadow`,
    compactIconAssetId: `${input.assetSetId}.compact-icon`
  };
}

export const FRONTIER_ERA_RESOURCE_NODES = FRONTIER_RESOURCE_NODES;
