import {
  DELIVERY_RATE_WINDOW_TICKS,
  type BuildingOperatingState,
  type DeliveryRecord,
  type ItemId,
  type SimulationContent,
  type TransferRejection
} from "../domain/simulation-model";
import { positionKey } from "../world/world-query";
import type { SavedBuildingRuntimeState } from "./save-schema";
import {
  isRecord,
  requireArray,
  requireExactFields,
  requireGridPosition,
  requireNonNegativeInteger
} from "./save-value-validation";

const OPERATING_STATES: readonly BuildingOperatingState[] = [
  "ready",
  "collecting",
  "regrowing",
  "deep-extracting",
  "moving",
  "waiting-input",
  "processing",
  "ready-to-output",
  "disconnected-output",
  "blocked-output",
  "invalid-input"
];

export function validateDeliveryRecord(
  value: unknown,
  tick: number,
  content: SimulationContent
): DeliveryRecord {
  if (!isRecord(value)) {
    throw new Error("Invalid delivery record");
  }
  const deliveryTick = requireNonNegativeInteger(
    value.tick,
    "delivery record tick"
  );
  if (deliveryTick > tick) {
    throw new Error("Delivery record cannot be in the future");
  }
  if (
    typeof value.itemId !== "string" ||
    !content.itemIds.includes(value.itemId as ItemId)
  ) {
    throw new Error(`Unknown delivery item ${String(value.itemId)}`);
  }
  return {
    tick: deliveryTick,
    itemId: value.itemId as ItemId
  };
}

export function validateBuildingRuntime(
  states: readonly unknown[],
  anchorPositions: ReadonlySet<string>,
  tick: number
): SavedBuildingRuntimeState[] {
  const seen = new Set<string>();
  const validated = states.map((value) => {
    if (!isRecord(value)) {
      throw new Error("Invalid building runtime state");
    }
    requireExactFields(
      value,
      [
        "position",
        "blockedTicks",
        "operatingState",
        "stateSinceTick",
        "lastRejection",
        "outputTicks"
      ],
      "saved building runtime"
    );
    const position = requireGridPosition(
      value.position,
      "building runtime position"
    );
    const key = positionKey(position);
    if (!anchorPositions.has(key) || seen.has(key)) {
      throw new Error(`Invalid building runtime state at ${key}`);
    }
    seen.add(key);
    if (
      typeof value.operatingState !== "string" ||
      !OPERATING_STATES.includes(
        value.operatingState as BuildingOperatingState
      )
    ) {
      throw new Error("Invalid building operating state");
    }
    const stateSinceTick = requireNonNegativeInteger(
      value.stateSinceTick,
      "state since tick"
    );
    if (stateSinceTick > tick) {
      throw new Error("Building state cannot start in the future");
    }
    return {
      position,
      blockedTicks: requireNonNegativeInteger(
        value.blockedTicks,
        "blocked ticks"
      ),
      operatingState:
        value.operatingState as BuildingOperatingState,
      stateSinceTick,
      lastRejection: validateRejection(
        value.lastRejection,
        tick
      ),
      outputTicks: validateOutputTicks(value.outputTicks, tick)
    };
  });
  if (seen.size !== anchorPositions.size) {
    throw new Error("Missing building runtime state");
  }
  return validated.sort((first, second) =>
    first.position.y === second.position.y
      ? first.position.x - second.position.x
      : first.position.y - second.position.y
  );
}

function validateOutputTicks(
  value: unknown,
  tick: number
): number[] {
  const oldestRelevantTick = tick - DELIVERY_RATE_WINDOW_TICKS;
  let previous = -1;
  return requireArray(value, "building output ticks").map(
    (rawOutputTick) => {
      const outputTick = requireNonNegativeInteger(
        rawOutputTick,
        "building output tick"
      );
      if (outputTick > tick) {
        throw new Error(
          "Building output tick cannot be in the future"
        );
      }
      if (outputTick <= oldestRelevantTick) {
        throw new Error(
          "Building output tick is outside the current rate window"
        );
      }
      if (outputTick < previous) {
        throw new Error(
          "Building output ticks must use stable tick order"
        );
      }
      previous = outputTick;
      return outputTick;
    }
  );
}

function validateRejection(
  value: unknown,
  tick: number
): TransferRejection | null {
  if (value === null) return null;
  if (!isRecord(value) || typeof value.reason !== "string") {
    throw new Error("Invalid transfer rejection");
  }
  if (
    ![
      "wrong-input-side",
      "unsupported-item",
      "target-full",
      "no-receiver"
    ].includes(value.reason)
  ) {
    throw new Error("Invalid transfer rejection reason");
  }
  const rejectionTick = requireNonNegativeInteger(
    value.tick,
    "rejection tick"
  );
  if (rejectionTick > tick) {
    throw new Error(
      "Transfer rejection cannot be in the future"
    );
  }
  return {
    reason: value.reason as TransferRejection["reason"],
    tick: rejectionTick,
    otherPosition:
      value.otherPosition === null
        ? null
        : requireGridPosition(
            value.otherPosition,
            "rejection position"
          )
  };
}
