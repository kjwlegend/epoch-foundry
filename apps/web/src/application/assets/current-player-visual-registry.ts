export type CurrentVisualDensity = 1 | 2;

export const V5_CURRENT_PLAYER_VISUALS_REGISTRY_URL =
  "/assets/manifests/v5-current-player-visuals-v1.json";
export const V5_CURRENT_PLAYER_VISUALS_REGISTRY_SHA256 =
  "c90c8d418bcc10a03bacdf787ac6d93bd3f2740b48656236bde744eed47d3de2";

export const CURRENT_PLAYER_VISUAL_FAMILY_HASHES = Object.freeze({
  worldResources:
    "a0a1628705b6defafe4caa882b5c9aad58ca932d573fd956b232e454bef81942",
  buildingIdentities:
    "78afcbc5e6b44b3170542707c19b599d90b470c3a41f802560d0fe48f8c1f136",
  lightingBuildings:
    "de00017467212dd033ca3ed0a8c14d50e39a8277e9c69531b12a315b4e3ee79e",
  specializedExtractors:
    "68730c5f834854b05c0d5683e20f24e350f69032a838e0d10636c8110ea433ba",
  splitters:
    "7d821949a559c0c94b2721c381b68a80625b4eafd478a78b51815006abf80910",
  frontierResources:
    "ac72a5f4cc9463c85921aa4f9ca667ced901be5530efcfd38a0bf192eadaa8bb",
  frontierItems:
    "e1f865fe0911ae7ee26e9d98d2f1f7ecc9f996f4bb38801ebff465ff9485b5b7",
  frontierBuildings:
    "cd856c4a63c05cd33f7758e6774edb9233db41d634e4fa838b86c00235c5f7b9",
  steamRawItems:
    "307ae32e6fe0c2a7429f104775293774dcc05936c490b153e6aec98b9f6f931b",
  steamProcessedItems:
    "53a89a510c535f8b707ccb65b416af579d01af20f59210d504f2375929a89474",
  steamBuildings:
    "f0451ba491b081c4e548b40de4f5d4b943c06685b505558fd3a5219719577585",
  steamResources:
    "77d37f723f1aeb06ae9aa7b17f17aeae08bbdf6c153cac70fcefb106503f370b",
  steamCoalResource:
    "30f5695965367b39476f4922e725528d8f2225e25cc7aa7e37f6bdcc8ef0cb74",
  electricResources:
    "67f6a434ff8c12af6f6ec9c0fae865c4ba1ba7bcff3f340ebbeeeb2ea8ac3fc4",
  electricItems:
    "0d822b4d5e5b40bfe4f147c78bfa0292f5043acfc6d69a98dc9339c372fcd646",
  electricBuildings:
    "f9e3f7ecaa7d9641d2067b5ef4a600bf8ec4f2e725a3e463f8f0e567bcaba1e7",
  automationResources:
    "713461c3f922ea2af7c78fef64f7ff0b40f951f81f565011c3eec639e65fa647",
  automationItems:
    "fba2498f9ebe67848a83b647a6f20942e3dd6d6f012c1d7c6432f13e8eed8c89",
  automationBuildings:
    "178d77a1e3f44d170bf32967c70d73782c78f6ca63ca606cbbeb106416f010a0",
  planetaryResources:
    "c931adad702c71ab3e804aa670095efcab5381e7f8964bd6c1b8ebf9519fccc9",
  planetaryItems:
    "1572cbeaf9b20a455ac8b48e95cbf9e9d40b5078a849a2cc2690b90d39938136",
  planetaryBuildings:
    "0dd13e131f4b85002bccde876a0f4297db937bae8ed878e545d2427c318edb52",
  starseedResources:
    "5fabfd6e24dc0ca6cb7e0e9cb2fe1f5c78eabe17f40dde31873e8b8e427085aa",
  starseedItems:
    "554d9645563941a507cab651113e33909347563434ea44d652ee355b54b0342a",
  starseedBuildings:
    "28d546c56b2f3fa17d06b3a0c3df0fbdf92ebcd6c2dce453eac341b27e779c5b"
});

export const CURRENT_STARSEED_RESOURCE_NODE_IDS = [
  "resource-node.starseed.regolith-simulant",
  "resource-node.starseed.helium-3",
  "resource-node.starseed.superconductive-ore",
  "resource-node.starseed.stellar-ice",
  "resource-node.starseed.vacuum-ceramic-dust",
  "resource-node.starseed.archive-culture"
] as const;

export const CURRENT_STARSEED_ITEM_IDS = [
  "item.starseed.regolith-simulant",
  "item.starseed.helium-3",
  "item.starseed.superconductive-ore",
  "item.starseed.stellar-ice",
  "item.starseed.vacuum-ceramic-dust",
  "item.starseed.archive-culture",
  "item.starseed.superconductor-strand",
  "item.starseed.stellar-alloy",
  "item.starseed.fusion-fuel-pellet",
  "item.starseed.cryogenic-gel",
  "item.starseed.vacuum-ceramic",
  "item.starseed.genomic-substrate",
  "item.starseed.hull-lattice",
  "item.starseed.field-coil",
  "item.starseed.navigation-crystal",
  "item.starseed.life-support-matrix",
  "item.starseed.archive-wafer",
  "item.starseed.radiation-shield",
  "item.starseed.ark-hull-section",
  "item.starseed.ark-propulsion-core",
  "item.starseed.ark-navigation-core",
  "item.starseed.ark-biosphere-capsule",
  "item.starseed.civilization-archive",
  "item.starseed.launch-guidance-unit",
  "item.starseed.ark-keel-module",
  "item.starseed.habitat-ring-segment",
  "item.starseed.engine-cluster",
  "item.starseed.starseed-charter",
  "item.starseed.destination-atlas"
] as const;

