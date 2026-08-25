export * from "./catalog";
export * from "./catalog/era-content-slice";
export * from "./catalog/compose-era-catalog";
export * from "./catalog/validate-era-slice";
export {
  CURRENT_ERA_DEFINITIONS,
  CURRENT_ERA_IDS,
  CURRENT_ERA_REGISTRY,
  currentEraDefinition,
  isCurrentEraId
} from "./catalog/era-registry";
export type {
  CurrentEraId,
  EraRegistry
} from "./catalog/era-registry";
export * from "./eras/fireseed";
export * from "./eras/frontier";
export * from "./eras/steam";
export * from "./eras/electric";
export * from "./eras/automation";
export * from "./eras/planetary";
export * from "./eras/starseed";
export * from "./achievements/achievement-current-executable-v1";
export * from "./build-catalog/build-catalog-model";
export {
  MATERIAL_BUILD_CATALOG_CATEGORIES,
  MATERIAL_BUILD_CATALOG_GROUPS
} from "./catalog/build-catalog-taxonomy";
export {
  FIRESEED_BUILD_CATALOG_ENTRIES as MATERIAL_BUILD_CATALOG_ENTRIES
} from "./eras/fireseed/build-catalog";
export * from "./build-catalog/steam-electric-build-catalog";
export * from "./content-model";
export {
  FIRESEED_ERA_ITEMS as FIVE_RESOURCE_ITEMS
} from "./eras/fireseed/items";
export * from "./localization/five-resource-extraction";
export * from "./localization/fireseed-six-resources";
export * from "./localization/material-build-catalog";
export * from "./resources/material-distribution";
export {
  FIRESEED_ERA_RESOURCE_NODES as FIVE_RESOURCE_NODES
} from "./eras/fireseed/resources";
export * from "./technologies/technology-path-catalog";
export * from "./technologies/technology-branch-taxonomy-v3";
export * from "./technologies/research-time-current-v1";
export {
  FIRESEED_CURRENT_SPEED_EFFECTS,
  FIRESEED_CURRENT_SPEED_EFFECTS_CATALOG_VERSION,
  FIRESEED_CURRENT_SPEED_EFFECTS_V1_SHA256,
  FIRESEED_CURRENT_TECHNOLOGY_COSTS,
  FIRESEED_CURRENT_TECHNOLOGY_IDS,
  FIRESEED_TECHNOLOGY_COST_CATALOG_VERSION,
  FIRESEED_TECHNOLOGY_COST_PROGRESSION_V1_SHA256,
  fireseedCurrentTechnologyCosts,
  type FireseedCurrentSpeedEffectDefinition
} from "./eras/fireseed/technology-current-executable";
export {
  FIRESEED_FRONTIER_CURRENT_EXECUTABLE_V1_SHA256,
  FRONTIER_INITIAL_SELECTED_TECHNOLOGY_ID,
  FRONTIER_TECHNOLOGY_DEFINITIONS
} from "./eras/frontier/technology-current-executable";
export {
  STEAM_CURRENT_EXECUTABLE_REPAIR_SHA256,
  STEAM_CURRENT_EXECUTABLE_SHA256,
  STEAM_INITIAL_SELECTED_TECHNOLOGY_ID,
  STEAM_TECHNOLOGY_DEFINITIONS
} from "./eras/steam/technology-current-executable";
export {
  ELECTRIC_CURRENT_EXECUTABLE_SHA256,
  ELECTRIC_INITIAL_SELECTED_TECHNOLOGY_ID,
  ELECTRIC_TECHNOLOGY_DEFINITIONS
} from "./eras/electric/technology-current-executable";
export {
  AUTOMATION_CURRENT_EXECUTABLE_SHA256,
  AUTOMATION_INITIAL_SELECTED_TECHNOLOGY_ID,
  AUTOMATION_TECHNOLOGY_DEFINITIONS
} from "./eras/automation/technology-current-executable";
export {
  PLANETARY_CURRENT_EXECUTABLE_SHA256,
  PLANETARY_HELD_TECHNOLOGY_IDS,
  PLANETARY_INITIAL_SELECTED_TECHNOLOGY_ID,
  PLANETARY_TECHNOLOGY_DEFINITIONS
} from "./eras/planetary/technology-current-executable";
export {
  STARSEED_CURRENT_EXECUTABLE_SHA256,
  STARSEED_HELD_TECHNOLOGY_IDS,
  STARSEED_INITIAL_SELECTED_TECHNOLOGY_ID,
  STARSEED_TECHNOLOGY_DEFINITIONS
} from "./eras/starseed/technology-current-executable";
export type * from "./technologies/technology-path-model";
export * from "./presentation/solar-calendar-v1";
export * from "./presentation/lighting-presentation-v1";
export {
  CURRENT_ERA_PRESENTATION_REGISTRY_V1
} from "./presentation/era-presentation-registry";
export type {
  AvailableEraHeadquartersPresentationContract,
  EraBuildingFamilyPublicationEvidence,
  EraHeadquartersPresentationContract,
  EraPresentationRegistryV1,
  HeadquartersPresentationUnavailableReason,
  HeadquartersVisualFrameContract,
  HeadquartersVisualRole,
  PresentationFileEvidence,
  PublishedHeadquartersPresentation,
  UnavailableEraHeadquartersPresentationContract
} from "./presentation/era-presentation-contract";
export * from "./validation/catalog-validation";
export * from "./validation/achievement-catalog-validation";
export * from "./validation/solar-lighting-validation";
export * from "./validation/technology-path-catalog-validation";
export * from "./validation/technology-content-grants-validation";
export {
  CURRENT_PLAYER_CIVILIZATION_DEFINITION as MVP_CIVILIZATION_DEFINITION,
  CURRENT_PLAYER_DECLARED_STABLE_IDS as MVP_DECLARED_STABLE_IDS,
  CURRENT_PLAYER_FRONTIER_ERA_METADATA as MVP_FRONTIER_ERA_METADATA,
  CURRENT_PLAYER_FRONTIER_FACTS as MVP_FRONTIER_FACTS,
  CURRENT_PLAYER_TRANSITION_TECHNOLOGY as MVP_TECHNOLOGY
} from "./runtime/current-player-content";
export {
  CURRENT_PLAYER_SCENARIO as MVP_SCENARIO
} from "./scenarios/current-player-scenario";
export {
  CURRENT_ADVANCED_ERA_TRANSITIONS,
  CURRENT_BLOCKED_ERA_QUALIFICATIONS,
  CURRENT_ERA_TRANSITIONS,
  CURRENT_ERA_TRANSITION_GRAPH,
  CURRENT_FIRESEED_TO_FRONTIER_TRANSITION,
  currentEraTransitionFrom
} from "./civilization/current-era-transitions";
export type {
  CurrentEraTransitionGraph
} from "./civilization/current-era-transitions";
export {
  CURRENT_PLAYER_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION as MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION,
  CURRENT_PLAYER_CIVILIZATION_LOGISTICS_BRIDGE_COMPOSITION as MVP_CIVILIZATION_LOGISTICS_BRIDGE_COMPOSITION,
  CURRENT_PLAYER_OBJECTIVE_TECHNOLOGY_MAPPING as MVP_OBJECTIVE_TECHNOLOGY_MAPPING,
  CURRENT_PLAYER_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS as MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
  CURRENT_PLAYER_SIMULATION_TECHNOLOGY_OPTIONS as MVP_SIMULATION_TECHNOLOGY_OPTIONS,
  CURRENT_PLAYER_SIMULATION_CONTENT as MVP_SIMULATION_CONTENT
} from "./bridges/current-simulation-options";
export type {
  CurrentPlayerScenarioFixture as MvpScenarioFixture,
  CurrentPlayerScenarioValidationEvidence as MvpScenarioValidationEvidence
} from "./scenarios/current-player-scenario";
export {
  validateMvpContentAndScenario
} from "./validation/mvp-content-validation";
export {
  validateMvpCivilizationLogisticsBridge
} from "./validation/mvp-civilization-bridge-validation";
export {
  validateMvpCivilizationComposition
} from "./validation/mvp-civilization-composition-validation";
