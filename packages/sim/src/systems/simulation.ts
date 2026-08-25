import {
  TICKS_PER_SECOND,
  type BeltBuilding,
  type BuildingDefinitionId,
  type BuildingSnapshot,
  type BuildingState,
  type Direction,
  type DomainEvent,
  type DomainEventEnvelope,
  type DeliveredByItem,
  type DeliveryRecord,
  type GridPosition,
  type GridBounds,
  type ItemId,
  type OutputEdgeInspection,
  type OutputPortInspection,
  type PlacementPortInspection,
  type ResourceNodeSnapshot,
  type SimulationContent,
  type SimulationSnapshot,
  type SimulationSummarySnapshot,
  type SimulationWorldSnapshot,
  type TutorialAction
} from "../domain/simulation-model";
import type {
  BuildingRemovalResult,
  BuildingRecipeSelectionResult
} from "../domain/building-command-results";
import type {
  CivilizationEventEnvelope,
  CivilizationCommandResult,
  CivilizationRequirementsSnapshot,
  CivilizationSnapshot,
  ConstructionProjectId
} from "../domain/civilization-model";
import {
  civilizationTransitionTechnologyIds,
  type CivilizationDefinitionPort
} from "../domain/civilization-definition";
import type {
  CivilizationAdvancedEraTransitionSnapshot,
  CivilizationBlockedEraQualificationSnapshot
} from "../domain/civilization-definition";
import type { EraId } from "../domain/civilization-types";
import type {
  SimulationCivilizationBridgeOptions,
  CivilizationLogisticsBridgeComposition,
  ObjectiveTechnologyMappingPort,
  PreparedCivilizationBridge
} from "../domain/civilization-logistics-bridge-composition";
import {
  resolveBuildingPortTargets
} from "../domain/building-spatial-layout";
import {
  deriveHubSpatialAuthority,
  isHubReceiverPosition,
  type HubSpatialAuthority
} from "../domain/hub-spatial-authority";
import type {
  BuildingRotationCheckResult,
  PlacementResult
} from "../domain/building-command-results";
import {
  cloneItemCounts,
  compileSimulationContent,
  createItemCounts,
  findSimBuildingDefinition,
  requireSimBuildingDefinition,
  type CompiledSimulationContent
} from "../domain/simulation-content";
import { DomainEventBuffer } from "../domain/domain-event-buffer";
import type { BuildingRuntimeState } from "../domain/runtime-state";
import type { SaveGame } from "../persistence/save-schema";
import {
  comparePositions,
  positionKey
} from "../world/world-query";
import {
  isWorldPositionRevealed
} from "../world/world-exploration";
import {
  updateBuildingDiagnostics
} from "./diagnostic-system";
import {
  createInitialProgression,
  recordTutorialAction
} from "./progression-system";
import { restoreSimulationState } from "./simulation-persistence";
import { cloneCivilizationState, type MutableCivilizationState } from "./civilization-state";
import { projectSnapshot } from "./civilization-queries";
import { isSupplyQualified } from "./civilization-supply";
import {
  cloneBridgeDeliveryDiagnostic,
  type BridgeDeliveryDiagnostic
} from "../domain/civilization-bridge-delivery";
import {
  prepareCivilizationBridge
} from "../domain/civilization-logistics-bridge-composition";
import {
  projectCompletedResearchToCivilization
} from "../domain/civilization-research-projection";
import { refreshEraQualification } from "./civilization-era";
import {
  expandAggregateHubPhysicalEndpoints,
  orderedBridgePhysicalEndpoints
} from "./bridge-physical-endpoints";
import {
  runSimulationTickTransaction
} from "./simulation-tick-transaction";
import { commitCivilizationCommand } from "./civilization-bridge-transaction";
import { prepareConstructionCommand, prepareEraTransitionCommand } from "./civilization-bridge-draft";
import { contributeToProject } from "./civilization-construction";
import { inspectBuildingOutputEdge } from "./transport-system";
import {
  inspectBuildingOutputPort
} from "./output-edge-inspection";
import {
  isDirection,
  isValidGridPosition,
  validateTickBatch,
  validateTutorialAction
} from "./simulation-input-validation";
import { SimulationBuildingCommands } from "./simulation-building-commands";
import { SimulationReadModel } from "./simulation-read-model";
import { SimulationWorldIndex } from "./simulation-world-index";
import {
  inspectBuildingPlacementPorts
} from "./placement-port-inspection";
import {
  createSimulationSaveGameV8,
  decodeSimulationSaveGameV8
} from "../persistence/save-v8-simulation-projection";
import type { SaveGameV8 } from "../persistence/save-v8-schema";
import {
  decodeOrMigrateSaveGameV9,
  encodeSaveGameV9
} from "../persistence/save-v9-codec";
import {
  createSaveGameV9,
  type SaveGameV9
} from "../persistence/save-v9-schema";
import type {
  SimulationTechnologyOptions,
  TechnologyCommand,
  TechnologyItemId,
  TechnologyResearchCatalog,
  TechnologyEventEnvelope,
  TechnologyResearchSnapshot,
  TechnologyResearchState,
  TechnologyResearchTimingState,
  TechnologyRateEffectDefinition,
  TechnologyRateModifiers
} from "../domain/technology-model";
import {
  resolveTechnologyRateModifiers,
  validateTechnologyRateEffects
} from "../domain/technology-rate-effects";
import {
  TechnologyResearchController,
  type TechnologyTransactionResult
} from "./technology-commands";
import {
  createTechnologyResearchState
} from "./technology-state";
import {
  technologyEffectiveGrants,
  technologyIsGranted
} from "./technology-queries";
import type {
  AchievementCatalog,
  AchievementEventEnvelope,
  AchievementRuntimeFacts,
  AchievementSnapshot,
  AchievementSourceEvent,
  SimulationAchievementOptions
} from "../domain/achievement-model";
import { AchievementAuthority } from "./achievement-authority";
import { achievementSnapshot } from "./achievement-queries";
import { createAchievementState } from "./achievement-state";
import { decodeOrMigrateSaveGameV10, encodeSaveGameV10 } from "../persistence/save-v10-codec";
import { createSaveGameV10, type SaveGameV10 } from "../persistence/save-v10-schema";
import { decodeOrMigrateSaveGameV11, encodeSaveGameV11 } from "../persistence/save-v11-codec";
import { createSaveGameV11, type SaveGameV11 } from "../persistence/save-v11-schema";
import { decodeOrMigrateSaveGameV12, encodeSaveGameV12 } from "../persistence/save-v12-codec";
import { createSaveGameV12, type SaveGameV12 } from "../persistence/save-v12-schema";
import {
  advancedEraTransitionSnapshot as projectAdvancedEraTransitionSnapshot,
  blockedEraQualificationSnapshot as projectBlockedEraQualificationSnapshot,
  authorizeAdvancedEraTransition
} from "./civilization-advanced-era";
import type {
  BuildingAffordabilitySnapshot,
  DispatchOrderCommand,
  DispatchOrderCommandResult,
  HeadquartersDispatchOrderSnapshot,
  HeadquartersReservationCommand,
  HeadquartersReservationSnapshot,
  HeadquartersStockpileEventEnvelope,
  HeadquartersStockpileSnapshot,
  ReservationCancelResult
} from "../domain/headquarters-stockpile-model";
import {
  HeadquartersStockpileAuthority,
  createHeadquartersStockpileState
} from "./headquarters-stockpile-state";
import {
  acceptTransportInput,
  isReceiverOpen,
  isTransportReceiver,
  transferRejectionReason
} from "./transport-transfer-rules";
import { DeliveryStatisticsRing } from "./delivery-statistics";

const DEFAULT_SEED = 0x4f1a2b3c;
export class Simulation {
  readonly seed: number;

  private tickValue = 0;
  private deliveredValue = 0;
  private deliveredByItemValue: Record<string, number>;
  private nextItemId = 1;
  private readonly buildings = new Map<string, BuildingState>();
  private buildingRuntime = new Map<string, BuildingRuntimeState>();
  private deliveryStatistics = DeliveryStatisticsRing.empty();
  private fractionalTicks = 0;
  private progression;
  private readonly events = new DomainEventBuffer();
  private readonly compiledContent: CompiledSimulationContent;
  private readonly hubSpatial: HubSpatialAuthority;
  private readonly worldIndex: SimulationWorldIndex;
  private readonly readModel: SimulationReadModel;
  private readonly buildingCommands: SimulationBuildingCommands;
  private civilizationDefinitionValue: CivilizationDefinitionPort | null;
  private bridgeCompositionValue: CivilizationLogisticsBridgeComposition | null;
  private objectiveTechnologyMappingValue: ObjectiveTechnologyMappingPort;
  private civilizationStateValue: MutableCivilizationState | null;
  private civilizationEvents: CivilizationEventEnvelope[] = [];
  private lastBridgeDiagnostics: readonly BridgeDeliveryDiagnostic[] = [];
  private readonly technologyCatalogValue: TechnologyResearchCatalog | null;
  private readonly technologyRateEffectsValue: readonly TechnologyRateEffectDefinition[];
  private readonly initialTechnologySelectionByEra: Readonly<
    Partial<Record<`era.${string}`, `technology.${string}`>>
  >;
  private technologyControllerValue: TechnologyResearchController | null;
  private technologyEvents: TechnologyEventEnvelope[] = [];
  private readonly achievementCatalogValue: AchievementCatalog | null;
  private readonly achievementBuildingRuntimeKindById:
    AchievementRuntimeFacts["buildingRuntimeKindById"];
  private achievementAuthorityValue: AchievementAuthority | null;
  private achievementEvents: AchievementEventEnvelope[] = [];
  private protectedImportedSaveRawValue: string | null = null;
  private stockpileAuthorityValue: HeadquartersStockpileAuthority;
  private stockpileEvents: HeadquartersStockpileEventEnvelope[] = [];

  private get deliveryRecords(): DeliveryRecord[] {
    return this.deliveryStatistics.records();
  }

