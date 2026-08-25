import type { ResourceNodeDefinition } from "../../content-model";

export const FIRESEED_RESOURCE_NODES: readonly ResourceNodeDefinition[] = [
  node(
    "resource-node.forest", "item.wood", "source.renewing-batch",
    "extraction-group.renewable-forest", "building.extractor", 80, 2,
    "technology.fireseed.gather.01-habitat-reading",
    "technology.fireseed.gather.01-habitat-reading",
    "visible-and-extractable-at-new-game", "asset.world.resource-node.forest"
  ),
  node(
    "resource-node.fireseed.fiber-grass", "item.fireseed.fiber-grass",
    "source.renewing-batch", "extraction-group.fireseed-fiber-grass",
    "building.extractor", 80, 2,
    "technology.fireseed.gather.01-habitat-reading",
    "technology.fireseed.gather.01-habitat-reading",
    "visible-and-extractable-at-new-game",
    "asset.world.resource-node.fireseed.fiber-grass"
  ),
  node(
    "resource-node.fireseed.river-clay", "item.fireseed.river-clay",
    "source.continuous", "extraction-group.fireseed-river-clay",
    "building.fireseed.extractor-river-clay", 60, 1,
    "technology.fireseed.gather.01-habitat-reading",
    "technology.fireseed.gather.02-hand-sampling",
    "visible-locked-until-technology",
    "asset.world.resource-node.fireseed.river-clay"
  ),
  node(
    "resource-node.fireseed.flint", "item.fireseed.flint",
    "source.continuous", "extraction-group.fireseed-flint",
    "building.fireseed.extractor-flint", 70, 1,
    "technology.fireseed.gather.02-hand-sampling",
    "technology.fireseed.gather.03-forestry",
    "hidden-until-reveal-locked-until-technology",
    "asset.world.resource-node.fireseed.flint"
  ),
  node(
    "resource-node.fireseed.moss-gel", "item.fireseed.moss-gel",
    "source.renewing-batch", "extraction-group.fireseed-moss-gel",
    "building.fireseed.extractor-moss-gel", 100, 2,
    "technology.fireseed.gather.03-forestry",
    "technology.fireseed.gather.04-shallow-extraction",
    "hidden-until-reveal-locked-until-technology",
    "asset.world.resource-node.fireseed.moss-gel"
  ),
  node(
    "resource-node.fireseed.salt-crystal", "item.fireseed.salt-crystal",
    "source.continuous", "extraction-group.fireseed-salt-crystal",
    "building.fireseed.extractor-salt-crystal", 120, 1,
    "technology.fireseed.gather.04-shallow-extraction",
    "technology.fireseed.gather.05-resource-marking",
    "hidden-until-reveal-locked-until-technology",
    "asset.world.resource-node.fireseed.salt-crystal"
  )
];

function node(
  id: `resource-node.${string}`,
  outputItemId: `item.${string}`,
  behavior: "source.continuous" | "source.renewing-batch",
  extractionGroupId: `extraction-group.${string}`,
  buildingId: `building.${string}`,
  intervalTicks: number,
  outputAmount: number,
  revealTechnologyId: `technology.${string}`,
  unlockTechnologyId: `technology.${string}`,
  bootstrapPolicy: ResourceNodeDefinition["bootstrapPolicy"],
  assetSetId: ResourceNodeDefinition["assetSetId"]
): ResourceNodeDefinition {
  const slug = id.replace("resource-node.", "");
  return {
    id,
    nameKey: `content.resource-node.${slug}.name`,
    descriptionKey: `content.resource-node.${slug}.description`,
    outputItemId,
    behavior,
    extractionGroupId,
    extractionProfiles: [
      { buildingId, intervalTicks, outputAmount },
      ...(id === "resource-node.forest"
        ? [{
            buildingId: "building.extractor.forestry" as const,
            intervalTicks: 60,
            outputAmount: 3
          }]
        : [])
    ],
    revealTechnologyId,
    unlockTechnologyId,
    bootstrapPolicy,
    assetSetId,
    contactShadowAssetId: assetSetId
      ? `${assetSetId}.contact-shadow`
      : null,
    compactIconAssetId: assetSetId
      ? `${assetSetId}.compact-icon`
      : null
  };
}

export const FIRESEED_ERA_RESOURCE_NODES = FIRESEED_RESOURCE_NODES;
