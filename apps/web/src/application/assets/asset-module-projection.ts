import type { BuildingSnapshot } from "@fluxloom/sim";
import {
  availableFact,
  buildingKey,
  CLOSED_ASSET_MODULE_PROJECTION,
  sourceRef,
  unavailableFact,
  type AssetDynamicCache,
  type AssetLocationAmount,
  type AssetMaterialRecord,
  type AssetModuleProjection,
  type AssetProjectionCaches,
  type AssetProjectionInput,
  type AssetStructureCache,
  type AssetTarget,
  type RuntimeAssetModuleProjection
} from "./asset-module-model";
import {
  asciiCompare,
  lengthPrefixedCanonical,
  projectProductionLines,
  sha256ProjectionKey
} from "./production-line-projection";
import {
  UNAVAILABLE_HEADQUARTERS_STOCKPILE_VIEW
} from "../stockpile/headquarters-stockpile-view";

export interface AssetProjectionResult {
  readonly projection: RuntimeAssetModuleProjection;
  readonly caches: AssetProjectionCaches;
}

export async function projectAssetModule(
  open: boolean,
  input: AssetProjectionInput | null,
  caches: AssetProjectionCaches = { structure: null, dynamic: null }
): Promise<AssetProjectionResult> {
  if (!open || input === null) {
    return { projection: CLOSED_ASSET_MODULE_PROJECTION, caches };
  }
  if (input.revision !== input.worldRevision ||
    (input.civilizationRevision !== null &&
      input.civilizationRevision !== input.revision)) {
    return {
      projection: revisionMismatchProjection(input),
      caches
    };
  }

  const structureKey = lengthPrefixedCanonical([
    String(input.sessionRevision),
    String(input.seed),
    input.content.contentVersion,
    String(input.topologyVersion),
    input.receiverCompositionFingerprint
  ]);
  const productionLines = await projectProductionLines(
    input,
    caches.structure?.key === structureKey
      ? caches.structure.productionLines
      : []
  );
  const structure: AssetStructureCache = {
    key: structureKey,
    topologyVersion: input.topologyVersion,
    contentVersion: input.content.contentVersion,
    productionLines
  };
  const dynamicKey = lengthPrefixedCanonical([
    String(input.sessionRevision),
    String(input.seed),
    input.content.contentVersion,
    String(input.topologyVersion)
  ]);
  const heldByItem = caches.dynamic?.key === dynamicKey &&
    input.revision >= caches.dynamic.revision &&
    input.revision - caches.dynamic.revision < 5
    ? rebindHeldByItem(caches.dynamic.heldByItem, input.queryKey)
    : collectHeldByItem(input);
  const dynamic: AssetDynamicCache = {
    key: dynamicKey,
    revision: input.revision,
    heldByItem
  };
  const targets = collectTargets(input, productionLines);
  const materialRecords = projectMaterials(input, productionLines, heldByItem);
  const projectionKey = await sha256ProjectionKey(lengthPrefixedCanonical([
    "asset-module.v1",
    structureKey,
    dynamicKey,
    ...productionLines.map((line) => line.projectionKey),
    ...materialRecords.map((material) => material.itemId)
  ]));
  const simulationSource = sourceRef(input, "simulation", "snapshot");
  const worldSource = sourceRef(input, "world", "worldSnapshot");
  const civilizationSource = sourceRef(input, "civilization", "civilizationSnapshot");
  const headquartersStockpile = input.headquartersStockpile ??
    UNAVAILABLE_HEADQUARTERS_STOCKPILE_VIEW;
  const headquartersInventoryAvailable =
    headquartersStockpile.status === "available";
  const liveStatus = availableFact("ready" as const, [simulationSource, worldSource]);
  const capability = (value: boolean, source = simulationSource) =>
    availableFact(value, source);
  const unavailableCapability = (reason: "not-modeled" | "history-unavailable") =>
    unavailableFact(reason, simulationSource);
  const materials = {
    totalResults: availableFact(materialRecords.length, contentSource(input)),
    records: materialRecords
  };
  const productionLineResults = {
    totalResults: availableFact(productionLines.length, [simulationSource, worldSource]),
    records: productionLines
  };
  const projection: AssetModuleProjection = {
    status: "available",
    queryKey: input.queryKey,
    revision: input.revision,
    topologyVersion: input.topologyVersion,
    projectionKey,
    freshness: {
      queryRevision: input.revision,
      snapshotTick: input.snapshot.tick,
      topologyVersion: input.topologyVersion,
      maximumDynamicAgeTicks: 5,
      state: "current"
    },
    global: {
      status: liveStatus,
      activeEraId: input.activeEraId === null
        ? unavailableFact("civilization-query-unavailable", civilizationSource)
        : availableFact(input.activeEraId, civilizationSource),
      worldBounds: availableFact(input.worldBounds, worldSource),
      simulationPaused: availableFact(input.simulationPaused, simulationSource),
      unavailableReasons: input.activeEraId === null
        ? ["civilization-query-unavailable"] : []
    },
    capabilities: {
      liveQuery: capability(true),
      civilizationQuery: input.activeEraId === null
        ? unavailableFact("civilization-query-unavailable", civilizationSource)
        : capability(true, civilizationSource),
      headquartersInventory: headquartersInventoryAvailable
        ? capability(true)
        : unavailableFact("live-query-unavailable", simulationSource),
      networkHolding: capability(true),
      headquartersDeliveryRate: capability(true),
      productionLineProjection: capability(true, worldSource),
      lineBufferDuration: unavailableCapability("not-modeled"),
      history30m: unavailableCapability("history-unavailable"),
      lowEfficiency: unavailableCapability("not-modeled"),
      savedViews: capabilityMap({
        all: true,
        shortage: false,
        stopped: false,
        new: false,
        blocked: true,
        "low-efficiency": false,
        pinned: true
      }, simulationSource),
      sorts: capabilityMap({
        name: true,
        "network-holding": true,
        "headquarters-delivery-rate": true,
        "net-change": false,
        inventory: headquartersInventoryAvailable,
        throughput: true,
        utilization: true,
        buffer: false,
        history: false
      }, simulationSource),
      columns: capabilityMap({
        identity: true,
        category: true,
        era: true,
        inventory: headquartersInventoryAvailable,
        "network-holding": true,
        "headquarters-delivery-rate": true,
        locations: true,
        "related-lines": true,
        status: true,
        throughput: true,
        utilization: true,
        buffer: false,
        history: false
      }, simulationSource)
    },
    headquartersStockpile,
    materialTaxonomy: projectMaterialTaxonomy(input, materialRecords),
    lineTaxonomy: projectLineTaxonomy(input, productionLines),
    materials,
    productionLines: productionLineResults,
    targets,
    source: [simulationSource, worldSource, civilizationSource]
  };
  return { projection, caches: { structure, dynamic } };
}

