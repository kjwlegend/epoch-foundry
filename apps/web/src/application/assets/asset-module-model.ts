import type { ContentCatalog } from "@fluxloom/content";
import type {
  BuildingSnapshot,
  GridBounds,
  GridPosition,
  SimulationSnapshot
} from "@fluxloom/sim";
import type {
  RuntimeHeadquartersStockpileView
} from "../stockpile/headquarters-stockpile-view";

export interface SourceRef {
  readonly queryKey: string;
  readonly revision: number;
  readonly source:
    | "content"
    | "simulation"
    | "world"
    | "civilization"
    | "diagnostic"
    | "preference";
  readonly path: string;
}

export interface AvailableFact<T> {
  readonly status: "available";
  readonly value: T;
  readonly source: readonly SourceRef[];
}

export type UnavailableReason =
  | "live-query-unavailable"
  | "civilization-query-unavailable"
  | "revision-mismatch"
  | "unknown-content-id"
  | "unsafe-coordinate"
  | "overlapping-footprint"
  | "receiver-binding-mismatch"
  | "topology-inconsistent"
  | "ambiguous-focus"
  | "not-modeled"
  | "history-unavailable";

export interface UnavailableFact {
  readonly status: "unavailable";
  readonly reason: UnavailableReason;
  readonly source: readonly SourceRef[];
}

export type AssetFact<T> = AvailableFact<T> | UnavailableFact;
export type AssetModuleMode = "materials" | "production-lines";
export type AssetModuleDensity = "list" | "grid";
export type AssetSavedView =
  | "all"
  | "shortage"
  | "stopped"
  | "new"
  | "blocked"
  | "low-efficiency"
  | "pinned";

export type AssetDiagnosticStatus =
  | "invalid-input"
  | "blocked"
  | "disconnected"
  | "waiting-input"
  | "stopped"
  | "low-efficiency"
  | "running"
  | "unavailable";

export interface AssetTarget {
  readonly queryKey: string;
  readonly targetKey: string;
  readonly kind: "building" | "headquarters" | "outpost";
  readonly position: GridPosition;
}

export interface AssetLocationAmount {
  readonly target: AssetTarget;
  readonly amount: number;
}

export interface AssetNetworkHolding {
  readonly total: number;
  readonly locationCount: number;
  readonly locations: readonly AssetLocationAmount[];
}

export interface AssetHeadquartersStockpileBalance {
  readonly onHand: number;
  readonly available: number;
  readonly reserved: number;
}

export interface AssetHeldItem {
  readonly itemId: string;
  readonly amount: number;
  readonly locationCount: number;
}

export interface AssetMaterialRecord {
  readonly kind: "material";
  readonly itemId: string;
  readonly catalogOrdinal: AssetFact<number>;
  readonly targetKey: string;
  readonly domId: string;
  readonly nameKey: AssetFact<string>;
  readonly descriptionKey: AssetFact<string>;
  readonly iconAssetId: AssetFact<string>;
  readonly tags: AssetFact<readonly string[]>;
  readonly category: AssetFact<string>;
  readonly era: AssetFact<string>;
  readonly headquartersStockpile:
    AssetFact<AssetHeadquartersStockpileBalance>;
  readonly cumulativeDelivered: AssetFact<number>;
  readonly networkHolding: AssetFact<AssetNetworkHolding>;
  readonly headquartersDeliveryRatePerMinute: AssetFact<number>;
  readonly relatedRecipeIds: AssetFact<readonly string[]>;
  readonly relatedBuildingIds: AssetFact<readonly string[]>;
  readonly relatedLineProjectionKeys: AssetFact<readonly string[]>;
  readonly status: AssetFact<AssetDiagnosticStatus>;
  readonly pinned: AssetFact<boolean>;
}

export interface AssetLineEndpoint {
  readonly key: string;
  readonly kind:
    | "extractor"
    | "processor"
    | "splitter"
    | "headquarters"
    | "outpost"
    | "disconnected";
  readonly buildingId: string | null;
  readonly position: GridPosition;
}

export interface AssetLinePortPath {
  readonly sourceKey: string;
  readonly sourcePortId: string;
  readonly targetKey: string;
  readonly status: AssetAuthoritativeEdge["status"];
}