  private set deliveryRecords(records: readonly DeliveryRecord[]) {
    this.deliveryStatistics = DeliveryStatisticsRing.fromRecords(
      records,
      this.tickValue
    );
  }

  constructor(
    seed: number | undefined,
    private readonly content: SimulationContent,
    bridgeOptions?: SimulationCivilizationBridgeOptions,
    technologyOptions?: SimulationTechnologyOptions,
    achievementOptions?: SimulationAchievementOptions
  ) {
    this.compiledContent = compileSimulationContent(content);
    this.seed = (seed ?? DEFAULT_SEED) >>> 0;
    const prepared = prepareCivilizationBridge(this.seed, content, bridgeOptions);
    const hubSpatial = deriveHubSpatialAuthority(this.compiledContent);
    this.hubSpatial = hubSpatial;
    if (prepared) {
      this.civilizationDefinitionValue = prepared.definition;
      this.bridgeCompositionValue = prepared.composition;
      this.objectiveTechnologyMappingValue = prepared.objectiveTechnologyMapping;
      this.civilizationStateValue = prepared.state;
    } else {
      this.civilizationDefinitionValue = null;
      this.bridgeCompositionValue = null;
      this.objectiveTechnologyMappingValue = { mappings: [] };
      this.civilizationStateValue = null;
    }
    this.deliveredByItemValue = createItemCounts(content);
    this.stockpileAuthorityValue = new HeadquartersStockpileAuthority(
      content.itemIds
    );
    this.progression = createInitialProgression(content);
    this.technologyCatalogValue = technologyOptions?.catalog ?? null;
    this.technologyRateEffectsValue = Object.freeze(
      (technologyOptions?.rateEffects ?? []).map((effect) =>
        Object.freeze({ ...effect })
      )
    );
    if (this.technologyCatalogValue) {
      validateTechnologyRateEffects(
        this.technologyCatalogValue,
        this.technologyRateEffectsValue
      );
    } else if (this.technologyRateEffectsValue.length > 0) {
      throw new Error("Technology rate effects require a technology catalog");
    }
    this.initialTechnologySelectionByEra = Object.freeze({
      ...(technologyOptions?.initialSelectedTechnologyIdByEra ?? {})
    });
    this.technologyControllerValue = this.technologyCatalogValue
      ? new TechnologyResearchController(
          this.technologyCatalogValue,
          createTechnologyResearchState(this.technologyCatalogValue)
        )
      : null;
    this.achievementCatalogValue = achievementOptions?.catalog ?? null;
    this.achievementBuildingRuntimeKindById = Object.freeze(
      Object.fromEntries(
        this.content.buildings.map(({ id, runtimeKind }) => [id, runtimeKind])
      )
    );
    this.achievementAuthorityValue = this.achievementCatalogValue
      ? new AchievementAuthority(this.achievementCatalogValue, createAchievementState())
      : null;
    this.worldIndex = new SimulationWorldIndex(
      this.buildings,
      () => this.buildingRuntime,
      content
    );
    this.readModel = new SimulationReadModel(
      () => ({
        seed: this.seed,
        tick: this.tickValue,
        fractionalTicks: this.fractionalTicks,
        delivered: this.deliveredValue,
        deliveredByItem: this.deliveredByItemValue,
        nextItemId: this.nextItemId,
        buildingsByPosition: this.buildings,
        buildingRuntime: this.buildingRuntime,
        deliveryRecords: this.deliveryRecords,
        progression: this.progression,
        content: this.content
      }),
      this.worldIndex,
      prepared?.definition.worldBounds ?? null,
      (technologyId) => this.hasCompletedTechnology(technologyId),
      () => this.effectiveTechnologyGrantIds(),
      (eraId) => this.isEraReached(eraId),
      () => this.technologyRateModifiers()
    );
    this.buildingCommands = new SimulationBuildingCommands({
      seed: this.seed,
      content: this.content,
      compiledContent: this.compiledContent,
      buildings: this.buildings,
      buildingRuntime: () => this.buildingRuntime,
      worldIndex: this.worldIndex,
      scenarioBounds: prepared?.definition.worldBounds ?? null,
      hubSpatial,
      currentTick: () => this.tickValue,
      isContentUnlocked: (contentId) =>
        this.isContentUnlocked(contentId),
      isResourceNodeExtractionUnlocked: (resourceNodeId) =>
        this.isResourceNodeExtractionUnlocked(resourceNodeId),
      firstUnexploredPosition: (footprint) => {
        if (!prepared?.definition.worldBounds) return null;
        const exploration = this.readModel.explorationSnapshot();
        if (exploration.revealAreas.length === 0) return null;
        return footprint.find(
          (position) => !isWorldPositionRevealed(position, exploration)
        ) ?? null;
      },
      payForBuilding: (buildingId, position, buildCost) =>
        this.stockpileAuthorityValue.payForBuilding(
          buildingId,
          position,
          buildCost,
          this.tickValue
        ),
      buildingAffordability: (buildingId, buildCost) =>
        this.stockpileAuthorityValue.affordability(
          buildingId,
          buildCost
        ),
      releaseBootstrapTokenForRemovedBuilding: (buildingId, position) => {
        this.stockpileAuthorityValue.releaseBootstrapTokenForRemovedBuilding(
          buildingId,
          position
        );
      },
      publishStockpileEvents: (events) => {
        this.stockpileEvents.push(...events);
      },
      emit: (event) => this.emitEvent(event),
      refreshDiagnostics: (positions) =>
        this.refreshDiagnostics(positions),
      invalidateSnapshot: () => this.invalidateSnapshot()
    });
    this.synchronizeObjectiveTechnologyProjection();
    this.ensureSelectedTechnologyReservation();
  }

  static fromSave(
    save: SaveGame,
    content: SimulationContent,
    bridgeOptions?: SimulationCivilizationBridgeOptions
  ): Simulation {
    if (bridgeOptions) {
      throw new Error("V7 save cannot restore civilization bridge state; use fromSaveGameV8");
    }
    return Simulation.restoreBase(save, content);
  }

  static fromSaveGameV8(
    serialized: string,
    content: SimulationContent,
    bridgeOptions: SimulationCivilizationBridgeOptions,
    technologyOptions?: SimulationTechnologyOptions
  ): Simulation {
    const prepared = prepareCivilizationBridge(0, content, bridgeOptions);
    if (!prepared) throw new Error("V8 civilization restore requires bridge composition");
    const projection = decodeSimulationSaveGameV8(
      serialized,
      prepared.definition,
      content,
      prepared.objectiveTechnologyMapping
    );
    const simulation = Simulation.restoreBase(
      projection.base,
      content,
      undefined,
      prepared,
      technologyOptions
    );
    simulation.civilizationStateValue = cloneCivilizationState(
      projection.civilizationState
    ) as MutableCivilizationState;
    simulation.synchronizeObjectiveTechnologyProjection();
    simulation.ensureSelectedTechnologyReservation();
    simulation.technologyEvents = [];
    simulation.stockpileEvents = [];
    return simulation;
  }

  static fromSaveGameV9(
    serialized: string,
    content: SimulationContent,
    bridgeOptions: SimulationCivilizationBridgeOptions,
    technologyOptions: SimulationTechnologyOptions
  ): Simulation {
    const prepared = prepareCivilizationBridge(0, content, bridgeOptions);
    if (!prepared) throw new Error("V9 technology restore requires bridge composition");
    const decoded = decodeOrMigrateSaveGameV9(
      serialized,
      prepared.definition,
      content,
      technologyOptions.catalog
    );
    const {
      technologyResearch,
      technologyCatalogVersion: _technologyCatalogVersion,
      ...v8Fields
    } = decoded.save;
    const projection = decodeSimulationSaveGameV8(
      JSON.stringify({ ...v8Fields, schemaVersion: 8 }),
      prepared.definition,
      content,
      prepared.objectiveTechnologyMapping
    );
    const simulation = Simulation.restoreBase(
      projection.base,
      content,
      undefined,
      prepared,
      technologyOptions
    );
    simulation.civilizationStateValue = cloneCivilizationState(
      projection.civilizationState
    ) as MutableCivilizationState;
    const savedObjectiveFacts = simulation.technologyObjectiveFacts(
      technologyResearch
    );
    simulation.technologyControllerValue = new TechnologyResearchController(
      technologyOptions.catalog,
      technologyResearch
    );
    simulation.protectedImportedSaveRawValue = decoded.protectedRawBytes;
    simulation.synchronizeObjectiveTechnologyProjection();
    if (
      decoded.migratedFromSchemaVersion === null &&
      savedObjectiveFacts !== simulation.technologyObjectiveFacts(
        simulation.technologyControllerValue.state()
      )
    ) {
      throw new Error(
        "V9 technology contributions and objective delivery facts are inconsistent"
      );
    }
    simulation.ensureSelectedTechnologyReservation();
    simulation.technologyEvents = [];
    simulation.stockpileEvents = [];
    return simulation;
  }

  static fromSaveGameV10(
    serialized: string,
    content: SimulationContent,
    bridgeOptions: SimulationCivilizationBridgeOptions,
    technologyOptions: SimulationTechnologyOptions,
    achievementOptions: SimulationAchievementOptions
  ): Simulation {
    const prepared = prepareCivilizationBridge(0, content, bridgeOptions);
    if (!prepared) throw new Error("V10 achievement restore requires bridge composition");
    const decoded = decodeOrMigrateSaveGameV10(
      serialized,
      prepared.definition,
      content,
      technologyOptions.catalog,
      achievementOptions.catalog
    );
    const {
      achievementState,
      achievementCatalogVersion: _achievementCatalogVersion,
      technologyResearch,
      technologyCatalogVersion: _technologyCatalogVersion,
      ...v8Fields
    } = decoded.save;
    const projection = decodeSimulationSaveGameV8(
      JSON.stringify({ ...v8Fields, schemaVersion: 8 }),
      prepared.definition,
      content,
      prepared.objectiveTechnologyMapping
    );
    const simulation = Simulation.restoreBase(
      projection.base,
      content,
      undefined,
      prepared,
      technologyOptions,
      achievementOptions
    );
    simulation.civilizationStateValue = cloneCivilizationState(projection.civilizationState) as MutableCivilizationState;
    simulation.technologyControllerValue = new TechnologyResearchController(technologyOptions.catalog, technologyResearch);
    simulation.achievementAuthorityValue = new AchievementAuthority(achievementOptions.catalog, achievementState);
    simulation.protectedImportedSaveRawValue = decoded.protectedRawBytes;
    simulation.synchronizeObjectiveTechnologyProjection();
    simulation.ensureSelectedTechnologyReservation();
    simulation.achievementEvents = [];
    simulation.technologyEvents = [];
    simulation.stockpileEvents = [];
    return simulation;
  }