export const HOLD_STARSEED_ITEM_IDS = [
  "item.starseed.command-spire",
  "item.starseed.seed-vault",
  "item.starseed.founder-memory-lattice",
  "item.starseed.launch-covenant",
  "item.starseed.civilization-seed"
] as const;

export const CURRENT_STARSEED_BUILDING_IDS = [
  "building.starseed.regolith-harvester",
  "building.starseed.superconductor-foundry",
  "building.starseed.fusion-pellet-plant",
  "building.starseed.vacuum-ceramic-furnace",
  "building.starseed.genomic-weaver",
  "building.starseed.ark-module-dock",
  "building.starseed.propulsion-assembly",
  "building.starseed.archive-synthesizer",
  "building.starseed.navigation-observatory",
  "building.starseed.launch-manifold",
  "building.starseed.extractor-superconductive-ore",
  "building.starseed.extractor-stellar-ice",
  "building.starseed.extractor-vacuum-ceramic-dust",
  "building.starseed.extractor-archive-culture"
] as const;

export const HOLD_STARSEED_BUILDING_IDS = [
  "building.starseed.stellar-ice-drill",
  "building.starseed.seed-vault-complex",
  "building.starseed.starseed-gantry"
] as const;

export const CURRENT_PLANETARY_BUILDING_IDS = [
  "building.planetary.biosampler",
  "building.planetary.bioreactor",
  "building.planetary.titanium-smelter",
  "building.planetary.water-purifier",
  "building.planetary.nutrient-cultivator",
  "building.planetary.composite-press",
  "building.planetary.life-support-assembler",
  "building.planetary.orbital-fabricator",
  "building.planetary.ecological-institute",
  "building.planetary.orbital-yard",
  "building.planetary.extractor-titanium-sand",
  "building.planetary.extractor-atmospheric-nitrogen",
  "building.planetary.extractor-saline-water",
  "building.planetary.extractor-microbial-culture"
] as const;

export const HOLD_PLANETARY_BUILDING_IDS = [
  "building.planetary.atmospheric-harvester",
  "building.planetary.interregional-terminal",
  "building.planetary.planetary-relay-station",
  "building.planetary.regional-dispatch-tower",
  "building.planetary.atmosphere-regulator",
  "building.planetary.ecology-balancer"
] as const;

export const CURRENT_PLANETARY_RESOURCE_NODE_IDS = [
  "resource-node.planetary.algae-biomass",
  "resource-node.planetary.basalt-fiber",
  "resource-node.planetary.titanium-sand",
  "resource-node.planetary.atmospheric-nitrogen",
  "resource-node.planetary.saline-water",
  "resource-node.planetary.microbial-culture"
] as const;

export const CURRENT_PLANETARY_ITEM_IDS = [
  "item.planetary.algae-biomass",
  "item.planetary.basalt-fiber",
  "item.planetary.titanium-sand",
  "item.planetary.atmospheric-nitrogen",
  "item.planetary.saline-water",
  "item.planetary.microbial-culture",
  "item.planetary.bio-resin",
  "item.planetary.composite-fiber",
  "item.planetary.titanium-plate",
  "item.planetary.ammonia",
  "item.planetary.purified-water",
  "item.planetary.nutrient-gel",
  "item.planetary.composite-panel",
  "item.planetary.habitat-seal",
  "item.planetary.life-support-membrane",
  "item.planetary.orbital-ceramic",
  "item.planetary.radiation-laminate",
  "item.planetary.cryogenic-pipe",
  "item.planetary.ecological-substrate",
  "item.planetary.life-support-medium",
  "item.planetary.carbon-scrubber",
  "item.planetary.water-recycler-core",
  "item.planetary.climate-regulator",
  "item.planetary.orbital-component",
  "item.planetary.biosphere-seed-bank",
  "item.planetary.planetary-census-core",
  "item.planetary.continuity-charter"
] as const;

export const HOLD_PLANETARY_ITEM_IDS = [
  "item.planetary.regional-cargo-capsule",
  "item.planetary.habitat-module",
  "item.planetary.orbital-truss",
  "item.planetary.launch-fuel-tank",
  "item.planetary.planetary-relay",
  "item.planetary.ecological-genome",
  "item.planetary.orbital-manifest"
] as const;

export const CURRENT_AUTOMATION_RESOURCE_NODE_IDS = [
  "resource-node.automation.rare-earth-ore",
  "resource-node.automation.cobalt-ore",
  "resource-node.automation.lithium-brine",
  "resource-node.automation.optical-crystal",
  "resource-node.automation.polymer-feedstock"
] as const;

export const CURRENT_AUTOMATION_ITEM_IDS = [
  "item.automation.rare-earth-ore",
  "item.automation.cobalt-ore",
  "item.automation.lithium-brine",
  "item.automation.optical-crystal",
  "item.automation.polymer-feedstock",
  "item.automation.gold-contact",
  "item.automation.rare-earth-magnet",
  "item.automation.cobalt-alloy",
  "item.automation.lithium-cell",
  "item.automation.optical-glass",
  "item.automation.polymer-resin",
  "item.automation.control-circuit",
  "item.automation.sensor-module",
  "item.automation.servo-motor",
  "item.automation.logic-array",
  "item.automation.memory-wafer",
  "item.automation.actuator-joint",
  "item.automation.robot-chassis",
  "item.automation.machine-vision-core",
  "item.automation.knowledge-carrier",
  "item.automation.control-cabinet",
  "item.automation.data-trunk",
  "item.automation.autonomy-protocol",
  "item.automation.production-genome",
  "item.automation.unattended-zone-license"
] as const;