export interface AssetLineComponent {
  readonly componentKey: string;
  readonly buildingKeys: readonly string[];
  readonly endpointKeys: readonly string[];
}

export interface AssetLineRecord {
  readonly kind: "production-line";
  readonly projectionKey: string;
  readonly domId: string;
  readonly componentKey: string;
  readonly targetKey: string;
  readonly domain:
    | "extraction"
    | "material-processing"
    | "component-production"
    | "logistics"
    | "civilization-supply";
  readonly orderedPortPaths: readonly AssetLinePortPath[];
  readonly components: AssetFact<readonly AssetLineComponent[]>;
  readonly endpointKeys: readonly string[];
  readonly buildingKeys: readonly string[];
  readonly buildingIds: AssetFact<readonly string[]>;
  readonly recipeIds: AssetFact<readonly string[]>;
  readonly inputItemIds: AssetFact<readonly string[]>;
  readonly outputItemIds: AssetFact<readonly string[]>;
  readonly heldItems: AssetFact<readonly AssetHeldItem[]>;
  readonly focusPosition: AssetFact<GridPosition>;
  readonly endpoints: AssetFact<readonly AssetLineEndpoint[]>;
  readonly status: AssetFact<AssetDiagnosticStatus>;
  readonly statusEvidence: AssetFact<readonly string[]>;
  readonly bottleneck: AssetFact<string>;
  readonly throughputPerMinute: AssetFact<number>;
  readonly utilizationPermille: AssetFact<number>;
  readonly bufferDurationSeconds: AssetFact<number>;
  readonly history30m: AssetFact<readonly number[]>;
  readonly pinned: AssetFact<boolean>;
}

export interface AssetResultSet<T> {
  readonly totalResults: AssetFact<number>;
  readonly records: readonly T[];
}

export interface AssetTaxonomyNode {
  readonly id: string;
  readonly count: AssetFact<number>;
  readonly available: AssetFact<boolean>;
}

export interface AssetModuleGlobalFacts {
  readonly status: AssetFact<"ready">;
  readonly activeEraId: AssetFact<string>;
  readonly worldBounds: AssetFact<GridBounds>;
  readonly simulationPaused: AssetFact<boolean>;
  readonly unavailableReasons: readonly UnavailableReason[];
}

export interface AssetModuleCapabilities {
  readonly liveQuery: AssetFact<boolean>;
  readonly civilizationQuery: AssetFact<boolean>;
  readonly headquartersInventory: AssetFact<boolean>;
  readonly networkHolding: AssetFact<boolean>;
  readonly headquartersDeliveryRate: AssetFact<boolean>;
  readonly productionLineProjection: AssetFact<boolean>;
  readonly lineBufferDuration: AssetFact<boolean>;
  readonly history30m: AssetFact<boolean>;
  readonly lowEfficiency: AssetFact<boolean>;
  readonly savedViews: Readonly<Record<AssetSavedView, AssetFact<boolean>>>;
  readonly sorts: Readonly<Record<
    | "name"
    | "network-holding"
    | "headquarters-delivery-rate"
    | "net-change"
    | "inventory"
    | "throughput"
    | "utilization"
    | "buffer"
    | "history",
    AssetFact<boolean>
  >>;
  readonly columns: Readonly<Record<
    | "identity"
    | "category"
    | "era"
    | "inventory"
    | "network-holding"
    | "headquarters-delivery-rate"
    | "locations"
    | "related-lines"
    | "status"
    | "throughput"
    | "utilization"
    | "buffer"
    | "history",
    AssetFact<boolean>
  >>;
}

export interface AssetProjectionFreshness {
  readonly queryRevision: number;
  readonly snapshotTick: number;
  readonly topologyVersion: number;
  readonly maximumDynamicAgeTicks: 5;
  readonly state: "current" | "refreshing" | "stale";
}

export interface AssetModuleProjection {
  readonly status: "available" | "degraded" | "unavailable";
  readonly queryKey: string;
  readonly revision: number;
  readonly topologyVersion: number;
  readonly projectionKey: string;
  readonly freshness: AssetProjectionFreshness;
  readonly global: AssetModuleGlobalFacts;
  readonly capabilities: AssetModuleCapabilities;
  readonly headquartersStockpile: RuntimeHeadquartersStockpileView;
  readonly materialTaxonomy: readonly AssetTaxonomyNode[];
  readonly lineTaxonomy: readonly AssetTaxonomyNode[];
  readonly materials: AssetResultSet<AssetMaterialRecord>;
  readonly productionLines: AssetResultSet<AssetLineRecord>;
  readonly targets: Readonly<Record<string, AssetTarget>>;
  readonly source: readonly SourceRef[];
}

