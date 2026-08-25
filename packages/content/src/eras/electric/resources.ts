import type { ResourceNodeDefinition } from "../../content-model";

export const ELECTRIC_RESOURCE_NODES: readonly ResourceNodeDefinition[] = Object.freeze([
  node({"id":"resource-node.copper-vein","nameKey":"content.resource-node.copper-vein.name","descriptionKey":"content.resource-node.copper-vein.description","outputItemId":"item.copper-ore","behavior":"source.continuous","extractionGroupId":"extraction-group.electric-copper","buildingId":"building.electric.conductive-mine","intervalTicks":120,"outputAmount":1,"revealTechnologyId":null,"unlockTechnologyId":null,"unlockEraId":"era.electric","bootstrapPolicy":"revealed-and-extractable-after-era-transition","assetSetId":"asset.world.resource-node.copper-vein","contactShadowAssetId":"asset.world.resource-node.copper-vein.contact-shadow","compactIconAssetId":"asset.world.resource-node.copper-vein.compact-icon"}),
  node({"id":"resource-node.electric.zinc-ore","nameKey":"content.resource-node.electric.zinc-ore.name","descriptionKey":"content.resource-node.electric.zinc-ore.description","outputItemId":"item.electric.zinc-ore","behavior":"source.continuous","extractionGroupId":"extraction-group.electric-zinc","buildingId":"building.electric.conductive-mine","intervalTicks":120,"outputAmount":1,"revealTechnologyId":null,"unlockTechnologyId":null,"unlockEraId":"era.electric","bootstrapPolicy":"revealed-and-extractable-after-era-transition","assetSetId":"asset.world.resource-node.electric.zinc-ore","contactShadowAssetId":"asset.world.resource-node.electric.zinc-ore.contact-shadow","compactIconAssetId":"asset.world.resource-node.electric.zinc-ore.compact-icon"}),
  node({"id":"resource-node.electric.nickel-ore","nameKey":"content.resource-node.electric.nickel-ore.name","descriptionKey":"content.resource-node.electric.nickel-ore.description","outputItemId":"item.electric.nickel-ore","behavior":"source.continuous","extractionGroupId":"extraction-group.electric-nickel","buildingId":"building.electric.extractor-nickel-ore","intervalTicks":140,"outputAmount":1,"revealTechnologyId":"technology.electric.gather.02-copper-selective-mining","unlockTechnologyId":"technology.electric.gather.02-copper-selective-mining","unlockEraId":null,"bootstrapPolicy":"hidden-until-reveal-locked-until-technology","assetSetId":"asset.world.resource-node.electric.nickel-ore","contactShadowAssetId":"asset.world.resource-node.electric.nickel-ore.contact-shadow","compactIconAssetId":"asset.world.resource-node.electric.nickel-ore.compact-icon"}),
  node({"id":"resource-node.electric.mica","nameKey":"content.resource-node.electric.mica.name","descriptionKey":"content.resource-node.electric.mica.description","outputItemId":"item.electric.mica","behavior":"source.continuous","extractionGroupId":"extraction-group.electric-mica","buildingId":"building.electric.extractor-mica","intervalTicks":160,"outputAmount":1,"revealTechnologyId":"technology.electric.gather.03-zinc-nickel-sorting","unlockTechnologyId":"technology.electric.gather.03-zinc-nickel-sorting","unlockEraId":null,"bootstrapPolicy":"hidden-until-reveal-locked-until-technology","assetSetId":"asset.world.resource-node.electric.mica","contactShadowAssetId":"asset.world.resource-node.electric.mica.contact-shadow","compactIconAssetId":"asset.world.resource-node.electric.mica.compact-icon"}),
  node({"id":"resource-node.electric.silver-sand","nameKey":"content.resource-node.electric.silver-sand.name","descriptionKey":"content.resource-node.electric.silver-sand.description","outputItemId":"item.electric.silver-sand","behavior":"source.continuous","extractionGroupId":"extraction-group.electric-silver-sand","buildingId":"building.electric.extractor-silver-sand","intervalTicks":160,"outputAmount":1,"revealTechnologyId":"technology.electric.gather.04-mica-cleaving","unlockTechnologyId":"technology.electric.gather.04-mica-cleaving","unlockEraId":null,"bootstrapPolicy":"hidden-until-reveal-locked-until-technology","assetSetId":"asset.world.resource-node.electric.silver-sand","contactShadowAssetId":"asset.world.resource-node.electric.silver-sand.contact-shadow","compactIconAssetId":"asset.world.resource-node.electric.silver-sand.compact-icon"}),
  node({"id":"resource-node.electric.quartz-crystal","nameKey":"content.resource-node.electric.quartz-crystal.name","descriptionKey":"content.resource-node.electric.quartz-crystal.description","outputItemId":"item.electric.quartz-crystal","behavior":"source.continuous","extractionGroupId":"extraction-group.electric-quartz-crystal","buildingId":"building.electric.extractor-quartz-crystal","intervalTicks":180,"outputAmount":1,"revealTechnologyId":"technology.electric.gather.05-silver-sand-refining","unlockTechnologyId":"technology.electric.gather.05-silver-sand-refining","unlockEraId":null,"bootstrapPolicy":"hidden-until-reveal-locked-until-technology","assetSetId":"asset.world.resource-node.electric.quartz-crystal","contactShadowAssetId":"asset.world.resource-node.electric.quartz-crystal.contact-shadow","compactIconAssetId":"asset.world.resource-node.electric.quartz-crystal.compact-icon"}),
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

export const ELECTRIC_ERA_RESOURCE_NODES = ELECTRIC_RESOURCE_NODES;