export const HOLD_AUTOMATION_ITEM_IDS = [
  "item.automation.programmable-sorter-core",
  "item.automation.maintenance-drone-kit",
  "item.automation.blueprint-matrix",
  "item.automation.automated-warehouse-pod",
  "item.automation.diagnostic-relay",
  "item.automation.remote-repair-package",
  "item.automation.safety-model-capsule",
  "item.automation.regional-control-key"
] as const;

export const CURRENT_AUTOMATION_BUILDING_IDS = [
  "building.automation.precision-refiner",
  "building.automation.magnet-sinterer",
  "building.automation.cell-plant",
  "building.automation.polymer-reactor",
  "building.automation.circuit-assembler",
  "building.automation.mechatronics-bay",
  "building.automation.knowledge-compiler",
  "building.automation.control-center",
  "building.automation.automated-depot",
  "building.automation.autonomy-command",
  "building.automation.extractor-cobalt-ore",
  "building.automation.extractor-lithium-brine",
  "building.automation.extractor-optical-crystal",
  "building.automation.extractor-polymer-feedstock"
] as const;

export const HOLD_AUTOMATION_BUILDING_IDS = [
  "building.automation.chemical-well",
  "building.automation.remote-maintenance-hub",
  "building.automation.item-filter-splitter",
  "building.automation.priority-router",
  "building.automation.quota-buffer",
  "building.automation.signal-relay",
  "building.automation.condition-gate",
  "building.automation.blueprint-yard"
] as const;

export const CURRENT_ELECTRIC_RESOURCE_NODE_IDS = [
  "resource-node.electric.zinc-ore",
  "resource-node.electric.nickel-ore",
  "resource-node.electric.mica",
  "resource-node.electric.silver-sand",
  "resource-node.electric.quartz-crystal"
] as const;

export const CURRENT_ELECTRIC_ITEM_IDS = [
  "item.electric.zinc-ore",
  "item.electric.nickel-ore",
  "item.electric.mica",
  "item.electric.silver-sand",
  "item.electric.quartz-crystal",
  "item.electric.copper-wire",
  "item.electric.zinc-plate",
  "item.electric.nickel-ingot",
  "item.electric.mica-sheet",
  "item.electric.silver-contact",
  "item.electric.silicon-wafer",
  "item.electric.copper-coil",
  "item.electric.capacitor-cell",
  "item.electric.resistor-pack",
  "item.electric.insulated-cable",
  "item.electric.relay-core",
  "item.electric.rectifier-plate",
  "item.electric.power-unit",
  "item.electric.motor-stator",
  "item.electric.transformer-core",
  "item.electric.switchgear-module",
  "item.electric.sensor-probe",
  "item.electric.grid-meter",
  "item.electric.power-conduit",
  "item.electric.battery-rack",
  "item.electric.substation-busbar",
  "item.electric.circuit-textbook",
  "item.electric.city-signal-beacon",
  "item.electric.electrification-charter"
] as const;

export const HOLD_ELECTRIC_ITEM_IDS = [
  "item.electric.emergency-power-pack",
  "item.electric.grid-permit",
  "item.electric.lighting-module",
  "item.electric.surge-arrestor"
] as const;

export const CURRENT_ELECTRIC_BUILDING_IDS = [
  "building.electric.conductive-mine",
  "building.electric.wire-mill",
  "building.electric.electroplating-bath",
  "building.electric.wafer-furnace",
  "building.electric.insulation-press",
  "building.electric.coil-winder",
  "building.electric.power-assembler",
  "building.electric.switchgear-shop",
  "building.electric.electrical-lab",
  "building.electric.battery-station",
  "building.electric.electrification-hall",
  "building.electric.extractor-nickel-ore",
  "building.electric.extractor-mica",
  "building.electric.extractor-silver-sand",
  "building.electric.extractor-quartz-crystal"
] as const;

export const HOLD_ELECTRIC_BUILDING_IDS = [
  "building.electric.crystal-quarry",
  "building.electric.power-line",
  "building.electric.priority-switch",
  "building.electric.steam-generator",
  "building.electric.substation"
] as const;

export const CURRENT_STEAM_RAW_ITEM_IDS = [
  "item.steam.tar-sand",
  "item.steam.graphite",
  "item.steam.sulfur-crystal",
  "item.steam.hot-spring-brine",
  "item.steam.iron-rich-clay"
] as const;

export const CURRENT_STEAM_PROCESSED_ITEM_IDS = [
  "item.steam.coke",
  "item.steam.carbon-fuel",
  "item.steam.enzyme-catalyst",
  "item.steam.bio-carbon",
  "item.steam.steam-oil",
  "item.steam.refractory-brick",
  "item.steam.pressure-vessel",
  "item.steam.boiler-tube",
  "item.steam.piston-ring",
  "item.steam.steam-valve",
  "item.steam.thermal-bearing",
  "item.steam.insulation-felt",
  "item.steam.steam-engine-core",
  "item.steam.heat-exchanger",
  "item.steam.turbine-blade",
  "item.steam.pump-governor",
  "item.steam.pressure-gauge",
  "item.steam.catalytic-bed",
  "item.steam.boiler-module",
  "item.steam.rail-coupler",
  "item.steam.batch-drum",
  "item.steam.steam-process-manual"
] as const;

