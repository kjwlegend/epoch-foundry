import { CONTENT_CATALOG } from "@fluxloom/content";
import type { BuildingSnapshot, SimulationSnapshot } from "@fluxloom/sim";
import { describe, expect, it } from "vitest";
import {
  locateAssetTarget,
  projectAssetModule
} from "../src/application/assets/asset-module-projection";
import {
  CLOSED_ASSET_MODULE_PROJECTION,
  type AssetProjectionInput
} from "../src/application/assets/asset-module-model";
import {
  DEFAULT_ASSET_MODULE_PREFERENCES,
  togglePinnedAsset,
  updateAssetModePreferences
} from "../src/application/assets/asset-module-preferences";
import type {
  RuntimeHeadquartersStockpileView
} from "../src/application/stockpile/headquarters-stockpile-view";

describe("asset module projection", () => {
  it("projects zero data while closed", async () => {
    const result = await projectAssetModule(false, input([]));
    expect(result.projection).toBe(CLOSED_ASSET_MODULE_PROJECTION);
    expect(result.projection.materials.records).toHaveLength(0);
    expect(result.projection.productionLines.records).toHaveLength(0);
  });

  it("keeps every fact on one revision and names current items network holding", async () => {
    const carried = belt(2, 3, "item.wood");
    const result = await projectAssetModule(true, input([carried]));
    expect(result.projection.status).toBe("available");
    if (result.projection.status !== "available") return;
    const wood = result.projection.materials.records.find((item) => item.itemId === "item.wood");
    expect(wood?.networkHolding).toMatchObject({
      status: "available",
      value: { total: 1, locationCount: 1 }
    });
    expect(wood?.catalogOrdinal).toMatchObject({ status: "available", value: 1 });
    expect(wood?.era).toMatchObject({ status: "unavailable", reason: "not-modeled" });
    expect(result.projection.materials.records.find((item) =>
      item.itemId === "item.fireseed.fiber-grass")?.era).toMatchObject({
        status: "available", value: "fireseed"
      });
    expect(result.projection.materialTaxonomy.find((node) =>
      node.id === "fireseed")).toMatchObject({
        available: { status: "available", value: true }
      });
    expect(result.projection.materialTaxonomy.some((node) =>
      node.available.status !== "available")).toBe(false);
    const sourceRevisions = result.projection.materials.records.flatMap((material) =>
      [material.nameKey, material.networkHolding, material.era]
        .flatMap((fact) => fact.source.map((source) => source.revision))
    );
    expect(new Set(sourceRevisions)).toEqual(new Set([40]));
  });

  it("keeps the public Content catalog sequence so Fireseed materials lead", async () => {
    const result = await projectAssetModule(true, input([]));
    if (result.projection.status !== "available") return;
    expect(result.projection.materials.records.slice(0, 6).map((record) => ({
      id: record.itemId,
      ordinal: record.catalogOrdinal.status === "available"
        ? record.catalogOrdinal.value : null
    }))).toEqual([
      { id: "item.wood", ordinal: 1 },
      { id: "item.fireseed.fiber-grass", ordinal: 2 },
      { id: "item.fireseed.river-clay", ordinal: 3 },
      { id: "item.fireseed.flint", ordinal: 4 },
      { id: "item.fireseed.moss-gel", ordinal: 5 },
      { id: "item.fireseed.salt-crystal", ordinal: 6 }
    ]);
  });

  it("never treats cumulative delivery as current network holding", async () => {
    const base = input([]);
    const result = await projectAssetModule(true, {
      ...base,
      snapshot: {
        ...base.snapshot,
        delivered: 99_999,
        deliveredByItem: { "item.wood": 99_999 }
      }
    });
    if (result.projection.status !== "available") return;
    const wood = result.projection.materials.records.find(
      (material) => material.itemId === "item.wood"
    );
    expect(wood?.networkHolding).toMatchObject({
      status: "available",
      value: { total: 0, locationCount: 0 }
    });
  });

  it("projects current inventory from HQ on-hand instead of delivery history", async () => {
    const base = input([]);
    const result = await projectAssetModule(true, {
      ...base,
      snapshot: {
        ...base.snapshot,
        delivered: 999,
        deliveredByItem: { "item.wood": 999 }
      },
      headquartersStockpile: stockpile([{
        itemId: "item.wood",
        cumulativeDelivered: 999,
        onHand: 9,
        available: 3,
        reserved: 6
      }])
    });
    if (result.projection.status !== "available") return;
    const wood = result.projection.materials.records.find(
      (material) => material.itemId === "item.wood"
    );
    expect(wood?.headquartersStockpile).toMatchObject({
      status: "available",
      value: { onHand: 9, available: 3, reserved: 6 }
    });
    expect(wood?.cumulativeDelivered).toMatchObject({
      status: "available",
      value: 999
    });
    expect(result.projection.capabilities.sorts.inventory).toMatchObject({
      status: "available",
      value: true
    });
  });

  it("invalidates structure cache on session and receiver composition changes", async () => {
    const first = await projectAssetModule(true, input([belt(1, 1, null)]));
    const session = await projectAssetModule(true, {
      ...input([belt(1, 1, null)]),
      sessionRevision: 2
    }, first.caches);
    const receiver = await projectAssetModule(true, {
      ...input([belt(1, 1, null)]),
      receiverCompositionFingerprint: "receiver.v2"
    }, first.caches);
    expect(session.caches.structure?.key).not.toBe(first.caches.structure?.key);
    expect(receiver.caches.structure?.key).not.toBe(first.caches.structure?.key);
  });

  it("reuses dynamic facts for four ticks and refreshes on the fifth", async () => {
    const first = await projectAssetModule(true, input([belt(1, 1, null)]));
    const heldWithinWindow = input([belt(1, 1, "item.wood")]);
    const withinWindow = await projectAssetModule(true, {
      ...heldWithinWindow,
      revision: 44,
      worldRevision: 44,
      civilizationRevision: 44,
      queryKey: "materials.1.3.0:44:7",
      snapshot: { ...heldWithinWindow.snapshot, tick: 44 }
    }, first.caches);
    const fifthTick = await projectAssetModule(true, {
      ...heldWithinWindow,
      revision: 45,
      worldRevision: 45,
      civilizationRevision: 45,
      queryKey: "materials.1.3.0:45:7",
      snapshot: { ...heldWithinWindow.snapshot, tick: 45 }
    }, first.caches);
    if (withinWindow.projection.status !== "available" ||
      fifthTick.projection.status !== "available") return;
    const held = (projection: typeof withinWindow.projection) =>
      projection.materials.records.find((item) => item.itemId === "item.wood")
        ?.networkHolding;
    expect(held(withinWindow.projection)).toMatchObject({
      status: "available", value: { total: 0 }
    });
    expect(held(fifthTick.projection)).toMatchObject({
      status: "available", value: { total: 1 }
    });
  });

  it("publishes no mixed-revision data and revalidates query and target keys", async () => {
    const mismatch = await projectAssetModule(true, {
      ...input([belt(2, 3, null)]),
      worldRevision: 39
    });
    expect(mismatch.projection.status).toBe("unavailable");
    expect(mismatch.projection.materials.records).toHaveLength(0);
    if (mismatch.projection.status === "closed") return;
    expect(mismatch.projection.global.worldBounds).toMatchObject({
      status: "unavailable",
      reason: "revision-mismatch"
    });

    const available = await projectAssetModule(true, input([belt(2, 3, null)]));
    if (available.projection.status !== "available") return;
    const targetKey = Object.keys(available.projection.targets)[0]!;
    expect(locateAssetTarget(available.projection, "wrong", targetKey)).toBeNull();
    expect(locateAssetTarget(available.projection,
      available.projection.queryKey, "wrong")).toBeNull();
    expect(locateAssetTarget(available.projection,
      available.projection.queryKey, targetKey)?.position).toEqual({ x: 2, y: 3 });
  });

  it("keeps Asset preferences independent by mode and out of game state", () => {
    const materials = updateAssetModePreferences(DEFAULT_ASSET_MODULE_PREFERENCES,
      "materials", { search: "wood", density: "grid" });
    const lines = updateAssetModePreferences(materials, "production-lines",
      { search: "blocked" });
    const pinned = togglePinnedAsset(lines, "material", "item.wood");
    expect(pinned.materials).toMatchObject({ search: "wood", density: "grid" });
    expect(pinned.productionLines).toMatchObject({ search: "blocked", density: "list" });
    expect(pinned.pinnedItemIds).toEqual(["item.wood"]);
  });
});

