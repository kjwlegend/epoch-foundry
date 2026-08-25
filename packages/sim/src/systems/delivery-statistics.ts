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
  const counts = new Map<ItemId, number>();
  for (const record of records) {
    counts.set(record.itemId, (counts.get(record.itemId) ?? 0) + 1);
  }
  return ratesForCounts(counts, content);
}

export function retainRecentDeliveryRecords(
  tick: number,
  records: readonly DeliveryRecord[]
): DeliveryRecord[] {
  const oldestRelevantTick =
    tick - DELIVERY_RATE_WINDOW_TICKS;
  let firstRelevant = 0;
  let upper = records.length;
  while (firstRelevant < upper) {
    const middle = (firstRelevant + upper) >>> 1;
    if ((records[middle]?.tick ?? Number.POSITIVE_INFINITY) <= oldestRelevantTick) {
      firstRelevant = middle + 1;
    } else {
      upper = middle;
    }
  }
  return records.slice(firstRelevant).map((record) => ({ ...record }));
}

/**
 * Tick-bucketed rolling delivery window. Clones copy only the fixed bucket
 * table and aggregate counters; records inside untouched ticks remain shared
 * until their bucket is written. Persistence still receives the canonical,
 * ordered DeliveryRecord array, so Save bytes and replay semantics do not
 * change.
 */
export class DeliveryStatisticsRing {
  private readonly buckets: DeliveryRecord[][];
  private readonly bucketTicks: Int32Array;
  private readonly totals: Map<ItemId, number>;
  private readonly writableBucketIndexes = new Set<number>();
  private currentTick: number;

  private constructor(
    buckets?: DeliveryRecord[][],
    bucketTicks?: Int32Array,
    totals?: Map<ItemId, number>,
    currentTick = 0
  ) {
    this.buckets = buckets ?? Array.from(
      { length: DELIVERY_RATE_WINDOW_TICKS },
      () => []
    );
    this.bucketTicks = bucketTicks ?? new Int32Array(
      DELIVERY_RATE_WINDOW_TICKS
    ).fill(-1);
    this.totals = totals ?? new Map();
    this.currentTick = currentTick;
  }

  static empty(currentTick = 0): DeliveryStatisticsRing {
    return new DeliveryStatisticsRing(undefined, undefined, undefined, currentTick);
  }

  static fromRecords(
    records: readonly DeliveryRecord[],
    currentTick: number
  ): DeliveryStatisticsRing {
    const ring = DeliveryStatisticsRing.empty(Math.max(0, currentTick));
    const oldestRelevantTick = currentTick - DELIVERY_RATE_WINDOW_TICKS;
    for (const record of records) {
      if (record.tick <= oldestRelevantTick || record.tick > currentTick) continue;
      ring.writeRecord(record);
    }
    return ring;
  }

  clone(): DeliveryStatisticsRing {
    return new DeliveryStatisticsRing(
      [...this.buckets],
      new Int32Array(this.bucketTicks),
      new Map(this.totals),
      this.currentTick
    );
  }

  advanceTo(tick: number): void {
    if (!Number.isSafeInteger(tick) || tick < this.currentTick) {
      throw new Error("Delivery statistics tick must advance monotonically");
    }
    const delta = tick - this.currentTick;
    if (delta >= DELIVERY_RATE_WINDOW_TICKS) {
      this.totals.clear();
      this.bucketTicks.fill(-1);
      for (let index = 0; index < this.buckets.length; index += 1) {
        this.buckets[index] = [];
      }
    } else {
      for (let candidate = this.currentTick + 1; candidate <= tick; candidate += 1) {
        this.expireBucket(candidate % DELIVERY_RATE_WINDOW_TICKS);
      }
    }
    this.currentTick = tick;
  }

  record(tick: number, itemId: ItemId): void {
    if (tick !== this.currentTick) {
      throw new Error("Delivery record tick must match the active statistics tick");
    }
    this.writeRecord({ tick, itemId });
  }

  rates(content: SimulationContent): DeliveredByItem {
    return ratesForCounts(this.totals, content);
  }

  records(): DeliveryRecord[] {
    return this.buckets
      .map((records, index) => ({ tick: this.bucketTicks[index] ?? -1, records }))
      .filter(({ tick }) => tick >= 0 && tick > this.currentTick - DELIVERY_RATE_WINDOW_TICKS)
      .sort((first, second) => first.tick - second.tick)
      .flatMap(({ records }) => records.map((record) => ({ ...record })));
  }

  private writeRecord(record: DeliveryRecord): void {
    const index = record.tick % DELIVERY_RATE_WINDOW_TICKS;
    const bucketTick = this.bucketTicks[index] ?? -1;
    if (bucketTick !== record.tick) {
      this.expireBucket(index);
      this.bucketTicks[index] = record.tick;
      this.buckets[index] = [];
    } else if (!this.writableBucketIndexes.has(index)) {
      this.buckets[index] = [...(this.buckets[index] ?? [])];
    }
    this.writableBucketIndexes.add(index);
    this.buckets[index]!.push({ ...record });
    this.totals.set(record.itemId, (this.totals.get(record.itemId) ?? 0) + 1);
  }

  private expireBucket(index: number): void {
    for (const record of this.buckets[index] ?? []) {
      const remaining = (this.totals.get(record.itemId) ?? 0) - 1;
      if (remaining > 0) this.totals.set(record.itemId, remaining);
      else this.totals.delete(record.itemId);
    }
    this.buckets[index] = [];
    this.bucketTicks[index] = -1;
  }
}

function ratesForCounts(
  counts: ReadonlyMap<ItemId, number>,
  content: SimulationContent
): DeliveredByItem {
  return Object.fromEntries(content.itemIds.map((itemId) => [
    itemId,
    Math.round(
      ((counts.get(itemId) ?? 0) * 60 * TICKS_PER_SECOND) /
        DELIVERY_RATE_WINDOW_TICKS
    )
  ]));
}
