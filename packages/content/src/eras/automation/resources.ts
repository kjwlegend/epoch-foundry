import type { ResourceNodeDefinition } from "../../content-model";

export const AUTOMATION_RESOURCE_NODES: readonly ResourceNodeDefinition[] = Object.freeze([
  node({"id":"resource-node.gold-surface","nameKey":"content.resource-node.gold-surface.name","descriptionKey":"content.resource-node.gold-surface.description","outputItemId":"item.gold-ore","behavior":"source.continuous","extractionGroupId":"extraction-group.gold-surface","buildingId":"building.extractor","intervalTicks":120,"outputAmount":1,"revealTechnologyId":null,"unlockTechnologyId":null,"unlockEraId":"era.automation","bootstrapPolicy":"revealed-and-extractable-after-era-transition","assetSetId":"asset.world.resource-node.gold-surface","contactShadowAssetId":"asset.world.resource-node.gold-surface.contact-shadow","compactIconAssetId":"asset.world.resource-node.gold-surface.compact-icon"}),
  node({"id":"resource-node.automation.rare-earth-ore","nameKey":"content.resource-node.automation.rare-earth-ore.name","descriptionKey":"content.resource-node.automation.rare-earth-ore.description","outputItemId":"item.automation.rare-earth-ore","behavior":"source.continuous","extractionGroupId":"extraction-group.automation.rare-earth-ore","buildingId":"building.extractor.deep-mine","intervalTicks":180,"outputAmount":1,"revealTechnologyId":"technology.automation.gather.01-deep-scanning","revealEraId":"era.automation","unlockTechnologyId":"technology.automation.gather.01-deep-scanning","unlockEraId":null,"bootstrapPolicy":"hidden-until-reveal-locked-until-technology","assetSetId":"asset.world.resource-node.automation.rare-earth-ore","contactShadowAssetId":"asset.world.resource-node.automation.rare-earth-ore.contact-shadow","compactIconAssetId":"asset.world.resource-node.automation.rare-earth-ore.compact-icon"}),
  node({"id":"resource-node.automation.cobalt-ore","nameKey":"content.resource-node.automation.cobalt-ore.name","descriptionKey":"content.resource-node.automation.cobalt-ore.description","outputItemId":"item.automation.cobalt-ore","behavior":"source.continuous","extractionGroupId":"extraction-group.automation.cobalt-ore","buildingId":"building.automation.extractor-cobalt-ore","intervalTicks":180,"outputAmount":1,"revealTechnologyId":"technology.automation.gather.02-gold-selective-mining","unlockTechnologyId":"technology.automation.gather.02-gold-selective-mining","unlockEraId":null,"bootstrapPolicy":"hidden-until-reveal-locked-until-technology","assetSetId":"asset.world.resource-node.automation.cobalt-ore","contactShadowAssetId":"asset.world.resource-node.automation.cobalt-ore.contact-shadow","compactIconAssetId":"asset.world.resource-node.automation.cobalt-ore.compact-icon"}),
  node({"id":"resource-node.automation.lithium-brine","nameKey":"content.resource-node.automation.lithium-brine.name","descriptionKey":"content.resource-node.automation.lithium-brine.description","outputItemId":"item.automation.lithium-brine","behavior":"source.continuous","extractionGroupId":"extraction-group.automation.lithium-brine","buildingId":"building.automation.extractor-lithium-brine","intervalTicks":200,"outputAmount":1,"revealTechnologyId":"technology.automation.gather.03-rare-earth-sorting","unlockTechnologyId":"technology.automation.gather.03-rare-earth-sorting","unlockEraId":null,"bootstrapPolicy":"hidden-until-reveal-locked-until-technology","assetSetId":"asset.world.resource-node.automation.lithium-brine","contactShadowAssetId":"asset.world.resource-node.automation.lithium-brine.contact-shadow","compactIconAssetId":"asset.world.resource-node.automation.lithium-brine.compact-icon"}),
  node({"id":"resource-node.automation.optical-crystal","nameKey":"content.resource-node.automation.optical-crystal.name","descriptionKey":"content.resource-node.automation.optical-crystal.description","outputItemId":"item.automation.optical-crystal","behavior":"source.continuous","extractionGroupId":"extraction-group.automation.optical-crystal","buildingId":"building.automation.extractor-optical-crystal","intervalTicks":220,"outputAmount":1,"revealTechnologyId":"technology.automation.gather.04-cobalt-alloying","unlockTechnologyId":"technology.automation.gather.04-cobalt-alloying","unlockEraId":null,"bootstrapPolicy":"hidden-until-reveal-locked-until-technology","assetSetId":"asset.world.resource-node.automation.optical-crystal","contactShadowAssetId":"asset.world.resource-node.automation.optical-crystal.contact-shadow","compactIconAssetId":"asset.world.resource-node.automation.optical-crystal.compact-icon"}),
  node({"id":"resource-node.automation.polymer-feedstock","nameKey":"content.resource-node.automation.polymer-feedstock.name","descriptionKey":"content.resource-node.automation.polymer-feedstock.description","outputItemId":"item.automation.polymer-feedstock","behavior":"source.continuous","extractionGroupId":"extraction-group.automation.polymer-feedstock","buildingId":"building.automation.extractor-polymer-feedstock","intervalTicks":240,"outputAmount":1,"revealTechnologyId":"technology.automation.gather.05-lithium-extraction","unlockTechnologyId":"technology.automation.gather.05-lithium-extraction","unlockEraId":null,"bootstrapPolicy":"hidden-until-reveal-locked-until-technology","assetSetId":"asset.world.resource-node.automation.polymer-feedstock","contactShadowAssetId":"asset.world.resource-node.automation.polymer-feedstock.contact-shadow","compactIconAssetId":"asset.world.resource-node.automation.polymer-feedstock.compact-icon"}),
]);