  static fromSaveGameV11(
    serialized: string,
    content: SimulationContent,
    bridgeOptions: SimulationCivilizationBridgeOptions,
    technologyOptions: SimulationTechnologyOptions,
    achievementOptions: SimulationAchievementOptions
  ): Simulation {
    const prepared = prepareCivilizationBridge(0, content, bridgeOptions);
    if (!prepared) {
      throw new Error("V11 stockpile restore requires bridge composition");
    }
    const decoded = decodeOrMigrateSaveGameV11(
      serialized,
      prepared.definition,
      content,
      technologyOptions.catalog,
      achievementOptions.catalog
    );
    const {
      headquartersStockpile,
      achievementState,
      achievementCatalogVersion: _achievementCatalogVersion,
      technologyResearch,
      technologyCatalogVersion: _technologyCatalogVersion,
      ...v8Fields
    } = decoded.save;
    const projection = decodeSimulationSaveGameV8(
      JSON.stringify({ ...v8Fields, schemaVersion: 8 }),
      prepared.definition,
      content,
      prepared.objectiveTechnologyMapping
    );
    const simulation = Simulation.restoreBase(
      projection.base,
      content,
      undefined,
      prepared,
      technologyOptions,
      achievementOptions
    );
    simulation.civilizationStateValue = cloneCivilizationState(
      projection.civilizationState
    ) as MutableCivilizationState;
    simulation.technologyControllerValue = new TechnologyResearchController(
      technologyOptions.catalog,
      technologyResearch
    );
    simulation.achievementAuthorityValue = new AchievementAuthority(
      achievementOptions.catalog,
      achievementState
    );
    simulation.stockpileAuthorityValue = new HeadquartersStockpileAuthority(
      content.itemIds,
      headquartersStockpile
    );
    simulation.protectedImportedSaveRawValue = decoded.protectedRawBytes;
    simulation.synchronizeObjectiveTechnologyProjection();
    simulation.ensureSelectedTechnologyReservation();
    simulation.achievementEvents = [];
    simulation.technologyEvents = [];
    simulation.stockpileEvents = [];
    return simulation;
  }

  static fromSaveGameV12(
    serialized: string,
    content: SimulationContent,
    bridgeOptions: SimulationCivilizationBridgeOptions,
    technologyOptions: SimulationTechnologyOptions,
    achievementOptions: SimulationAchievementOptions
  ): Simulation {
    const prepared = prepareCivilizationBridge(0, content, bridgeOptions);
    if (!prepared) {
      throw new Error("V12 timed research restore requires bridge composition");
    }
    const decoded = decodeOrMigrateSaveGameV12(
      serialized,
      prepared.definition,
      content,
      technologyOptions.catalog,
      achievementOptions.catalog
    );
    const {
      headquartersStockpile,
      achievementState,
      achievementCatalogVersion: _achievementCatalogVersion,
      technologyResearch,
      technologyResearchTiming,
      technologyCatalogVersion: _technologyCatalogVersion,
      ...v8Fields
    } = decoded.save;
    const projection = decodeSimulationSaveGameV8(
      JSON.stringify({ ...v8Fields, schemaVersion: 8 }),
      prepared.definition,
      content,
      null
    );
    const simulation = Simulation.restoreBase(
      projection.base,
      content,
      undefined,
      prepared,
      technologyOptions,
      achievementOptions
    );
    simulation.civilizationStateValue = cloneCivilizationState(
      projection.civilizationState
    ) as MutableCivilizationState;
    simulation.technologyControllerValue = new TechnologyResearchController(
      technologyOptions.catalog,
      technologyResearch,
      technologyResearchTiming
    );
    const transitionTechnologyIds = civilizationTransitionTechnologyIds(
      prepared.definition
    );
    const completedResearchTechnologyIds = transitionTechnologyIds.filter(
      (technologyId) =>
        technologyResearch.completedTechnologyIds.includes(technologyId)
    );
    if (simulation.civilizationStateValue.completedTechnologyIds.some(
      (technologyId) => !completedResearchTechnologyIds.includes(technologyId)
    )) {
      throw new Error(
        "V12 civilization and timed research technology facts are inconsistent"
      );
    }
    simulation.civilizationStateValue.completedTechnologyIds = [
      ...completedResearchTechnologyIds
    ].sort() as typeof simulation.civilizationStateValue.completedTechnologyIds;
    if (
      simulation.civilizationStateValue.activeEraId ===
        prepared.definition.transition.fromEraId
    ) {
      simulation.civilizationStateValue.readyEraId =
        completedResearchTechnologyIds.length === transitionTechnologyIds.length
          ? prepared.definition.transition.toEraId
          : null;
    }
    simulation.civilizationStateValue = commitCivilizationCommand(
      simulation.civilizationStateValue,
      prepared.definition,
      []
    ).state;
    simulation.achievementAuthorityValue = new AchievementAuthority(
      achievementOptions.catalog,
      achievementState
    );
    simulation.stockpileAuthorityValue = new HeadquartersStockpileAuthority(
      content.itemIds,
      headquartersStockpile
    );
    simulation.protectedImportedSaveRawValue = decoded.protectedRawBytes;
    simulation.achievementEvents = [];
    simulation.technologyEvents = [];
    simulation.stockpileEvents = [];
    return simulation;
  }

  private static restoreBase(
    save: SaveGame,
    content: SimulationContent,
    bridgeOptions?: SimulationCivilizationBridgeOptions,
    preparedBridge?: PreparedCivilizationBridge,
    technologyOptions?: SimulationTechnologyOptions,
    achievementOptions?: SimulationAchievementOptions
  ): Simulation {
    const restored = restoreSimulationState(save, content);
    const effectiveBridgeOptions = preparedBridge
      ? {
          composition: preparedBridge.composition,
          objectiveTechnologyMapping:
            preparedBridge.objectiveTechnologyMapping
        }
      : bridgeOptions;
    const simulation = new Simulation(
      restored.seed,
      content,
      effectiveBridgeOptions,
      technologyOptions,
      achievementOptions
    );
    if (preparedBridge) {
      simulation.civilizationDefinitionValue = preparedBridge.definition;
      simulation.bridgeCompositionValue = preparedBridge.composition;
      simulation.objectiveTechnologyMappingValue = preparedBridge.objectiveTechnologyMapping;
      simulation.civilizationStateValue = cloneCivilizationState(
        preparedBridge.state
      ) as MutableCivilizationState;
    }
    simulation.tickValue = restored.tick;
    simulation.fractionalTicks = restored.fractionalTicks;
    simulation.deliveredValue = restored.delivered;
    simulation.deliveredByItemValue = cloneItemCounts(restored.deliveredByItem);
    const migratedStockpile = createHeadquartersStockpileState(
      content.itemIds
    );
    simulation.stockpileAuthorityValue = new HeadquartersStockpileAuthority(
      content.itemIds,
      {
        ...migratedStockpile,
        cumulativeDeliveredByItem: cloneItemCounts(restored.deliveredByItem),
        openingHistoricalDeliveredByItem: cloneItemCounts(
          restored.deliveredByItem
        ),
        bootstrapTokens: migratedStockpile.bootstrapTokens.map((token) => ({
          ...token,
          issued: 0,
          available: 0
        }))
      }
    );
    simulation.nextItemId = restored.nextItemId;
    simulation.deliveryRecords = restored.deliveryRecords;
    simulation.buildingRuntime = restored.buildingRuntime;
    simulation.progression = restored.progression;
    if (simulation.civilizationStateValue) simulation.civilizationStateValue.tick = restored.tick;
    for (const [key, building] of restored.buildings) simulation.buildings.set(key, building);
    simulation.buildingCommands.rebuildOccupancy();
    simulation.refreshDiagnostics();
    simulation.events.clear();
    simulation.synchronizeObjectiveTechnologyProjection();
    return simulation;
  }

  get tick(): number {
    return this.tickValue;
  }

  /**
   * Read-only sub-tick progress for presentation interpolation. It never
   * changes command, transfer, throughput, event, or persistence authority.
   */
  get fractionalTick(): number {
    return this.fractionalTicks;
  }

  get delivered(): number {
    return this.deliveredValue;
  }

  get deliveredByItem(): DeliveredByItem {
    return cloneItemCounts(this.deliveredByItemValue);
  }

  headquartersStockpileSnapshot(): HeadquartersStockpileSnapshot {
    return this.stockpileAuthorityValue.snapshot();
  }

  headquartersReservationSnapshots(): readonly HeadquartersReservationSnapshot[] {
    return this.stockpileAuthorityValue.reservations();
  }

  buildingAffordabilitySnapshot(
    buildingId: BuildingDefinitionId
  ): BuildingAffordabilitySnapshot | null {
    const definition = findSimBuildingDefinition(
      this.compiledContent,
      buildingId
    );
    if (!definition?.placeable) return null;
    return this.stockpileAuthorityValue.affordability(
      buildingId,
      definition.buildCost ?? []
    );
  }

