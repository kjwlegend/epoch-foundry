import { resolveBuildingSpatialLayout } from "../domain/building-spatial-layout";
import type { BuildingState } from "../domain/simulation-model";
import {
  requireSimBuildingDefinition,
  type CompiledSimulationContent
} from "../domain/simulation-content";
import { positionKey } from "../world/world-query";
import type { SimulationWorldIndex } from "./simulation-world-index";

export function rebuildRestoredBuildingOccupancy(
  buildings: ReadonlyMap<string, BuildingState>,
  compiledContent: CompiledSimulationContent,
  worldIndex: SimulationWorldIndex
): void {
  worldIndex.rebuildBuildingOccupancy(
    [...buildings.values()].map((building) => {
      const definition = requireSimBuildingDefinition(
        compiledContent,
        building.buildingId,
        "restoreBuildingOccupancy"
      );
      const layout = resolveBuildingSpatialLayout(
        definition,
        building.position,
        building.direction
      );
      if (!layout.ok) {
        throw new Error(
          `Unsafe restored building layout at ${positionKey(
            building.position
          )}`
        );
      }
      return {
        building,
        cells: layout.layout.footprint
      };
    })
  );
}
