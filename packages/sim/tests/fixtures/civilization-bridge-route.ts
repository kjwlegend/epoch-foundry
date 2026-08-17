import type { PhysicalReceiverEndpoint, TransportDeliveryCandidate } from "../../src/domain/civilization-logistics-bridge-contract";
import type { Direction, ItemId, Simulation } from "../../src";
import {
  BRIDGE_ITEM_ID,
  CIVILIZATION_BRIDGE_DEFINITION
} from "./civilization-bridge-definition";

export const HQ_RECEIVER: PhysicalReceiverEndpoint = {
  receiverDefinitionId: CIVILIZATION_BRIDGE_DEFINITION.headquarters.buildingId,
  anchor: CIVILIZATION_BRIDGE_DEFINITION.headquarters.position,
  inputPortId: "input.all"
};

export const OUTPOST_RECEIVER: PhysicalReceiverEndpoint = {
  receiverDefinitionId: CIVILIZATION_BRIDGE_DEFINITION.settlement.definitionId,
  anchor: CIVILIZATION_BRIDGE_DEFINITION.settlement.position,
  inputPortId: "input.primary"
};

export const HQ_PHYSICAL_INPUT = { x: 0, y: 0 } as const;
export const OUTPOST_PHYSICAL_INPUT = { x: 11, y: 8 } as const;

export function placeBridgeWoodAndConverterRoutes(
  simulation: Pick<Simulation, "placeBuilding">
): void {
  place(simulation, "building.extractor", { x: 0, y: 1 }, 0);
  place(simulation, "building.extractor", { x: -10, y: 0 }, 1);
  place(simulation, "building.belt", { x: -9, y: 0 }, 1);
  place(simulation, "building.material-converter", { x: -8, y: 0 }, 1);
  for (let x = -7; x <= -1; x += 1) {
    place(simulation, "building.belt", { x, y: 0 }, 1);
  }
  placeBridgeOutpostRoute(simulation);
}

export function placeBridgeOutpostRoute(
  simulation: Pick<Simulation, "placeBuilding">
): void {
  place(simulation, "building.extractor", { x: -10, y: 8 }, 1);
  place(simulation, "building.belt", { x: -9, y: 8 }, 1);
  place(simulation, "building.material-converter", { x: -8, y: 8 }, 1);
  for (let x = -7; x <= 10; x += 1) {
    place(simulation, "building.belt", { x, y: 8 }, 1);
  }
}

export function removeBridgeOutpostRoute(
  simulation: Pick<Simulation, "removeBuilding">
): void {
  for (let x = -10; x <= 10; x += 1) {
    simulation.removeBuilding({ x, y: 8 });
  }
}

export function removeBridgeHeadquartersRoutes(
  simulation: Pick<Simulation, "removeBuilding">
): void {
  simulation.removeBuilding({ x: 0, y: 1 });
  for (let x = -10; x <= -1; x += 1) {
    simulation.removeBuilding({ x, y: 0 });
  }
}

export function advanceUntil(
  simulation: Pick<Simulation, "tick" | "tickSteps">,
  predicate: () => boolean,
  label: string,
  maxTicks = 2_000
): void {
  for (let index = 0; index <= maxTicks; index += 1) {
    if (predicate()) return;
    simulation.tickSteps(1);
  }
  throw new Error(`Bridge fixture did not reach ${label} within ${maxTicks} ticks`);
}

export function bridgeCandidate(
  receiver: PhysicalReceiverEndpoint,
  id: number,
  itemId: ItemId = BRIDGE_ITEM_ID,
  sourceX = -1,
  sourceY = 0
): TransportDeliveryCandidate {
  return {
    source: { position: { x: sourceX, y: sourceY }, portId: "output.front" },
    receiver,
    item: { id, itemId }
  };
}

function place(
  simulation: Pick<Simulation, "placeBuilding">,
  buildingId: "building.extractor" | "building.belt" | "building.material-converter",
  position: { readonly x: number; readonly y: number },
  direction: Direction
): void {
  const result = simulation.placeBuilding(buildingId, position, direction);
  if (!result.ok) {
    throw new Error(`Bridge route placement failed: ${JSON.stringify(result)}`);
  }
}
