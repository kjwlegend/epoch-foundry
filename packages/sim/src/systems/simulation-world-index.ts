import type {
  BuildingCounts,
  BuildingState,
  GridBounds,
  GridPosition,
  SimulationContent
} from "../domain/simulation-model";
import { createBuildingCounts } from "../domain/simulation-content";
import { compileSimulationContent } from "../domain/simulation-content";
import type { BuildingRuntimeState } from "../domain/runtime-state";
import { comparePositions, positionKey } from "../world/world-query";
import { BuildingOccupancyIndex } from "./building-occupancy-index";
import {
  createTransportTopology,
  type TransportTopology
} from "./transport-system";
import type { TransportPhysicalReceiver } from "./bridge-physical-endpoints";

/**
 * Owns deterministic, derived views over mutable world state.
 *
 * Structure changes invalidate every view. Direction-only changes invalidate
 * transport topology while preserving position ordering and counts.
 */
export class SimulationWorldIndex {
  private orderedBuildingsCache: BuildingState[] | null = null;
  private orderedBuildingKeysCache: string[] | null = null;
  private orderedRuntimeCache: BuildingRuntimeState[] | null = null;
  private transportTopologyCache: TransportTopology | null = null;
  private transportReceiverKey = "";
  private buildingCountsCache: BuildingCounts | null = null;
  private topologyVersionValue = 0;
  private readonly occupancy = new BuildingOccupancyIndex();

  constructor(
    private readonly buildings: ReadonlyMap<string, BuildingState>,
    private readonly buildingRuntime: () => ReadonlyMap<
      string,
      BuildingRuntimeState
    >,
    private readonly content: SimulationContent
  ) {}

  get topologyVersion(): number {
    return this.topologyVersionValue;
  }

  orderedBuildings(): readonly BuildingState[] {
    if (!this.orderedBuildingsCache) {
      this.orderedBuildingsCache = [...this.buildings.values()].sort(
        (a, b) => comparePositions(a.position, b.position)
      );
    }
    return this.orderedBuildingsCache;
  }

  orderedBuildingKeys(): readonly string[] {
    if (!this.orderedBuildingKeysCache) {
      this.orderedBuildingKeysCache = this.orderedBuildings().map(
        (building) => positionKey(building.position)
      );
    }
    return this.orderedBuildingKeysCache;
  }

  orderedRuntime(): readonly BuildingRuntimeState[] {
    if (!this.orderedRuntimeCache) {
      const runtimeByPosition = this.buildingRuntime();
      this.orderedRuntimeCache = this.orderedBuildings().map(
        (building) => {
          const runtime = runtimeByPosition.get(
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
        }
      );
    }
    return this.orderedRuntimeCache;
  }

  transportTopology(
    receiverEndpoints: readonly TransportPhysicalReceiver[] = []
  ): TransportTopology {
    const receiverKey = receiverEndpoints.map((receiver) => [
      receiver.position.x,
      receiver.position.y,
      receiver.endpoint.receiverDefinitionId,
      receiver.endpoint.inputPortId
    ].join(":" )).join("|");
    if (!this.transportTopologyCache || this.transportReceiverKey !== receiverKey) {
      this.transportTopologyCache = createTransportTopology(
        this.orderedBuildings(),
        (position) => this.buildingAt(position),
        compileSimulationContent(this.content),
        receiverEndpoints
      );
      this.transportReceiverKey = receiverKey;
    }
    return this.transportTopologyCache;
  }

  buildingCounts(): BuildingCounts {
    if (!this.buildingCountsCache) {
      const counts = createBuildingCounts(this.content);
      for (const building of this.orderedBuildings()) {
        counts[building.buildingId] =
          (counts[building.buildingId] ?? 0) + 1;
      }
      this.buildingCountsCache = counts;
    }
    return this.buildingCountsCache;
  }

  buildingsInBounds(bounds: GridBounds): readonly BuildingState[] {
    return [...this.occupancy.anchorKeysInBounds(bounds)]
      .map((anchorKey) => {
        const building = this.buildings.get(anchorKey);
        if (!building) {
          throw new Error(
            `Occupancy references missing building ${anchorKey}`
          );
        }
        return building;
      })
      .sort((left, right) =>
        comparePositions(left.position, right.position)
      );
  }

  buildingAt(position: GridPosition): BuildingState | null {
    const anchorKey = this.occupancy.anchorKeyAt(position);
    return anchorKey ? this.buildings.get(anchorKey) ?? null : null;
  }

  anchorKeyAt(position: GridPosition): string | null {
    return this.occupancy.anchorKeyAt(position);
  }

  occupiedCells(anchorKey: string): readonly GridPosition[] {
    return this.occupancy.cellsFor(anchorKey);
  }

  firstOccupancyConflict(
    cells: readonly GridPosition[],
    ignoredAnchorKey: string | null = null
  ): GridPosition | null {
    return this.occupancy.firstConflict(
      cells,
      ignoredAnchorKey
    );
  }

  registerBuildingOccupancy(
    building: BuildingState,
    cells: readonly GridPosition[]
  ): void {
    this.occupancy.register(
      positionKey(building.position),
      cells
    );
  }

  replaceBuildingOccupancy(
    building: BuildingState,
    cells: readonly GridPosition[]
  ): void {
    this.occupancy.replace(
      positionKey(building.position),
      cells
    );
  }

  unregisterBuildingOccupancy(building: BuildingState): void {
    this.occupancy.unregister(positionKey(building.position));
  }

  rebuildBuildingOccupancy(
    entries: readonly {
      readonly building: BuildingState;
      readonly cells: readonly GridPosition[];
    }[]
  ): void {
    this.occupancy.rebuild(
      entries.map(({ building, cells }) => ({
        anchorKey: positionKey(building.position),
        cells
      }))
    );
  }

  invalidateStructure(): void {
    this.orderedBuildingsCache = null;
    this.orderedBuildingKeysCache = null;
    this.orderedRuntimeCache = null;
    this.transportTopologyCache = null;
    this.transportReceiverKey = "";
    this.buildingCountsCache = null;
    this.topologyVersionValue += 1;
  }

  invalidateDirections(): void {
    this.transportTopologyCache = null;
    this.transportReceiverKey = "";
    this.topologyVersionValue += 1;
  }
}
