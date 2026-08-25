import type { BuildingRuntimeState } from "../domain/runtime-state";
import type {
  BuildingState,
  DomainEvent,
  GridBounds,
  GridPosition,
  SimulationContent
} from "../domain/simulation-model";
import type { CompiledSimulationContent } from "../domain/simulation-content";
import type { SimulationWorldIndex } from "./simulation-world-index";
import type { HubSpatialAuthority } from "../domain/hub-spatial-authority";
import type {
  BuildingPaymentResult
} from "./headquarters-stockpile-state";

export interface SimulationBuildingCommandContext {
  readonly seed: number;
  readonly content: SimulationContent;
  readonly compiledContent: CompiledSimulationContent;
  readonly buildings: Map<string, BuildingState>;
  readonly buildingRuntime: () => Map<
    string,
    BuildingRuntimeState
  >;
  readonly worldIndex: SimulationWorldIndex;
  readonly scenarioBounds: GridBounds | null;
  readonly hubSpatial: HubSpatialAuthority;
  readonly currentTick: () => number;
  readonly isContentUnlocked: (contentId: string) => boolean;
  readonly isResourceNodeExtractionUnlocked: (
    resourceNodeId: string
  ) => boolean;
  readonly firstUnexploredPosition: (
    footprint: readonly GridPosition[]
  ) => GridPosition | null;
  readonly payForBuilding: (
    buildingId: import("../domain/simulation-model").BuildingDefinitionId,
    position: GridPosition,
    buildCost: readonly import("../domain/simulation-model").SimItemStackDefinition[]
  ) => BuildingPaymentResult;
  readonly buildingAffordability: (
    buildingId: import("../domain/simulation-model").BuildingDefinitionId,
    buildCost: readonly import("../domain/simulation-model").SimItemStackDefinition[]
  ) => import("../domain/headquarters-stockpile-model").BuildingAffordabilitySnapshot;
  readonly releaseBootstrapTokenForRemovedBuilding: (
    buildingId: import("../domain/simulation-model").BuildingDefinitionId,
    position: GridPosition
  ) => void;
  readonly publishStockpileEvents: (
    events: readonly import("../domain/headquarters-stockpile-model").HeadquartersStockpileEventEnvelope[]
  ) => void;
  readonly emit: (event: DomainEvent) => void;
  readonly refreshDiagnostics: (
    positions?: readonly GridPosition[]
  ) => void;
  readonly invalidateSnapshot: () => void;
}