export function locateAssetTarget(
  projection: RuntimeAssetModuleProjection,
  queryKey: string,
  targetKey: string
): AssetTarget | null {
  if (projection.status !== "available" || projection.queryKey !== queryKey) {
    return null;
  }
  const target = projection.targets[targetKey];
  return target?.queryKey === queryKey && target.targetKey === targetKey
    ? target
    : null;
}

function revisionMismatchProjection(input: AssetProjectionInput): AssetModuleProjection {
  const source = [
    sourceRef(input, "simulation", "snapshot"),
    sourceRef(input, "world", "worldSnapshot"),
    sourceRef(input, "civilization", "civilizationSnapshot")
  ];
  return {
    status: "unavailable",
    queryKey: input.queryKey,
    revision: input.revision,
    topologyVersion: input.topologyVersion,
    projectionKey: "asset-line.v1.sha256:revision-mismatch",
    freshness: {
      queryRevision: input.revision,
      snapshotTick: input.snapshot.tick,
      topologyVersion: input.topologyVersion,
      maximumDynamicAgeTicks: 5,
      state: "stale"
    },
    global: {
      status: unavailableFact("revision-mismatch", source),
      activeEraId: unavailableFact("revision-mismatch", source),
      worldBounds: unavailableFact("revision-mismatch", source),
      simulationPaused: unavailableFact("revision-mismatch", source),
      unavailableReasons: ["revision-mismatch"]
    },
    capabilities: unavailableCapabilities(source),
    headquartersStockpile: UNAVAILABLE_HEADQUARTERS_STOCKPILE_VIEW,
    materialTaxonomy: [],
    lineTaxonomy: [],
    materials: {
      totalResults: unavailableFact("revision-mismatch", source),
      records: []
    },
    productionLines: {
      totalResults: unavailableFact("revision-mismatch", source),
      records: []
    },
    targets: {},
    source
  };
}

