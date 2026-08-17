import type {
  AssetId,
  BuildingDefinition,
  ContentCatalog,
  LocalizationKey
} from "@fluxloom/content";
import type {
  BuildingDefinitionId,
  ItemId
} from "@fluxloom/sim";

export type StockpileUnavailableReason =
  | "stockpile-query-unavailable"
  | "stockpile-revision-mismatch"
  | "stockpile-item-unavailable"
  | "content-build-cost-unavailable"
  | "content-item-unavailable";

export type StockpileFact<T> =
  | {
      readonly status: "available";
      readonly value: T;
    }
  | {
      readonly status: "unavailable";
      readonly reason: StockpileUnavailableReason;
    };

export interface RuntimeStockpileItemBalance {
  readonly itemId: ItemId;
  readonly cumulativeDelivered: number;
  readonly onHand: number;
  readonly available: number;
  readonly reserved: number;
}

export interface RuntimeStockpileReservation {
  readonly reservationId: string;
  readonly purpose: string;
  readonly targetId: string;
  readonly reservedByItem: readonly {
    readonly itemId: ItemId;
    readonly amount: number;
  }[];
  readonly status: string;
}

export interface RuntimeStockpileTransaction {
  readonly tick: number;
  readonly kind: string;
  readonly itemId: ItemId;
  readonly amount: number;
  readonly purpose: string | null;
  readonly targetId: string | null;
}

export interface RuntimeBootstrapEntitlement {
  readonly buildingId: BuildingDefinitionId;
  readonly remaining: number;
}

export type RuntimeHeadquartersStockpileView =
  | {
      readonly status: "unavailable";
      readonly reason: StockpileUnavailableReason;
      readonly revision: null;
      readonly balances: readonly RuntimeStockpileItemBalance[];
      readonly reservations: StockpileFact<
        readonly RuntimeStockpileReservation[]
      >;
      readonly recentTransactions: StockpileFact<
        readonly RuntimeStockpileTransaction[]
      >;
      readonly bootstrapEntitlements:
        readonly RuntimeBootstrapEntitlement[];
      readonly capacity: {
        readonly status: "unavailable";
        readonly reason: "uncapped-v1";
      };
    }
  | {
      readonly status: "available";
      readonly reason: null;
      readonly revision: number;
      readonly balances: readonly RuntimeStockpileItemBalance[];
      readonly reservations: StockpileFact<
        readonly RuntimeStockpileReservation[]
      >;
      readonly recentTransactions: StockpileFact<
        readonly RuntimeStockpileTransaction[]
      >;
      readonly bootstrapEntitlements:
        readonly RuntimeBootstrapEntitlement[];
      readonly capacity: {
        readonly status: "unavailable";
        readonly reason: "uncapped-v1";
      };
    };

export const UNAVAILABLE_HEADQUARTERS_STOCKPILE_VIEW:
Extract<
  RuntimeHeadquartersStockpileView,
  { status: "unavailable" }
> = Object.freeze({
  status: "unavailable",
  reason: "stockpile-query-unavailable",
  revision: null,
  balances: Object.freeze([]),
  reservations: Object.freeze({
    status: "unavailable",
    reason: "stockpile-query-unavailable"
  }),
  recentTransactions: Object.freeze({
    status: "unavailable",
    reason: "stockpile-query-unavailable"
  }),
  bootstrapEntitlements: Object.freeze([]),
  capacity: Object.freeze({
    status: "unavailable",
    reason: "uncapped-v1"
  })
});

export interface StockpileItemView {
  readonly itemId: ItemId;
  readonly nameKey: LocalizationKey;
  readonly iconAssetId: AssetId | null;
  readonly onHand: StockpileFact<number>;
  readonly available: StockpileFact<number>;
  readonly reserved: StockpileFact<number>;
}

export interface BuildCostLineView extends StockpileItemView {
  readonly required: number;
  readonly shortage: StockpileFact<number>;
}

export type BuildFundingStatus =
  | "technology-locked"
  | "bootstrap"
  | "affordable"
  | "insufficient-stock"
  | "unavailable";

export interface BuildFundingView {
  readonly status: BuildFundingStatus;
  readonly payable: boolean;
  readonly chargedThisPlacement: boolean;
  readonly bootstrapRemaining: number;
  readonly lines: readonly BuildCostLineView[];
  readonly reason: StockpileUnavailableReason | null;
}

export function projectStockpileItem(
  itemId: ItemId,
  catalog: Pick<ContentCatalog, "items">,
  stockpile: RuntimeHeadquartersStockpileView
): StockpileItemView {
  const item = catalog.items.find((candidate) => candidate.id === itemId);
  if (!item) {
    throw new Error(`Cannot project unknown stockpile item ${itemId}`);
  }
  const balance = stockpile.status === "available"
    ? stockpile.balances.find((candidate) => candidate.itemId === itemId)
    : null;
  const reason = stockpile.status === "unavailable"
    ? stockpile.reason
    : "stockpile-item-unavailable";
  return {
    itemId,
    nameKey: item.nameKey,
    iconAssetId: item.iconAssetId,
    onHand: balance ? fact(balance.onHand) : unavailable(reason),
    available: balance ? fact(balance.available) : unavailable(reason),
    reserved: balance ? fact(balance.reserved) : unavailable(reason)
  };
}

export function projectBuildFunding(
  definition: Pick<
    BuildingDefinition,
    "id" | "buildCost"
  >,
  domainUnlocked: boolean,
  catalog: Pick<ContentCatalog, "items">,
  stockpile: RuntimeHeadquartersStockpileView
): BuildFundingView {
  const cost = definition.buildCost;
  if (!cost || cost.length === 0) {
    return {
      status: "unavailable",
      payable: false,
      chargedThisPlacement: false,
      bootstrapRemaining: 0,
      lines: [],
      reason: "content-build-cost-unavailable"
    };
  }
  const lines = cost.map(({ itemId, amount }) => {
    const item = projectStockpileItem(itemId, catalog, stockpile);
    return {
      ...item,
      required: amount,
      shortage: item.available.status === "available"
        ? fact(Math.max(0, amount - item.available.value))
        : unavailable(item.available.reason)
    };
  });
  const bootstrapRemaining = stockpile.status === "available"
    ? stockpile.bootstrapEntitlements.find(
        (candidate) => candidate.buildingId === definition.id
      )?.remaining ?? 0
    : 0;
  if (!domainUnlocked) {
    return {
      status: "technology-locked",
      payable: false,
      chargedThisPlacement: false,
      bootstrapRemaining,
      lines,
      reason: null
    };
  }
  if (bootstrapRemaining > 0) {
    return {
      status: "bootstrap",
      payable: true,
      chargedThisPlacement: false,
      bootstrapRemaining,
      lines,
      reason: null
    };
  }
  if (stockpile.status === "unavailable") {
    return {
      status: "unavailable",
      payable: false,
      chargedThisPlacement: false,
      bootstrapRemaining: 0,
      lines,
      reason: stockpile.reason
    };
  }
  if (lines.some((line) =>
    line.shortage.status !== "available" || line.shortage.value > 0
  )) {
    return {
      status: "insufficient-stock",
      payable: false,
      chargedThisPlacement: false,
      bootstrapRemaining: 0,
      lines,
      reason: null
    };
  }
  return {
    status: "affordable",
    payable: true,
    chargedThisPlacement: true,
    bootstrapRemaining: 0,
    lines,
    reason: null
  };
}

function fact<T>(value: T): StockpileFact<T> {
  return { status: "available", value };
}

function unavailable(
  reason: StockpileUnavailableReason
): StockpileFact<never> {
  return { status: "unavailable", reason };
}
