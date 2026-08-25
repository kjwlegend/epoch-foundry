import type {
  CivilizationBridgePhysicalReceiver,
  CivilizationLogisticsBridgeComposition
} from "../domain/civilization-logistics-bridge-composition";
import type { PhysicalReceiverEndpoint } from "../domain/civilization-logistics-bridge-contract";
import type { BuildingState, GridPosition, ItemId } from "../domain/simulation-model";
import type { CompiledSimulationContent } from "../domain/simulation-content";
import { requireSimBuildingDefinition } from "../domain/simulation-content";
import {
  resolveBuildingFootprint,
  resolveBuildingPortTargets
} from "../domain/building-spatial-layout";
import {
  cachedHubSpatialAuthority
} from "../domain/hub-spatial-authority";

export interface BridgePhysicalEndpoint extends CivilizationBridgePhysicalReceiver {}

export interface TransportPhysicalReceiver {
  readonly position: GridPosition;
  readonly endpoint: PhysicalReceiverEndpoint;
  readonly sourcePortId?: string;
}

export function orderedBridgePhysicalEndpoints(
  composition: CivilizationLogisticsBridgeComposition
): readonly BridgePhysicalEndpoint[] {
  const seen = new Set<string>();
  const endpoints = composition.receivers.map((receiver) => {
    const key = positionKey(receiver.position);
    if (seen.has(key)) throw new Error(`duplicate bridge physical endpoint ${key}`);
    seen.add(key);
    return {
      endpoint: {
        receiverDefinitionId: receiver.endpoint.receiverDefinitionId,
        anchor: { ...receiver.endpoint.anchor },
        inputPortId: receiver.endpoint.inputPortId
      },
      position: { ...receiver.position }
    };
  });
  return endpoints.sort((first, second) =>
    first.position.y - second.position.y ||
    first.position.x - second.position.x ||
    compareAscii(first.endpoint.inputPortId, second.endpoint.inputPortId) ||
    compareAscii(first.endpoint.receiverDefinitionId, second.endpoint.receiverDefinitionId)
  );
}

/**
 * Expands the headquarters' one logical input.all endpoint over its complete
 * Content-owned footprint. Civilization accounting still sees one receiver;
 * transport routing gets one physical target per headquarters cell.
 */
export function expandAggregateHubPhysicalEndpoints(
  endpoints: readonly BridgePhysicalEndpoint[],
  compiledContent: CompiledSimulationContent
): readonly BridgePhysicalEndpoint[] {
  const hub = cachedHubSpatialAuthority(compiledContent);
  const logicalReceiver = endpoints.find((receiver) =>
    receiver.endpoint.receiverDefinitionId === hub.buildingId &&
    receiver.endpoint.anchor.x === hub.anchor.x &&
    receiver.endpoint.anchor.y === hub.anchor.y &&
    hub.receiverPortIds.includes(receiver.endpoint.inputPortId)
  );
  if (!logicalReceiver) return endpoints;

  const expanded = endpoints.filter((receiver) => receiver !== logicalReceiver);
  for (const position of hub.receiverPositions) {
    expanded.push({
      endpoint: {
        receiverDefinitionId: logicalReceiver.endpoint.receiverDefinitionId,
        anchor: { ...logicalReceiver.endpoint.anchor },
        inputPortId: logicalReceiver.endpoint.inputPortId
      },
      position: { ...position }
    });
  }
  const seen = new Set<string>();
  for (const receiver of expanded) {
    const key = positionKey(receiver.position);
    if (seen.has(key)) {
      throw new Error(`duplicate expanded bridge physical endpoint ${key}`);
    }
    seen.add(key);
  }
  return expanded.sort((first, second) =>
    first.position.y - second.position.y ||
    first.position.x - second.position.x ||
    compareAscii(first.endpoint.inputPortId, second.endpoint.inputPortId) ||
    compareAscii(first.endpoint.receiverDefinitionId, second.endpoint.receiverDefinitionId)
  );
}