export interface ClosedAssetModuleProjection {
  readonly status: "closed";
  readonly queryKey: "closed";
  readonly revision: 0;
  readonly topologyVersion: 0;
  readonly projectionKey: "closed";
  readonly materials: AssetResultSet<never>;
  readonly productionLines: AssetResultSet<never>;
  readonly targets: Readonly<Record<string, never>>;
}

export type RuntimeAssetModuleProjection =
  | ClosedAssetModuleProjection
  | AssetModuleProjection;

export interface AssetAuthoritativeEdge {
  readonly sourceKey: string;
  readonly sourcePortId: string;
  readonly targetKey: string;
  readonly targetPosition: GridPosition;
  readonly status: "accepting" | "rejected" | "disconnected" | "unknown";
  readonly itemId: string | null;
  readonly reason: string | null;
}

export interface AssetProjectionInput {
  readonly queryKey: string;
  readonly revision: number;
  readonly worldRevision: number;
  readonly civilizationRevision: number | null;
  readonly sessionRevision: number;
  readonly seed: number;
  readonly receiverCompositionFingerprint: string;
  readonly topologyVersion: number;
  readonly content: ContentCatalog;
  readonly snapshot: SimulationSnapshot;
  readonly worldBounds: GridBounds;
  readonly activeEraId: string | null;
  readonly simulationPaused: boolean;
  readonly headquarters: GridPosition | null;
  readonly outpost: GridPosition | null;
  readonly authoritativeEdges: readonly AssetAuthoritativeEdge[];
  readonly pinnedItemIds: ReadonlySet<string>;
  readonly pinnedLineKeys: ReadonlySet<string>;
  readonly headquartersStockpile?: RuntimeHeadquartersStockpileView;
}

export interface AssetStructureCache {
  readonly key: string;
  readonly topologyVersion: number;
  readonly contentVersion: string;
  readonly productionLines: readonly AssetLineRecord[];
}

export interface AssetDynamicCache {
  readonly key: string;
  readonly revision: number;
  readonly heldByItem: ReadonlyMap<string, readonly AssetLocationAmount[]>;
}

export interface AssetProjectionCaches {
  readonly structure: AssetStructureCache | null;
  readonly dynamic: AssetDynamicCache | null;
}

function normalizeSources(
  sources: SourceRef | readonly SourceRef[]
): readonly SourceRef[] {
  return "queryKey" in sources ? [sources] : sources;
}

export function availableFact<T>(
  value: T,
  sources: SourceRef | readonly SourceRef[]
): AvailableFact<T> {
  return { status: "available", value, source: normalizeSources(sources) };
}

export function unavailableFact(
  reason: UnavailableReason,
  sources: SourceRef | readonly SourceRef[]
): UnavailableFact {
  return { status: "unavailable", reason, source: normalizeSources(sources) };
}

export function sourceRef(
  input: Pick<AssetProjectionInput, "queryKey" | "revision">,
  source: SourceRef["source"],
  path: string
): SourceRef {
  return { queryKey: input.queryKey, revision: input.revision, source, path };
}

export function buildingKey(
  building: Pick<BuildingSnapshot, "buildingId" | "position">
): string {
  return `${building.buildingId}@${building.position.x},${building.position.y}`;
}

export const CLOSED_ASSET_MODULE_PROJECTION: ClosedAssetModuleProjection =
  Object.freeze({
    status: "closed",
    queryKey: "closed",
    revision: 0,
    topologyVersion: 0,
    projectionKey: "closed",
    materials: Object.freeze({
      totalResults: Object.freeze({
        status: "unavailable",
        reason: "live-query-unavailable",
        source: Object.freeze([])
      }),
      records: Object.freeze([])
    }),
    productionLines: Object.freeze({
      totalResults: Object.freeze({
        status: "unavailable",
        reason: "live-query-unavailable",
        source: Object.freeze([])
      }),
      records: Object.freeze([])
    }),
    targets: Object.freeze({})
  });
