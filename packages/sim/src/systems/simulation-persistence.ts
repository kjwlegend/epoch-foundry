import type {
  BuildingCounts,
  BuildingSnapshot,
  BuildingState,
  DeliveredByItem,
  DeliveryRecord,
  SimulationContent,
  SimulationSnapshot,
  SimulationSummarySnapshot,
  SimulationWorldSnapshot,
  ResourceNodeSnapshot
} from "../domain/simulation-model";
import type {
  BuildingRuntimeState,
  ProgressionRuntimeState
} from "../domain/runtime-state";
import {
  restoreBuildingRuntime,
  restoreProgression,
  serializeBuildingRuntime,
  serializeProgression
} from "../persistence/runtime-state-codec";
import { encodeSave } from "../persistence/save-codec";
import {
  CURRENT_SAVE_SCHEMA_VERSION,
  type SaveGame
} from "../persistence/save-schema";
import { validateSave } from "../persistence/save-validation";
import { cloneBuilding } from "../domain/building-state";
import { compileSimulationContent } from "../domain/simulation-content";
import { positionKey } from "../world/world-query";
import {
  calculateDeliveryRate,
  deliveryRatesByItem
} from "./delivery-statistics";
import { buildingDiagnostic } from "./diagnostic-system";
import { progressionSnapshot } from "./progression-system";
import { projectSplitterSnapshot } from "./splitter-branch-diagnostic";
import type { TechnologyRateModifiers } from "../domain/technology-model";

export interface RestoredSimulationState {
  readonly seed: number;
  readonly tick: number;
  readonly fractionalTicks: number;
  readonly delivered: number;
  readonly deliveredByItem: DeliveredByItem;
  readonly nextItemId: number;
  readonly buildings: Map<string, BuildingState>;
  readonly buildingRuntime: Map<
    string,
    BuildingRuntimeState
  >;
  readonly deliveryRecords: DeliveryRecord[];
  readonly progression: ProgressionRuntimeState;
}

export function restoreSimulationState(
  save: SaveGame,
  content: SimulationContent
): RestoredSimulationState {
  const validated = validateSave(save, content);
  return {
    seed: validated.seed,
    tick: validated.tick,
    fractionalTicks: validated.fractionalTicks,
    delivered: validated.delivered,
    deliveredByItem: { ...validated.deliveredByItem },
    nextItemId: validated.nextItemId,
    buildings: new Map(
      validated.buildings.map((building) => [
        positionKey(building.position),
        building
      ])
    ),
    buildingRuntime: restoreBuildingRuntime(
      validated.buildingRuntime
    ),
    deliveryRecords: [...validated.deliveryRecords],
    progression: restoreProgression(validated.progression)
  };
}

interface SimulationProjectionState {
  readonly seed: number;
  readonly tick: number;
  readonly fractionalTicks: number;
  readonly delivered: number;
  readonly deliveredByItem: DeliveredByItem;
  readonly nextItemId: number;
  readonly buildings: readonly BuildingState[];
  readonly buildingCounts: BuildingCounts;
  readonly buildingRuntime: ReadonlyMap<
    string,
    BuildingRuntimeState
  >;
  readonly deliveryRecords: readonly DeliveryRecord[];
  readonly progression: ProgressionRuntimeState;
  readonly content: SimulationContent;
  readonly technologyRateModifiers?: TechnologyRateModifiers;
  readonly buildingAt: (
    position: BuildingState["position"]
  ) => BuildingState | null;
}

export function projectSimulationSnapshot(
  state: SimulationProjectionState
): SimulationSnapshot {
  return {
    ...projectSimulationSummary(state),
    buildings: state.buildings.map((building) =>
      projectBuildingSnapshot(building, state)
    )
  };
}

export function projectSimulationSummary(
  state: SimulationProjectionState
): SimulationSummarySnapshot {
  const rates = deliveryRatesByItem(
    state.deliveryRecords,
    state.content
  );
  return {
    seed: state.seed,
    tick: state.tick,
    delivered: state.delivered,
    deliveredByItem: { ...state.deliveredByItem },
    deliveryRatePerMinute: calculateDeliveryRate(
      state.deliveryRecords
    ),
    deliveryRatePerMinuteByItem: rates,
    progression: progressionSnapshot(
      state.progression,
      state.content,
      {
        deliveredByItem: state.deliveredByItem,
        deliveryRatePerMinuteByItem: rates,
        buildingCounts: state.buildingCounts,
        completedTechnologyIds: []
      }
    ),
    buildingCounts: { ...state.buildingCounts }
  };
}