  executeHeadquartersReservationCommand(
    command: HeadquartersReservationCommand
  ): ReservationCancelResult {
    if (command.type !== "reservation.cancel") {
      return { ok: false, reason: "unknown-reservation" };
    }
    const result = this.stockpileAuthorityValue.cancelReservation(
      command.reservationId,
      this.tickValue
    );
    if (result.ok) {
      this.stockpileEvents.push(...result.events);
      this.invalidateSnapshot();
    }
    return result;
  }

  drainHeadquartersStockpileEvents(): readonly HeadquartersStockpileEventEnvelope[] {
    const events = this.stockpileEvents;
    this.stockpileEvents = [];
    return events;
  }

  headquartersDispatchOrderSnapshots(): readonly HeadquartersDispatchOrderSnapshot[] {
    return this.stockpileAuthorityValue.dispatchOrders();
  }

  executeHeadquartersDispatchCommand(
    command: DispatchOrderCommand
  ): DispatchOrderCommandResult {
    if (command.type === "headquarters.dispatch-create") {
      if (
        !this.civilizationStateValue?.supplyTargets.some(
          ({ targetId }) => targetId === command.targetId
        )
      ) {
        return { ok: false, reason: "invalid-target" };
      }
      const result = this.stockpileAuthorityValue.createDispatchOrder(
        command.targetId,
        command.items,
        this.tickValue
      );
      if (result.ok) this.stockpileEvents.push(...result.events);
      return result;
    }
    const result = this.stockpileAuthorityValue.cancelDispatchOrder(
      command.orderId,
      this.tickValue
    );
    if (result.ok) this.stockpileEvents.push(...result.events);
    return result;
  }

  getBuilding(position: GridPosition): BuildingState | null {
    return this.readModel.getBuilding(position);
  }

  getResourceNode(
    position: GridPosition
  ): ResourceNodeSnapshot | null {
    this.synchronizeObjectiveTechnologyProjection();
    return this.readModel.getResourceNode(position);
  }

  isContentUnlocked(contentId: string): boolean {
    const eraUnlockedBuilding = this.content.buildings.find(
      ({ id }) => id === contentId
    );
    return this.progression.unlockedContentIds.has(contentId) ||
      Boolean(
        eraUnlockedBuilding?.unlockEraId &&
          this.isEraReached(eraUnlockedBuilding.unlockEraId)
      ) ||
      Boolean(
        this.technologyControllerValue && this.technologyCatalogValue &&
        technologyIsGranted(
          this.technologyControllerValue.state(),
          this.technologyCatalogValue,
          contentId
        )
      );
  }

  isResourceNodeVisible(resourceNodeId: string): boolean {
    this.synchronizeObjectiveTechnologyProjection();
    const definition = this.content.resourceNodes.find(
      ({ id }) => id === resourceNodeId
    );
    if (!definition) return false;
    if (definition.revealEraId && this.isEraReached(definition.revealEraId)) {
      return true;
    }
    if (
      definition.bootstrapPolicy ===
      "revealed-and-extractable-after-era-transition"
    ) {
      return Boolean(
        definition.unlockEraId && this.isEraReached(definition.unlockEraId)
      );
    }
    return !definition.bootstrapPolicy ||
      definition.bootstrapPolicy !==
        "hidden-until-reveal-locked-until-technology" ||
      Boolean(definition.revealTechnologyId &&
        this.hasCompletedTechnology(definition.revealTechnologyId));
  }

  isResourceNodeExtractionUnlocked(resourceNodeId: string): boolean {
    this.synchronizeObjectiveTechnologyProjection();
    const definition = this.content.resourceNodes.find(
      ({ id }) => id === resourceNodeId
    );
    if (!definition) return false;
    if (
      definition.bootstrapPolicy ===
      "revealed-and-extractable-after-era-transition"
    ) {
      return Boolean(
        definition.unlockEraId && this.isEraReached(definition.unlockEraId)
      );
    }
    return !definition.bootstrapPolicy ||
      definition.bootstrapPolicy ===
        "visible-and-extractable-at-new-game" ||
      Boolean(definition.unlockTechnologyId &&
        this.hasCompletedTechnology(definition.unlockTechnologyId));
  }

  isTechnologyCompleted(technologyId: `technology.${string}`): boolean {
    this.synchronizeObjectiveTechnologyProjection();
    return this.hasCompletedTechnology(technologyId);
  }

  technologyRateModifiers(): TechnologyRateModifiers {
    return resolveTechnologyRateModifiers(
      this.technologyControllerValue?.state().completedTechnologyIds ?? [],
      this.technologyRateEffectsValue
    );
  }

  placeBuilding(
    buildingId: BuildingDefinitionId,
    position: GridPosition,
    direction: Direction
  ): PlacementResult {
    return this.buildingCommands.place(
      buildingId,
      position,
      direction
    );
  }

  placeBuildingsContinuously(
    buildingId: BuildingDefinitionId,
    positions: readonly GridPosition[],
    direction: Direction
  ): readonly PlacementResult[] {
    const results: PlacementResult[] = [];
    for (const position of positions) {
      const result = this.placeBuilding(buildingId, position, direction);
      results.push(result);
      if (!result.ok) break;
    }
    return Object.freeze(results);
  }

  checkBuildingPlacement(
    buildingId: BuildingDefinitionId,
    position: GridPosition,
    direction?: Direction
  ): PlacementResult {
    return this.buildingCommands.checkPlacement(
      buildingId,
      position,
      direction
    );
  }

  removeBuilding(position: GridPosition): boolean {
    return this.buildingCommands.remove(position);
  }

  removeBuildingWithResult(position: GridPosition): BuildingRemovalResult {
    return this.buildingCommands.removeWithResult(position);
  }

  selectBuildingRecipe(
    position: GridPosition,
    recipeId: string
  ): BuildingRecipeSelectionResult {
    return this.buildingCommands.selectRecipe(position, recipeId);
  }

  setDirection(
    position: GridPosition,
    direction: Direction
  ): boolean {
    return this.buildingCommands.setDirection(
      position,
      direction
    );
  }

  checkBuildingRotation(
    position: GridPosition,
    direction: Direction
  ): BuildingRotationCheckResult {
    return this.buildingCommands.checkRotation(
      position,
      direction
    );
  }

  recordTutorialAction(action: TutorialAction): boolean {
    if (
      !validateTutorialAction(
        action,
        this.content,
        this.compiledContent
      )
    ) {
      return false;
    }
    recordTutorialAction(this.progression, action);
    this.invalidateSnapshot();
    return true;
  }

  advance(seconds: number): void {
    if (!Number.isFinite(seconds) || seconds < 0) {
      throw new Error(
        "Simulation advance time must be a finite, non-negative number"
      );
    }

    const accumulatedTicks =
      this.fractionalTicks + seconds * TICKS_PER_SECOND;
    if (!Number.isFinite(accumulatedTicks)) {
      throw new Error(
        "Simulation advance exceeds the finite tick range"
      );
    }
    const wholeTicks = Math.floor(accumulatedTicks);
    const nextFractionalTicks =
      accumulatedTicks - wholeTicks;
    this.tickSteps(wholeTicks);
    this.fractionalTicks = nextFractionalTicks;
  }

  tickSteps(count: number): void {
    validateTickBatch(count, this.tickValue);
    for (let index = 0; index < count; index += 1) {
      this.step();
    }
  }

  drainEvents(): readonly DomainEventEnvelope[] {
    return this.events.drain();
  }

  snapshot(): SimulationSnapshot {
    return this.readModel.snapshot();
  }

  summarySnapshot(): SimulationSummarySnapshot {
    return this.readModel.summarySnapshot();
  }

  buildingSnapshot(position: GridPosition): BuildingSnapshot | null {
    return this.readModel.buildingSnapshot(position);
  }

  inspectOutputEdge(
    position: GridPosition
  ): OutputEdgeInspection | null {
    if (!isValidGridPosition(position)) return null;
    const source = this.worldIndex.buildingAt(position);
    if (!source) return null;
    const outputs = this.outputPorts(source);
    if (outputs.length !== 1) return null;
    const output = outputs[0];
    if (!output) return null;
    const targetPosition = output.position;
    const targetIsHub = isHubReceiverPosition(
      targetPosition,
      this.hubSpatial
    );
    return inspectBuildingOutputEdge(
      source,
      targetIsHub
        ? undefined
        : this.worldIndex.buildingAt(targetPosition) ?? undefined,
      targetIsHub,
      this.compiledContent
    );
  }

  inspectOutputPort(
    position: GridPosition,
    portId: string
  ): OutputPortInspection | null {
    if (!isValidGridPosition(position)) return null;
    const source = this.worldIndex.buildingAt(position);
    if (!source) return null;
    const output = this.outputPorts(source).find(
      (port) => port.portId === portId
    );
    if (!output) return null;
    const targetPosition = output.position;
    const targetIsHub = isHubReceiverPosition(
      targetPosition,
      this.hubSpatial
    );
    return inspectBuildingOutputPort(
      source,
      output.portId,
      targetPosition,
      targetIsHub
        ? undefined
        : this.worldIndex.buildingAt(targetPosition) ?? undefined,
      targetIsHub,
      this.compiledContent
    );
  }

  inspectPlacementPorts(
    buildingId: BuildingDefinitionId,
    position: GridPosition,
    direction: Direction
  ): readonly PlacementPortInspection[] | null {
    if (
      !isValidGridPosition(position) ||
      !isDirection(direction)
    ) {
      return null;
    }
    const definition = findSimBuildingDefinition(
      this.compiledContent,
      buildingId
    );
    if (!definition) return null;
    return inspectBuildingPlacementPorts(
      definition,
      position,
      direction,
      (target) => this.worldIndex.buildingAt(target),
      this.compiledContent
    );
  }

  worldSnapshot(bounds: GridBounds): SimulationWorldSnapshot {
    this.synchronizeObjectiveTechnologyProjection();
    return this.readModel.worldSnapshot(bounds);
  }

  toSave(): SaveGame {
    return this.readModel.toSave();
  }

  serializeSave(): string {
    return this.readModel.serializeSave();
  }

