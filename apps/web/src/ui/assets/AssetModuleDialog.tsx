import { CONTENT_CATALOG } from "@fluxloom/content";
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import type {
  AssetLineRecord,
  AssetMaterialRecord,
  AssetModuleMode,
  AssetSavedView,
  RuntimeAssetModuleProjection
} from "../../application/assets/asset-module-model";
import {
  DEFAULT_ASSET_MODULE_PREFERENCES,
  readAssetModulePreferences,
  togglePinnedAsset,
  updateAssetModePreferences,
  writeAssetModulePreferences,
  type AssetModePreferences,
  type AssetModulePreferences,
  type AssetModuleSort
} from "../../application/assets/asset-module-preferences";
import {
  useLocale,
  useTranslation
} from "../../localization/localization-context";
import { translate } from "../../localization/messages";
import {
  MaterialResourceIcon,
  type MaterialResourceTone
} from "../v5/MaterialResourceIcon";
import { AssetVirtualResultList } from "./AssetVirtualResultList";
import { useV5AssetModuleManifest } from "./v5-asset-module-manifest";
import { formatResourceQuantity } from "../format-resource-quantity";

type AssetRecord = AssetMaterialRecord | AssetLineRecord;

export function AssetModuleDialog({
  open,
  projection,
  paused,
  assetShortcut,
  pauseShortcut,
  onClose,
  onLocate
}: {
  readonly open: boolean;
  readonly projection: RuntimeAssetModuleProjection;
  readonly paused: boolean;
  readonly assetShortcut: string;
  readonly pauseShortcut: string;
  readonly onClose: () => void;
  readonly onLocate: (queryKey: string, targetKey: string) => void;
}) {
  const t = useTranslation();
  const locale = useLocale();
  const assets = useV5AssetModuleManifest(open);
  const dialog = useRef<HTMLDialogElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [detailLayer, setDetailLayer] = useState<"recipes" | null>(null);
  const [resultWindow, setResultWindow] = useState({ first: 0, last: 0, total: 0 });
  const [preferences, setPreferences] = useState<AssetModulePreferences>(() =>
    typeof localStorage === "undefined"
      ? DEFAULT_ASSET_MODULE_PREFERENCES
      : readAssetModulePreferences(localStorage));
  const mode = preferences.mode;
  const modePreferences = preferencesForMode(preferences, mode);

  const persistMode = (
    update: Partial<AssetModePreferences>,
    targetMode: AssetModuleMode = mode
  ) => {
    setPreferences((current) => {
      const next = updateAssetModePreferences(current, targetMode, update);
      if (typeof localStorage !== "undefined") {
        writeAssetModulePreferences(localStorage, next);
      }
      return next;
    });
  };

  useEffect(() => {
    const element = dialog.current;
    if (!open || !element) return;
    returnFocus.current = document.activeElement instanceof HTMLElement
      ? document.activeElement : null;
    if (!element.open) element.showModal();
    searchRef.current?.focus();
    return () => {
      if (element.open) element.close();
      returnFocus.current?.focus();
    };
  }, [open]);

  const records = useMemo(() => {
    if (projection.status === "closed") return [];
    let source: AssetRecord[] = [...(mode === "materials"
      ? projection.materials.records
      : projection.productionLines.records)];
    const query = modePreferences.search.trim().toLocaleLowerCase();
    if (query) source = source.filter((record) =>
      searchableText(record, t).toLocaleLowerCase().includes(query));
    if (modePreferences.savedView === "blocked") source = source.filter((record) =>
      record.status.status === "available" && record.status.value === "blocked");
    if (modePreferences.savedView === "pinned") source = source.filter((record) =>
      isPinned(record, preferences));
    if (modePreferences.filterIds.length > 0) source = source.filter((record) =>
      modePreferences.filterIds.some((id) => recordMatchesFilter(record, id)));
    return [...source].sort((left, right) =>
      compareRecords(left, right, modePreferences.sort, t));
  }, [mode, modePreferences, preferences, projection, t]);

  if (!open) return null;
  const ready = projection.status !== "closed";
  const selectedRecord = records.find((record) =>
    recordKey(record) === modePreferences.selectedKey) ?? records[0];
  const taxonomy = projection.status === "closed" ? [] :
    mode === "materials" ? projection.materialTaxonomy : projection.lineTaxonomy;
  const materialTaxonomy = taxonomy.filter((node) =>
    node.id === "all" || !ASSET_ERA_TAXONOMY.includes(node.id as AssetEraTaxonomy));
  const eraTaxonomy = mode === "materials" ? taxonomy.filter((node) =>
    ASSET_ERA_TAXONOMY.includes(node.id as AssetEraTaxonomy)) : [];
  const availableFilters = taxonomy.filter((node) =>
    node.id !== "all" && node.id !== "era" && node.available.status === "available");
  const savedViews = mode === "materials"
    ? ["all", "shortage", "stopped", "new", "pinned"] as const
    : ["all", "shortage", "stopped", "blocked", "low-efficiency", "pinned"] as const;
  const sortOptions = mode === "materials"
    ? ["default", "name", "inventory", "network-holding",
        "headquarters-delivery-rate"] as const
    : ["default", "throughput", "utilization"] as const;
  const firstVisibleRecord = records[Math.max(0, resultWindow.first - 1)];
  const visibleGroup = firstVisibleRecord
    ? "itemId" in firstVisibleRecord
      ? localizedFact(firstVisibleRecord.category, "ui.asset.taxonomy.", t)
      : taxonomyLabel(firstVisibleRecord.domain, t)
    : t("ui.asset.empty");

  return (
    <dialog
      ref={dialog}
      id="asset-module-dialog"
      class="asset-module-dialog"
      aria-labelledby="asset-module-title"
      data-manifest-status={assets.status}
      data-projection-status={projection.status}
      style={assets.status === "ready" ? assets.assets.cssVariables : undefined}
      onCancel={(event) => {
        event.preventDefault();
        if (filtersOpen) setFiltersOpen(false);
        else if (detailLayer) setDetailLayer(null);
        else if (modePreferences.search) persistMode({ search: "" });
        else onClose();
      }}
      onKeyDown={(event) => {
        if (event.key !== "/") return;
        event.preventDefault();
        searchRef.current?.focus();
      }}
    >
      <header class="asset-module-toolbar">
        <div class="asset-title-lockup"><span>{t("ui.asset.kicker")}</span>
          <h1 id="asset-module-title">{t("ui.asset.title")}</h1>
          <p>{t("ui.asset.subtitle")}</p></div>
        <span class="asset-era-badge">{projection.status === "closed"
          ? t("ui.asset.refreshing")
          : eraFact(projection.global.activeEraId, t)}</span>
        <div role="tablist" aria-label={t("ui.asset.modes")}>
          <button id="asset-mode-materials" role="tab"
            aria-selected={mode === "materials"}
            onClick={() => {
              setDetailLayer(null);
              persistMode({}, "materials");
            }}>{t("ui.asset.materials")}</button>
          <button id="asset-mode-production-lines" role="tab"
            aria-selected={mode === "production-lines"}
            onClick={() => {
              setDetailLayer(null);
              persistMode({}, "production-lines");
            }}>{t("ui.asset.lines")}</button>
        </div>
        <input id="asset-search-input" ref={searchRef} type="search"
          value={modePreferences.search} aria-label={t("ui.asset.search")}
          placeholder={t("ui.asset.search")}
          onInput={(event) => persistMode({ search: event.currentTarget.value })} />
        <button type="button" class="asset-close-button"
          aria-label={t("ui.asset.close")} onClick={onClose}><span aria-hidden="true">×</span></button>
      </header>
      <nav class="asset-saved-views" aria-label={t("ui.asset.saved-views")}>
        {savedViews.map((id) => {
          const capability = projection.status === "closed" ? null :
            projection.capabilities.savedViews[id];
          const disabled = capability?.status !== "available";
          return <button type="button" disabled={disabled}
            title={disabled ? t("ui.asset.unavailable") : undefined}
            class={modePreferences.savedView === id ? "is-active" : undefined}
            onClick={() => persistMode({ savedView: id })}
            key={id}>{t(`ui.asset.view.${id}`)}</button>;
        })}
        <button type="button" aria-expanded={filtersOpen}
          aria-controls="asset-filter-drawer"
          class={modePreferences.filterIds.length > 0 ? "is-active" : undefined}
          onClick={() => setFiltersOpen((current) => !current)}>
          {t("ui.asset.filters")} {modePreferences.filterIds.length > 0
            ? `(${modePreferences.filterIds.length})` : ""}
        </button>
        <select aria-label={t("ui.asset.sort")} value={modePreferences.sort}
          onChange={(event) => persistMode({ sort: event.currentTarget.value as AssetModuleSort })}>
          {sortOptions.map((id) => <option key={id} value={id}
            disabled={!sortAvailable(projection, id)}>{t(`ui.asset.sort.${id}`)}</option>)}
        </select>
        <button type="button" disabled={mode === "production-lines"}
          title={mode === "production-lines" ? t("ui.asset.grid-lines-unavailable") : undefined}
          onClick={() => persistMode({
            density: modePreferences.density === "list" ? "grid" : "list"
          })}>{t(`ui.asset.density.${modePreferences.density}`)}</button>
        <span aria-live="polite">{ready
          ? `${records.length} ${t("ui.asset.results")}`
          : t("ui.asset.refreshing")}</span>
      </nav>
      {filtersOpen ? <div id="asset-filter-drawer" class="asset-filter-drawer">
        <strong>{t("ui.asset.filters")}</strong>
        {availableFilters.map((node) => <label key={node.id}>
          <input type="checkbox" checked={modePreferences.filterIds.includes(node.id)}
            onChange={() => persistMode({
              filterIds: toggleString(modePreferences.filterIds, node.id)
            })} />
          <span>{taxonomyLabel(node.id, t)}</span>
          <b title={fact(node.count, t)}>{compactFact(node.count)}</b>
        </label>)}
        {modePreferences.filterIds.length > 0 ? <button type="button"
          onClick={() => persistMode({ filterIds: [] })}>{t("ui.asset.clear-filters")}</button> : null}
      </div> : null}
      <div class="asset-module-body">
        <aside id="asset-taxonomy" class="asset-taxonomy" aria-label={t("ui.asset.taxonomy")}
          data-taxonomy-scrollable="true">
          <h2>{t(mode === "materials" ? "ui.asset.material-taxonomy" : "ui.asset.line-taxonomy")}</h2>
          <div class="asset-taxonomy-section" role="tree">
          {(mode === "materials" ? materialTaxonomy : taxonomy).map((node) => <button type="button" key={node.id}
            role="treeitem"
            disabled={node.available.status !== "available"}
            aria-selected={node.id === "all"
              ? modePreferences.filterIds.length === 0
              : modePreferences.filterIds.includes(node.id)}
            class={(node.id === "all" && modePreferences.filterIds.length === 0)
              || modePreferences.filterIds.includes(node.id)
              ? "is-active" : undefined}
            onClick={() => persistMode({ filterIds: node.id === "all" ? [] :
              toggleString(modePreferences.filterIds, node.id) })}>
            <span>{taxonomyLabel(node.id, t)}</span>
            <b title={fact(node.count, t)}>{compactFact(node.count)}</b>
          </button>)}
          </div>
          {eraTaxonomy.length > 0 ? <section class="asset-taxonomy-section" role="tree"
            aria-label={t("ui.asset.taxonomy-era-scope")}>
            <h3>{t("ui.asset.taxonomy-era-scope")}</h3>
            {eraTaxonomy.map((node) => <button type="button" key={node.id}
              role="treeitem"
              aria-selected={modePreferences.filterIds.includes(node.id)}
              class={modePreferences.filterIds.includes(node.id) ? "is-active" : undefined}
              onClick={() => persistMode({
                filterIds: toggleString(modePreferences.filterIds, node.id)
              })}>
              <span>{t(`ui.asset.taxonomy-era.${node.id}`)}</span>
              <b title={fact(node.count, t)}>{compactFact(node.count)}</b>
            </button>)}
          </section> : null}
        </aside>
        <main class="asset-results-panel" data-mode={mode}
          data-density={mode === "materials" ? modePreferences.density : "list"}>
          <div class="asset-results-group">
            <strong>{visibleGroup}</strong>
            <span>{resultWindow.first}–{resultWindow.last} / {resultWindow.total}</span>
          </div>
          <div class="asset-column-header" role="row">
            {(mode === "materials" ? [
              "identity", "category", "era", "inventory", "delivery",
              "locations", "related-lines", "status"
            ] : [
              "name", "io", "building", "location", "throughput",
              "utilization", "buffer", "status"
            ]).map((id) => <span role="columnheader" key={id}>
              {t(`ui.asset.column.${id}`)}
            </span>)}
          </div>
          <AssetVirtualResultList key={mode} records={records} rowKey={recordKey}
            selectedKey={modePreferences.selectedKey}
            scrollAnchorKey={modePreferences.scrollAnchorKey}
            density={mode === "materials" ? modePreferences.density : "list"}
            label={t("ui.asset.results")}
            onWindowChange={setResultWindow}
            onScrollAnchorChange={(scrollAnchorKey) => persistMode({ scrollAnchorKey })}
            onSelect={(record) => {
              setDetailLayer(null);
              persistMode({ selectedKey: recordKey(record) });
            }}
            renderRow={(record) => <AssetRecordRow record={record} t={t} locale={locale}
              density={mode === "materials" ? modePreferences.density : "list"} />} />
        </main>
        <aside id="asset-inspector" class="asset-inspector" aria-label={t("ui.asset.details")}>
          {selectedRecord ? <>
            <span class="asset-inspector-kicker">{t("ui.asset.details")}</span>
            {"itemId" in selectedRecord
              ? <AssetMaterialHero record={selectedRecord} t={t} />
              : <h2>{taxonomyLabel(selectedRecord.domain, t)}</h2>}
            <code>{recordKey(selectedRecord)}</code>
            {"itemId" in selectedRecord ? <>
              <Fact label={t("ui.asset.stock-on-hand")}
                value={selectedRecord.headquartersStockpile.status === "available"
                  ? selectedRecord.headquartersStockpile.value.onHand : "—"} />
              <Fact label={t("ui.asset.stock-available")}
                value={selectedRecord.headquartersStockpile.status === "available"
                  ? selectedRecord.headquartersStockpile.value.available : "—"} />
              <Fact label={t("ui.asset.stock-reserved")}
                value={selectedRecord.headquartersStockpile.status === "available"
                  ? selectedRecord.headquartersStockpile.value.reserved : "—"} />
              <Fact label={t("ui.asset.stock-allocations")}
                value={stockpileReservationSummary(
                  projection,
                  selectedRecord.itemId,
                  t
                )} />
              <Fact label={t("ui.asset.stock-recent-transactions")}
                value={stockpileTransactionSummary(
                  projection,
                  selectedRecord.itemId,
                  t
                )} />
              <Fact label={t("ui.asset.stock-capacity")}
                value={t("ui.asset.stock-capacity-unavailable")} />
              <Fact label={t("ui.asset.cumulative-delivered")}
                value={resourceFact(selectedRecord.cumulativeDelivered, t)} />
              <Fact label={t("ui.asset.network-holding")} value={selectedRecord.networkHolding.status === "available" ? selectedRecord.networkHolding.value.total : "—"} />
              <Fact label={t("ui.asset.delivery-rate")} value={resourceFact(selectedRecord.headquartersDeliveryRatePerMinute, t)} />
              <Fact label={t("ui.asset.recipes")} value={fact(selectedRecord.relatedRecipeIds, t)} />
              <Fact label={t("ui.asset.buildings")}
                value={buildingLabels(selectedRecord.relatedBuildingIds, locale, t)} />
              <Fact label={t("ui.asset.related-lines")}
                value={lineKeySummary(selectedRecord.relatedLineProjectionKeys, t)} />
              {detailLayer === "recipes" ? <AssetDetailLayer
                title={t("ui.asset.recipe-list")}
                empty={t("ui.asset.no-recipes")}
                entries={recipeEntries(selectedRecord.relatedRecipeIds)} /> : null}
            </> : <>
              <Fact label={t("ui.asset.throughput")} value={resourceFact(selectedRecord.throughputPerMinute, t)} />
              <Fact label={t("ui.asset.utilization")} value={fact(selectedRecord.utilizationPermille, t)} />
              <Fact label={t("ui.asset.buffer")} value={fact(selectedRecord.bufferDurationSeconds, t)} />
              <Fact label={t("ui.asset.endpoints")} value={lineEndpoints(selectedRecord, t)} />
              <Fact label={t("ui.asset.buildings")}
                value={buildingLabels(selectedRecord.buildingIds, locale, t)} />
              <Fact label={t("ui.asset.bottleneck")} value={fact(selectedRecord.bottleneck, t)} />
              <Fact label={t("ui.asset.history")} value={fact(selectedRecord.history30m, t)} />
              {detailLayer === "recipes" ? <AssetDetailLayer
                title={t("ui.asset.recipe-list")}
                empty={t("ui.asset.no-recipes")}
                entries={recipeEntries(selectedRecord.recipeIds)} /> : null}
            </>}
            <div class="asset-inspector-actions">
            {"itemId" in selectedRecord ? null
              : <button type="button"
                disabled={selectedRecord.focusPosition.status !== "available"}
                onClick={() => onLocate(projection.queryKey, selectedRecord.targetKey)}>
                {t("ui.asset.locate")}</button>}
              <button type="button"
                disabled={recipeEntries("itemId" in selectedRecord
                  ? selectedRecord.relatedRecipeIds : selectedRecord.recipeIds).length === 0}
                title={recipeEntries("itemId" in selectedRecord
                  ? selectedRecord.relatedRecipeIds : selectedRecord.recipeIds).length === 0
                  ? t("ui.asset.no-recipes") : undefined}
                aria-expanded={detailLayer === "recipes"}
                onClick={() => setDetailLayer((current) =>
                  current === "recipes" ? null : "recipes")}>{t("ui.asset.recipe")}</button>
              <button type="button" aria-pressed={isPinned(selectedRecord, preferences)}
              onClick={() => setPreferences((current) => {
                const next = togglePinnedAsset(current,
                  "itemId" in selectedRecord ? "material" : "production-line",
                  recordKey(selectedRecord));
                if (typeof localStorage !== "undefined") {
                  writeAssetModulePreferences(localStorage, next);
                }
                return next;
              })}>{isPinned(selectedRecord, preferences)
                ? t("ui.asset.unpin") : t("ui.asset.pin")}</button>
            </div>
          </> : <p>{ready ? t("ui.asset.empty") : t("ui.asset.refreshing")}</p>}
        </aside>
      </div>
      <footer id="asset-footer-help" class="asset-footer-help">
        <span>{t("ui.asset.truth")}</span>
        <span>{paused ? t("ui.asset.paused") : t("ui.asset.running")} · {assetShortcut} {t("ui.asset.close")} · {pauseShortcut} {t("ui.asset.pause")}</span>
      </footer>
    </dialog>
  );
}