export function serializeSimulationState(
  state: SimulationProjectionState
): SaveGame {
  return {
    schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
    contentVersion: state.content.contentVersion,
    rulesetVersion: state.content.rulesetVersion,
    seed: state.seed,
    tick: state.tick,
    fractionalTicks: state.fractionalTicks,
    delivered: state.delivered,
    deliveredByItem: { ...state.deliveredByItem },
    nextItemId: state.nextItemId,
    buildings: state.buildings.map(cloneBuilding),
    deliveryRecords: state.deliveryRecords.map((record) => ({
      ...record
    })),
    buildingRuntime: serializeBuildingRuntime(
      state.buildingRuntime
    ),
    progression: serializeProgression(state.progression)
  };
}

export function encodeSimulationState(
  state: SimulationProjectionState
): string {
  return encodeSave(serializeSimulationState(state));
}

export function projectSimulationWorldSnapshot(
  state: Pick<
    SimulationProjectionState,
    | "seed"
    | "tick"
    | "buildings"
    | "buildingRuntime"
    | "content"
    | "technologyRateModifiers"
    | "buildingAt"
  > & {
    readonly delivered: number;
    readonly topologyVersion: number;
    readonly tutorialStepId: string;
    readonly exploration: SimulationWorldSnapshot["exploration"];
    readonly resourceNodes: readonly ResourceNodeSnapshot[];
  }
): SimulationWorldSnapshot {
  return {
    seed: state.seed,
    tick: state.tick,
    delivered: state.delivered,
    topologyVersion: state.topologyVersion,
    tutorialStepId: state.tutorialStepId,
    exploration: {
      worldBounds: state.exploration.worldBounds
        ? { ...state.exploration.worldBounds }
        : null,
      revealAreas: state.exploration.revealAreas.map((area) => ({
        sourceBuildingId: area.sourceBuildingId,
        anchor: { ...area.anchor },
        bounds: { ...area.bounds }
      })),
      revision: state.exploration.revision,
      grid: state.exploration.grid ? {
        bounds: { ...state.exploration.grid.bounds },
        width: state.exploration.grid.width,
        height: state.exploration.grid.height,
        revealedCells: new Uint8Array(
          state.exploration.grid.revealedCells
        )
      } : null
    },
    resourceNodes: state.resourceNodes.map((resourceNode) => ({
      position: { ...resourceNode.position },
      resourceNodeId: resourceNode.resourceNodeId,
      ...(resourceNode.extractionUnlocked === undefined
        ? {}
        : { extractionUnlocked: resourceNode.extractionUnlocked })
    })),
    buildings: state.buildings.map((building) =>
      projectBuildingSnapshot(building, state)
    )
  };
}

export function projectBuildingSnapshot(
  building: BuildingState,
  state: Pick<
    SimulationProjectionState,
    | "seed"
    | "tick"
    | "buildingRuntime"
    | "content"
    | "technologyRateModifiers"
    | "buildingAt"
  >
): BuildingSnapshot {
  const runtime = state.buildingRuntime.get(
    positionKey(building.position)
  );
  if (!runtime) {
    throw new Error(
      `Missing building runtime at ${positionKey(
        building.position
      )}`
    );
  }
  const cloned = cloneBuilding(building);
  const diagnostic = buildingDiagnostic(
    building,
    runtime,
    state.tick,
    state.content,
    compileSimulationContent(state.content),
    state.seed,
    state.technologyRateModifiers
  );
  const definition = state.content.buildings.find(
    ({ id }) => id === building.buildingId
  );
  const lightingCarrier = definition?.lightingProfileId
    ? {
        profileId: definition.lightingProfileId,
        operationActive: true as const,
        activationPolicy: "calendar-phase" as const
      }
    : null;
  if (cloned.kind === "splitter") {
    return {
      ...cloned,
      diagnostic,
      ...(lightingCarrier ? { lightingEmitter: lightingCarrier } : {}),
      ...projectSplitterSnapshot(
        cloned,
        runtime,
        state.tick,
        state.buildingAt,
        compileSimulationContent(state.content)
      )
    };
  }
  if (cloned.kind === "splitter-four-phase") {
    const splitter = projectSplitterSnapshot(
      cloned,
      runtime,
      state.tick,
      state.buildingAt,
      compileSimulationContent(state.content)
    );
    if (
      splitter.currentPhasePreferredOutputPortId === undefined ||
      splitter.heldItemIds === undefined
    ) {
      throw new Error("Four-phase splitter snapshot lacks fairness facts");
    }
    return {
      ...cloned,
      diagnostic,
      ...(lightingCarrier ? { lightingEmitter: lightingCarrier } : {}),
      ...splitter,
      currentPhasePreferredOutputPortId:
        splitter.currentPhasePreferredOutputPortId,
      heldItemIds: splitter.heldItemIds
    };
  }
  return {
    ...cloned,
    diagnostic,
    ...(lightingCarrier ? { lightingEmitter: lightingCarrier } : {})
  };
}
