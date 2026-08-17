import type {
  BuildingDefinitionId,
  ItemId
} from "@fluxloom/sim";
import {
  UNAVAILABLE_HEADQUARTERS_STOCKPILE_VIEW,
  type RuntimeHeadquartersStockpileView,
  type RuntimeStockpileReservation,
  type RuntimeStockpileTransaction,
  type StockpileUnavailableReason
} from "./headquarters-stockpile-view";

interface StockpileSnapshotPort {
  readonly capacity: null;
  readonly items: readonly {
    readonly itemId: ItemId;
    readonly cumulativeDelivered: number;
    readonly onHand: number;
    readonly available: number;
    readonly reserved: number;
  }[];
  readonly bootstrapTokens: readonly {
    readonly buildingId: BuildingDefinitionId;
    readonly available: number;
  }[];
}

interface ReservationSnapshotPort {
  readonly reservationId: string;
  readonly purpose: Readonly<Record<string, unknown>> & {
    readonly kind: string;
  };
  readonly reservedItems: readonly {
    readonly itemId: ItemId;
    readonly amount: number;
  }[];
  readonly status: string;
}

interface JournalEntryPort {
  readonly tick: number;
  readonly kind: string;
  readonly itemId: ItemId;
  readonly amount: number;
  readonly purpose?: string | null;
  readonly targetId?: string | null;
}

export interface HeadquartersStockpileRuntimePort {
  readonly headquartersStockpileSnapshot?: () => StockpileSnapshotPort;
  readonly headquartersReservationSnapshots?: () =>
    readonly ReservationSnapshotPort[];
  readonly headquartersStockpileJournalSnapshot?: () =>
    readonly JournalEntryPort[];
}

/**
 * The only Web adapter for the root-public stockpile query. Presentation code
 * receives an immutable same-revision view and never reads Simulation itself.
 */
export function readHeadquartersStockpileView(
  runtime: object,
  revision: number
): RuntimeHeadquartersStockpileView {
  const port = runtime as HeadquartersStockpileRuntimePort;
  if (!Number.isSafeInteger(revision) || revision < 0 ||
    typeof port.headquartersStockpileSnapshot !== "function") {
    return unavailable("stockpile-query-unavailable");
  }
  try {
    const snapshot = port.headquartersStockpileSnapshot();
    if (snapshot.capacity !== null) {
      return unavailable("stockpile-query-unavailable");
    }
    const seen = new Set<string>();
    const balances = snapshot.items.map((item) => {
      if (seen.has(item.itemId) ||
        !validAmount(item.cumulativeDelivered) ||
        !validAmount(item.onHand) ||
        !validAmount(item.available) ||
        !validAmount(item.reserved) ||
        item.onHand !== item.available + item.reserved) {
        throw new Error("invalid stockpile item balance");
      }
      seen.add(item.itemId);
      return Object.freeze({
        itemId: item.itemId,
        cumulativeDelivered: item.cumulativeDelivered,
        onHand: item.onHand,
        available: item.available,
        reserved: item.reserved
      });
    }).sort((left, right) => asciiCompare(left.itemId, right.itemId));
    const bootstrapEntitlements = snapshot.bootstrapTokens.map((token) => {
      if (!validAmount(token.available)) {
        throw new Error("invalid bootstrap entitlement");
      }
      return Object.freeze({
        buildingId: token.buildingId,
        remaining: token.available
      });
    }).sort((left, right) =>
      asciiCompare(left.buildingId, right.buildingId)
    );
    const reservations = typeof port.headquartersReservationSnapshots ===
      "function"
      ? availableReservations(port.headquartersReservationSnapshots())
      : unavailableFact("stockpile-query-unavailable");
    const recentTransactions =
      typeof port.headquartersStockpileJournalSnapshot === "function"
        ? availableTransactions(port.headquartersStockpileJournalSnapshot())
        : unavailableFact("stockpile-query-unavailable");
    return Object.freeze({
      status: "available",
      reason: null,
      revision,
      balances: Object.freeze(balances),
      reservations,
      recentTransactions,
      bootstrapEntitlements: Object.freeze(bootstrapEntitlements),
      capacity: Object.freeze({
        status: "unavailable",
        reason: "uncapped-v1"
      })
    });
  } catch {
    return unavailable("stockpile-query-unavailable");
  }
}

function availableReservations(
  values: readonly ReservationSnapshotPort[]
) {
  const projected: RuntimeStockpileReservation[] = values.map((value) => {
    const purpose = purposeTarget(value.purpose);
    return Object.freeze({
      reservationId: value.reservationId,
      purpose: value.purpose.kind,
      targetId: purpose,
      reservedByItem: Object.freeze(value.reservedItems.map((item) => {
        if (!validAmount(item.amount)) {
          throw new Error("invalid reservation amount");
        }
        return Object.freeze({ ...item });
      })),
      status: value.status
    });
  }).sort((left, right) => asciiCompare(
    left.reservationId,
    right.reservationId
  ));
  return Object.freeze({
    status: "available" as const,
    value: Object.freeze(projected)
  });
}

function availableTransactions(values: readonly JournalEntryPort[]) {
  const projected: RuntimeStockpileTransaction[] = values.map((entry) => {
    if (!validAmount(entry.tick) || !validAmount(entry.amount)) {
      throw new Error("invalid stockpile journal entry");
    }
    return Object.freeze({
      tick: entry.tick,
      kind: entry.kind,
      itemId: entry.itemId,
      amount: entry.amount,
      purpose: entry.purpose ?? null,
      targetId: entry.targetId ?? null
    });
  });
  return Object.freeze({
    status: "available" as const,
    value: Object.freeze(projected)
  });
}

function purposeTarget(purpose: ReservationSnapshotPort["purpose"]): string {
  for (const key of [
    "technologyId",
    "projectId",
    "upgradeId",
    "orderId"
  ] as const) {
    const value = purpose[key];
    if (typeof value === "string") return value;
  }
  const buildingId = purpose.buildingId;
  const position = purpose.position;
  if (typeof buildingId === "string" && position &&
    typeof position === "object" &&
    "x" in position && "y" in position) {
    const { x, y } = position as { readonly x: unknown; readonly y: unknown };
    if (Number.isSafeInteger(x) && Number.isSafeInteger(y)) {
      return `${buildingId}@${x},${y}`;
    }
  }
  throw new Error("invalid reservation target");
}

function unavailable(
  reason: StockpileUnavailableReason
): Extract<RuntimeHeadquartersStockpileView, { status: "unavailable" }> {
  if (reason === "stockpile-query-unavailable") {
    return UNAVAILABLE_HEADQUARTERS_STOCKPILE_VIEW;
  }
  return Object.freeze({
    status: "unavailable",
    reason,
    revision: null,
    balances: Object.freeze([]),
    reservations: unavailableFact(reason),
    recentTransactions: unavailableFact(reason),
    bootstrapEntitlements: Object.freeze([]),
    capacity: Object.freeze({
      status: "unavailable",
      reason: "uncapped-v1"
    })
  });
}

function unavailableFact(reason: StockpileUnavailableReason) {
  return Object.freeze({ status: "unavailable" as const, reason });
}

function validAmount(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 0;
}

function asciiCompare(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}