export const HOLD_STEAM_ITEM_IDS = [
  "item.steam.emergency-steam-pack",
  "item.steam.guild-foundry-seal",
  "item.steam.safety-manifold",
  "item.steam.smoke-filter",
  "item.steam.steam-era-codex",
  "item.steam.town-heat-certificate"
] as const;

export const CURRENT_STEAM_BUILDING_IDS = [
  "building.steam.boiler-works",
  "building.steam.catalytic-carbonizer",
  "building.steam.coking-oven",
  "building.steam.enzyme-vat",
  "building.steam.extractor-graphite",
  "building.steam.extractor-hot-spring-brine",
  "building.steam.extractor-iron-rich-clay",
  "building.steam.extractor-sulfur-crystal",
  "building.steam.heavy-extractor",
  "building.steam.heavy-press",
  "building.steam.refractory-kiln",
  "building.steam.steam-power-house",
  "building.steam.thermal-institute",
  "building.steam.turbine-shop"
] as const;

export const HOLD_STEAM_BUILDING_IDS = [
  "building.steam.batch-warehouse",
  "building.steam.brine-pump",
  "building.steam.pressure-lamp",
  "building.steam.safety-station"
] as const;

export const CURRENT_STEAM_RESOURCE_NODE_IDS = [
  "resource-node.steam.tar-sand",
  "resource-node.steam.graphite",
  "resource-node.steam.sulfur-crystal",
  "resource-node.steam.hot-spring-brine",
  "resource-node.steam.iron-rich-clay"
] as const;

export const CURRENT_STEAM_EXTERNAL_RESOURCE_NODE_IDS = [
  "resource-node.coal-layer"
] as const;

export const EXCLUDED_STEAM_EXTERNAL_RESOURCE_NODE_IDS = [
  "resource-node.iron-surface",
  "resource-node.copper-vein",
  "resource-node.gold-surface"
] as const;

export const CURRENT_FRONTIER_RESOURCE_NODE_IDS = [
  "resource-node.frontier.hardwood",
  "resource-node.frontier.limestone",
  "resource-node.frontier.mineral-fiber",
  "resource-node.frontier.quartz-sand",
  "resource-node.frontier.sulfur-clay",
  "resource-node.iron-surface"
] as const;

export const CURRENT_FRONTIER_BUILDING_IDS = [
  "building.extractor.surface-mine",
  "building.frontier.enclosed-lantern",
  "building.frontier.extractor-hardwood",
  "building.frontier.extractor-mineral-fiber",
  "building.frontier.extractor-quartz-sand",
  "building.frontier.extractor-sulfur-clay",
  "building.frontier.fiber-loom",
  "building.frontier.frame-assembler",
  "building.frontier.frontier-civic-hall",
  "building.frontier.frontier-laboratory",
  "building.frontier.frontier-quarry",
  "building.frontier.glassworks",
  "building.frontier.lime-kiln",
  "building.frontier.mechanical-workshop",
  "building.frontier.ore-smelter",
  "building.frontier.precision-bench",
  "building.frontier.roadworks-yard"
] as const;

export const HOLD_FRONTIER_BUILDING_IDS = [
  "building.frontier.settlement-depot"
] as const;

export const CURRENT_SPECIALIZED_EXTRACTOR_BUILDING_IDS = [
  "building.fireseed.extractor-river-clay",
  "building.fireseed.extractor-flint",
  "building.fireseed.extractor-moss-gel",
  "building.fireseed.extractor-salt-crystal"
] as const;

export const CURRENT_SPLITTER_BUILDING_IDS = [
  "building.logistics.three-phase-splitter",
  "building.logistics.four-phase-splitter"
] as const;

export const REMOVED_PRECISION_SPLITTER_IDS = [
  "building.logistics.precision-splitter",
  "building.precision-splitter"
] as const;

export interface CurrentPlayerVisualRegistry {
  readonly worldResourceManifestPath: string;
  readonly buildingManifestPath: string;
  readonly lightingBuildingManifestPath: string;
  readonly specializedExtractorManifestPath: string;
  readonly splitterManifestPath: string;
  readonly frontierResourceManifestPath: string;
  readonly frontierItemManifestPath: string;
  readonly frontierBuildingManifestPath: string;
  readonly steamRawItemManifestPath: string;
  readonly steamProcessedItemManifestPath: string;
  readonly steamBuildingManifestPath: string;
  readonly steamResourceManifestPath: string;
  readonly steamCoalResourceManifestPath: string;
  readonly electricResourceManifestPath: string;
  readonly electricItemManifestPath: string;
  readonly electricBuildingManifestPath: string;
  readonly automationResourceManifestPath: string;
  readonly automationItemManifestPath: string;
  readonly automationBuildingManifestPath: string;
  readonly planetaryResourceManifestPath: string;
  readonly planetaryItemManifestPath: string;
  readonly planetaryBuildingManifestPath: string;
  readonly starseedResourceManifestPath: string;
  readonly starseedItemManifestPath: string;
  readonly starseedBuildingManifestPath: string;
}

export interface CurrentPlayerVisualLoadOptions {
  readonly registryUrl?: string;
  readonly fetchImpl?: typeof fetch;
  readonly density?: CurrentVisualDensity;
}