function collectHeldByItem(
  input: AssetProjectionInput
): ReadonlyMap<string, readonly AssetLocationAmount[]> {
  const holding = new Map<string, Map<string, AssetLocationAmount>>();
  for (const building of [...input.snapshot.buildings].sort(compareBuildings)) {
    const targetKey = `building:${buildingKey(building)}`;
    const target: AssetTarget = {
      queryKey: input.queryKey,
      targetKey,
      kind: "building",
      position: building.position
    };
    const itemIds = heldItemIds(building);
    for (const itemId of itemIds) {
      const locations = holding.get(itemId) ?? new Map<string, AssetLocationAmount>();
      const current = locations.get(targetKey);
      locations.set(targetKey, {
        target,
        amount: (current?.amount ?? 0) + 1
      });
      holding.set(itemId, locations);
    }
  }
  return new Map([...holding.entries()].sort(([left], [right]) => asciiCompare(left, right))
    .map(([itemId, locations]) => [itemId, [...locations.values()]]));
}

function heldItemIds(building: BuildingSnapshot): readonly string[] {
  if (building.kind === "extractor") {
    return building.outputQueue.map((item) => item.itemId);
  }
  if (building.kind === "splitter-four-phase") {
    return [building.inputLeftItem, building.inputRightItem]
      .flatMap((item) => item ? [item.itemId] : []);
  }
  if (building.kind === "passive") return [];
  return building.item ? [building.item.itemId] : [];
}

function projectMaterials(
  input: AssetProjectionInput,
  productionLines: AssetModuleProjection["productionLines"]["records"],
  heldByItem: ReadonlyMap<string, readonly AssetLocationAmount[]>
): AssetMaterialRecord[] {
  const contentSource = sourceRef(input, "content", "catalog.items");
  const simulationSource = sourceRef(input, "simulation", "snapshot");
  const diagnosticSource = sourceRef(input, "diagnostic", "productionLines");
  const preferenceSource = sourceRef(input, "preference", "pinnedItemIds");
  const stockpile = input.headquartersStockpile ??
    UNAVAILABLE_HEADQUARTERS_STOCKPILE_VIEW;
  const stockpileSource = sourceRef(
    input,
    "simulation",
    "headquartersStockpileSnapshot"
  );
  return input.content.items.map((item, catalogIndex): AssetMaterialRecord => {
      const eraTag = materialEraTag(item.tags);
      const locations = heldByItem.get(item.id) ?? [];
      const relatedRecipes = input.content.recipes.filter((recipe) =>
        [...recipe.input, ...recipe.output].some((stack) => stack.itemId === item.id)
      ).map((recipe) => recipe.id).sort(asciiCompare);
      const relatedBuildingIds = [...new Set(relatedRecipes.flatMap((recipeId) =>
        input.content.recipes.find((recipe) => recipe.id === recipeId)
          ?.processorBuildingIds ?? []
      ))].sort(asciiCompare);
      const relatedLines = productionLines.filter((line) =>
        factContains(line.inputItemIds, item.id) ||
        factContains(line.outputItemIds, item.id) ||
        factContainsHeld(line.heldItems, item.id)
      );
      const statuses = relatedLines.flatMap((line) =>
        line.status.status === "available" ? [line.status.value] : []
      );
      const stockpileBalance = stockpile.status === "available"
        ? stockpile.balances.find((candidate) =>
            candidate.itemId === item.id)
        : null;
      return {
        kind: "material",
        itemId: item.id,
        catalogOrdinal: availableFact(catalogIndex + 1, contentSource),
        targetKey: `material:${item.id}`,
        domId: `asset-material-${domSegment(item.id)}`,
        nameKey: availableFact(item.nameKey, contentSource),
        descriptionKey: availableFact(item.descriptionKey, contentSource),
        iconAssetId: item.iconAssetId
          ? availableFact(item.iconAssetId, contentSource)
          : unavailableFact("not-modeled", contentSource),
        tags: availableFact([...item.tags].sort(asciiCompare), contentSource),
        category: item.tags[0]
          ? availableFact(item.tags[0], contentSource)
          : unavailableFact("not-modeled", contentSource),
        era: eraTag
          ? availableFact(eraTag, contentSource)
          : unavailableFact("not-modeled", contentSource),
        headquartersStockpile: stockpileBalance
          ? availableFact({
              onHand: stockpileBalance.onHand,
              available: stockpileBalance.available,
              reserved: stockpileBalance.reserved
            }, stockpileSource)
          : unavailableFact("live-query-unavailable", stockpileSource),
        cumulativeDelivered: availableFact(
          input.snapshot.deliveredByItem[item.id] ?? 0,
          simulationSource
        ),
        networkHolding: availableFact({
          total: locations.reduce((sum, location) => sum + location.amount, 0),
          locationCount: locations.length,
          locations
        }, simulationSource),
        headquartersDeliveryRatePerMinute: availableFact(
          input.snapshot.deliveryRatePerMinuteByItem[item.id] ?? 0,
          simulationSource
        ),
        relatedRecipeIds: availableFact(relatedRecipes, contentSource),
        relatedBuildingIds: availableFact(relatedBuildingIds, contentSource),
        relatedLineProjectionKeys: availableFact(
          relatedLines.map((line) => line.projectionKey).sort(asciiCompare),
          diagnosticSource
        ),
        status: statuses.length === 0
          ? unavailableFact("not-modeled", diagnosticSource)
          : availableFact(firstStatus(statuses), diagnosticSource),
        pinned: availableFact(input.pinnedItemIds.has(item.id), preferenceSource)
      };
    });
}