function AssetRecordRow({ record, t, locale, density }: {
  readonly record: AssetRecord;
  readonly t: (key: string) => string;
  readonly locale: "zh-CN" | "en";
  readonly density: "list" | "grid";
}) {
  if ("itemId" in record) {
    const icon = publishedIcon(record.iconAssetId.status === "available"
      ? record.iconAssetId.value : null);
    if (density === "grid") {
      const status = record.status.status === "available"
        ? localizedFact(record.status, "ui.asset.status.", t)
        : t("ui.asset.status.unavailable");
      return <div class="asset-grid-card">
        <div class="asset-grid-card__identity">{icon
          ? <MaterialResourceIcon tone={icon.tone} iconAssetId={icon.assetId}
              label={localizedName(record, t)} />
          : <span class="asset-icon-unavailable"
              aria-label={t("ui.asset.icon-unavailable")}>—</span>}
          <span><strong>{localizedName(record, t)}</strong>
            <small>{catalogOrdinal(record)} · {record.itemId}</small></span>
        </div>
        <div class="asset-grid-card__meta">
          <span>{localizedFact(record.category, "ui.asset.taxonomy.", t)}</span>
          {record.era.status === "available" ? <span>{eraFact(record.era, t)}</span> : null}
        </div>
        <dl class="asset-grid-card__facts">
          <div><dt>{t("ui.asset.stock-on-hand")}</dt>
            <dd data-asset-inventory={record.headquartersStockpile.status === "available"
              ? String(record.headquartersStockpile.value.onHand) : "unavailable"}>
              {record.headquartersStockpile.status === "available"
                ? formatResourceQuantity(record.headquartersStockpile.value.onHand)
                : "—"}</dd></div>
          <div><dt>{t("ui.asset.delivery-rate")}</dt>
            <dd>{resourceFact(record.headquartersDeliveryRatePerMinute, t)}</dd></div>
        </dl>
        <span class={`asset-grid-card__status${record.status.status === "available"
          ? ` is-${record.status.value}` : " is-unavailable"}`}>{status}</span>
      </div>;
    }
    return <>
      <span class="asset-identity">{icon
        ? <MaterialResourceIcon
            tone={icon.tone}
            iconAssetId={icon.assetId}
            label={localizedName(record, t)}
          />
        : <span class="asset-icon-unavailable" aria-label={t("ui.asset.icon-unavailable")}>—</span>}
        <span><strong>{localizedName(record, t)}</strong><small>
          {catalogOrdinal(record)} · {record.itemId}
        </small></span>
      </span>
      <span>{localizedFact(record.category, "ui.asset.taxonomy.", t)}</span>
      <span title={eraFact(record.era, t)}>{compactFact(record.era)}</span>
      <span data-asset-inventory={record.headquartersStockpile.status === "available"
        ? String(record.headquartersStockpile.value.onHand) : "unavailable"}>
        {record.headquartersStockpile.status === "available"
          ? formatResourceQuantity(record.headquartersStockpile.value.onHand)
          : "—"}
      </span>
      <span>{resourceFact(record.headquartersDeliveryRatePerMinute, t)}</span>
      <span>{record.networkHolding.status === "available" ? record.networkHolding.value.locationCount : "—"}</span>
      <span>{factCount(record.relatedLineProjectionKeys, t)}</span>
      <span title={localizedFact(record.status, "ui.asset.status.", t)}>
        {record.status.status === "available"
          ? localizedFact(record.status, "ui.asset.status.", t) : "—"}
      </span>
    </>;
  }
  return <>
    <span class="asset-identity"><span><strong>{taxonomyLabel(record.domain, t)}</strong>
      <small>{record.projectionKey.slice(-12)}</small></span></span>
    <span>{fact(record.inputItemIds, t)} → {fact(record.outputItemIds, t)}</span>
    <span>{buildingLabels(record.buildingIds, locale, t)}</span>
    <span>{positionFact(record.focusPosition, t)}</span>
    <span>{resourceFact(record.throughputPerMinute, t)}</span>
    <span>{fact(record.utilizationPermille, t)}</span>
    <span title={fact(record.bufferDurationSeconds, t)}>
      {compactFact(record.bufferDurationSeconds)}
    </span>
    <span title={localizedFact(record.status, "ui.asset.status.", t)}>
      {record.status.status === "available"
        ? localizedFact(record.status, "ui.asset.status.", t) : "—"}
    </span>
  </>;
}

