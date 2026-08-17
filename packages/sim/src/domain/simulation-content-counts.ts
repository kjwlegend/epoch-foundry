import type {
  BuildingDefinitionId,
  DeliveredByItem,
  SimulationContent
} from "./simulation-model";

export function createItemCounts(
  content: Pick<SimulationContent, "itemIds">
): Record<string, number> {
  return Object.fromEntries(
    [...content.itemIds]
      .sort((first, second) => first.localeCompare(second))
      .map((itemId) => [itemId, 0])
  );
}

export function cloneItemCounts(
  counts: DeliveredByItem
): Record<string, number> {
  return Object.fromEntries(
    Object.entries(counts).sort(([first], [second]) =>
      first.localeCompare(second)
    )
  );
}

export function createBuildingCounts(
  content: Pick<SimulationContent, "buildings">
): Partial<Record<BuildingDefinitionId, number>> {
  return Object.fromEntries(
    [...content.buildings]
      .map((building) => building.id)
      .sort((first, second) => first.localeCompare(second))
      .map((buildingId) => [buildingId, 0])
  );
}