function input(buildings: readonly BuildingSnapshot[]): AssetProjectionInput {
  return {
    queryKey: "materials.1.3.0:40:7",
    revision: 40,
    worldRevision: 40,
    civilizationRevision: 40,
    sessionRevision: 1,
    seed: 42,
    receiverCompositionFingerprint: "receiver.v1",
    simulationPaused: false,
    topologyVersion: 7,
    content: CONTENT_CATALOG,
    snapshot: snapshot(buildings),
    worldBounds: { minX: -10, maxX: 10, minY: -10, maxY: 10 },
    activeEraId: "era.fireseed",
    headquarters: { x: 0, y: 0 },
    outpost: { x: 8, y: 8 },
    authoritativeEdges: [],
    pinnedItemIds: new Set(),
    pinnedLineKeys: new Set()
  };
}

function snapshot(buildings: readonly BuildingSnapshot[]): SimulationSnapshot {
  return {
    seed: 42,
    tick: 40,
    delivered: 0,
    deliveredByItem: {},
    deliveryRatePerMinute: 0,
    deliveryRatePerMinuteByItem: { "item.wood": 12 },
    progression: {
      currentObjectiveId: "objective.deliver-wood",
      completedObjectiveIds: [],
      unlockedContentIds: [],
      tutorialStepId: "tutorial.find-resource",
      currentObjective: {
        id: "objective.deliver-wood",
        kind: "delivery.total",
        itemId: "item.wood",
        progress: 0,
        goal: 10,
        finished: false
      }
    },
    buildingCounts: {},
    buildings
  };
}

function stockpile(
  balances: RuntimeHeadquartersStockpileView["balances"]
): Extract<RuntimeHeadquartersStockpileView, { status: "available" }> {
  return {
    status: "available",
    reason: null,
    revision: 40,
    balances,
    reservations: { status: "available", value: [] },
    recentTransactions: { status: "available", value: [] },
    bootstrapEntitlements: [],
    capacity: { status: "unavailable", reason: "uncapped-v1" }
  };
}

function belt(x: number, y: number, itemId: "item.wood" | null): BuildingSnapshot {
  return {
    buildingId: "building.belt",
    kind: "belt",
    position: { x, y },
    direction: 1,
    item: itemId ? { id: 1, itemId, progress: 0 } : null,
    diagnostic: {
      state: "moving",
      reason: null,
      stateSinceTick: 0,
      stateDurationTicks: 0,
      blockedTicks: 0,
      lastRejection: null,
      recipeId: null,
      theoreticalRatePerMinute: 60,
      currentRatePerMinute: 0,
      progressPermille: 0,
      remainingTicks: 0
    }
  };
}
