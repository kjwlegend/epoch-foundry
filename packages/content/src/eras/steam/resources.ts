import type { ResourceNodeDefinition } from "../../content-model";

export const STEAM_RESOURCE_NODES: readonly ResourceNodeDefinition[] = Object.freeze([
  node({"id":"resource-node.coal-layer","nameKey":"content.resource-node.coal-layer.name","descriptionKey":"content.resource-node.coal-layer.description","outputItemId":"item.coal","behavior":"source.continuous","extractionGroupId":"extraction-group.steam-coal","buildingId":"building.steam.heavy-extractor","intervalTicks":120,"outputAmount":1,"revealTechnologyId":null,"unlockTechnologyId":null,"unlockEraId":"era.steam","bootstrapPolicy":"revealed-and-extractable-after-era-transition","assetSetId":"asset.world.resource-node.coal-layer","contactShadowAssetId":"asset.world.resource-node.coal-layer.contact-shadow","compactIconAssetId":"asset.world.resource-node.coal-layer.compact-icon"}),
  node({"id":"resource-node.steam.tar-sand","nameKey":"content.resource-node.steam.tar-sand.name","descriptionKey":"content.resource-node.steam.tar-sand.description","outputItemId":"item.steam.tar-sand","behavior":"source.continuous","extractionGroupId":"extraction-group.steam-tar-sand","buildingId":"building.steam.heavy-extractor","intervalTicks":120,"outputAmount":1,"revealTechnologyId":null,"unlockTechnologyId":null,"unlockEraId":"era.steam","bootstrapPolicy":"revealed-and-extractable-after-era-transition","assetSetId":"asset.world.resource-node.steam.tar-sand","contactShadowAssetId":"asset.world.resource-node.steam.tar-sand.contact-shadow","compactIconAssetId":"asset.world.resource-node.steam.tar-sand.compact-icon"}),
  node({"id":"resource-node.steam.graphite","nameKey":"content.resource-node.steam.graphite.name","descriptionKey":"content.resource-node.steam.graphite.description","outputItemId":"item.steam.graphite","behavior":"source.continuous","extractionGroupId":"extraction-group.steam-graphite","buildingId":"building.steam.extractor-graphite","intervalTicks":140,"outputAmount":1,"revealTechnologyId":"technology.steam.gather.02-heavy-extraction","unlockTechnologyId":"technology.steam.gather.02-heavy-extraction","unlockEraId":null,"bootstrapPolicy":"hidden-until-reveal-locked-until-technology","assetSetId":"asset.world.resource-node.steam.graphite","contactShadowAssetId":"asset.world.resource-node.steam.graphite.contact-shadow","compactIconAssetId":"asset.world.resource-node.steam.graphite.compact-icon"}),
  node({"id":"resource-node.steam.sulfur-crystal","nameKey":"content.resource-node.steam.sulfur-crystal.name","descriptionKey":"content.resource-node.steam.sulfur-crystal.description","outputItemId":"item.steam.sulfur-crystal","behavior":"source.continuous","extractionGroupId":"extraction-group.steam-sulfur-crystal","buildingId":"building.steam.extractor-sulfur-crystal","intervalTicks":160,"outputAmount":1,"revealTechnologyId":"technology.steam.gather.03-tar-sand-handling","unlockTechnologyId":"technology.steam.gather.03-tar-sand-handling","unlockEraId":null,"bootstrapPolicy":"hidden-until-reveal-locked-until-technology","assetSetId":"asset.world.resource-node.steam.sulfur-crystal","contactShadowAssetId":"asset.world.resource-node.steam.sulfur-crystal.contact-shadow","compactIconAssetId":"asset.world.resource-node.steam.sulfur-crystal.compact-icon"}),
  node({"id":"resource-node.steam.hot-spring-brine","nameKey":"content.resource-node.steam.hot-spring-brine.name","descriptionKey":"content.resource-node.steam.hot-spring-brine.description","outputItemId":"item.steam.hot-spring-brine","behavior":"source.continuous","extractionGroupId":"extraction-group.steam-hot-spring-brine","buildingId":"building.steam.extractor-hot-spring-brine","intervalTicks":140,"outputAmount":1,"revealTechnologyId":"technology.steam.gather.04-graphite-grading","unlockTechnologyId":"technology.steam.gather.04-graphite-grading","unlockEraId":null,"bootstrapPolicy":"hidden-until-reveal-locked-until-technology","assetSetId":"asset.world.resource-node.steam.hot-spring-brine","contactShadowAssetId":"asset.world.resource-node.steam.hot-spring-brine.contact-shadow","compactIconAssetId":"asset.world.resource-node.steam.hot-spring-brine.compact-icon"}),
  node({"id":"resource-node.steam.iron-rich-clay","nameKey":"content.resource-node.steam.iron-rich-clay.name","descriptionKey":"content.resource-node.steam.iron-rich-clay.description","outputItemId":"item.steam.iron-rich-clay","behavior":"source.continuous","extractionGroupId":"extraction-group.steam-iron-rich-clay","buildingId":"building.steam.extractor-iron-rich-clay","intervalTicks":160,"outputAmount":1,"revealTechnologyId":"technology.steam.gather.05-thermal-brine-pumping","unlockTechnologyId":"technology.steam.gather.05-thermal-brine-pumping","unlockEraId":null,"bootstrapPolicy":"hidden-until-reveal-locked-until-technology","assetSetId":"asset.world.resource-node.steam.iron-rich-clay","contactShadowAssetId":"asset.world.resource-node.steam.iron-rich-clay.contact-shadow","compactIconAssetId":"asset.world.resource-node.steam.iron-rich-clay.compact-icon"}),
]);

interface NodeInput {
  readonly id: ResourceNodeDefinition["id"];
  readonly nameKey: ResourceNodeDefinition["nameKey"];
  readonly descriptionKey: ResourceNodeDefinition["descriptionKey"];
  readonly outputItemId: ResourceNodeDefinition["outputItemId"];
  readonly behavior: ResourceNodeDefinition["behavior"];
  readonly extractionGroupId: ResourceNodeDefinition["extractionGroupId"];
  readonly buildingId: ResourceNodeDefinition["extractionProfiles"][number]["buildingId"];
  readonly intervalTicks: number;
  readonly outputAmount: number;
  readonly revealTechnologyId: ResourceNodeDefinition["revealTechnologyId"];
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
    outputItemId: input.outputItemId, behavior: input.behavior,
    extractionGroupId: input.extractionGroupId,
    extractionProfiles: [{ buildingId: input.buildingId, intervalTicks: input.intervalTicks, outputAmount: input.outputAmount }],
    revealTechnologyId: input.revealTechnologyId, unlockTechnologyId: input.unlockTechnologyId,
    ...(input.unlockEraId ? { unlockEraId: input.unlockEraId } : {}),
    bootstrapPolicy: input.bootstrapPolicy, assetSetId: input.assetSetId,
    contactShadowAssetId: input.contactShadowAssetId, compactIconAssetId: input.compactIconAssetId
  };
}

export const STEAM_ERA_RESOURCE_NODES = STEAM_RESOURCE_NODES;