function collectTargets(
  input: AssetProjectionInput,
  lines: AssetModuleProjection["productionLines"]["records"]
): Readonly<Record<string, AssetTarget>> {
  const targets: Record<string, AssetTarget> = {};
  for (const building of input.snapshot.buildings) {
    const targetKey = `building:${buildingKey(building)}`;
    targets[targetKey] = {
      queryKey: input.queryKey,
      targetKey,
      kind: "building",
      position: building.position
    };
  }
  if (input.headquarters) {
    const targetKey = `headquarters:${input.headquarters.x},${input.headquarters.y}`;
    targets[targetKey] = { queryKey: input.queryKey, targetKey,
      kind: "headquarters", position: input.headquarters };
  }
  if (input.outpost) {
    const targetKey = `outpost:${input.outpost.x},${input.outpost.y}`;
    targets[targetKey] = { queryKey: input.queryKey, targetKey,
      kind: "outpost", position: input.outpost };
  }
  for (const line of lines) {
    if (line.focusPosition.status !== "available") continue;
    targets[line.targetKey] = {
      queryKey: input.queryKey,
      targetKey: line.targetKey,
      kind: "building",
      position: line.focusPosition.value
    };
  }
  return targets;
}

function factContains(
  fact: AssetModuleProjection["productionLines"]["records"][number]["inputItemIds"],
  itemId: string
): boolean {
  return fact.status === "available" && fact.value.includes(itemId);
}

function factContainsHeld(
  fact: AssetModuleProjection["productionLines"]["records"][number]["heldItems"],
  itemId: string
): boolean {
  return fact.status === "available" &&
    fact.value.some((held) => held.itemId === itemId);
}

function firstStatus(statuses: readonly string[]) {
  const priority = [
    "invalid-input", "blocked", "disconnected", "waiting-input",
    "stopped", "low-efficiency", "running", "unavailable"
  ] as const;
  return priority.find((status) => statuses.includes(status)) ?? "unavailable";
}

function contentSource(input: AssetProjectionInput) {
  return sourceRef(input, "content", "catalog");
}