  civilizationSnapshot(): CivilizationSnapshot | null {
    if (!this.civilizationStateValue || !this.civilizationDefinitionValue) return null;
    return projectSnapshot(this.civilizationStateValue, this.civilizationDefinitionValue);
  }

  technologyResearchSnapshot(): TechnologyResearchSnapshot | null {
    const gates = this.technologyGates();
    if (!this.technologyControllerValue || !gates) return null;
    this.synchronizeObjectiveTechnologyProjection();
    const base = this.technologyControllerValue.snapshot(gates);
    const reservations = this.stockpileAuthorityValue.reservations();
    return Object.freeze({
      ...base,
      nodes: Object.freeze(base.nodes.map((node) => {
        const reservation = reservations.find((candidate) =>
          candidate.purpose.kind === "technology" &&
          candidate.purpose.technologyId === node.technologyId &&
          (candidate.status === "funding" ||
            candidate.status === "funded" ||
            candidate.status === "committed")
        );
        const definition = this.technologyCatalogValue?.definitions.find(
          ({ id }) => id === node.technologyId
        );
        if (!definition) return node;
        const reservedCosts = reservation?.reservedItems ?? [];
        const contributions = definition.materialCosts.flatMap((cost) => {
          const legacy = node.legacyConsumedCosts.find(
            ({ itemId }) => itemId === cost.itemId
          )?.amount ?? 0;
          const reserved = reservedCosts.find(
            ({ itemId }) => itemId === cost.itemId
          )?.amount ?? 0;
          const amount = Math.min(cost.amount, legacy + reserved);
          return amount > 0 ? [{ itemId: cost.itemId, amount }] : [];
        });
        const remainingCosts = definition.materialCosts.flatMap((cost) => {
          const contributed = contributions.find(
            ({ itemId }) => itemId === cost.itemId
          )?.amount ?? 0;
          return contributed < cost.amount
            ? [{ itemId: cost.itemId, amount: cost.amount - contributed }]
            : [];
        });
        return Object.freeze({
          ...node,
          contributions,
          remainingCosts,
          reservationId: reservation?.reservationId ?? node.reservationId,
          reservedCosts: Object.freeze(reservedCosts.map((stack) => ({ ...stack }))),
          missingCosts: Object.freeze(remainingCosts.map((stack) => ({ ...stack }))),
          pauseReason:
            node.researchState === "selected" && remainingCosts.length > 0
              ? "awaiting-materials"
              : node.pauseReason
        });
      }))
    });
  }

  executeTechnologyCommand(
    command: TechnologyCommand
  ): TechnologyTransactionResult | null {
    const gates = this.technologyGates();
    if (!this.technologyControllerValue || !gates) return null;
    this.synchronizeObjectiveTechnologyProjection();
    const controllerDraft = new TechnologyResearchController(
      this.technologyCatalogValue!,
      this.technologyControllerValue.state(),
      this.technologyControllerValue.timingState()
    );
    const stockpileDraft = new HeadquartersStockpileAuthority(
      this.content.itemIds,
      this.stockpileAuthorityValue.state()
    );
    const cancelledRun = command.type === "technology.cancel"
      ? controllerDraft.runForTechnology(command.technologyId)
      : null;
    const result = controllerDraft.execute(
      command,
      this.tickValue,
      gates
    );
    if (!result.ok) return result;
    const stockpileEvents: HeadquartersStockpileEventEnvelope[] = [];
    if (command.type === "technology.cancel" && cancelledRun?.reservationId) {
      const cancelled = stockpileDraft.cancelReservation(
        cancelledRun.reservationId as never,
        this.tickValue
      );
      if (!cancelled.ok) {
        return {
          ok: false,
          reason: "reservation-invalid",
          events: [],
          snapshot: this.technologyResearchSnapshot()!,
          state: this.technologyControllerValue.state(),
          timingState: this.technologyControllerValue.timingState()
        };
      }
      stockpileEvents.push(...cancelled.events);
    }
    const binding = this.synchronizeActiveTechnologyReservation(
      controllerDraft,
      stockpileDraft,
      this.tickValue,
      gates
    );
    const technologyEvents = resequenceTechnologyEvents([
      ...result.events,
      ...binding.events
    ]);
    stockpileEvents.push(...binding.stockpileEvents);
    this.technologyControllerValue = controllerDraft;
    this.stockpileAuthorityValue = stockpileDraft;
    this.stockpileEvents.push(...stockpileEvents);
    this.technologyEvents.push(...technologyEvents);
    if (technologyEvents.length > 0) {
      this.evaluateAchievements(
        technologyEvents.map(({ event }) => ({ source: "technology" as const, event }))
      );
      this.invalidateSnapshot();
    }
    return {
      ok: true,
      events: Object.freeze(technologyEvents),
      snapshot: this.technologyResearchSnapshot()!,
      state: this.technologyControllerValue.state(),
      timingState: this.technologyControllerValue.timingState()
    };
  }

  drainTechnologyEvents(): readonly TechnologyEventEnvelope[] {
    const events = this.technologyEvents;
    this.technologyEvents = [];
    return Object.freeze([...events]);
  }

  civilizationRequirements(): CivilizationRequirementsSnapshot | null {
    return this.civilizationSnapshot()?.requirements ?? null;
  }

  civilizationBridgeDiagnostics(): readonly BridgeDeliveryDiagnostic[] {
    return this.lastBridgeDiagnostics.map(cloneBridgeDeliveryDiagnostic);
  }

  drainCivilizationEvents(): readonly CivilizationEventEnvelope[] {
    const events = this.civilizationEvents;
    this.civilizationEvents = [];
    return events;
  }

  achievementSnapshot(): AchievementSnapshot | null {
    if (!this.achievementAuthorityValue || !this.achievementCatalogValue) return null;
    return achievementSnapshot(
      this.achievementAuthorityValue.state(),
      this.achievementCatalogValue,
      this.achievementFacts()
    );
  }

  drainAchievementEvents(): readonly AchievementEventEnvelope[] {
    const events = this.achievementEvents;
    this.achievementEvents = [];
    return events;
  }

  authorizeCivilizationConstruction(
    projectId: ConstructionProjectId
  ): CivilizationCommandResult | null {
    if (!this.civilizationStateValue || !this.civilizationDefinitionValue) return null;
    const snapshot = this.civilizationSnapshot();
    if (!snapshot) return null;
    if (
      projectId ===
        this.civilizationDefinitionValue.headquarters.project.projectId &&
      !this.areAllExecutableFireseedTechnologiesCompleted()
    ) {
      return {
        ok: false,
        reason: "technology-required",
        events: [],
        snapshot
      };
    }
    const result = prepareConstructionCommand(this.civilizationStateValue, this.civilizationDefinitionValue, projectId);
    if (!result.ok) return { ok: false, reason: result.reason, events: [], snapshot };
    const committed = commitCivilizationCommand(result.state, this.civilizationDefinitionValue, result.events);
    this.civilizationStateValue = committed.state;
    this.civilizationEvents.push(...committed.events);
    const project =
      committed.state.headquarters.project?.projectId === projectId
        ? committed.state.headquarters.project
        : committed.state.settlement.project?.projectId === projectId
          ? committed.state.settlement.project
          : null;
    if (
      project &&
      projectId ===
        this.civilizationDefinitionValue.headquarters.project.projectId
    ) {
      const reservation = this.stockpileAuthorityValue.ensureReservation(
        { kind: "civilization-project", projectId },
        project.cost.map(({ itemId, amount }) => ({
          itemId: itemId as ItemId,
          amount
        })),
        this.tickValue,
        project.contributedItems
          .filter(({ amount }) => amount > 0)
          .map(({ itemId, amount }) => ({ itemId: itemId as ItemId, amount }))
      );
      this.stockpileEvents.push(...reservation.events);
      this.completeFundedHeadquartersProjectReservation();
    }
    this.evaluateAchievements(
      committed.events.map(({ event }) => ({ source: "civilization" as const, event }))
    );
    this.invalidateSnapshot();
    return { ok: true, events: committed.events, snapshot: this.civilizationSnapshot()! };
  }

  authorizeFrontierTransition(): CivilizationCommandResult | null {
    if (!this.civilizationStateValue || !this.civilizationDefinitionValue) return null;
    const snapshot = this.civilizationSnapshot()!;
    const result = prepareEraTransitionCommand(this.civilizationStateValue, this.civilizationDefinitionValue);
    if (!result.ok) return { ok: false, reason: result.reason, events: [], snapshot };
    const committed = commitCivilizationCommand(result.state, this.civilizationDefinitionValue, result.events);
    this.civilizationStateValue = committed.state;
    this.civilizationEvents.push(...committed.events);
    const preferredTechnologyId =
      this.initialTechnologySelectionByEra[committed.state.activeEraId];
    const gates = this.technologyGates();
    if (
      preferredTechnologyId &&
      gates &&
      this.technologyControllerValue
    ) {
      this.technologyControllerValue.execute(
        { type: "technology.select", technologyId: preferredTechnologyId },
        this.tickValue,
        gates
      );
    }
    this.evaluateAchievements(
      committed.events.map(({ event }) => ({ source: "civilization" as const, event }))
    );
    this.invalidateSnapshot();
    return { ok: true, events: committed.events, snapshot: this.civilizationSnapshot()! };
  }

  advancedEraTransitionSnapshot(): CivilizationAdvancedEraTransitionSnapshot | null {
    if (!this.civilizationStateValue || !this.civilizationDefinitionValue) {
      return null;
    }
    const transition = this.civilizationDefinitionValue.advancedTransitions?.find(
      ({ fromEraId }) => fromEraId === this.civilizationStateValue?.activeEraId
    );
    if (!transition) return null;
    const stockpileItems = this.headquartersStockpileSnapshot().items;
    return projectAdvancedEraTransitionSnapshot(transition, {
      activeEraId: this.civilizationStateValue.activeEraId,
      completedTechnologyIds:
        this.technologyControllerValue?.state().completedTechnologyIds ?? [],
      buildingCounts: this.worldIndex.buildingCounts(),
      headquartersDeliveredByItem: Object.freeze(
        Object.fromEntries(
          stockpileItems.map(({ itemId, cumulativeDelivered }) => [
            itemId,
            cumulativeDelivered
          ])
        )
      )
    });
  }

