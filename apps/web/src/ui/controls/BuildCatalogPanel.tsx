import type {
  BuildCatalogNavigationAction,
  BuildCatalogNavigationState
} from "../../application/controllers/build-catalog-navigation";
import {
  projectBuildCatalogNavigation,
  type BuildCatalogNavigationView
} from "../../application/controllers/build-catalog-navigation-view";
import type {
  BuildCatalogEntryView,
  BuildCatalogProjection
} from "../../application/controllers/build-catalog-projection";
import type { ToolSelection } from "../../application/controllers/build-tool-model";
import { useTranslation } from "../../localization/localization-context";
import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState
} from "preact/hooks";
import { CatalogCategoryIcon } from "./CatalogCategoryIcon";
import {
  CatalogScrollRegion,
  type CatalogScrollStatus
} from "./CatalogScrollRegion";
import { CatalogSemanticGlyph } from "./CatalogSemanticGlyph";
import { V5CatalogVisual } from "../v5/V5CatalogVisual";
import { MaterialResourceIcon } from "../v5/MaterialResourceIcon";
import { formatResourceQuantity } from "../format-resource-quantity";
import {
  BUILD_CATALOG_BACK_ID,
  BUILD_CATALOG_PANEL_ID,
  BUILD_CATALOG_TOGGLE_ID,
  buildCatalogCategoryDomId,
  buildCatalogEntryDomId,
  buildCatalogGroupDomId
} from "./build-catalog-dom";

interface BuildCatalogPanelProps {
  readonly state: BuildCatalogNavigationState;
  readonly projection: BuildCatalogProjection;
  readonly selectedTool: ToolSelection;
  readonly onNavigate: (
    action: BuildCatalogNavigationAction
  ) => void;
  readonly onChooseBuilding: (
    entry: BuildCatalogEntryView
  ) => void;
}

