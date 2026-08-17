import {
  DELIVERY_RATE_WINDOW_TICKS,
  TICKS_PER_SECOND,
  type DeliveredByItem,
  type DeliveryRecord,
  type ItemId,
  type SimulationContent
} from "../domain/simulation-model";

export function calculateDeliveryRate(
  records: readonly DeliveryRecord[],
  itemId?: ItemId
): number {
  const count = itemId
    ? records.filter((record) => record.itemId === itemId).length
    : records.length;
  return Math.round(
    (count * 60 * TICKS_PER_SECOND) /
      DELIVERY_RATE_WINDOW_TICKS
  );
}

export function deliveryRatesByItem(
  records: readonly DeliveryRecord[],
  content: SimulationContent
): DeliveredByItem {
  return Object.fromEntries(
    content.itemIds.map((itemId) => [
      itemId,
      calculateDeliveryRate(records, itemId)
    ])
  );
}

export function retainRecentDeliveryRecords(
  tick: number,
  records: readonly DeliveryRecord[]
): DeliveryRecord[] {
  const oldestRelevantTick =
    tick - DELIVERY_RATE_WINDOW_TICKS;
  return records.filter(
    (record) => record.tick > oldestRelevantTick
  );
}
