import type { ResourceNodeDefinition } from "../../content-model";

export const STARSEED_RESOURCE_NODES: readonly ResourceNodeDefinition[] = Object.freeze([
  node("regolith-simulant", "building.starseed.regolith-harvester", 220, "technology.starseed.gather.01-regolith-harvesting", "asset.world.resource-node.starseed.regolith-simulant", "asset.world.resource-node.starseed.regolith-simulant.contact-shadow", "asset.world.resource-node.starseed.regolith-simulant.compact-icon", "era.starseed"),
  node("helium-3", "building.starseed.regolith-harvester", 240, "technology.starseed.gather.01-regolith-harvesting", "asset.world.resource-node.starseed.helium-3", "asset.world.resource-node.starseed.helium-3.contact-shadow", "asset.world.resource-node.starseed.helium-3.compact-icon", "era.starseed"),
  node("superconductive-ore", "building.starseed.extractor-superconductive-ore", 260, "technology.starseed.gather.02-helium-three-extraction", "asset.world.resource-node.starseed.superconductive-ore", "asset.world.resource-node.starseed.superconductive-ore.contact-shadow", "asset.world.resource-node.starseed.superconductive-ore.compact-icon"),
  node("stellar-ice", "building.starseed.extractor-stellar-ice", 280, "technology.starseed.gather.03-superconductive-sorting", "asset.world.resource-node.starseed.stellar-ice", "asset.world.resource-node.starseed.stellar-ice.contact-shadow", "asset.world.resource-node.starseed.stellar-ice.compact-icon"),
  node("vacuum-ceramic-dust", "building.starseed.extractor-vacuum-ceramic-dust", 300, "technology.starseed.gather.04-stellar-ice-drilling", "asset.world.resource-node.starseed.vacuum-ceramic-dust", "asset.world.resource-node.starseed.vacuum-ceramic-dust.contact-shadow", "asset.world.resource-node.starseed.vacuum-ceramic-dust.compact-icon"),
  node("archive-culture", "building.starseed.extractor-archive-culture", 320, "technology.starseed.gather.05-vacuum-ceramic-powder", "asset.world.resource-node.starseed.archive-culture", "asset.world.resource-node.starseed.archive-culture.contact-shadow", "asset.world.resource-node.starseed.archive-culture.compact-icon")
]);

function node(
  suffix: string,
  buildingId: ResourceNodeDefinition["extractionProfiles"][number]["buildingId"],
  intervalTicks: number,
  unlockTechnologyId: `technology.${string}`,
  assetSetId: NonNullable<ResourceNodeDefinition["assetSetId"]>,
  contactShadowAssetId: NonNullable<ResourceNodeDefinition["contactShadowAssetId"]>,
  compactIconAssetId: NonNullable<ResourceNodeDefinition["compactIconAssetId"]>,
  revealEraId?: `era.${string}`
): ResourceNodeDefinition {
  const id = `resource-node.starseed.${suffix}` as ResourceNodeDefinition["id"];
  return {
    id,
    nameKey: `content.${id}.name`,
    descriptionKey: `content.${id}.description`,
    outputItemId: `item.starseed.${suffix}`,
    behavior: "source.continuous",
    extractionGroupId: `extraction-group.starseed.${suffix}`,
    extractionProfiles: [{ buildingId, intervalTicks, outputAmount: 1 }],
    revealTechnologyId: revealEraId ? null : unlockTechnologyId,
    ...(revealEraId ? { revealEraId } : {}),
    unlockTechnologyId,
    bootstrapPolicy: revealEraId
      ? "hidden-until-reveal-locked-until-technology"
      : "hidden-until-reveal-locked-until-technology",
    assetSetId,
    contactShadowAssetId,
    compactIconAssetId
  };
}

export const STARSEED_ERA_RESOURCE_NODES = STARSEED_RESOURCE_NODES;
