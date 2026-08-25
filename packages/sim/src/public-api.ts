export * from "./domain/building-command-results";
export * from "./domain/achievement-model";
export type * from "./domain/headquarters-stockpile-model";
export * from "./domain/building-behavior-contract";
export * from "./domain/building-spatial-contract";
export * from "./domain/building-spatial-layout";
export * from "./domain/extraction-coverage-evaluation";
export * from "./domain/extraction-profile-contract";
export * from "./domain/resource-source-behaviors";
export * from "./domain/simulation-content";
export * from "./domain/simulation-model";
export * from "./persistence/save-codec";
export * from "./persistence/save-schema";
export * from "./systems/simulation";
export * from "./world/world-query";

export type {
  CivilizationLogisticsBridgeDefinitionPort,
  CivilizationReceiverBindingDefinition
} from "./domain/civilization-logistics-bridge-contract";
export type {
  CivilizationBridgeInputPosition,
  CivilizationBridgeOptions,
  CivilizationBridgePhysicalReceiver,
  CivilizationLogisticsBridgeComposition,
  ObjectiveTechnologyMapping,
  ObjectiveTechnologyMappingPort,
  SimulationCivilizationBridgeOptions
} from "./domain/civilization-logistics-bridge-composition";
export {
  createCivilizationLogisticsBridgeComposition
} from "./domain/civilization-logistics-bridge-composition";
export {
  validateObjectiveTechnologyMappingPort
} from "./domain/civilization-research-projection";
export type { BridgeDeliveryDiagnostic } from "./domain/civilization-bridge-delivery";
export type * from "./domain/technology-model";
export {
  BASE_TECHNOLOGY_RATE_MULTIPLIER_PERMILLE,
  effectiveBeltProgressPerTick,
  effectiveExtractionIntervalTicks,
  resolveTechnologyRateModifiers,
  validateTechnologyRateEffects
} from "./domain/technology-rate-effects";
export type {
  CivilizationDefinitionPort,
  CivilizationScenarioInitialization,
  CivilizationEraTransitionDefinition,
  CivilizationAdvancedEraRequirement,
  CivilizationAdvancedEraTransitionDefinition,
  CivilizationAdvancedEraRequirementSnapshot,
  CivilizationAdvancedEraTransitionSnapshot,
  CivilizationBlockedEraQualificationDefinition,
  CivilizationBlockedEraQualificationSnapshot,
  CivilizationHeadquartersDefinition,
  CivilizationProjectDefinition,
  CivilizationSettlementDefinition,
  CivilizationSupplyDefinition
} from "./domain/civilization-definition";
export { civilizationEraChain } from "./domain/civilization-definition";
export {
  advancedEraTransitionSnapshot,
  blockedEraQualificationSnapshot
} from "./systems/civilization-advanced-era";
export type {
  CivilizationCommandFailureReason,
  CivilizationCommandResult,
  ConstructionProjectId,
  CivilizationEvent,
  CivilizationEventEnvelope,
  CivilizationRequirementsSnapshot,
  CivilizationSnapshot,
  CivilizationState,
  CivilizationSupplySnapshot,
  TargetedDeliveryResultOrFailure
} from "./domain/civilization-model";
export {
  CURRENT_MVP_SAVE_SCHEMA_VERSION,
  createSaveGameV8
} from "./persistence/save-v8-schema";
export type { CivilizationSaveProjection, SaveGameV8 } from "./persistence/save-v8-schema";
export { decodeSaveGameV8, decodeSaveGameV8State, encodeSaveGameV8, classifySaveGameV8 } from "./persistence/save-v8-codec";
export {
  InvalidSaveGameV8Error,
  ProtectedV7SaveError,
  UnsupportedNewerSaveGameV8Error,
  validateSaveGameV8
} from "./persistence/save-v8-validation";
export {
  decodeOrMigrateSaveGameV9,
  decodeSaveGameV9,
  encodeSaveGameV9,
  SaveGameV8MigrationRequiredError
} from "./persistence/save-v9-codec";
export { migrateSaveGameV8ToV9 } from "./persistence/save-v9-migration";
export {
  createSaveGameV9,
  TECHNOLOGY_SAVE_SCHEMA_VERSION
} from "./persistence/save-v9-schema";
export type { SaveGameV9 } from "./persistence/save-v9-schema";
export {
  InvalidSaveGameV9Error,
  UnsupportedNewerSaveGameV9Error,
  validateSaveGameV9
} from "./persistence/save-v9-validation";
export {
  decodeOrMigrateSaveGameV10,
  decodeSaveGameV10,
  encodeSaveGameV10
} from "./persistence/save-v10-codec";
export { migrateSaveGameV9ToV10 } from "./persistence/save-v10-migration";
export {
  ACHIEVEMENT_SAVE_SCHEMA_VERSION,
  createSaveGameV10
} from "./persistence/save-v10-schema";
export type { SaveGameV10 } from "./persistence/save-v10-schema";
export {
  InvalidSaveGameV10Error,
  UnsupportedNewerSaveGameV10Error,
  validateSaveGameV10
} from "./persistence/save-v10-validation";
export {
  decodeOrMigrateSaveGameV11,
  decodeSaveGameV11,
  encodeSaveGameV11
} from "./persistence/save-v11-codec";
export { migrateSaveGameV10ToV11 } from "./persistence/save-v11-migration";
export {
  createSaveGameV11,
  STOCKPILE_SAVE_SCHEMA_VERSION
} from "./persistence/save-v11-schema";
export type { SaveGameV11 } from "./persistence/save-v11-schema";
export {
  InvalidSaveGameV11Error,
  UnsupportedNewerSaveGameV11Error,
  validateSaveGameV11
} from "./persistence/save-v11-validation";
export {
  decodeOrMigrateSaveGameV12,
  decodeSaveGameV12,
  encodeSaveGameV12
} from "./persistence/save-v12-codec";
export { migrateSaveGameV11ToV12 } from "./persistence/save-v12-migration";
export {
  createSaveGameV12,
  TIMED_RESEARCH_SAVE_SCHEMA_VERSION
} from "./persistence/save-v12-schema";
export type { SaveGameV12 } from "./persistence/save-v12-schema";
export {
  InvalidSaveGameV12Error,
  UnsupportedNewerSaveGameV12Error,
  validateSaveGameV12
} from "./persistence/save-v12-validation";
export { validateCivilizationDefinition } from "./systems/civilization-definition-validation";
export { validateCivilizationLogisticsBridgeDefinition } from "./systems/civilization-logistics-bridge-validation";
export { validateCivilizationState } from "./systems/civilization-state-validation";
export type { ValidatedCivilizationState } from "./systems/civilization-state-validation";
export {
  compareTechnologyDefinitions,
  isExecutableTechnology,
  validateTechnologyResearchCatalog
} from "./systems/technology-catalog-validation";
export { createTechnologyResearchController } from "./systems/technology-commands";
export type {
  TechnologyResearchControllerPort,
  TechnologyTransactionResult
} from "./systems/technology-commands";
export {
  technologyEffectiveGrants,
  technologyIsGranted,
  technologyResearchSnapshot
} from "./systems/technology-queries";
export {
  createTechnologyResearchState,
  createTechnologyResearchTimingState,
  validateTechnologyResearchState,
  validateTechnologyResearchTimingState
} from "./systems/technology-state";
export { AchievementAuthority } from "./systems/achievement-authority";
export { achievementSnapshot } from "./systems/achievement-queries";
export {
  createAchievementState,
  migrateAchievementStateFromV9,
  validateAchievementState
} from "./systems/achievement-state";
