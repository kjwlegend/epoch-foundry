import type { CivilizationDefinitionPort } from "./civilization-definition";
import type { ItemState } from "./simulation-model";
import type { GridPosition, ItemId } from "./civilization-types";
import type { SupplyTargetId } from "./civilization-model";

/** Content-owned semantic binding; runtime accounting is resolved by Sim. */
export interface CivilizationReceiverBindingDefinition {
  readonly receiverDefinitionId: string;
  readonly anchor: GridPosition;
  readonly inputPortId: string;
  readonly targetId: SupplyTargetId;
  readonly acceptedItemIds: readonly ItemId[];
}

/** Required bridge input, separate from the existing civilization port. */
export interface CivilizationLogisticsBridgeDefinitionPort
  extends CivilizationDefinitionPort {
  readonly receiverBindings: readonly CivilizationReceiverBindingDefinition[];
}

export interface DeliverySourceEndpoint {
  readonly position: GridPosition;
  readonly portId: string;
}

export interface PhysicalReceiverEndpoint {
  readonly receiverDefinitionId: string;
  readonly anchor: GridPosition;
  readonly inputPortId: string;
}

/** Real transport input. It intentionally contains no targetId. */
export interface TransportDeliveryCandidate {
  readonly source: DeliverySourceEndpoint;
  readonly receiver: PhysicalReceiverEndpoint;
  readonly item: Readonly<Pick<ItemState, "id" | "itemId">>;
}