  blockedEraQualificationSnapshot(): CivilizationBlockedEraQualificationSnapshot | null {
    if (!this.civilizationStateValue || !this.civilizationDefinitionValue) {
      return null;
    }
    const qualification =
      this.civilizationDefinitionValue.blockedEraQualifications?.find(
        ({ fromEraId }) => fromEraId === this.civilizationStateValue?.activeEraId
      );
    if (!qualification) return null;
    const stockpileItems = this.headquartersStockpileSnapshot().items;
    return projectBlockedEraQualificationSnapshot(qualification, {
      activeEraId: this.civilizationStateValue.activeEraId,
      completedTechnologyIds:
        this.technologyControllerValue?.state().completedTechnologyIds ?? [],
      buildingCounts: this.worldIndex.buildingCounts(),
      headquartersDeliveredByItem: Object.freeze(
        Object.fromEntries(
          stockpileItems.map(({ itemId, cumulativeDelivered }) => [
            itemId,
            cumulativeDelivered
          ])
        )
      )
    });
  }

  authorizeEraTransition(
    fromEraId: EraId,
    toEraId: EraId
  ): CivilizationCommandResult | null {
    if (!this.civilizationStateValue || !this.civilizationDefinitionValue) {
      return null;
    }
    if (
      fromEraId === this.civilizationDefinitionValue.transition.fromEraId &&
      toEraId === this.civilizationDefinitionValue.transition.toEraId
    ) {
      return this.authorizeFrontierTransition();
    }
    const snapshot = this.civilizationSnapshot()!;
    const transition = this.civilizationDefinitionValue.advancedTransitions?.find(
      (candidate) =>
        candidate.fromEraId === fromEraId && candidate.toEraId === toEraId
    );
    if (!transition) {
      return { ok: false, reason: "wrong-era", events: [], snapshot };
    }
    const qualification = this.advancedEraTransitionSnapshot();
    if (!qualification) {
      return {
        ok: false,
        reason: "era-requirements-not-met",
        events: [],
        snapshot
      };
    }
    const draft = cloneCivilizationState(
      this.civilizationStateValue
    ) as MutableCivilizationState;
    const transitionEvents: import("../domain/civilization-model").CivilizationEvent[] = [];
    const mutation = authorizeAdvancedEraTransition(
      draft,
      transition,
      qualification,
      fromEraId,
      toEraId,
      transitionEvents
    );
    if (!mutation.ok) {
      return { ok: false, reason: mutation.reason, events: [], snapshot };
    }
    const committed = commitCivilizationCommand(
      draft,
      this.civilizationDefinitionValue,
      transitionEvents
    );
    this.civilizationStateValue = committed.state;
    this.civilizationEvents.push(...committed.events);
    const gates = this.technologyGates();
    if (gates && this.technologyControllerValue) {
      this.technologyControllerValue.execute(
        {
          type: "technology.select",
          technologyId: transition.commitGrants.initialSelectedTechnologyId
        },
        this.tickValue,
        gates
      );
      this.ensureSelectedTechnologyReservation();
    }
    this.evaluateAchievements(
      committed.events.map(({ event }) => ({
        source: "civilization" as const,
        event
      }))
    );
    this.invalidateSnapshot();
    return {
      ok: true,
      events: committed.events,
      snapshot: this.civilizationSnapshot()!
    };
  }

  toSaveGameV8(): SaveGameV8 | null {
    if (!this.civilizationStateValue || !this.civilizationDefinitionValue) return null;
    return createSimulationSaveGameV8(
      this.toSave(),
      this.civilizationStateValue,
      this.civilizationDefinitionValue,
      this.content
    );
  }

  serializeSaveGameV8(): string | null {
    const save = this.toSaveGameV8();
    return save ? JSON.stringify(save) : null;
  }

  toSaveGameV9(): SaveGameV9 | null {
    if (
      !this.technologyControllerValue ||
      !this.technologyCatalogValue ||
      !this.civilizationDefinitionValue
    ) return null;
    this.synchronizeObjectiveTechnologyProjection();
    const saveV8 = this.toSaveGameV8();
    if (!saveV8) return null;
    return createSaveGameV9(
      saveV8,
      this.technologyControllerValue.state(),
      this.technologyCatalogValue,
      this.civilizationDefinitionValue,
      this.content
    );
  }

  serializeSaveGameV9(): string | null {
    const save = this.toSaveGameV9();
    if (
      !save ||
      !this.technologyCatalogValue ||
      !this.civilizationDefinitionValue
    ) return null;
    return encodeSaveGameV9(
      save,
      this.civilizationDefinitionValue,
      this.content,
      this.technologyCatalogValue
    );
  }

  toSaveGameV10(): SaveGameV10 | null {
    if (!this.achievementAuthorityValue || !this.achievementCatalogValue ||
        !this.technologyCatalogValue || !this.civilizationDefinitionValue) return null;
    const saveV9 = this.toSaveGameV9();
    if (!saveV9) return null;
    return createSaveGameV10(
      saveV9,
      this.achievementAuthorityValue.state(),
      this.achievementCatalogValue,
      this.civilizationDefinitionValue,
      this.content,
      this.technologyCatalogValue
    );
  }

  serializeSaveGameV10(): string | null {
    const save = this.toSaveGameV10();
    if (!save || !this.achievementCatalogValue || !this.technologyCatalogValue || !this.civilizationDefinitionValue) return null;
    return encodeSaveGameV10(
      save,
      this.civilizationDefinitionValue,
      this.content,
      this.technologyCatalogValue,
      this.achievementCatalogValue
    );
  }

  toSaveGameV11(): SaveGameV11 | null {
    if (
      !this.achievementCatalogValue ||
      !this.technologyCatalogValue ||
      !this.civilizationDefinitionValue
    ) return null;
    const saveV10 = this.toSaveGameV10();
    if (!saveV10) return null;
    return createSaveGameV11(
      saveV10,
      this.stockpileAuthorityValue.state(),
      this.civilizationDefinitionValue,
      this.content,
      this.technologyCatalogValue,
      this.achievementCatalogValue
    );
  }

  serializeSaveGameV11(): string | null {
    const save = this.toSaveGameV11();
    if (
      !save ||
      !this.achievementCatalogValue ||
      !this.technologyCatalogValue ||
      !this.civilizationDefinitionValue
    ) return null;
    return encodeSaveGameV11(
      save,
      this.civilizationDefinitionValue,
      this.content,
      this.technologyCatalogValue,
      this.achievementCatalogValue
    );
  }

  toSaveGameV12(): SaveGameV12 | null {
    if (
      !this.achievementAuthorityValue ||
      !this.achievementCatalogValue ||
      !this.technologyControllerValue ||
      !this.technologyCatalogValue ||
      !this.civilizationDefinitionValue
    ) return null;
    const saveV8 = this.toSaveGameV8();
    if (!saveV8) return null;
    return createSaveGameV12(
      saveV8,
      this.technologyControllerValue.state(),
      this.technologyControllerValue.timingState(),
      this.achievementAuthorityValue.state(),
      this.stockpileAuthorityValue.state(),
      this.civilizationDefinitionValue,
      this.content,
      this.technologyCatalogValue,
      this.achievementCatalogValue
    );
  }

  serializeSaveGameV12(): string | null {
    const save = this.toSaveGameV12();
    if (
      !save ||
      !this.achievementCatalogValue ||
      !this.technologyCatalogValue ||
      !this.civilizationDefinitionValue
    ) return null;
    return encodeSaveGameV12(
      save,
      this.civilizationDefinitionValue,
      this.content,
      this.technologyCatalogValue,
      this.achievementCatalogValue
    );
  }

  protectedImportedSaveRaw(): string | null {
    return this.protectedImportedSaveRawValue;
  }

