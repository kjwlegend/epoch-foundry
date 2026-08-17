import {
  DELIVERY_RATE_WINDOW_TICKS,
  type BuildingState,
  type DeliveredByItem,
  type DeliveryRecord,
  type ItemState,
  type SimulationContent
} from "../domain/simulation-model";
import { isBufferedTuner } from "../domain/buffered-processor-state";
import {
  compileSimulationContent,
  createItemCounts
} from "../domain/simulation-content";
import {
  deriveHubSpatialAuthority,
  isHubFootprintPosition
} from "../domain/hub-spatial-authority";
import {
  comparePositions,
  positionKey
} from "../world/world-query";
import { cloneAndValidateBuilding } from "./save-building-validation";
import { validateSavedBuildingSpatialLayout } from "./save-building-spatial-validation";
import { validateProgression } from "./save-progression-validation";
import { validateBuildingRuntime, validateDeliveryRecord } from "./save-runtime-validation";
import {
  CURRENT_SAVE_SCHEMA_VERSION,
  type SavedBuildingRuntimeState,
  type SavedProgressionState
} from "./save-schema";
import {
  isRecord,
  requireArray,
  requireFractionalTicks,
  requireExactFields,
  requireNonNegativeInteger,
  requireNumber,
  requirePositiveInteger,
  requireUint32
} from "./save-value-validation";

export interface ValidatedSaveState {
  readonly seed: number;
  readonly tick: number;
  readonly fractionalTicks: number;
  readonly delivered: number;
  readonly deliveredByItem: DeliveredByItem;
  readonly nextItemId: number;
  readonly buildings: readonly BuildingState[];
  readonly deliveryRecords: DeliveryRecord[];
  readonly buildingRuntime: SavedBuildingRuntimeState[];
  readonly progression: SavedProgressionState;
}

export function validateSave(
  save: unknown,
  content: SimulationContent,
  bounds: { readonly minX: number; readonly maxX: number; readonly minY: number; readonly maxY: number } | null = null
): ValidatedSaveState {
  if (
    !isRecord(save) ||
    save.schemaVersion !== CURRENT_SAVE_SCHEMA_VERSION
  ) {
    throw new Error("Unsupported Fluxloom save version");
  }
  requireExactFields(
    save,
    [
      "schemaVersion",
      "contentVersion",
      "rulesetVersion",
      "seed",
      "tick",
      "fractionalTicks",
      "delivered",
      "deliveredByItem",
      "nextItemId",
      "buildings",
      "deliveryRecords",
      "buildingRuntime",
      "progression"
    ],
    "save"
  );
  if (
    save.contentVersion !== content.contentVersion ||
    save.rulesetVersion !== content.rulesetVersion
  ) {
    throw new Error("Unsupported Fluxloom content or ruleset version");
  }

  const seed = requireUint32(save.seed, "seed");
  const tick = requireNonNegativeInteger(save.tick, "tick");
  const delivered = requireNonNegativeInteger(
    save.delivered,
    "delivered"
  );
  const deliveredByItem = validateDeliveredByItem(
    save.deliveredByItem,
    content
  );
  if (
    Object.values(deliveredByItem).reduce(
      (total, count) => total + count,
      0
    ) !== delivered
  ) {
    throw new Error(
      "Delivered count does not match deliveredByItem"
    );
  }

  const deliveryRecords = validateDeliveryRecords(
    save.deliveryRecords,
    tick,
    content
  );
  const compiledContent = compileSimulationContent(content);
  const hubSpatial = deriveHubSpatialAuthority(compiledContent);
  const anchorPositions = new Set<string>();
  const occupiedCellOwners = new Map<string, string>();
  const inTransitItemIds = new Set<number>();
  let maximumInTransitItemId = 0;
  const buildings = requireArray(
    save.buildings,
    "buildings"
  ).map((rawBuilding) => {
    const building = cloneAndValidateBuilding(
      rawBuilding,
      content,
      compiledContent,
      seed
    );
    const anchorKey = positionKey(building.position);
    if (
      anchorPositions.has(anchorKey) ||
      isHubFootprintPosition(building.position, hubSpatial)
    ) {
      throw new Error(
        `Invalid duplicate or hub building at ${anchorKey}`
      );
    }
    validateSavedBuildingSpatialLayout(
      building,
      compiledContent,
      occupiedCellOwners,
      bounds
    );
    anchorPositions.add(anchorKey);
    for (const item of itemsInsideBuilding(building)) {
      if (inTransitItemIds.has(item.id)) {
        throw new Error(
          `Duplicate in-transit item id ${item.id}`
        );
      }
      inTransitItemIds.add(item.id);
      maximumInTransitItemId = Math.max(
        maximumInTransitItemId,
        item.id
      );
    }
    return building;
  });
  buildings.sort((first, second) =>
    comparePositions(first.position, second.position)
  );

  const nextItemId = requirePositiveInteger(
    save.nextItemId,
    "nextItemId"
  );
  if (nextItemId <= maximumInTransitItemId) {
    throw new Error(
      `nextItemId ${nextItemId} must exceed in-transit item id ${maximumInTransitItemId}`
    );
  }
  return {
    seed,
    tick,
    fractionalTicks: requireFractionalTicks(
      requireNumber(save.fractionalTicks, "fractionalTicks")
    ),
    delivered,
    deliveredByItem,
    nextItemId,
    buildings,
    deliveryRecords,
    buildingRuntime: validateBuildingRuntime(
      requireArray(save.buildingRuntime, "buildingRuntime"),
      anchorPositions,
      tick
    ),
    progression: validateProgression(save.progression, content)
  };
}

function validateDeliveredByItem(
  values: unknown,
  content: SimulationContent
): DeliveredByItem {
  if (!isRecord(values)) {
    throw new Error("Invalid deliveredByItem");
  }
  const expected = createItemCounts(content);
  const actualIds = Object.keys(values).sort();
  const expectedIds = Object.keys(expected);
  if (
    actualIds.length !== expectedIds.length ||
    actualIds.some((itemId, index) => itemId !== expectedIds[index])
  ) {
    throw new Error(
      "deliveredByItem keys do not match registered item IDs"
    );
  }
  for (const itemId of expectedIds) {
    expected[itemId] = requireNonNegativeInteger(
      values[itemId],
      `delivered item count ${itemId}`
    );
  }
  return expected;
}

function validateDeliveryRecords(
  value: unknown,
  tick: number,
  content: SimulationContent
): DeliveryRecord[] {
  const oldestRelevantTick = tick - DELIVERY_RATE_WINDOW_TICKS;
  let previousTick = -1;
  return requireArray(value, "deliveryRecords").map((record) => {
    const validated = validateDeliveryRecord(
      record,
      tick,
      content
    );
    if (validated.tick <= oldestRelevantTick) {
      throw new Error(
        "Delivery record is outside the current rate window"
      );
    }
    if (validated.tick < previousTick) {
      throw new Error(
        "Delivery records must use stable tick order"
      );
    }
    previousTick = validated.tick;
    return validated;
  });
}

function itemsInsideBuilding(
  building: BuildingState
): readonly ItemState[] {
  if (building.kind === "extractor") {
    return building.outputQueue;
  }
  if (building.kind === "splitter-four-phase") {
    return [
      ...(building.inputLeftItem ? [building.inputLeftItem] : []),
      ...(building.inputRightItem ? [building.inputRightItem] : [])
    ];
  }
  if (building.kind === "tuner" && isBufferedTuner(building)) {
    return [
      ...building.inputBuffer,
      ...building.activeInputItems,
      ...building.outputQueue
    ];
  }
  return building.item ? [building.item] : [];
}