export function physicalReceiverAt(
  endpoints: readonly BridgePhysicalEndpoint[],
  position: GridPosition
): PhysicalReceiverEndpoint | null {
  const endpoint = endpoints.find((candidate) =>
    candidate.position.x === position.x && candidate.position.y === position.y
  );
  return endpoint
    ? {
        receiverDefinitionId: endpoint.endpoint.receiverDefinitionId,
        anchor: { ...endpoint.endpoint.anchor },
        inputPortId: endpoint.endpoint.inputPortId
      }
    : null;
}

export function positionKey(position: GridPosition): string {
  return `${position.x},${position.y}`;
}

export function createTransportReceiverIndex(
  receivers: readonly TransportPhysicalReceiver[]
): ReadonlyMap<string, TransportPhysicalReceiver> {
  return new Map(receivers.map((receiver) => [positionKey(receiver.position), receiver]));
}

export function transportReceiverAt(
  index: ReadonlyMap<string, TransportPhysicalReceiver>,
  position: GridPosition,
  sourcePortId: string
): TransportPhysicalReceiver | undefined {
  const receiver = index.get(positionKey(position));
  return receiver ? { ...receiver, sourcePortId } : undefined;
}

export function transportOutputForSource(
  source: BuildingState,
  compiledContent: CompiledSimulationContent
): { readonly position: GridPosition; readonly portId: string } | null {
  const definition = requireSimBuildingDefinition(compiledContent, source.buildingId, "transport-topology.output");
  const port = resolveBuildingPortTargets(definition, source.position, source.direction)
    .find((candidate) => candidate.kind === "output");
  return port ? { position: { ...port.position }, portId: port.portId } : null;
}

export function physicalBuildingAt(
  orderedBuildings: readonly BuildingState[],
  position: GridPosition,
  compiledContent: CompiledSimulationContent
): BuildingState | null {
  for (const building of orderedBuildings) {
    const definition = requireSimBuildingDefinition(
      compiledContent,
      building.buildingId,
      "simulation-tick.physical-building"
    );
    if (resolveBuildingFootprint(definition, building.position, building.direction)
      .some((cell) => cell.x === position.x && cell.y === position.y)) {
      return building;
    }
  }
  return null;
}

/**
 * Builds the per-tick physical occupancy lookup once. Transport topology and
 * diagnostics can then resolve a target cell in O(1) instead of scanning and
 * resolving every building footprint for every edge.
 */
export function createPhysicalBuildingIndex(
  orderedBuildings: readonly BuildingState[],
  compiledContent: CompiledSimulationContent
): ReadonlyMap<string, BuildingState> {
  const buildingByCell = new Map<string, BuildingState>();
  for (const building of orderedBuildings) {
    const definition = requireSimBuildingDefinition(
      compiledContent,
      building.buildingId,
      "simulation-tick.physical-building-index"
    );
    for (const cell of resolveBuildingFootprint(
      definition,
      building.position,
      building.direction
    )) {
      const key = positionKey(cell);
      const existing = buildingByCell.get(key);
      if (existing && existing !== building) {
        throw new Error(`Physical building index overlaps at ${key}`);
      }
      buildingByCell.set(key, building);
    }
  }
  return buildingByCell;
}

export function transportDeliveryCandidate(
  source: BuildingState,
  item: Readonly<{ readonly id: number; readonly itemId: ItemId }>,
  receiver: TransportPhysicalReceiver
) {
  return {
    source: {
      position: { ...source.position },
      portId: receiver.sourcePortId ?? "output.front"
    },
    receiver: {
      receiverDefinitionId: receiver.endpoint.receiverDefinitionId,
      anchor: { ...receiver.endpoint.anchor },
      inputPortId: receiver.endpoint.inputPortId
    },
    item: { id: item.id, itemId: item.itemId }
  } as const;
}

function compareAscii(first: string, second: string): number {
  const length = Math.min(first.length, second.length);
  for (let index = 0; index < length; index += 1) {
    const a = first.charCodeAt(index);
    const b = second.charCodeAt(index);
    if (a !== b) return a < b ? -1 : 1;
  }
  return first.length - second.length;
}
