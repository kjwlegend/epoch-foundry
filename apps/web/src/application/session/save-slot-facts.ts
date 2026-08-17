import type {
  CivilizationSnapshot,
  DeliveredByItem,
  SimulationSummarySnapshot
} from "@fluxloom/sim";

/**
 * Facts shown by the settings workbench are a read-only projection of
 * validated public snapshots. They never become save metadata or inventory.
 */
export interface SaveFacts {
  /** Authoritative simulation time, projected from summarySnapshot.tick. */
  readonly durationSeconds: number;
  /** Number of placed building nodes, projected from buildingCounts. */
  readonly buildingNodeCount: number;
  /** Delivered resource totals; this is explicitly not inventory. */
  readonly resourceTotals: DeliveredByItem;
  /** Current civilization era from the validated public query, when present. */
  readonly civilizationEraId: string | null;
}

export function saveFactsFromSnapshots(
  summary: SimulationSummarySnapshot,
  civilization: CivilizationSnapshot | null,
  ticksPerSecond: number
): SaveFacts {
  const safeTicksPerSecond =
    Number.isFinite(ticksPerSecond) && ticksPerSecond > 0
      ? ticksPerSecond
      : 20;
  const tick = Number.isSafeInteger(summary.tick)
    ? Math.max(0, summary.tick)
    : 0;
  let buildingNodeCount = 0;
  for (const count of Object.values(summary.buildingCounts)) {
    if (typeof count !== "number" || !Number.isSafeInteger(count)) {
      continue;
    }
    buildingNodeCount += Math.max(0, count);
  }
  const resourceTotals: Record<string, number> = {};
  for (const [itemId, amount] of Object.entries(
    summary.deliveredByItem
  )) {
    if (typeof amount !== "number" || !Number.isFinite(amount)) {
      continue;
    }
    resourceTotals[itemId] = Math.max(0, Math.floor(amount));
  }
  return {
    durationSeconds: tick / safeTicksPerSecond,
    buildingNodeCount,
    resourceTotals,
    civilizationEraId: civilization?.activeEraId ?? null
  };
}