  private step(): void {
    const nextTick = this.tickValue + 1;
    const researchingAtStepStart =
      this.technologyControllerValue?.activeRun()?.runState === "researching"
        ? this.technologyControllerValue.activeRun()?.technologyId ?? null
        : null;
    const stockpileDraft = new HeadquartersStockpileAuthority(
      this.content.itemIds,
      this.stockpileAuthorityValue.state()
    );
    const stockpileTickEvents: HeadquartersStockpileEventEnvelope[] = [];
    const receiverEndpoints = this.bridgeCompositionValue
      ? expandAggregateHubPhysicalEndpoints(
          orderedBridgePhysicalEndpoints(this.bridgeCompositionValue),
          this.compiledContent
        )
      : [];
    const result = runSimulationTickTransaction({
      seed: this.seed,
      tick: nextTick,
      content: this.content,
      compiledContent: this.compiledContent,
      buildings: this.buildings,
      orderedBuildings: this.worldIndex.orderedBuildings(),
      orderedBuildingKeys: this.worldIndex.orderedBuildingKeys(),
      buildingRuntime: this.buildingRuntime,
      orderedRuntime: this.worldIndex.orderedRuntime(),
      progression: this.progression,
      delivered: this.deliveredValue,
      deliveredByItem: this.deliveredByItemValue,
      nextItemId: this.nextItemId,
      deliveryRecords: this.deliveryRecords,
      deliveryStatistics: this.deliveryStatistics,
      buildingCounts: this.worldIndex.buildingCounts(),
      transportTopology: this.worldIndex.transportTopology(receiverEndpoints),
      buildingAnchorKeyAt: (position) => this.worldIndex.anchorKeyAt(position),
      bridgeComposition: this.bridgeCompositionValue,
      objectiveTechnologyMapping: this.objectiveTechnologyMappingValue,
      ...(this.technologyControllerValue
        ? {
            completedTechnologyIds:
              this.technologyControllerValue.state().completedTechnologyIds
          }
        : {}),
      technologyRateModifiers: this.technologyRateModifiers(),
      civilizationState: this.civilizationStateValue,
      receiveHeadquartersInbound: ({ itemId }) => {
        const received = stockpileDraft.receive(itemId, 1, nextTick);
        stockpileTickEvents.push(...received.events);
      }
    });
    const technologyDraft =
      this.technologyControllerValue && this.technologyCatalogValue
        ? new TechnologyResearchController(
            this.technologyCatalogValue,
            this.technologyControllerValue.state(),
            this.technologyControllerValue.timingState()
          )
        : null;
    const technologyTickEvents: TechnologyEventEnvelope[] = [];
    if (technologyDraft && result.civilizationState) {
      const gates = {
        activeEraId: result.civilizationState.activeEraId as `era.${string}`
      };
      const binding = this.synchronizeActiveTechnologyReservation(
        technologyDraft,
        stockpileDraft,
        nextTick,
        gates
      );
      stockpileTickEvents.push(...binding.stockpileEvents);
      technologyTickEvents.push(...binding.events);
      const active = technologyDraft.activeRun();
      if (
        researchingAtStepStart !== null &&
        active?.technologyId === researchingAtStepStart &&
        active.runState === "researching"
      ) {
        if (technologyDraft.activeResearchCompletesOnNextTick()) {
          if (!active.reservationId) {
            throw new Error("Research completion lacks a reservation");
          }
          const reservation = stockpileDraft.reservations().find(
            ({ reservationId }) => reservationId === active.reservationId
          );
          if (!reservation || reservation.status !== "funded") {
            throw new Error("Research completion reservation is not funded");
          }
          const consumed = stockpileDraft.consumeReservation(
            active.reservationId as never,
            nextTick
          );
          if (!consumed.ok) {
            throw new Error("Research completion could not consume reservation");
          }
          stockpileTickEvents.push(...consumed.events);
          const completion = technologyDraft.completeActiveResearch(
            reservation.reservedItems as never,
            nextTick,
            gates
          );
          if (!completion.ok) {
            throw new Error(`Research completion failed: ${completion.reason}`);
          }
          technologyTickEvents.push(...completion.events);
          const nextBinding = this.synchronizeActiveTechnologyReservation(
            technologyDraft,
            stockpileDraft,
            nextTick,
            gates
          );
          stockpileTickEvents.push(...nextBinding.stockpileEvents);
          technologyTickEvents.push(...nextBinding.events);
        } else {
          const advanced = technologyDraft.advanceActiveResearch(nextTick, gates);
          if (!advanced.ok) {
            throw new Error(`Research tick failed: ${advanced.reason}`);
          }
        }
      }
    }
    const draft = result.draft;
    for (const write of result.commitPlan.buildings) Object.assign(write.target, write.next);
    for (const write of result.commitPlan.buildingRuntime) Object.assign(write.target, write.next);
    this.progression = draft.progression;
    this.nextItemId = draft.nextItemId;
    this.deliveryStatistics = draft.deliveryStatistics;
    this.deliveredValue = draft.delivered;
    this.deliveredByItemValue = draft.deliveredByItem;
    this.tickValue = nextTick;
    this.civilizationStateValue = result.civilizationState;
    this.lastBridgeDiagnostics = result.diagnostics;
    this.stockpileAuthorityValue = stockpileDraft;
    const orderedTechnologyTickEvents = resequenceTechnologyEvents(
      technologyTickEvents
    );
    if (technologyDraft) this.technologyControllerValue = technologyDraft;
    const researchCivilizationEvents =
      this.synchronizeCompletedResearchToCivilization();
    this.civilizationEvents.push(
      ...result.civilizationEvents,
      ...researchCivilizationEvents
    );
    this.technologyEvents.push(...orderedTechnologyTickEvents);
    this.stockpileEvents.push(...stockpileTickEvents);
    this.completeFundedHeadquartersProjectReservation();
    this.dispatchHeadquartersOutput();
    this.evaluateAchievements([
      ...draft.domainEvents.map((event) => ({ source: "domain" as const, event })),
      ...result.civilizationEvents.map(({ event }) => ({ source: "civilization" as const, event })),
      ...researchCivilizationEvents.map(({ event }) => ({
        source: "civilization" as const,
        event
      })),
      ...orderedTechnologyTickEvents.map(({ event }) => ({ source: "technology" as const, event }))
    ]);
    this.events.beginTick();
    for (const event of draft.domainEvents) this.events.emit(this.tickValue, event);
    this.invalidateSnapshot();
  }

  private technologyGates() {
    const activeEraId = this.civilizationSnapshot()?.activeEraId;
    return activeEraId
      ? { activeEraId: activeEraId as `era.${string}` }
      : null;
  }

  private synchronizeCompletedResearchToCivilization(): readonly CivilizationEventEnvelope[] {
    if (
      !this.civilizationStateValue ||
      !this.civilizationDefinitionValue ||
      !this.technologyControllerValue
    ) {
      return [];
    }
    const draft = cloneCivilizationState(
      this.civilizationStateValue
    ) as MutableCivilizationState;
    const events: import("../domain/civilization-model").CivilizationEvent[] = [];
    projectCompletedResearchToCivilization(
      this.technologyControllerValue.state().completedTechnologyIds,
      draft,
      this.civilizationDefinitionValue,
      events
    );
    if (events.length === 0) return [];
    refreshEraQualification(
      draft,
      this.civilizationDefinitionValue,
      events
    );
    const committed = commitCivilizationCommand(
      draft,
      this.civilizationDefinitionValue,
      events
    );
    this.civilizationStateValue = committed.state;
    return committed.events;
  }

  private hasCompletedTechnology(
    technologyId: `technology.${string}`
  ): boolean {
    return this.technologyControllerValue?.state().completedTechnologyIds
      .includes(technologyId) ?? false;
  }

  private isEraReached(eraId: `era.${string}`): boolean {
    const activeEraId = this.civilizationStateValue?.activeEraId;
    const definition = this.civilizationDefinitionValue;
    if (!activeEraId || !definition) return false;
    const eraOrder = [
      definition.transition.fromEraId,
      definition.transition.toEraId,
      ...(definition.advancedTransitions ?? []).map(({ toEraId }) => toEraId)
    ];
    const activeIndex = eraOrder.indexOf(activeEraId);
    const requestedIndex = eraOrder.indexOf(eraId);
    return requestedIndex >= 0 && activeIndex >= requestedIndex;
  }

  private effectiveTechnologyGrantIds(): readonly string[] {
    if (!this.technologyControllerValue || !this.technologyCatalogValue) {
      return [];
    }
    return Object.values(technologyEffectiveGrants(
      this.technologyControllerValue.state(),
      this.technologyCatalogValue
    )).flat();
  }

  private ensureSelectedTechnologyReservation(): void {
    const gates = this.technologyGates();
    if (!this.technologyControllerValue || !gates) return;
    const binding = this.synchronizeActiveTechnologyReservation(
      this.technologyControllerValue,
      this.stockpileAuthorityValue,
      this.tickValue,
      gates
    );
    this.stockpileEvents.push(...binding.stockpileEvents);
    if (binding.events.length > 0) {
      this.technologyEvents.push(...binding.events);
      this.evaluateAchievements(
        binding.events.map(({ event }) => ({ source: "technology" as const, event }))
      );
    }
  }

  private synchronizeActiveTechnologyReservation(
    controller: TechnologyResearchController,
    stockpile: HeadquartersStockpileAuthority,
    tick: number,
    gates: { readonly activeEraId: `era.${string}` }
  ): {
    readonly stockpileEvents: readonly HeadquartersStockpileEventEnvelope[];
    readonly events: readonly TechnologyEventEnvelope[];
  } {
    const active = controller.activeRun();
    if (!active || !this.technologyCatalogValue) {
      return { stockpileEvents: [], events: [] };
    }
    const definition = this.technologyCatalogValue.definitions.find(
      ({ id }) => id === active.technologyId
    );
    if (!definition) throw new Error("Active technology definition is missing");
    const legacyConsumedItems = controller.state().contributions.find(
      ({ technologyId }) => technologyId === active.technologyId
    )?.items ?? [];
    const reservation = stockpile.ensureReservation(
      { kind: "technology", technologyId: active.technologyId },
      definition.materialCosts,
      tick,
      legacyConsumedItems
    );
    const binding = controller.bindActiveReservation(
      reservation.value.reservationId,
      reservation.value.status === "funded",
      tick,
      gates
    );
    if (!binding.ok) {
      throw new Error(`Active technology reservation failed: ${binding.reason}`);
    }
    return {
      stockpileEvents: reservation.events,
      events: binding.events
    };
  }

  private completeFundedHeadquartersProjectReservation(): void {
    if (!this.civilizationStateValue || !this.civilizationDefinitionValue) {
      return;
    }
    const project = this.civilizationStateValue.headquarters.project;
    if (!project || project.status === "completed") return;
    const reservation = this.stockpileAuthorityValue.reservations().find(
      (candidate) =>
        candidate.purpose.kind === "civilization-project" &&
        candidate.purpose.projectId === project.projectId &&
        candidate.status === "funded"
    );
    if (!reservation) return;
    const consumed = this.stockpileAuthorityValue.consumeReservation(
      reservation.reservationId,
      this.tickValue
    );
    if (!consumed.ok) return;
    const civilizationDraft = cloneCivilizationState(
      this.civilizationStateValue
    ) as MutableCivilizationState;
    const events: import("../domain/civilization-model").CivilizationEvent[] = [];
    for (const stack of reservation.reservedItems) {
      const result = contributeToProject(
        civilizationDraft,
        project.targetId,
        stack.itemId,
        stack.amount
      );
      if (!result.ok) {
        throw new Error(
          `Reserved headquarters project funding failed for ${project.projectId}: ${result.reason}`
        );
      }
      events.push({
        type: "item.delivered",
        targetId: project.targetId,
        itemId: stack.itemId,
        amount: stack.amount
      });
    }
    const committed = commitCivilizationCommand(
      civilizationDraft,
      this.civilizationDefinitionValue,
      events
    );
    this.civilizationStateValue = committed.state;
    this.civilizationEvents.push(...committed.events);
    this.stockpileEvents.push(...consumed.events);
  }

