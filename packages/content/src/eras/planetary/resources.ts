import type { ResourceNodeDefinition } from "../../content-model";

export const PLANETARY_RESOURCE_NODES: readonly ResourceNodeDefinition[] = Object.freeze([
  node("algae-biomass", "building.planetary.biosampler", 200, "technology.planetary.gather.01-remote-survey", "asset.world.resource-node.planetary.algae-biomass", "asset.world.resource-node.planetary.algae-biomass.contact-shadow", "asset.world.resource-node.planetary.algae-biomass.compact-icon", "era.planetary"),
  node("basalt-fiber", "building.planetary.biosampler", 220, "technology.planetary.gather.01-remote-survey", "asset.world.resource-node.planetary.basalt-fiber", "asset.world.resource-node.planetary.basalt-fiber.contact-shadow", "asset.world.resource-node.planetary.basalt-fiber.compact-icon", "era.planetary"),
  node("titanium-sand", "building.planetary.extractor-titanium-sand", 240, "technology.planetary.gather.02-biological-extraction", "asset.world.resource-node.planetary.titanium-sand", "asset.world.resource-node.planetary.titanium-sand.contact-shadow", "asset.world.resource-node.planetary.titanium-sand.compact-icon"),
  node("atmospheric-nitrogen", "building.planetary.extractor-atmospheric-nitrogen", 260, "technology.planetary.gather.03-atmospheric-harvesting", "asset.world.resource-node.planetary.atmospheric-nitrogen", "asset.world.resource-node.planetary.atmospheric-nitrogen.contact-shadow", "asset.world.resource-node.planetary.atmospheric-nitrogen.compact-icon"),
  node("saline-water", "building.planetary.extractor-saline-water", 280, "technology.planetary.gather.04-titanium-mining", "asset.world.resource-node.planetary.saline-water", "asset.world.resource-node.planetary.saline-water.contact-shadow", "asset.world.resource-node.planetary.saline-water.compact-icon"),
  node("microbial-culture", "building.planetary.extractor-microbial-culture", 300, "technology.planetary.gather.05-saline-pumping", "asset.world.resource-node.planetary.microbial-culture", "asset.world.resource-node.planetary.microbial-culture.contact-shadow", "asset.world.resource-node.planetary.microbial-culture.compact-icon")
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
  const id = `resource-node.planetary.${suffix}` as ResourceNodeDefinition["id"];
  return {
    id,
    nameKey: `content.${id}.name`,
    descriptionKey: `content.${id}.description`,
    outputItemId: `item.planetary.${suffix}`,
    behavior: "source.continuous",
    extractionGroupId: `extraction-group.planetary.${suffix}`,
    extractionProfiles: [{ buildingId, intervalTicks, outputAmount: 1 }],
    revealTechnologyId: revealEraId ? null : unlockTechnologyId,
    ...(revealEraId ? { revealEraId } : {}),
    unlockTechnologyId,
    bootstrapPolicy: "hidden-until-reveal-locked-until-technology",
    assetSetId,
    contactShadowAssetId,
    compactIconAssetId
  };
}

export const PLANETARY_ERA_RESOURCE_NODES = PLANETARY_RESOURCE_NODES;