export async function loadCurrentPlayerVisualRegistry(
  registryUrl = V5_CURRENT_PLAYER_VISUALS_REGISTRY_URL,
  fetchImpl: typeof fetch = fetch
): Promise<CurrentPlayerVisualRegistry> {
  const bytes = await fetchCurrentPlayerVisualAsset(
    registryUrl,
    V5_CURRENT_PLAYER_VISUALS_REGISTRY_SHA256,
    fetchImpl,
    "registry"
  );
  const value = parseCurrentPlayerVisualJson(bytes, "registry");
  const families = value.families;
  const worldResources = isRecord(families)
    ? families.fireseedSixNativeResources
    : null;
  const buildings = isRecord(families)
    ? families.buildingIdentities
    : null;
  const lighting = isRecord(families)
    ? families.fireseedStandaloneLightingBuildings
    : null;
  const specialized = isRecord(families)
    ? families.fireseedSpecializedExtractors
    : null;
  const splitters = isRecord(families)
    ? families.fireseedThreeFourPhaseSplitters
    : null;
  const frontierResources = isRecord(families)
    ? families.frontierSixNativeResources
    : null;
  const frontierItems = isRecord(families)
    ? families.frontierProcessedMaterials
    : null;
  const frontierBuildings = isRecord(families)
    ? families.frontierBuildingIdentities
    : null;
  const steamRawItems = isRecord(families)
    ? families.steamRawItems
    : null;
  const steamProcessedItems = isRecord(families)
    ? families.steamProcessedMaterials
    : null;
  const steamBuildings = isRecord(families)
    ? families.steamBuildingIdentities
    : null;
  const steamResources = isRecord(families)
    ? families.steamNativeResources
    : null;
  const steamCoalResource = isRecord(families)
    ? families.steamCoalResourceNode
    : null;
  const electricResources = isRecord(families)
    ? families.electricNativeResources
    : null;
  const electricItems = isRecord(families)
    ? families.electricMaterialItems
    : null;
  const electricBuildings = isRecord(families)
    ? families.electricBuildingIdentities
    : null;
  const automationResources = isRecord(families)
    ? families.automationNativeResources
    : null;
  const automationItems = isRecord(families)
    ? families.automationMaterialItems
    : null;
  const automationBuildings = isRecord(families)
    ? families.automationBuildingIdentities
    : null;
  const planetaryResources = isRecord(families)
    ? families.planetaryNativeResources
    : null;
  const planetaryItems = isRecord(families)
    ? families.planetaryMaterialItems
    : null;
  const planetaryBuildings = isRecord(families)
    ? families.planetaryBuildingIdentities
    : null;
  const starseedResources = isRecord(families)
    ? families.starseedNativeResources
    : null;
  const starseedItems = isRecord(families)
    ? families.starseedMaterialItems
    : null;
  const starseedBuildings = isRecord(families)
    ? families.starseedBuildingIdentities
    : null;
  if (
    value.schemaVersion !== 1 ||
    value.registryId !== "v5-current-player-visuals-v1" ||
    value.runtimePublication !== true ||
    value.failClosed !== true ||
    value.singleAuthority !== true ||
    !validFamily(worldResources, CURRENT_PLAYER_VISUAL_FAMILY_HASHES.worldResources) ||
    !isRecord(buildings) ||
    buildings.manifestSha256 !== CURRENT_PLAYER_VISUAL_FAMILY_HASHES.buildingIdentities ||
    !validFamily(lighting, CURRENT_PLAYER_VISUAL_FAMILY_HASHES.lightingBuildings) ||
    !validFamily(specialized, CURRENT_PLAYER_VISUAL_FAMILY_HASHES.specializedExtractors) ||
    !validFamily(splitters, CURRENT_PLAYER_VISUAL_FAMILY_HASHES.splitters) ||
    !validFamily(frontierResources, CURRENT_PLAYER_VISUAL_FAMILY_HASHES.frontierResources) ||
    !validFamily(frontierItems, CURRENT_PLAYER_VISUAL_FAMILY_HASHES.frontierItems) ||
    !validFamily(frontierBuildings, CURRENT_PLAYER_VISUAL_FAMILY_HASHES.frontierBuildings) ||
    !validFamily(steamRawItems, CURRENT_PLAYER_VISUAL_FAMILY_HASHES.steamRawItems) ||
    !validFamily(
      steamProcessedItems,
      CURRENT_PLAYER_VISUAL_FAMILY_HASHES.steamProcessedItems
    ) ||
    !validFamily(steamBuildings, CURRENT_PLAYER_VISUAL_FAMILY_HASHES.steamBuildings) ||
    !validFamily(steamResources, CURRENT_PLAYER_VISUAL_FAMILY_HASHES.steamResources) ||
    !validFamily(
      steamCoalResource,
      CURRENT_PLAYER_VISUAL_FAMILY_HASHES.steamCoalResource
    ) ||
    !validFamily(
      electricResources,
      CURRENT_PLAYER_VISUAL_FAMILY_HASHES.electricResources
    ) ||
    !validFamily(electricItems, CURRENT_PLAYER_VISUAL_FAMILY_HASHES.electricItems) ||
    !validFamily(
      electricBuildings,
      CURRENT_PLAYER_VISUAL_FAMILY_HASHES.electricBuildings
    ) ||
    !validFamily(
      automationResources,
      CURRENT_PLAYER_VISUAL_FAMILY_HASHES.automationResources
    ) ||
    !validFamily(
      automationItems,
      CURRENT_PLAYER_VISUAL_FAMILY_HASHES.automationItems
    ) ||
    !validFamily(
      automationBuildings,
      CURRENT_PLAYER_VISUAL_FAMILY_HASHES.automationBuildings
    ) ||
    !validFamily(
      planetaryResources,
      CURRENT_PLAYER_VISUAL_FAMILY_HASHES.planetaryResources
    ) ||
    !validFamily(
      planetaryItems,
      CURRENT_PLAYER_VISUAL_FAMILY_HASHES.planetaryItems
    ) ||
    !validFamily(
      planetaryBuildings,
      CURRENT_PLAYER_VISUAL_FAMILY_HASHES.planetaryBuildings
    ) ||
    !validFamily(
      starseedResources,
      CURRENT_PLAYER_VISUAL_FAMILY_HASHES.starseedResources
    ) ||
    !validFamily(starseedItems, CURRENT_PLAYER_VISUAL_FAMILY_HASHES.starseedItems) ||
    !validFamily(
      starseedBuildings,
      CURRENT_PLAYER_VISUAL_FAMILY_HASHES.starseedBuildings
    ) ||
    worldResources.artStatus !== "ag06-final-production-cutout" ||
    buildings.worldArtStatus !== "ag06-final-production-cutout" ||
    buildings.catalogArtStatus !== "ag06-final-production-cutout" ||
    lighting.artStatus !== "ag06-final-production-cutout" ||
    specialized.artStatus !== "ag06-final-production-cutout" ||
    splitters.artStatus !== "ag06-final-production-cutout" ||
    frontierResources.artStatus !==
      "ag06-final-production-cutout-current-executable" ||
    frontierItems.artStatus !==
      "ag06-final-production-cutout-current-executable" ||
    frontierBuildings.artStatus !==
      "ag06-final-production-cutout-current-executable-with-one-hold-library-frame" ||
    steamRawItems.artStatus !== "ag06-final-production-cutout-current-executable" ||
    steamProcessedItems.artStatus !==
      "ag06-final-production-cutout-current-executable" ||
    steamBuildings.artStatus !==
      "ag06-final-production-cutout-current-executable" ||
    steamResources.artStatus !== "ag06-final-production-cutout-current-executable" ||
    steamCoalResource.artStatus !==
      "ag06-final-production-cutout-existing-sole-authority" ||
    electricResources.artStatus !==
      "ag06-final-production-cutout-current-executable" ||
    electricItems.artStatus !==
      "ag06-final-production-cutout-current-executable" ||
    electricBuildings.artStatus !==
      "ag06-final-production-cutout-current-executable" ||
    planetaryResources.artStatus !==
      "ag06-final-production-cutout-current-executable" ||
    planetaryItems.artStatus !==
      "ag06-final-production-cutout-current-executable" ||
    planetaryBuildings.artStatus !==
      "ag06-final-production-cutout-current-executable" ||
    starseedResources.artStatus !==
      "ag06-final-production-cutout-current-executable" ||
    starseedItems.artStatus !==
      "ag06-final-production-cutout-current-executable" ||
    starseedBuildings.artStatus !==
      "ag06-final-production-cutout-current-executable" ||
    !sameStringOrder(specialized.buildingIds, CURRENT_SPECIALIZED_EXTRACTOR_BUILDING_IDS) ||
    !sameStringOrder(splitters.buildingIds, CURRENT_SPLITTER_BUILDING_IDS) ||
    !sameStringOrder(splitters.removedIds, REMOVED_PRECISION_SPLITTER_IDS) ||
    !sameStringOrder(frontierResources.resourceNodeIds, CURRENT_FRONTIER_RESOURCE_NODE_IDS) ||
    !sameStringOrder(frontierBuildings.currentBuildingIds, CURRENT_FRONTIER_BUILDING_IDS) ||
    !sameStringOrder(frontierBuildings.holdExcludedBuildingIds, HOLD_FRONTIER_BUILDING_IDS) ||
    !sameStringOrder(steamRawItems.itemIds, CURRENT_STEAM_RAW_ITEM_IDS) ||
    !sameStringOrder(
      steamProcessedItems.itemIds,
      CURRENT_STEAM_PROCESSED_ITEM_IDS
    ) ||
    !sameStringOrder(steamProcessedItems.holdExcludedItemIds, HOLD_STEAM_ITEM_IDS) ||
    !sameStringOrder(steamBuildings.currentBuildingIds, CURRENT_STEAM_BUILDING_IDS) ||
    !sameStringOrder(
      steamBuildings.holdExcludedBuildingIds,
      HOLD_STEAM_BUILDING_IDS
    ) ||
    !sameStringOrder(steamResources.resourceNodeIds, CURRENT_STEAM_RESOURCE_NODE_IDS) ||
    !sameStringOrder(
      steamCoalResource.runtimeIncludedResourceNodeIds,
      CURRENT_STEAM_EXTERNAL_RESOURCE_NODE_IDS
    ) ||
    !sameStringOrder(
      steamCoalResource.runtimeExcludedResourceNodeIds,
      EXCLUDED_STEAM_EXTERNAL_RESOURCE_NODE_IDS
    ) ||
    !sameStringOrder(
      electricResources.resourceNodeIds,
      CURRENT_ELECTRIC_RESOURCE_NODE_IDS
    ) ||
    electricResources.externalCopperAuthority !==
      "assets/manifests/v5-fireseed-world-resource-nodes-v1.json" ||
    !sameStringOrder(electricItems.itemIds, CURRENT_ELECTRIC_ITEM_IDS) ||
    !sameStringOrder(electricItems.holdExcludedItemIds, HOLD_ELECTRIC_ITEM_IDS) ||
    electricItems.externalCopperItemAuthority !==
      "assets/manifests/v5-imagegen-asset-library-v1.json" ||
    !sameStringOrder(
      electricBuildings.currentBuildingIds,
      CURRENT_ELECTRIC_BUILDING_IDS
    ) ||
    !sameStringOrder(
      electricBuildings.holdExcludedBuildingIds,
      HOLD_ELECTRIC_BUILDING_IDS
    ) ||
    !sameStringOrder(automationResources.resourceNodeIds, [
      "resource-node.gold-surface",
      ...CURRENT_AUTOMATION_RESOURCE_NODE_IDS
    ]) ||
    automationResources.externalGoldAuthority !==
      "assets/manifests/v5-fireseed-world-resource-nodes-v1.json" ||
    !sameStringOrder(automationItems.itemIds, [
      "item.gold-ore",
      ...CURRENT_AUTOMATION_ITEM_IDS
    ]) ||
    !sameStringOrder(
      automationItems.holdExcludedItemIds,
      HOLD_AUTOMATION_ITEM_IDS
    ) ||
    automationItems.externalGoldAuthority !==
      "assets/manifests/v5-imagegen-asset-library-v1.json" ||
    !sameStringOrder(automationBuildings.currentBuildingIds, [
      "building.extractor.deep-mine",
      ...CURRENT_AUTOMATION_BUILDING_IDS
    ]) ||
    !sameStringOrder(
      automationBuildings.holdExcludedBuildingIds,
      HOLD_AUTOMATION_BUILDING_IDS
    ) ||
    automationBuildings.externalDeepMineAuthority !==
      "assets/manifests/v5-imagegen-asset-library-v1.json" ||
    !sameStringOrder(
      planetaryResources.resourceNodeIds,
      CURRENT_PLANETARY_RESOURCE_NODE_IDS
    ) ||
    !sameStringOrder(planetaryItems.itemIds, CURRENT_PLANETARY_ITEM_IDS) ||
    !sameStringOrder(
      planetaryItems.holdExcludedItemIds,
      HOLD_PLANETARY_ITEM_IDS
    ) ||
    !sameStringOrder(
      planetaryBuildings.buildingIds,
      CURRENT_PLANETARY_BUILDING_IDS
    ) ||
    !sameStringOrder(
      planetaryBuildings.holdExcludedBuildingIds,
      HOLD_PLANETARY_BUILDING_IDS
    ) ||
    !sameStringOrder(
      starseedResources.resourceNodeIds,
      CURRENT_STARSEED_RESOURCE_NODE_IDS
    ) ||
    !sameStringOrder(starseedItems.itemIds, CURRENT_STARSEED_ITEM_IDS) ||
    !sameStringOrder(
      starseedItems.holdExcludedItemIds,
      HOLD_STARSEED_ITEM_IDS
    ) ||
    !sameStringOrder(
      starseedBuildings.buildingIds,
      CURRENT_STARSEED_BUILDING_IDS
    ) ||
    !sameStringOrder(
      starseedBuildings.holdExcludedBuildingIds,
      HOLD_STARSEED_BUILDING_IDS
    )
  ) {
    throw new Error("current player visual registry contract is invalid");
  }
  return {
    worldResourceManifestPath: currentPlayerVisualAssetPath(
      worldResources.manifestPath,
      "world resource manifest"
    ),
    buildingManifestPath: currentPlayerVisualAssetPath(
      buildings.manifestPath,
      "building identity manifest"
    ),
    lightingBuildingManifestPath: currentPlayerVisualAssetPath(
      lighting.manifestPath,
      "standalone lighting building manifest"
    ),
    specializedExtractorManifestPath: currentPlayerVisualAssetPath(
      specialized.manifestPath,
      "specialized extractor manifest"
    ),
    splitterManifestPath: currentPlayerVisualAssetPath(
      splitters.manifestPath,
      "three/four-phase splitter manifest"
    ),
    frontierResourceManifestPath: currentPlayerVisualAssetPath(
      frontierResources.manifestPath,
      "Frontier resource manifest"
    ),
    frontierItemManifestPath: currentPlayerVisualAssetPath(
      frontierItems.manifestPath,
      "Frontier item manifest"
    ),
    frontierBuildingManifestPath: currentPlayerVisualAssetPath(
      frontierBuildings.manifestPath,
      "Frontier building manifest"
    ),
    steamRawItemManifestPath: currentPlayerVisualAssetPath(
      steamRawItems.manifestPath,
      "Steam raw item manifest"
    ),
    steamProcessedItemManifestPath: currentPlayerVisualAssetPath(
      steamProcessedItems.manifestPath,
      "Steam processed item manifest"
    ),
    steamBuildingManifestPath: currentPlayerVisualAssetPath(
      steamBuildings.manifestPath,
      "Steam building manifest"
    ),
    steamResourceManifestPath: currentPlayerVisualAssetPath(
      steamResources.manifestPath,
      "Steam resource manifest"
    ),
    steamCoalResourceManifestPath: currentPlayerVisualAssetPath(
      steamCoalResource.manifestPath,
      "Steam external coal resource manifest"
    ),
    electricResourceManifestPath: currentPlayerVisualAssetPath(
      electricResources.manifestPath,
      "Electric resource manifest"
    ),
    electricItemManifestPath: currentPlayerVisualAssetPath(
      electricItems.manifestPath,
      "Electric item manifest"
    ),
    electricBuildingManifestPath: currentPlayerVisualAssetPath(
      electricBuildings.manifestPath,
      "Electric building manifest"
    ),
    automationResourceManifestPath: currentPlayerVisualAssetPath(
      automationResources.manifestPath,
      "Automation resource manifest"
    ),
    automationItemManifestPath: currentPlayerVisualAssetPath(
      automationItems.manifestPath,
      "Automation item manifest"
    ),
    automationBuildingManifestPath: currentPlayerVisualAssetPath(
      automationBuildings.manifestPath,
      "Automation building manifest"
    ),
    planetaryResourceManifestPath: currentPlayerVisualAssetPath(
      planetaryResources.manifestPath,
      "Planetary resource manifest"
    ),
    planetaryItemManifestPath: currentPlayerVisualAssetPath(
      planetaryItems.manifestPath,
      "Planetary item manifest"
    ),
    planetaryBuildingManifestPath: currentPlayerVisualAssetPath(
      planetaryBuildings.manifestPath,
      "Planetary building manifest"
    ),
    starseedResourceManifestPath: currentPlayerVisualAssetPath(
      starseedResources.manifestPath,
      "Starseed resource manifest"
    ),
    starseedItemManifestPath: currentPlayerVisualAssetPath(
      starseedItems.manifestPath,
      "Starseed item manifest"
    ),
    starseedBuildingManifestPath: currentPlayerVisualAssetPath(
      starseedBuildings.manifestPath,
      "Starseed building manifest"
    )
  };
}