  private dispatchHeadquartersOutput(): void {
    const candidate = this.stockpileAuthorityValue.nextDispatchCandidate();
    if (!candidate) return;
    const sourcePosition = { x: 1, y: 0 } as const;
    const targetPosition = { x: 2, y: 0 } as const;
    const target = this.worldIndex.buildingAt(targetPosition);
    if (!target || !isTransportReceiver(target)) return;
    const rejection = transferRejectionReason(
      sourcePosition,
      candidate.itemId,
      target,
      false,
      isReceiverOpen(target),
      this.compiledContent
    );
    if (rejection) return;
    const dispatched = this.stockpileAuthorityValue.recordDispatchAcceptance(
      candidate.orderId,
      candidate.itemId,
      this.tickValue
    );
    if (!dispatched.ok) {
      throw new Error(
        `Funded dispatch ${candidate.orderId} changed before physical acceptance`
      );
    }
    acceptTransportInput(
      sourcePosition,
      target,
      {
        id: this.nextItemId,
        itemId: candidate.itemId,
        progress: 0
      },
      this.compiledContent
    );
    this.nextItemId += 1;
    this.stockpileEvents.push(...dispatched.events);
    this.refreshDiagnostics([target.position]);
  }

  /**
   * A completed headquarters doubles as the current research receiver. Each
   * physical world item may fund only the selected, executable technology.
   * Objective-backed technologies keep their existing sole delivery authority.
   */
  private createTechnologyDeliveryDraft(tick: number): {
    readonly controller: TechnologyResearchController;
    readonly events: import("../domain/technology-model").TechnologyEventEnvelope[];
    readonly accept: (delivery: {
      readonly itemId: ItemId;
      readonly itemInstanceId: number;
    }) => boolean;
  } | null {
    const gates = this.technologyGates();
    if (!this.technologyCatalogValue || !this.technologyControllerValue || !gates) {
      return null;
    }
    this.synchronizeObjectiveTechnologyProjection();
    const controller = new TechnologyResearchController(
      this.technologyCatalogValue,
      this.technologyControllerValue.state()
    );
    const events: import("../domain/technology-model").TechnologyEventEnvelope[] = [];
    const objectiveTechnologyIds = new Set(
      this.objectiveTechnologyMappingValue.mappings.map(
        ({ technologyId }) => technologyId
      )
    );
    return {
      controller,
      events,
      accept: ({ itemId, itemInstanceId }) => {
        const selectedTechnologyId = controller.state().selectedTechnologyId;
        if (
          !selectedTechnologyId ||
          objectiveTechnologyIds.has(selectedTechnologyId)
        ) {
          return false;
        }
        const selectedNode = controller.snapshot(gates).nodes.find(
          ({ technologyId }) => technologyId === selectedTechnologyId
        );
        if (
          selectedNode?.status !== "active" ||
          !selectedNode.remainingCosts.some(
            (cost) => cost.itemId === itemId && cost.amount > 0
          )
        ) {
          return false;
        }
        const result = controller.acceptTechnologyDelivery(
          {
            deliveryId: `world-item.${itemInstanceId}`,
            technologyId: selectedTechnologyId,
            itemId: itemId as TechnologyItemId,
            amount: 1
          },
          tick,
          gates
        );
        if (result.ok) events.push(...result.events);
        return result.ok;
      }
    };
  }

  private evaluateAchievements(events: readonly AchievementSourceEvent[]): void {
    if (!this.achievementAuthorityValue) return;
    const result = this.achievementAuthorityValue.evaluate({
      facts: this.achievementFacts(events),
      events
    });
    this.achievementEvents.push(...result.events);
  }

  private achievementFacts(events: readonly AchievementSourceEvent[] = []): AchievementRuntimeFacts {
    const civilization = this.civilizationStateValue;
    const civilizationDefinition = this.civilizationDefinitionValue;
    const technology = this.technologyControllerValue?.state() ?? null;
    const buildingCounts = this.worldIndex.buildingCounts();
    const contributionFingerprint = technology?.contributions
      .map((entry) => `${entry.technologyId}:${entry.items.map((item) => `${item.itemId}=${item.amount}`).join(",")}`)
      .sort()
      .join("|") ?? "";
    return {
      tick: this.tickValue,
      delivered: this.deliveredValue,
      deliveredByItem: this.deliveredByItemValue,
      buildingCounts,
      buildingRuntimeKindById: this.achievementBuildingRuntimeKindById,
      distinctBuildingDefinitionIds: Object.keys(buildingCounts)
        .filter((buildingId) =>
          (buildingCounts[buildingId as BuildingDefinitionId] ?? 0) > 0
        )
        .sort(),
      completedTechnologyIds: technology?.completedTechnologyIds ?? [],
      selectedTechnologyId: technology?.selectedTechnologyId ?? null,
      technologyContributionFingerprint: contributionFingerprint,
      unlockedContentIds: [...new Set([
        ...this.progression.unlockedContentIds,
        ...(this.technologyCatalogValue && technology
          ? this.technologyCatalogValue.definitions
              .filter(({ id }) => technology.completedTechnologyIds.includes(id))
              .flatMap(({ grants }) => Object.values(grants).flat())
          : [])
      ])].sort(),
      initiallyUnlockedContentIds: this.content.initiallyUnlockedContentIds,
      headquartersAwakened: Boolean(
        civilization && civilizationDefinition &&
        civilization.headquarters.levelId ===
          civilizationDefinition.headquarters.awakenedLevelId
      ),
      constructionStarted: Boolean(
        civilization?.headquarters.project || civilization?.settlement.project
      ),
      outpostEstablished: civilization?.settlement.established ?? false,
      supplyQualified: Boolean(
        civilization && civilizationDefinition &&
        isSupplyQualified(civilization, civilizationDefinition)
      ),
      eraQualified: civilization?.readyEraId !== null &&
        civilization?.readyEraId !== undefined,
      activeEraId: civilization?.activeEraId ?? null,
      hasOutputInTick: events.some(({ event }) =>
        event.type === "item.extracted" || event.type === "item.delivered" || event.type === "recipe.completed"
      ),
      hasBlockedOutput: [...this.buildingRuntime.values()].some(({ operatingState }) => operatingState === "blocked-output")
    };
  }

  /**
   * objective.research.wood is now a tutorial/funding milestone only.
   * Technology completion and grants are owned exclusively by timed research.
   */
  private synchronizeObjectiveTechnologyProjection(): void {
    return;
  }

  private areAllExecutableFireseedTechnologiesCompleted(): boolean {
    if (!this.technologyCatalogValue || !this.technologyControllerValue) {
      return true;
    }
    const completed = new Set(
      this.technologyControllerValue.state().completedTechnologyIds
    );
    return this.technologyCatalogValue.definitions
      .filter((definition) =>
        definition.eraId === "era.fireseed" &&
        definition.authorityTier === "CURRENT-EXECUTABLE" &&
        definition.runtimePublicationAllowed
      )
      .every((definition) => completed.has(definition.id));
  }

  private technologyObjectiveFacts(state: TechnologyResearchState): string {
    const mappedTechnologyIds = new Set(
      this.objectiveTechnologyMappingValue.mappings.map(
        ({ technologyId }) => technologyId
      )
    );
    return JSON.stringify({
      completedTechnologyIds: state.completedTechnologyIds.filter(
        (technologyId) => mappedTechnologyIds.has(technologyId)
      ),
      contributions: state.contributions.filter(
        ({ technologyId }) => mappedTechnologyIds.has(technologyId)
      )
    });
  }

  private refreshDiagnostics(
    positions?: readonly GridPosition[]
  ): void {
    const buildings = positions
      ? this.diagnosticBuildingsAt(positions)
      : this.worldIndex.orderedBuildings();
    const orderedRuntime = positions
      ? buildings.map((building) => {
          const runtime = this.buildingRuntime.get(
            positionKey(building.position)
          );
          if (!runtime) {
            throw new Error(
              `Missing building runtime at ${positionKey(
                building.position
              )}`
            );
          }
          return runtime;
        })
      : this.worldIndex.orderedRuntime();
    updateBuildingDiagnostics(
      this.seed,
      this.tickValue,
      buildings,
      (position) => this.worldIndex.buildingAt(position),
      orderedRuntime,
      this.content,
      this.compiledContent,
      (event) => this.emitEvent(event)
    );
  }

  private diagnosticBuildingsAt(
    positions: readonly GridPosition[]
  ): readonly BuildingState[] {
    const unique = new Map<string, BuildingState>();
    for (const position of positions) {
      const building = this.worldIndex.buildingAt(position);
      if (building) {
        unique.set(positionKey(building.position), building);
      }
    }
    return [...unique.values()].sort((first, second) =>
      comparePositions(first.position, second.position)
    );
  }

  private emitEvent(event: DomainEvent): void {
    this.events.emit(this.tickValue, event);
    this.evaluateAchievements([{ source: "domain", event }]);
  }

  private invalidateSnapshot(): void {
    this.readModel.invalidate();
  }

  private outputPorts(building: BuildingState) {
    const definition = requireSimBuildingDefinition(
      this.compiledContent,
      building.buildingId,
      "simulation.inspect-output"
    );
    return resolveBuildingPortTargets(
      definition,
      building.position,
      building.direction
    ).filter((port) => port.kind === "output");
  }

}

function resequenceTechnologyEvents(
  events: readonly TechnologyEventEnvelope[]
): readonly TechnologyEventEnvelope[] {
  return Object.freeze(events.map((envelope, sequenceInCommand) =>
    Object.freeze({ ...envelope, sequenceInCommand })
  ));
}

export type { BeltBuilding };
