import { isCurrentEraId } from "@fluxloom/content";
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

const SAVE_FACTS_SCHEMA_MIN = 8;
const SAVE_FACTS_SCHEMA_MAX = 12;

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

/**
 * Reads only the stable, player-facing catalog facts carried by V8-V12 saves.
 *
 * This is deliberately weaker than restoring a Simulation: it lets the save
 * picker describe an older content tuple without claiming that the world is
 * loadable. Callers must keep loadability as a separate fact.
 */
export function saveFactsFromSerializedCatalog(
  serialized: string,
  ticksPerSecond: number
): SaveFacts | null {
  let value: unknown;
  try {
    value = JSON.parse(serialized);
  } catch {
    return null;
  }
  if (!isRecord(value)) return null;
  if (
    !Number.isSafeInteger(value.schemaVersion) ||
    (value.schemaVersion as number) < SAVE_FACTS_SCHEMA_MIN ||
    (value.schemaVersion as number) > SAVE_FACTS_SCHEMA_MAX ||
    !Number.isSafeInteger(value.tick) ||
    (value.tick as number) < 0 ||
    !Array.isArray(value.buildings) ||
    !isRecord(value.deliveredByItem) ||
    !isCurrentEraId(value.activeEraId)
  ) {
    return null;
  }

  const resourceTotals: Record<string, number> = {};
  for (const [itemId, amount] of Object.entries(value.deliveredByItem)) {
    if (
      !itemId.startsWith("item.") ||
      typeof amount !== "number" ||
      !Number.isSafeInteger(amount) ||
      amount < 0
    ) {
      return null;
    }
    resourceTotals[itemId] = amount;
  }
  const safeTicksPerSecond =
    Number.isFinite(ticksPerSecond) && ticksPerSecond > 0
      ? ticksPerSecond
      : 20;
  return {
    durationSeconds: (value.tick as number) / safeTicksPerSecond,
    buildingNodeCount: value.buildings.length,
    resourceTotals,
    civilizationEraId: value.activeEraId
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