export async function fetchCurrentPlayerVisualAsset(
  url: string,
  expectedHash: string,
  fetchImpl: typeof fetch,
  label: string
): Promise<Uint8Array> {
  const response = await fetchImpl(url, { cache: "no-store" });
  if (!response.ok) throw new Error(`${label} request returned ${response.status}`);
  const bytes = new Uint8Array(await response.arrayBuffer());
  const actual = await currentPlayerVisualSha256(bytes);
  if (actual !== expectedHash) throw new Error(`${label} hash mismatch: ${actual}`);
  return bytes;
}

export function resolveCurrentPlayerVisualAssetUrl(
  file: string,
  registryUrl: string
): string {
  if (file.startsWith("/")) return file;
  if (file.startsWith("assets/")) return `/${file}`;
  const base = typeof window === "undefined"
    ? "http://localhost"
    : window.location.origin;
  return new URL(file, new URL(registryUrl, base)).toString();
}

export function currentPlayerVisualAssetPath(
  value: unknown,
  label: string
): string {
  if (
    typeof value !== "string" ||
    !value.startsWith("assets/") ||
    value.includes("..") ||
    value.includes("/private/tmp") ||
    value.includes("/var/folders")
  ) {
    throw new Error(`${label} path is invalid`);
  }
  return value;
}