function rebindHeldByItem(
  heldByItem: ReadonlyMap<string, readonly AssetLocationAmount[]>,
  queryKey: string
): ReadonlyMap<string, readonly AssetLocationAmount[]> {
  return new Map([...heldByItem.entries()].map(([itemId, locations]) => [
    itemId,
    locations.map((location) => ({
      ...location,
      target: { ...location.target, queryKey }
    }))
  ]));
}

function projectMaterialTaxonomy(
  input: AssetProjectionInput,
  materials: readonly AssetMaterialRecord[]
) {
  const source = contentSource(input);
  const tags = [...new Set(input.content.items.flatMap((item) => item.tags))]
    .sort(asciiCompare);
  return [
    { id: "all", count: availableFact(materials.length, source),
      available: availableFact(true, source) },
    ...tags.map((tag) => ({
      id: tag,
      count: availableFact(materials.filter((material) =>
        material.tags.status === "available" && material.tags.value.includes(tag)
      ).length, source),
      available: availableFact(true, source)
    }))
  ];
}

const MATERIAL_ERA_TAGS = new Set([
  "fireseed", "frontier", "steam", "electric",
  "automation", "planetary", "starseed"
]);

function materialEraTag(tags: readonly string[]): string | null {
  return tags.find((tag) => MATERIAL_ERA_TAGS.has(tag)) ?? null;
}

function projectLineTaxonomy(
  input: AssetProjectionInput,
  lines: AssetModuleProjection["productionLines"]["records"]
) {
  const source = sourceRef(input, "diagnostic", "productionLines");
  const domains = [
    "extraction", "material-processing", "component-production",
    "logistics", "civilization-supply"
  ] as const;
  return [
    { id: "all", count: availableFact(lines.length, source),
      available: availableFact(true, source) },
    ...domains.map((domain) => ({
      id: domain,
      count: availableFact(lines.filter((line) => line.domain === domain).length, source),
      available: availableFact(true, source)
    }))
  ];
}

function unavailableCapabilities(source: ReturnType<typeof sourceRef>[]) {
  const fact = unavailableFact("revision-mismatch", source);
  return {
    liveQuery: fact,
    civilizationQuery: fact,
    headquartersInventory: fact,
    networkHolding: fact,
    headquartersDeliveryRate: fact,
    productionLineProjection: fact,
    lineBufferDuration: fact,
    history30m: fact,
    lowEfficiency: fact,
    savedViews: capabilityMap({
      all: false, shortage: false, stopped: false, new: false,
      blocked: false, "low-efficiency": false, pinned: false
    }, source, "revision-mismatch"),
    sorts: capabilityMap({
      name: false, "network-holding": false,
      "headquarters-delivery-rate": false, "net-change": false,
      inventory: false, throughput: false, utilization: false,
      buffer: false, history: false
    }, source, "revision-mismatch"),
    columns: capabilityMap({
      identity: false, category: false, era: false,
      inventory: false,
      "network-holding": false, "headquarters-delivery-rate": false,
      locations: false, "related-lines": false, status: false,
      throughput: false, utilization: false, buffer: false, history: false
    }, source, "revision-mismatch")
  };
}

function capabilityMap<T extends string>(
  values: Readonly<Record<T, boolean>>,
  source: Parameters<typeof availableFact<boolean>>[1],
  unavailableReason: "revision-mismatch" | null = null
): Readonly<Record<T, ReturnType<typeof availableFact<boolean>> |
  ReturnType<typeof unavailableFact>>> {
  return Object.fromEntries(Object.entries(values).map(([key, value]) => [
    key,
    unavailableReason !== null || !value
      ? unavailableFact(unavailableReason ?? "not-modeled", source)
      : availableFact(true, source)
  ])) as Readonly<Record<T, ReturnType<typeof availableFact<boolean>> |
    ReturnType<typeof unavailableFact>>>;
}

function domSegment(value: string): string {
  return value.replace(/[^a-zA-Z0-9_-]+/g, "-");
}

function compareBuildings(left: BuildingSnapshot, right: BuildingSnapshot): number {
  return left.position.y - right.position.y ||
    left.position.x - right.position.x ||
    asciiCompare(left.buildingId, right.buildingId);
}