function AssetMaterialHero({ record, t }: {
  readonly record: AssetMaterialRecord;
  readonly t: (key: string) => string;
}) {
  const icon = publishedIcon(record.iconAssetId.status === "available"
    ? record.iconAssetId.value : null);
  return <div class="asset-material-hero">
    {icon ? <MaterialResourceIcon
      tone={icon.tone}
      iconAssetId={icon.assetId}
      label={localizedName(record, t)}
      displaySize={64}
    /> : <span class="asset-icon-unavailable" aria-label={t("ui.asset.icon-unavailable")}>—</span>}
    <div><h2>{localizedName(record, t)}</h2>
      <span>{localizedFact(record.category, "ui.asset.taxonomy.", t)}</span></div>
  </div>;
}

const ASSET_ERA_TAXONOMY = [
  "fireseed", "frontier", "steam", "electric", "automation", "planetary", "starseed"
] as const;
type AssetEraTaxonomy = typeof ASSET_ERA_TAXONOMY[number];

function preferencesForMode(preferences: AssetModulePreferences, mode: AssetModuleMode) {
  return mode === "materials" ? preferences.materials : preferences.productionLines;
}
function recordKey(record: AssetRecord) {
  return "itemId" in record ? record.itemId : record.projectionKey;
}
function fact(
  value: { status: string; value?: unknown; reason?: string },
  t?: (key: string) => string
): string {
  if (value.status !== "available") {
    const reason = value.reason ?? "unavailable";
    return `— (${t ? t(`ui.asset.reason.${reason}`) : reason})`;
  }
  if (Array.isArray(value.value)) {
    return value.value.length > 0 ? value.value.join(", ")
      : `— (${t ? t("ui.asset.reason.not-modeled") : "not-modeled"})`;
  }
  return String(value.value ?? `— (${t ? t("ui.asset.reason.not-modeled") : "not-modeled"})`);
}
function resourceFact(
  value: { status: string; value?: unknown; reason?: string },
  t?: (key: string) => string
): string {
  return value.status === "available" && typeof value.value === "number"
    ? formatResourceQuantity(value.value)
    : fact(value, t);
}
function localizedFact(
  value: { status: string; value?: unknown; reason?: string },
  prefix: string,
  t: (key: string) => string
): string {
  return value.status === "available" && typeof value.value === "string"
    ? t(`${prefix}${value.value}`)
    : fact(value, t);
}
function eraFact(
  value: { status: string; value?: unknown; reason?: string },
  t: (key: string) => string
): string {
  if (value.status !== "available" || typeof value.value !== "string") {
    return fact(value, t);
  }
  const eraTag = value.value.replace(/^era\./, "");
  return ASSET_ERA_TAXONOMY.includes(eraTag as AssetEraTaxonomy)
    ? t(`ui.asset.taxonomy-era.${eraTag}`)
    : t(`ui.mvp.${value.value}`);
}
function taxonomyLabel(id: string, t: (key: string) => string): string {
  return t(`ui.asset.taxonomy.${id}`);
}
function factCount(
  value: { status: string; value?: readonly unknown[]; reason?: string },
  t: (key: string) => string
) {
  return value.status === "available" ? String(value.value?.length ?? 0) : fact(value, t);
}
function compactFact(value: { status: string; value?: unknown }): string {
  if (value.status !== "available") return "—";
  if (Array.isArray(value.value)) return String(value.value.length);
  return String(value.value ?? "—");
}
function positionFact(value: {
  status: string;
  value?: { readonly x: number; readonly y: number };
  reason?: string;
}, t: (key: string) => string) {
  return value.status === "available" && value.value
    ? `(${value.value.x}, ${value.value.y})`
    : fact(value, t);
}
function buildingLabels(
  value: { status: string; value?: readonly string[]; reason?: string },
  locale: "zh-CN" | "en",
  t: (key: string) => string
): string {
  if (value.status !== "available" || !value.value) return fact(value, t);
  if (value.value.length === 0) return `— (${t("ui.asset.reason.not-modeled")})`;
  return value.value.map((buildingId) => {
    const definition = CONTENT_CATALOG.buildings.find(
      (candidate) => candidate.id === buildingId
    );
    return definition ? translate(definition.nameKey, locale) : t("ui.inspector.unknown");
  }).join("、");
}
function recipeEntries(value: {
  status: string;
  value?: readonly string[];
}): readonly AssetDetailEntry[] {
  return value.status === "available"
    ? (value.value ?? []).map((recipeId) => ({ key: recipeId, label: recipeId }))
    : [];
}
function lineEndpoints(record: AssetLineRecord, t: (key: string) => string) {
  if (record.endpoints.status !== "available") return fact(record.endpoints, t);
  return record.endpoints.value.map((endpoint) =>
    `${endpoint.kind} (${endpoint.position.x}, ${endpoint.position.y})`
  ).join("; ") || `— (${t("ui.asset.reason.not-modeled")})`;
}
function lineKeySummary(value: {
  status: string;
  value?: readonly string[];
  reason?: string;
}, t: (key: string) => string) {
  if (value.status !== "available") return fact(value, t);
  return value.value?.length
    ? value.value.map((key) => `…${key.slice(-12)}`).join(", ")
    : `— (${t("ui.asset.reason.not-modeled")})`;
}
function localizedName(record: AssetMaterialRecord, t: (key: string) => string) {
  return record.nameKey.status === "available" ? t(record.nameKey.value) : fact(record.nameKey, t);
}
function searchableText(record: AssetRecord, t: (key: string) => string): string {
  if ("itemId" in record) return [localizedName(record, t), record.itemId,
    record.descriptionKey.status === "available" ? t(record.descriptionKey.value) : "",
    fact(record.tags), fact(record.relatedRecipeIds), fact(record.relatedBuildingIds)].join(" ");
  return [record.domain, record.projectionKey, fact(record.inputItemIds),
    fact(record.outputItemIds), fact(record.recipeIds), fact(record.buildingIds),
    ...record.endpointKeys].join(" ");
}
function recordMatchesFilter(record: AssetRecord, id: string): boolean {
  return "itemId" in record
    ? record.tags.status === "available" && record.tags.value.includes(id)
    : record.domain === id;
}
function isPinned(record: AssetRecord, preferences: AssetModulePreferences): boolean {
  return "itemId" in record
    ? preferences.pinnedItemIds.includes(record.itemId)
    : preferences.pinnedLineKeys.includes(record.projectionKey);
}
function compareRecords(
  left: AssetRecord,
  right: AssetRecord,
  sort: AssetModuleSort,
  t: (key: string) => string
) {
  if (sort === "network-holding" && "itemId" in left && "itemId" in right) {
    return holding(right) - holding(left) || asciiCompare(left.itemId, right.itemId);
  }
  if (sort === "inventory" && "itemId" in left && "itemId" in right) {
    return inventory(right) - inventory(left) ||
      asciiCompare(left.itemId, right.itemId);
  }
  if (sort === "headquarters-delivery-rate" && "itemId" in left && "itemId" in right) {
    return availableNumber(right.headquartersDeliveryRatePerMinute) -
      availableNumber(left.headquartersDeliveryRatePerMinute) ||
      asciiCompare(left.itemId, right.itemId);
  }
  if (sort === "throughput" && !("itemId" in left) && !("itemId" in right)) {
    return availableNumber(right.throughputPerMinute) - availableNumber(left.throughputPerMinute) ||
      asciiCompare(left.projectionKey, right.projectionKey);
  }
  if (sort === "utilization" && !("itemId" in left) && !("itemId" in right)) {
    return availableNumber(right.utilizationPermille) - availableNumber(left.utilizationPermille) ||
      asciiCompare(left.projectionKey, right.projectionKey);
  }
  if (sort === "name" && "itemId" in left && "itemId" in right) {
    return asciiCompare(localizedName(left, t), localizedName(right, t)) ||
      asciiCompare(left.itemId, right.itemId);
  }
  if (sort === "default" && "itemId" in left && "itemId" in right) {
    return availableNumber(left.catalogOrdinal) -
      availableNumber(right.catalogOrdinal) ||
      asciiCompare(left.itemId, right.itemId);
  }
  return asciiCompare(recordKey(left), recordKey(right));
}
function catalogOrdinal(record: AssetMaterialRecord): string {
  return record.catalogOrdinal.status === "available"
    ? `#${String(record.catalogOrdinal.value).padStart(3, "0")}`
    : "#—";
}
function sortAvailable(projection: RuntimeAssetModuleProjection, id: AssetModuleSort) {
  if (id === "default") return true;
  return projection.status !== "closed" && projection.capabilities.sorts[id].status === "available";
}
function stockpileReservationSummary(
  projection: RuntimeAssetModuleProjection,
  itemId: string,
  t: ReturnType<typeof useTranslation>
): string {
  if (projection.status === "closed" ||
    projection.headquartersStockpile.reservations.status !== "available") {
    return t("ui.asset.stock-query-unavailable");
  }
  const reservations = projection.headquartersStockpile.reservations.value
    .flatMap((reservation) => reservation.reservedByItem
      .filter((item) => item.itemId === itemId)
      .map((item) => ({ reservation, amount: item.amount })));
  if (reservations.length === 0) return t("ui.asset.stock-none");
  const amount = reservations.reduce((sum, entry) => sum + entry.amount, 0);
  return t("ui.asset.stock-allocation-summary", {
    amount: formatResourceQuantity(amount),
    count: reservations.length
  });
}
function stockpileTransactionSummary(
  projection: RuntimeAssetModuleProjection,
  itemId: string,
  t: ReturnType<typeof useTranslation>
): string {
  if (projection.status === "closed" ||
    projection.headquartersStockpile.recentTransactions.status !== "available") {
    return t("ui.asset.stock-query-unavailable");
  }
  const transactions = projection.headquartersStockpile.recentTransactions.value
    .filter((entry) => entry.itemId === itemId)
    .slice(-3);
  return transactions.length === 0
    ? t("ui.asset.stock-none")
    : transactions.map((entry) =>
      `${entry.kind} ${formatResourceQuantity(entry.amount)}`
    ).join(" · ");
}
function availableNumber(value: { status: string; value?: number }) {
  return value.status === "available" && typeof value.value === "number"
    ? value.value : Number.NEGATIVE_INFINITY;
}
function Fact({ label, value }: { label: string; value: unknown }) {
  return <dl><dt>{label}</dt><dd>{typeof value === "number"
    ? formatResourceQuantity(value)
    : String(value)}</dd></dl>;
}
interface AssetDetailEntry {
  readonly key: string;
  readonly label: string;
}
function AssetDetailLayer({ title, empty, entries, onActivate }: {
  readonly title: string;
  readonly empty: string;
  readonly entries: readonly AssetDetailEntry[];
  readonly onActivate?: (key: string) => void;
}) {
  return <section class="asset-detail-layer" aria-label={title}>
    <h3>{title}</h3>
    {entries.length === 0 ? <p>{empty}</p> : entries.map((entry) => onActivate
      ? <button type="button" key={entry.key}
        onClick={() => onActivate(entry.key)}>{entry.label}</button>
      : <code key={entry.key}>{entry.label}</code>)}
  </section>;
}
function holding(record: AssetMaterialRecord): number {
  return record.networkHolding.status === "available" ? record.networkHolding.value.total : 0;
}
function inventory(record: AssetMaterialRecord): number {
  return record.headquartersStockpile.status === "available"
    ? record.headquartersStockpile.value.onHand
    : Number.NEGATIVE_INFINITY;
}
function toggleString(values: readonly string[], value: string): readonly string[] {
  return values.includes(value)
    ? values.filter((candidate) => candidate !== value)
    : [...values, value].sort(asciiCompare);
}
function asciiCompare(left: string, right: string) {
  return left < right ? -1 : left > right ? 1 : 0;
}
function publishedIcon(assetId: string | null): {
  readonly assetId: string;
  readonly tone: MaterialResourceTone;
} | null {
  const tones: Readonly<Record<string, MaterialResourceTone>> = {
    "asset.item.wood.icon": "wood",
    "asset.item.fireseed.fiber-grass.icon": "fiber",
    "asset.item.fireseed.river-clay.icon": "clay",
    "asset.item.fireseed.flint.icon": "flint",
    "asset.item.fireseed.moss-gel.icon": "moss",
    "asset.item.fireseed.salt-crystal.icon": "salt",
    "asset.item.iron-ore.icon": "iron",
    "asset.item.copper-ore.icon": "copper",
    "asset.item.coal.icon": "coal",
    "asset.item.gold-ore.icon": "gold",
    "asset.item.wood-plank.icon": "plank",
    "asset.item.steam.tar-sand.icon": "tar-sand",
    "asset.item.steam.graphite.icon": "graphite",
    "asset.item.steam.sulfur-crystal.icon": "sulfur-crystal",
    "asset.item.steam.hot-spring-brine.icon": "hot-spring-brine",
    "asset.item.steam.iron-rich-clay.icon": "iron-rich-clay"
  };
  if (!assetId) return null;
  const tone = tones[assetId] ??
    ((assetId.startsWith("asset.item.frontier.") ||
      assetId.startsWith("asset.item.electric.") ||
      assetId.startsWith("asset.item.automation.")) && assetId.endsWith(".icon")
      ? "frontier"
      : null);
  return tone ? { assetId, tone } : null;
}