interface NodeInput {
  readonly id: ResourceNodeDefinition["id"];
  readonly nameKey: ResourceNodeDefinition["nameKey"];
  readonly descriptionKey: ResourceNodeDefinition["descriptionKey"];
  readonly outputItemId: ResourceNodeDefinition["outputItemId"];
  readonly behavior: ResourceNodeDefinition["behavior"];
  readonly extractionGroupId: ResourceNodeDefinition["extractionGroupId"];
  readonly buildingId: ResourceNodeDefinition["extractionProfiles"][number]["buildingId"];
  readonly intervalTicks: number; readonly outputAmount: number;
  readonly revealTechnologyId: ResourceNodeDefinition["revealTechnologyId"];
  readonly revealEraId?: ResourceNodeDefinition["revealEraId"];
  readonly unlockTechnologyId: ResourceNodeDefinition["unlockTechnologyId"];
  readonly unlockEraId: ResourceNodeDefinition["unlockEraId"] | null;
  readonly bootstrapPolicy: ResourceNodeDefinition["bootstrapPolicy"];
  readonly assetSetId: NonNullable<ResourceNodeDefinition["assetSetId"]>;
  readonly contactShadowAssetId: NonNullable<ResourceNodeDefinition["contactShadowAssetId"]>;
  readonly compactIconAssetId: NonNullable<ResourceNodeDefinition["compactIconAssetId"]>;
}

function node(input: NodeInput): ResourceNodeDefinition {
  return {
    id: input.id, nameKey: input.nameKey, descriptionKey: input.descriptionKey,
    outputItemId: input.outputItemId, behavior: input.behavior, extractionGroupId: input.extractionGroupId,
    extractionProfiles: [{ buildingId: input.buildingId, intervalTicks: input.intervalTicks, outputAmount: input.outputAmount }],
    revealTechnologyId: input.revealTechnologyId,
    ...(input.revealEraId ? { revealEraId: input.revealEraId } : {}),
    unlockTechnologyId: input.unlockTechnologyId,
    ...(input.unlockEraId ? { unlockEraId: input.unlockEraId } : {}),
    bootstrapPolicy: input.bootstrapPolicy, assetSetId: input.assetSetId,
    contactShadowAssetId: input.contactShadowAssetId, compactIconAssetId: input.compactIconAssetId
  };
}

export const AUTOMATION_ERA_RESOURCE_NODES = AUTOMATION_RESOURCE_NODES;
