import type {
  BuildingDefinitionId,
  ItemId,
  SimBuildingDefinition
} from "./simulation-model";

export const STABLE_ITEM_ID =
  /^item\.[a-z0-9]+(?:[.-][a-z0-9]+)*$/;
export const STABLE_BUILDING_ID =
  /^building\.[a-z0-9]+(?:[.-][a-z0-9]+)*$/;
export const STABLE_RESOURCE_NODE_ID =
  /^resource-node\.[a-z0-9]+(?:[.-][a-z0-9]+)*$/;
export const STABLE_OBJECTIVE_ID =
  /^objective\.[a-z0-9]+(?:[.-][a-z0-9]+)*$/;
export const STABLE_UNLOCK_ID =
  /^unlock\.[a-z0-9]+(?:[.-][a-z0-9]+)*$/;

export function requireItem(
  known: ReadonlySet<ItemId>,
  itemId: ItemId,
  path: string
): void {
  if (!known.has(itemId)) {
    throw new Error(`${path} references unknown item ${itemId}`);
  }
}

export function requireBuildingId(
  buildingId: BuildingDefinitionId,
  path: string
): void {
  if (!STABLE_BUILDING_ID.test(buildingId)) {
    throw new Error(`${path} has invalid ID ${buildingId}`);
  }
}

export function requireRegisteredBuilding(
  buildings: ReadonlyMap<
    BuildingDefinitionId,
    SimBuildingDefinition
  >,
  buildingId: BuildingDefinitionId,
  path: string
): SimBuildingDefinition {
  requireBuildingId(buildingId, path);
  const building = buildings.get(buildingId);
  if (!building) {
    throw new Error(`${path} references unknown building ${buildingId}`);
  }
  return building;
}

export function requireResourceNode(
  known: ReadonlySet<string>,
  resourceNodeId: string,
  path: string
): void {
  if (!known.has(resourceNodeId)) {
    throw new Error(
      `${path} references unknown resource node ${resourceNodeId}`
    );
  }
}

export function requirePositiveInteger(
  value: number | null,
  path: string
): void {
  if (!Number.isSafeInteger(value) || (value ?? 0) <= 0) {
    throw new Error(`${path} is invalid`);
  }
}

export function requireNonNegativeInteger(
  value: number,
  path: string
): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error(`${path} is invalid`);
  }
}