export function BuildCatalogPanel({
  state,
  projection,
  selectedTool,
  onNavigate,
  onChooseBuilding
}: BuildCatalogPanelProps) {
  const t = useTranslation();
  const view = projectBuildCatalogNavigation(
    state,
    projection
  );
  const navigationKey = buildCatalogNavigationKey(state);
  const [catalogScrollStatus, setCatalogScrollStatus] =
    useState<CatalogScrollStatus | null>(null);
  const handleCatalogScrollStatus = useCallback(
    (status: CatalogScrollStatus) => setCatalogScrollStatus(status),
    []
  );
  const previousNavigation = useRef(state);
  const previousNavigationKey = useRef(navigationKey);

  useLayoutEffect(() => {
    const previous = previousNavigation.current;
    previousNavigation.current = state;
    if (previousNavigationKey.current === navigationKey) return;
    previousNavigationKey.current = navigationKey;
    const targetId = focusTargetAfterNavigation(previous, view);
    if (!targetId) return;
    document.getElementById(targetId)?.focus();
  }, [navigationKey, state, view]);

  if (view.level === "closed") return null;

  const scrollCueVisible =
    catalogScrollStatus?.navigationKey === navigationKey &&
    catalogScrollStatus.scrollable &&
    !catalogScrollStatus.atEnd;
  const breadcrumbItems = view.breadcrumbs
    .map(
    (breadcrumb, index) => (
      <span
        key={`${breadcrumb.level}-${index}`}
        aria-current={breadcrumb.current ? "page" : undefined}
      >
        {breadcrumb.nameKey
          ? t(breadcrumb.nameKey)
          : t("ui.catalog.root")}
      </span>
      )
    );
  const activeCategoryId =
    view.level === "groups" || view.level === "entries"
      ? view.category.id
      : null;

  return (
    <aside
      id={BUILD_CATALOG_PANEL_ID}
      class="build-catalog-panel build-catalog-panel--v5"
      aria-label={t("ui.catalog.aria")}
      data-catalog-level={view.level}
      data-catalog-mode="hierarchical"
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        event.stopPropagation();
        onNavigate({ type: "escape" });
      }}
    >
      <header class="build-catalog-header">
        <div class="build-catalog-heading">
          <span class="build-catalog-heading-mark" aria-hidden="true">＋</span>
          <span>
          <h2>{t("ui.catalog.title")}</h2>
            <small>{t("ui.catalog.root")}</small>
          </span>
          <kbd>B</kbd>
        </div>
        <div class="build-catalog-header-actions">
          {view.level !== "categories" ? (
            <button
              id={BUILD_CATALOG_BACK_ID}
              type="button"
              class="catalog-icon-button"
              onClick={() => onNavigate({ type: "back" })}
              aria-label={t("ui.catalog.back")}
            >
              <span aria-hidden="true">←</span>
            </button>
          ) : null}
          <button
            type="button"
            class="catalog-icon-button"
            onClick={() => onNavigate({ type: "close" })}
            aria-label={t("ui.catalog.close")}
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>
      </header>

      <nav
        class="build-catalog-breadcrumbs"
        aria-label={t("ui.catalog.breadcrumb-aria")}
        data-scroll-cue-visible={scrollCueVisible ? "true" : "false"}
      >
        <span class="build-catalog-breadcrumb-trail">{breadcrumbItems}</span>
        {scrollCueVisible ? (
          <span class="build-catalog-scroll-cue" role="status" aria-live="polite">
            <span aria-hidden="true">↓</span>
            <strong>{t("ui.catalog.more-below")}</strong>
          </span>
        ) : null}
      </nav>

      <div class="build-catalog-workbench">
        <nav class="build-catalog-category-rail" aria-label={t("ui.catalog.categories")}>
          {projection.categories.map((category) => (
            <button
              id={buildCatalogCategoryDomId(category.id)}
              type="button"
              class={`catalog-category-rail-button${
                activeCategoryId === category.id ? " is-active" : ""
              }`}
              key={category.id}
              data-category-id={category.id}
              aria-pressed={activeCategoryId === category.id}
              onClick={() =>
                onNavigate({ type: "select-category", categoryId: category.id })
              }
            >
              <CatalogCategoryIcon categoryId={category.id} />
              <strong>{t(category.nameKey)}</strong>
              <small>
                {category.groups.length}
              </small>
            </button>
          ))}
        </nav>

        <section class="build-catalog-content">
          {view.level === "categories" ? (
            <div class="build-catalog-category-overview">
              <div class="build-catalog-intro">
                <span class="eyebrow">{t("ui.catalog.categories")}</span>
                <strong>{t("ui.catalog.root")}</strong>
                <p>{t("ui.catalog.category-prompt")}</p>
              </div>
              <div class="build-catalog-overview-grid">
                {view.categories.map((category) => (
                  <button
                    type="button"
                    class="catalog-overview-card"
                    key={category.id}
                    data-category-overview-id={category.id}
                    onClick={() =>
                      onNavigate({ type: "select-category", categoryId: category.id })
                    }
                  >
                    <CatalogCategoryIcon categoryId={category.id} />
                    <span>
                      <strong>{t(category.nameKey)}</strong>
                      <small>
                        {t("ui.catalog.group-count", {
                          count: category.groups.length
                        })}
                      </small>
                    </span>
                    <span aria-hidden="true">→</span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {(view.level === "groups" || view.level === "entries") ? (
            <nav class="build-catalog-group-tabs" aria-label={t("ui.catalog.groups")}>
              {view.category.groups.map((group) => (
                <button
                  type="button"
                  class={
                    view.level === "entries" && view.group.id === group.id
                      ? "is-active"
                      : ""
                  }
                  key={group.id}
                  data-group-tab-id={group.id}
                  onClick={() => onNavigate({ type: "select-group", groupId: group.id })}
                >
                  {t(group.nameKey)}
                </button>
              ))}
            </nav>
          ) : null}

          {view.level === "groups" ? (
            <CatalogScrollRegion
              enabled
              className="build-catalog-grid build-catalog-grid--groups"
              ariaLabel={t("ui.catalog.groups")}
              navigationKey={navigationKey}
              onStatusChange={handleCatalogScrollStatus}
            >
              {view.groups.map((group) => (
                <button
                  id={buildCatalogGroupDomId(group.id)}
                  type="button"
                  class="catalog-tile catalog-group-tile"
                  key={group.id}
                  data-group-id={group.id}
                  data-empty={group.empty ? "true" : "false"}
                  onClick={() => onNavigate({ type: "select-group", groupId: group.id })}
                >
                  <span class="catalog-group-visual">
                    {group.entries[0] ? (
                      <V5CatalogVisual
                        assetSetId={group.entries[0].assetSetId}
                      >
                        <CatalogSemanticGlyph source={{ kind: "group", groupId: group.id, iconAssetId: group.iconAssetId }} />
                      </V5CatalogVisual>
                    ) : (
                      <CatalogSemanticGlyph source={{ kind: "group", groupId: group.id, iconAssetId: group.iconAssetId }} />
                    )}
                  </span>
                  <span class="catalog-group-copy">
                    <strong>{t(group.nameKey)}</strong>
                    <small>
                      {group.empty
                        ? t("ui.catalog.group-empty-short")
                        : group.entries[0]
                          ? t(group.entries[0].nameKey)
                          : t("ui.catalog.entry-count", { count: group.entries.length })}
                    </small>
                  </span>
                  <span class="catalog-group-count">
                    {t("ui.catalog.entry-count", { count: group.entries.length })}
                  </span>
                </button>
              ))}
            </CatalogScrollRegion>
          ) : null}

          {view.level === "entries" ? (
            view.entries.length > 0 ? (
              <CatalogScrollRegion
                enabled
                className="build-catalog-grid build-catalog-grid--entries"
                ariaLabel={t("ui.catalog.entries")}
                navigationKey={navigationKey}
                onStatusChange={handleCatalogScrollStatus}
              >
                {view.entries.map((entry) => (
                  <CatalogEntryCard
                    key={entry.buildingId}
                    entry={entry}
                    selected={selectedTool.type === "building" && selectedTool.buildingId === entry.buildingId}
                    onChoose={() => onChooseBuilding(entry)}
                  />
                ))}
              </CatalogScrollRegion>
            ) : (
              <div class="build-catalog-empty" role="status">
                <span aria-hidden="true">◇</span>
                <strong>{t("ui.catalog.empty-title")}</strong>
                <p>{t("ui.catalog.empty-copy")}</p>
              </div>
            )
          ) : null}
        </section>
      </div>
    </aside>
  );
}

function CatalogEntryCard({
  entry,
  selected,
  onChoose
}: {
  readonly entry: BuildCatalogEntryView;
  readonly selected: boolean;
  readonly onChoose: () => void;
}) {
  const t = useTranslation();
  const stateLabel = entry.visualStatus === "unavailable"
    ? t("ui.catalog.visual-unavailable")
    : entry.availability === "available"
      ? fundingStateLabel(entry, t)
      : entry.availability === "preview"
        ? t("ui.catalog.preview")
        : t("ui.catalog.locked");
  const objective = entry.unlockSource?.objectiveTitleKey
    ? t(entry.unlockSource.objectiveTitleKey)
    : t("ui.tools.tech-locked");
  const inputCount = entry.ports.filter(
    (port) => port.kind === "input"
  ).length;
  const outputCount = entry.ports.filter(
    (port) => port.kind === "output"
  ).length;
  const detailsId = `catalog-card-details-${entry.buildingId}`;

  return (
    <button
      id={buildCatalogEntryDomId(entry.buildingId)}
      type="button"
      class={`catalog-entry-card ${
        selected ? "is-selected" : ""
      } ${entry.selectable ? "" : "is-unavailable"}`}
      aria-pressed={selected}
      aria-disabled={!entry.selectable}
      aria-label={t("ui.catalog.card-aria", {
        building: t(entry.nameKey),
        state: stateLabel
      })}
      aria-describedby={detailsId}
      data-building-id={entry.buildingId}
      data-locked={entry.selectable ? "false" : "true"}
      data-availability={entry.availability}
      data-visual-status={entry.visualStatus}
      data-funding-status={entry.funding.status}
      data-reveal-policy={entry.revealPolicy}
      onClick={() => {
        if (entry.selectable) onChoose();
      }}
    >
      <span class="catalog-entry-visual" aria-hidden="true">
        <V5CatalogVisual
          assetSetId={entry.assetSetId}
        >
          <CatalogSemanticGlyph
            source={{
              kind: "entry",
              assetSetId: entry.assetSetId
            }}
          />
        </V5CatalogVisual>
        {entry.hotkey ? <kbd>{entry.hotkey}</kbd> : null}
      </span>
      <span class="catalog-entry-copy">
        <span class="catalog-entry-title-row">
          <strong>{t(entry.nameKey)}</strong>
          <small>{stateLabel}</small>
        </span>
        <span class="catalog-entry-description">
          {t(entry.descriptionKey)}
        </span>
        <CatalogEntryCost entry={entry} />
        <span class="catalog-entry-facts" aria-hidden="true">
          <span class="catalog-entry-footprint">
            {t("ui.catalog.footprint", {
              footprint: footprintLabel(entry.footprint)
            })}
          </span>
          <span class="catalog-entry-ports">
            <PortDiagram ports={entry.ports} />
            {t("ui.catalog.ports", {
              inputs: inputCount,
              outputs: outputCount
            })}
          </span>
        </span>
        {!entry.selectable && entry.unlockSource ? (
          <span class="catalog-entry-unlock">
            {t("ui.catalog.requires", { objective })}
          </span>
        ) : null}
      </span>
      <span class="catalog-entry-state-mark" aria-hidden="true">
        {entry.selectable ? "→" : "◇"}
      </span>
      <span id={detailsId} class="catalog-entry-a11y-details">
        {t("ui.catalog.footprint", {
          footprint: footprintLabel(entry.footprint)
        })}
        {"; "}
        {t("ui.catalog.ports", {
          inputs: inputCount,
          outputs: outputCount
        })}
        {!entry.selectable
          ? `; ${t("ui.catalog.requires", { objective })}`
          : ""}
      </span>
    </button>
  );
}

function fundingStateLabel(
  entry: BuildCatalogEntryView,
  t: ReturnType<typeof useTranslation>
): string {
  switch (entry.funding.status) {
    case "bootstrap":
      return t("ui.catalog.bootstrap-available");
    case "affordable":
      return t("ui.catalog.available");
    case "insufficient-stock":
      return t("ui.catalog.insufficient-stock");
    case "unavailable":
      return t("ui.catalog.funding-unavailable");
    case "technology-locked":
      return t("ui.catalog.locked");
  }
}

function CatalogEntryCost({
  entry
}: {
  readonly entry: BuildCatalogEntryView;
}) {
  const t = useTranslation();
  const funding = entry.funding;
  return (
    <span
      class={`catalog-entry-cost is-${funding.status}`}
      data-funding-status={funding.status}
      data-payable={String(funding.payable)}
    >
      {funding.status === "bootstrap" ? (
        <strong class="catalog-entry-bootstrap">
          {t("ui.catalog.bootstrap-free", {
            count: funding.bootstrapRemaining
          })}
        </strong>
      ) : null}
      {funding.lines.length > 0 ? funding.lines.map((line) => {
        const availableValue = line.available.status === "available"
          ? line.available.value
          : "—";
        const onHandValue = line.onHand.status === "available"
          ? line.onHand.value
          : "—";
        const reservedValue = line.reserved.status === "available"
          ? line.reserved.value
          : "—";
        const shortageValue = line.shortage.status === "available"
          ? line.shortage.value
          : "—";
        const available = typeof availableValue === "number"
          ? formatResourceQuantity(availableValue) : availableValue;
        const onHand = typeof onHandValue === "number"
          ? formatResourceQuantity(onHandValue) : onHandValue;
        const reserved = typeof reservedValue === "number"
          ? formatResourceQuantity(reservedValue) : reservedValue;
        const shortage = typeof shortageValue === "number"
          ? formatResourceQuantity(shortageValue) : shortageValue;
        return (
          <span
            class={`catalog-cost-line${
              typeof shortageValue === "number" && shortageValue > 0
                ? " has-shortage"
                : ""
            }`}
            data-item-id={line.itemId}
            data-required={line.required}
            data-on-hand={onHandValue}
            data-available={availableValue}
            data-reserved={reservedValue}
            data-shortage={shortageValue}
            aria-label={t("ui.catalog.cost-line", {
              item: t(line.nameKey),
              required: formatResourceQuantity(line.required),
              onHand,
              available,
              reserved,
              shortage
            })}
            key={line.itemId}
          >
            <MaterialResourceIcon
              tone="frontier"
              iconAssetId={line.iconAssetId}
              label={t(line.nameKey)}
              displaySize={18}
            />
            <span aria-hidden="true">
              <strong>{formatResourceQuantity(line.required)}</strong>
              <small>{available}</small>
            </span>
          </span>
        );
      }) : (
        <span class="catalog-cost-unavailable">
          {t("ui.catalog.cost-unavailable")}
        </span>
      )}
    </span>
  );
}

function buildCatalogNavigationKey(
  state: BuildCatalogNavigationState
): string {
  switch (state.level) {
    case "closed":
    case "categories":
      return state.level;
    case "groups":
      return `${state.level}:${state.categoryId}`;
    case "entries":
      return `${state.level}:${state.categoryId}:${state.groupId}`;
  }
}

function focusTargetAfterNavigation(
  previous: BuildCatalogNavigationState,
  current: BuildCatalogNavigationView
): string | null {
  if (current.level === "closed") return BUILD_CATALOG_TOGGLE_ID;

  if (previous.level === "groups" && current.level === "categories") {
    return buildCatalogCategoryDomId(previous.categoryId);
  }
  if (previous.level === "entries" && current.level === "groups") {
    return buildCatalogGroupDomId(previous.groupId);
  }

  switch (current.level) {
    case "categories":
      return current.categories[0]
        ? buildCatalogCategoryDomId(current.categories[0].id)
        : null;
    case "groups":
      return current.groups[0]
        ? buildCatalogGroupDomId(current.groups[0].id)
        : BUILD_CATALOG_BACK_ID;
    case "entries": {
      const firstAvailable = current.entries.find(
        (entry) => entry.selectable
      );
      return firstAvailable
        ? buildCatalogEntryDomId(firstAvailable.buildingId)
        : BUILD_CATALOG_BACK_ID;
    }
  }
}

function PortDiagram({
  ports
}: {
  readonly ports: BuildCatalogEntryView["ports"];
}) {
  return (
    <span class="catalog-port-diagram">
      {ports.map((port, index) => (
        <i
          key={`${port.kind}-${index}`}
          class={`catalog-entry-port-mark is-${port.kind}`}
        />
      ))}
    </span>
  );
}

function footprintLabel(
  footprint: BuildCatalogEntryView["footprint"]
): string {
  const rights = footprint.map(({ right }) => right);
  const backs = footprint.map(({ back }) => back);
  return `${
    Math.max(...rights) - Math.min(...rights) + 1
  }×${Math.max(...backs) - Math.min(...backs) + 1}`;
}