export function currentPlayerVisualHash(
  value: unknown,
  label: string
): string {
  if (typeof value !== "string" || !/^[a-f0-9]{64}$/.test(value)) {
    throw new Error(`${label} hash is invalid`);
  }
  return value;
}

export function parseCurrentPlayerVisualJson(
  bytes: Uint8Array,
  label: string
): Record<string, any> {
  try {
    const value: unknown = JSON.parse(new TextDecoder().decode(bytes));
    if (isRecord(value)) return value;
  } catch (error) {
    throw new Error(`${label} is not valid JSON`, { cause: error });
  }
  throw new Error(`${label} must be an object`);
}

export function isCurrentPlayerVisualRecord(
  value: unknown
): value is Record<string, any> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isCurrentPlayerVisualPair(
  value: unknown
): value is readonly [number, number] {
  return Array.isArray(value) && value.length === 2 &&
    value.every((entry) => typeof entry === "number" && Number.isFinite(entry));
}

export function isCurrentPlayerVisualRect(
  value: unknown
): value is { readonly x: number; readonly y: number; readonly w: number; readonly h: number } {
  return isRecord(value) && Number.isInteger(value.x) && value.x >= 0 &&
    Number.isInteger(value.y) && value.y >= 0 &&
    Number.isInteger(value.w) && value.w > 0 &&
    Number.isInteger(value.h) && value.h > 0;
}

export function currentPlayerVisualDensity(): CurrentVisualDensity {
  return typeof window !== "undefined" && window.devicePixelRatio >= 1.5 ? 2 : 1;
}

function validFamily(value: unknown, hash: string): value is Record<string, any> {
  return isRecord(value) && value.manifestSha256 === hash &&
    value.runtimePublication === true && value.ag05Consumable === true;
}

function sameStringOrder(value: unknown, expected: readonly string[]): boolean {
  return Array.isArray(value) && value.length === expected.length &&
    value.every((entry, index) => entry === expected[index]);
}

function isRecord(value: unknown): value is Record<string, any> {
  return isCurrentPlayerVisualRecord(value);
}

async function currentPlayerVisualSha256(bytes: Uint8Array): Promise<string> {
  if (typeof crypto === "undefined" || !crypto.subtle) {
    throw new Error("Web Crypto is unavailable for current player visual validation");
  }
  const copy = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(copy).set(bytes);
  const digest = await crypto.subtle.digest("SHA-256", copy);
  return [...new Uint8Array(digest)]
    .map((value) => value.toString(16).padStart(2, "0"))
    .join("");
}
