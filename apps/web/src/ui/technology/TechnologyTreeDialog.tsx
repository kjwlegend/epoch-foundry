import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import type {
  TechnologyEquipmentPresentation,
  TechnologyGrantPresentation,
  TechnologyTreeEdge,
  TechnologyTreeModel,
  TechnologyTreeNode
} from "../../application/technology/technology-tree-model";
import { TECHNOLOGY_ERA_WIDTH } from "../../application/technology/technology-tree-model";
import { useTranslation } from "../../localization/localization-context";
import {
  MaterialResourceIcon,
  type MaterialResourceTone
} from "../v5/MaterialResourceIcon";
import { V5CatalogVisual } from "../v5/V5CatalogVisual";
import { useV5TechnologyTreeManifest } from "./v5-technology-tree-manifest";
import { formatResourceQuantity } from "../format-resource-quantity";

const MIN_ZOOM = 0.72;
const MAX_ZOOM = 1.35;

interface TechnologyTreeDialogProps {
  readonly open: boolean;
  readonly model: TechnologyTreeModel;
  readonly focusNodeId?: string | null;
  readonly technologyShortcut: string;
  readonly pauseShortcut: string;
  readonly paused: boolean;
  readonly reducedMotion: boolean;
  readonly onClose: () => void;
  readonly onSelectTechnology: (technologyId: `technology.${string}`) => void;
  readonly onPauseTechnology: (technologyId: `technology.${string}`) => void;
  readonly onAuthorizeHeadquartersConstruction?: (() => void) | undefined;
  readonly onAuthorizeOutpostConstruction?: (() => void) | undefined;
  readonly onAuthorizeEraTransition?: ((
    fromEraId: `era.${string}`,
    toEraId: `era.${string}`
  ) => void) | undefined;
}

export function TechnologyTreeDialog(props: TechnologyTreeDialogProps) {
  return <AvailableTechnologyTreeDialog {...props} model={props.model} />;
}

function AvailableTechnologyTreeDialog({
  open,
  model,
  focusNodeId = null,
  technologyShortcut,
  pauseShortcut,
  paused,
  reducedMotion,
  onClose,
  onSelectTechnology,
  onPauseTechnology,
  onAuthorizeHeadquartersConstruction,
  onAuthorizeOutpostConstruction,
  onAuthorizeEraTransition
}: {
  readonly open: boolean;
  readonly model: TechnologyTreeModel;
  readonly focusNodeId?: string | null;
  readonly technologyShortcut: string;
  readonly pauseShortcut: string;
  readonly paused: boolean;
  readonly reducedMotion: boolean;
  readonly onClose: () => void;
  readonly onSelectTechnology: (technologyId: `technology.${string}`) => void;
  readonly onPauseTechnology: (technologyId: `technology.${string}`) => void;
  readonly onAuthorizeHeadquartersConstruction?: (() => void) | undefined;
  readonly onAuthorizeOutpostConstruction?: (() => void) | undefined;
  readonly onAuthorizeEraTransition?: ((
    fromEraId: `era.${string}`,
    toEraId: `era.${string}`
  ) => void) | undefined;
}) {
  const t = useTranslation();
  const manifest = useV5TechnologyTreeManifest(open);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const dragState = useRef<{
    readonly pointerId: number;
    readonly originX: number;
    readonly originY: number;
    readonly panX: number;
    readonly panY: number;
  } | null>(null);
  const initialEraIndex = Math.max(
    0,
    model.eras.findIndex((era) => era.id === model.activeEraId)
  );
  const [selectedNodeId, setSelectedNodeId] = useState(model.selectedNodeId);
  const [eraIndex, setEraIndex] = useState(initialEraIndex);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [query, setQuery] = useState("");
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog) return;
    returnFocus.current = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
    if (!dialog.open) dialog.showModal();
    requestAnimationFrame(() => searchRef.current?.focus());
    return () => {
      if (dialog.open) dialog.close();
      returnFocus.current?.focus({ preventScroll: true });
    };
  }, [open]);

  useEffect(() => {
    if (model.nodes.some((node) => node.id === selectedNodeId)) return;
    setSelectedNodeId(model.selectedNodeId);
  }, [model, selectedNodeId]);

  const selectedNode = model.nodes.find((node) => node.id === selectedNodeId) ??
    model.nodes[0]!;
  const nodeById = useMemo(
    () => new Map(model.nodes.map((node) => [node.id, node])),
    [model.nodes]
  );
  useEffect(() => {
    if (!open || focusNodeId === null) return;
    const node = model.nodes.find((candidate) => candidate.id === focusNodeId);
    if (!node) return;
    const nextEraIndex = Math.max(
      0,
      model.eras.findIndex((era) => era.id === node.eraId)
    );
    setSelectedNodeId(node.id);
    setEraIndex(nextEraIndex);
    setPan({
      x: Math.round(590 - (node.x - nextEraIndex * TECHNOLOGY_ERA_WIDTH)),
      y: Math.round(360 - node.y)
    });
    setZoom(1);
  }, [focusNodeId, open]);
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const selectedEraId = model.eras[eraIndex]?.id ?? model.activeEraId;
  const visibleBranchIds = model.branchIdsByEra[selectedEraId] ?? [];
  const visibleBranches = model.branches.filter((branch) =>
    visibleBranchIds.includes(branch.id)
  );
  const graphTransform =
    `translate3d(${pan.x - eraIndex * TECHNOLOGY_ERA_WIDTH}px, ${pan.y}px, 0) scale(${zoom})`;
  const labelFor = (node: TechnologyTreeNode) => localizedNodeLabel(node, t);

  if (!open) return null;

  const resetView = (nextEraIndex = eraIndex) => {
    setEraIndex(nextEraIndex);
    setPan({ x: 0, y: 0 });
    setZoom(1);
  };
  const focusNode = (node: TechnologyTreeNode) => {
    setSelectedNodeId(node.id);
    const nextEraIndex = Math.max(
      0,
      model.eras.findIndex((era) => era.id === node.eraId)
    );
    setEraIndex(nextEraIndex);
    setPan({
      x: Math.round(590 - (node.x - nextEraIndex * TECHNOLOGY_ERA_WIDTH)),
      y: Math.round(360 - node.y)
    });
  };

  return (
    <dialog
      ref={dialogRef}
      id="technology-tree-dialog"
      class="technology-tree-dialog"
      aria-labelledby="technology-tree-title"
      data-manifest-status={manifest.status}
      data-technology-open="true"
      data-research-status={model.research.status}
      data-density={manifest.status === "ready"
        ? `${manifest.assets.density}x`
        : undefined}
      data-reduced-motion={String(reducedMotion)}
      style={manifest.status === "ready"
        ? manifest.assets.cssVariables
        : undefined}
      onCancel={(event) => {
        event.preventDefault();
        if (helpOpen) setHelpOpen(false);
        else if (query) setQuery("");
        else onClose();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          if (helpOpen) setHelpOpen(false);
          else if (query) setQuery("");
          else onClose();
          return;
        }
        if (event.key === "/") {
          event.preventDefault();
          searchRef.current?.focus();
          return;
        }
        if (event.target instanceof HTMLInputElement) return;
        const distance = event.shiftKey ? 120 : 42;
        if (event.key === "ArrowLeft") setPan((value) => ({ ...value, x: value.x + distance }));
        else if (event.key === "ArrowRight") setPan((value) => ({ ...value, x: value.x - distance }));
        else if (event.key === "ArrowUp") setPan((value) => ({ ...value, y: value.y + distance }));
        else if (event.key === "ArrowDown") setPan((value) => ({ ...value, y: value.y - distance }));
        else if (event.key === "+" || event.key === "=") {
          setZoom((value) => clampZoom(value + 0.1));
        } else if (event.key === "-" || event.key === "_") {
          setZoom((value) => clampZoom(value - 0.1));
        } else if (event.key === "Home") {
          event.preventDefault();
          resetView(initialEraIndex);
        } else return;
        event.preventDefault();
      }}
    >
      <header class="technology-tree-header">
        <div class="technology-tree-tabs" role="tablist" aria-label={t("ui.technology.tabs")}>
          <button type="button" role="tab" aria-selected="true">
            {t("ui.technology.tab.technology")}
          </button>
          <button type="button" role="tab" aria-selected="false" disabled
            title={t("ui.technology.upgrade-unavailable")}>
            {t("ui.technology.tab.upgrade")}
          </button>
        </div>
        <div class="technology-tree-heading">
          <span>{t("ui.technology.kicker")}</span>
          <h1 id="technology-tree-title">{t("ui.technology.title")}</h1>
          <p>
            {t("ui.technology.executable-progress", {
              current: model.completedExecutableCount,
              total: model.executableCount
            })}
            {` · ${t("ui.technology.authority-count", {
              count: model.authorityNodeCount
            })}`}
          </p>
        </div>
        <div class="technology-tree-header-actions">
          <input ref={searchRef} type="search" value={query}
            aria-label={t("ui.technology.search")}
            placeholder={t("ui.technology.search")}
            onInput={(event) => setQuery(event.currentTarget.value)} />
          <button type="button" onClick={() => focusNode(selectedNode)}>
            {t("ui.technology.locate")}
          </button>
          <button type="button" aria-expanded={helpOpen}
            onClick={() => setHelpOpen((value) => !value)}>?</button>
          <button type="button" class="technology-tree-close"
            aria-label={t("ui.technology.close")} onClick={onClose}>×</button>
        </div>
      </header>

      <nav class="technology-era-rail" aria-label={t("ui.technology.eras")}>
        {model.eras.map((era) => (
          <button key={era.id} type="button"
            class={eraIndex === era.index ? "is-active" : undefined}
            aria-current={eraIndex === era.index ? "step" : undefined}
            data-era-id={era.id}
            data-era-state={era.state}
            onClick={() => resetView(era.index)}>
            <span>{String(era.index + 1).padStart(2, "0")}</span>
            <strong>{t(eraLabelKey(era.id))}</strong>
            <small>{t(`ui.technology.era-state.${era.state}`)}</small>
          </button>
        ))}
      </nav>

      <div class="technology-tree-main">
        <section class="technology-graph-shell"
          aria-label={t("ui.technology.graph")}
          onWheel={(event) => {
            event.preventDefault();
            if (event.ctrlKey || event.metaKey) {
              setZoom((value) => clampZoom(value - event.deltaY * 0.0015));
            } else {
              setPan((value) => ({
                x: value.x - event.deltaX,
                y: value.y - event.deltaY
              }));
            }
          }}
          onPointerDown={(event) => {
            if ((event.target as Element).closest("button, input")) return;
            dragState.current = {
              pointerId: event.pointerId,
              originX: event.clientX,
              originY: event.clientY,
              panX: pan.x,
              panY: pan.y
            };
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            const drag = dragState.current;
            if (!drag || drag.pointerId !== event.pointerId) return;
            setPan({
              x: drag.panX + event.clientX - drag.originX,
              y: drag.panY + event.clientY - drag.originY
            });
          }}
          onPointerUp={(event) => {
            if (dragState.current?.pointerId === event.pointerId) {
              dragState.current = null;
              event.currentTarget.releasePointerCapture(event.pointerId);
            }
          }}
        >
          {manifest.status === "error" ? (
            <p class="technology-manifest-diagnostic" role="alert">
              {t("ui.technology.visual-unavailable")}: {manifest.error}
            </p>
          ) : null}
          {helpOpen ? (
            <div class="technology-tree-help" role="status">
              <strong>{t("ui.technology.help.title")}</strong>
              <span>{t("ui.technology.help.copy")}</span>
            </div>
          ) : null}
          <div class="technology-graph"
            data-testid="technology-graph"
            style={{
              width: `${model.graphWidth}px`,
              height: `${model.graphHeight}px`,
              transform: graphTransform
            }}>
            {model.eras.map((era) => (
              <div key={era.id} class="technology-era-field"
                data-era-state={era.state}
                style={{ left: `${era.index * TECHNOLOGY_ERA_WIDTH}px` }}>
                <span>{t(eraLabelKey(era.id))}</span>
              </div>
            ))}
            {visibleBranches.map((branch) => (
              <div key={branch.id} class="technology-branch-label"
                data-era-id={selectedEraId}
                data-branch-id={branch.id}
                style={{
                  left: `${eraIndex * TECHNOLOGY_ERA_WIDTH + 24}px`,
                  top: `${branch.y}px`
                }}>
                <span aria-hidden="true">{branchGlyph(branch.id)}</span>
                <strong>{branch.labelZhCN}</strong>
                <small>{t(branch.descriptionKey)}</small>
              </div>
            ))}
            <svg class="technology-connectors" width={model.graphWidth}
              height={model.graphHeight} aria-hidden="true">
              {model.edges.map((edge) => (
                <TechnologyConnector key={edge.id} edge={edge}
                  nodeById={nodeById} />
              ))}
            </svg>
            {model.nodes.map((node) => {
              const matches = !normalizedQuery ||
                `${labelFor(node)} ${node.id}`.toLocaleLowerCase()
                  .includes(normalizedQuery);
              return (
                <button type="button" key={node.id}
                  class={`technology-node is-${node.status} is-${node.kind}` +
                    `${selectedNodeId === node.id ? " is-selected" : ""}` +
                    `${matches ? "" : " is-search-dimmed"}`}
                  data-node-id={node.id}
                  data-branch-id={node.branchId}
                  data-node-status={node.status}
                  data-authority-tier={node.authorityTier ?? undefined}
                  data-runtime-publication={String(node.runtimePublicationAllowed)}
                  data-executable={String(node.runtimePublicationAllowed)}
                  aria-pressed={selectedNodeId === node.id}
                  aria-label={`${labelFor(node)} · ${t(`ui.technology.status.${node.status}`)}`}
                  style={{ left: `${node.x}px`, top: `${node.y}px` }}
                  onClick={() => setSelectedNodeId(node.id)}>
                  <span class="technology-node-icon" aria-hidden="true">
                    {nodeGlyph(node)}
                  </span>
                  <span class="technology-node-copy">
                    <strong>{labelFor(node)}</strong>
                    <small>{node.progress.status === "available"
                      ? `${node.progress.current} / ${node.progress.goal}`
                      : t(`ui.technology.reason.${node.statusReason}`)}</small>
                  </span>
                  <span class="technology-node-status" aria-hidden="true">
                    {statusGlyph(node.status)}
                  </span>
                </button>
              );
            })}
          </div>
          <div class="technology-pan-controls" aria-label={t("ui.technology.view-controls")}>
            <button type="button" onClick={() => setZoom((value) => clampZoom(value - 0.1))}>−</button>
            <output>{Math.round(zoom * 100)}%</output>
            <button type="button" onClick={() => setZoom((value) => clampZoom(value + 0.1))}>＋</button>
            <button type="button" onClick={() => resetView(initialEraIndex)}>
              {t("ui.technology.reset-view")}
            </button>
          </div>
        </section>

        <TechnologyInspector node={selectedNode} nodeById={nodeById} paused={paused}
          onSelectTechnology={onSelectTechnology}
          onPauseTechnology={onPauseTechnology}
          onAuthorizeHeadquartersConstruction={onAuthorizeHeadquartersConstruction}
          onAuthorizeOutpostConstruction={onAuthorizeOutpostConstruction}
          eraTransitionTargetId={nextEraId(model, selectedNode)}
          onAuthorizeEraTransition={onAuthorizeEraTransition} />
      </div>

      <footer class="technology-tree-footer">
        <div class="technology-legend" aria-label={t("ui.technology.legend")}>
          {(["completed", "researching", "blocked", "roadmap", "hold"] as const)
            .map((status) => (
              <span key={status} class={`is-${status}`}>
                <b aria-hidden="true">{statusGlyph(status)}</b>
                {t(`ui.technology.status.${status}`)}
              </span>
            ))}
          <span class="is-necessary"><b aria-hidden="true">◆</b>
            {t("ui.technology.necessary-build")}</span>
        </div>
        <p>{t("ui.technology.truth")}</p>
        <div class="technology-shortcuts">
          <span><kbd>{technologyShortcut.replace("Key", "")}</kbd> {t("ui.technology.shortcut.close")}</span>
          <span><kbd>{pauseShortcut.replace("Key", "")}</kbd> {paused
            ? t("ui.controls.resume") : t("ui.controls.pause")}</span>
          <span><kbd>Esc</kbd> {t("ui.technology.shortcut.back")}</span>
        </div>
      </footer>
    </dialog>
  );
}

function TechnologyConnector({
  edge,
  nodeById
}: {
  readonly edge: TechnologyTreeEdge;
  readonly nodeById: ReadonlyMap<string, TechnologyTreeNode>;
}) {
  const from = nodeById.get(edge.fromId);
  const to = nodeById.get(edge.toId);
  if (!from || !to) return null;
  const startX = from.x + (from.kind === "era-gate"
    ? 64
    : from.kind === "necessary-build" ? 66 : 58);
  const startY = from.y + (from.kind === "era-gate"
    ? 64
    : from.kind === "necessary-build" ? 32 : 29);
  const endX = to.x + (to.kind === "era-gate" ? 64 : 4);
  const endY = to.y + (to.kind === "era-gate"
    ? 64
    : to.kind === "necessary-build" ? 32 : 29);
  const middleX = Math.round((startX + endX) / 2);
  return <path class={`is-${edge.kind}`}
    d={`M ${startX} ${startY} H ${middleX} V ${endY} H ${endX}`} />;
}

function nextEraId(
  model: TechnologyTreeModel,
  node: TechnologyTreeNode
): `era.${string}` | null {
  if (node.kind !== "era-gate") return null;
  const eraIndex = model.eras.findIndex(({ id }) => id === node.eraId);
  return eraIndex >= 0
    ? model.eras[eraIndex + 1]?.id ?? null
    : null;
}

function TechnologyInspector({
  node,
  nodeById,
  paused,
  onSelectTechnology,
  onPauseTechnology,
  onAuthorizeHeadquartersConstruction,
  onAuthorizeOutpostConstruction,
  eraTransitionTargetId,
  onAuthorizeEraTransition
}: {
  readonly node: TechnologyTreeNode;
  readonly nodeById: ReadonlyMap<string, TechnologyTreeNode>;
  readonly paused: boolean;
  readonly onSelectTechnology: (technologyId: `technology.${string}`) => void;
  readonly onPauseTechnology: (technologyId: `technology.${string}`) => void;
  readonly onAuthorizeHeadquartersConstruction?: (() => void) | undefined;
  readonly onAuthorizeOutpostConstruction?: (() => void) | undefined;
  readonly eraTransitionTargetId: `era.${string}` | null;
  readonly onAuthorizeEraTransition?: ((
    fromEraId: `era.${string}`,
    toEraId: `era.${string}`
  ) => void) | undefined;
}) {
  const t = useTranslation();
  const label = localizedNodeLabel(node, t);
  const constructionAction = node.status === "available"
    ? node.id === "necessary-build.headquarters.fireseed-awakening"
      ? onAuthorizeHeadquartersConstruction
      : node.id === "necessary-build.outpost"
        ? onAuthorizeOutpostConstruction
        : undefined
    : undefined;
  const constructionActionLabel = node.id ===
    "necessary-build.headquarters.fireseed-awakening"
    ? "ui.mvp.construction.authorize-headquarters"
    : "ui.mvp.construction.authorize-outpost";
  const constructionInProgress = node.kind === "necessary-build" &&
    node.status === "researching";
  const eraTransitionAction =
    node.kind === "era-gate" &&
    node.status === "available" &&
    eraTransitionTargetId !== null &&
    onAuthorizeEraTransition
      ? () => onAuthorizeEraTransition(node.eraId, eraTransitionTargetId)
      : undefined;
  const description = node.descriptionKey
    ? t(node.descriptionKey)
    : node.descriptionZhCN;
  return (
    <aside class={`technology-inspector is-${node.status}`}
      aria-label={t("ui.technology.inspector")}>
      <header class="technology-inspector-header">
        <span class="technology-inspector-medallion" aria-hidden="true">
          {branchGlyph(node.branchId)}
        </span>
        <div>
          <span>{node.authorityTier
            ? t(`ui.technology.tier.${node.authorityTier === "CURRENT-EXECUTABLE"
              ? "current"
              : node.authorityTier === "ROADMAP-VISIBLE"
                ? "roadmap"
                : "hold"}`)
            : t(`ui.technology.branch.${node.branchId}`)}</span>
          <h2>{label}</h2>
          <p>{t(`ui.technology.branch.${node.branchId}`)}</p>
        </div>
        <strong class="technology-inspector-status">
          {t(`ui.technology.status.${node.status}`)}
        </strong>
      </header>
      <div class="technology-inspector-body">
        <p class="technology-inspector-summary">{description}</p>
        {node.revealConditionZhCN ? (
          <p class="technology-authority-note">
            {t("ui.technology.reveal-condition")}: {node.revealConditionZhCN}
          </p>
        ) : null}
        <section class="technology-inspector-section">
          <h3>{t("ui.technology.requirements")}</h3>
          {node.prerequisiteIds.length ? node.prerequisiteIds.map((id) => (
            <span class="technology-requirement-chip" key={id}>◆ {
              nodeById.has(id)
                ? localizedNodeLabel(nodeById.get(id)!, t)
                : t("ui.technology.unknown-prerequisite")
            }</span>
          )) : <span class="technology-requirement-chip">✓ {t("ui.technology.no-prerequisite")}</span>}
        </section>
        <section class="technology-inspector-section technology-research-costs">
          <h3>{t("ui.technology.cost")}</h3>
          {node.cost.length ? node.cost.map((entry) => (
            <div class="technology-research-cost" key={entry.itemId}>
              <div class="technology-research-cost-identity">
                <TechnologyItemIcon
                  iconAssetId={entry.itemIconAssetId}
                  label={entry.itemNameKey
                    ? t(entry.itemNameKey)
                    : t("ui.technology.unknown-item")}
                />
                <span>
                  <strong>{entry.itemNameKey
                    ? t(entry.itemNameKey)
                    : t("ui.technology.unknown-item")}</strong>
                  <small>{t("ui.technology.required-equipment")}</small>
                </span>
              </div>
              <strong class="technology-research-cost-amount">
                {formatResourceQuantity(entry.current)} / {formatResourceQuantity(entry.amount)}
              </strong>
              <progress max={Math.max(1, entry.amount)} value={entry.current} />
              <TechnologyEquipmentList equipment={entry.requiredEquipment} />
            </div>
          )) : <p>— · {t("ui.technology.cost-unavailable")}</p>}
          {node.status === "researching" && node.kind === "technology" ? (
            <p class="technology-research-delivery-hint">
              {t("ui.technology.research-delivery-hint")}
            </p>
          ) : null}
          {node.status === "researching" &&
          node.id === "necessary-build.outpost" ? (
            <p class="technology-research-delivery-hint">
              {t("ui.technology.outpost-delivery-hint")}
            </p>
          ) : null}
        </section>
        <section class="technology-inspector-section technology-grant-preview">
          <h3>{t("ui.technology.grants")}</h3>
          {node.grantPresentation.length ? node.grantPresentation.map((grant) => (
            <div class="technology-grant-card" key={`${grant.category}:${grant.id}`}>
              <TechnologyGrantIcon grant={grant} />
              <div class="technology-grant-copy">
                <small>{t(`ui.technology.grant.${grant.category}`)}</small>
                <strong>{grant.nameKey
                  ? t(grant.nameKey)
                  : t(grant.fallbackLabelKey)}</strong>
                {grant.requiredEquipment.length ? (
                  <TechnologyEquipmentList equipment={grant.requiredEquipment} compact />
                ) : null}
              </div>
            </div>
          )) : <p>— · {t("ui.technology.grants-unavailable")}</p>}
        </section>
        {node.blockers.length ? (
          <section>
            <h3>{t("ui.technology.blockers")}</h3>
            {node.blockers.map((reason) => (
              <p key={reason}>— {t(`ui.technology.blocker.${reason}`)}</p>
            ))}
          </section>
        ) : null}
        {node.progress.status === "available" && node.progress.goal > 0 ? (
          <div class="technology-inspector-progress">
            <span>{t("ui.technology.progress")}</span>
            <strong>{formatResourceQuantity(node.progress.current)} / {formatResourceQuantity(node.progress.goal)}</strong>
            <progress max={Math.max(1, node.progress.goal)}
              value={node.progress.current} />
          </div>
        ) : null}
      </div>
      <footer>
        <button type="button" class="technology-research-action"
          disabled={!(
            node.researchCommandAvailable ||
            node.pauseCommandAvailable ||
            constructionAction ||
            eraTransitionAction
          )}
          aria-disabled={!(
            node.researchCommandAvailable ||
            node.pauseCommandAvailable ||
            constructionAction ||
            eraTransitionAction
          )}
          title={node.pauseCommandAvailable
            ? t("ui.technology.pause-research")
            : eraTransitionAction
              ? t("ui.technology.authorize-era-transition")
            : constructionAction
              ? t(constructionActionLabel)
            : constructionInProgress
              ? t("ui.technology.status.researching")
            : node.researchState === "paused"
              ? t("ui.technology.resume-research")
              : node.researchCommandAvailable
                ? t("ui.technology.select-research")
            : t("ui.technology.research-unavailable")}
          onClick={() => {
            if (eraTransitionAction) {
              eraTransitionAction();
            } else if (constructionAction) {
              constructionAction();
            } else if (node.pauseCommandAvailable && node.domainId) {
              onPauseTechnology(node.domainId as `technology.${string}`);
            } else if (node.researchCommandAvailable && node.domainId) {
              onSelectTechnology(node.domainId as `technology.${string}`);
            }
          }}>
          {node.status === "roadmap" || node.status === "hold"
            ? t("ui.technology.not-implemented")
            : eraTransitionAction
              ? t("ui.technology.authorize-era-transition")
            : constructionAction
              ? t(constructionActionLabel)
            : constructionInProgress
              ? t("ui.technology.status.researching")
            : node.pauseCommandAvailable
              ? t("ui.technology.pause-research")
              : node.researchState === "paused"
                ? t("ui.technology.resume-research")
            : node.status === "completed"
                ? t("ui.technology.status.completed")
                : t("ui.technology.select-research")}
        </button>
        <small class="technology-research-reason">
          {node.pauseCommandAvailable
            ? t("ui.technology.pause-research-detail")
            : eraTransitionAction
              ? t("ui.technology.authorize-era-transition-detail")
            : constructionAction
              ? t("ui.technology.reason.construction-authority-available")
            : node.researchState === "paused" && node.researchCommandAvailable
              ? t("ui.technology.resume-research-detail")
              : node.researchCommandAvailable
                ? t("ui.technology.select-research-detail")
                : t(`ui.technology.reason.${node.statusReason}`)}
        </small>
        {paused ? <strong>{t("ui.asset.paused")}</strong> : null}
      </footer>
    </aside>
  );
}

function TechnologyItemIcon({
  iconAssetId,
  label,
  size = 34
}: {
  readonly iconAssetId: string | null;
  readonly label: string;
  readonly size?: number;
}) {
  return (
    <span class="technology-published-item-icon">
      <MaterialResourceIcon
        tone={toneForPublishedItemIcon(iconAssetId)}
        iconAssetId={iconAssetId}
        label={label}
        displaySize={size}
      />
    </span>
  );
}

function TechnologyGrantIcon({
  grant
}: {
  readonly grant: TechnologyGrantPresentation;
}) {
  const t = useTranslation();
  const label = grant.nameKey
    ? t(grant.nameKey)
    : t(grant.fallbackLabelKey);
  return (
    <span class="technology-grant-icon" aria-label={label}>
      {grant.buildingAssetSetId ? (
        <V5CatalogVisual assetSetId={grant.buildingAssetSetId} displaySize={38} />
      ) : grant.itemIconAssetId ? (
        <TechnologyItemIcon
          iconAssetId={grant.itemIconAssetId}
          label={label}
          size={32}
        />
      ) : (
        <span class="technology-grant-semantic-icon" aria-hidden="true">
          {grantGlyph(grant.category)}
        </span>
      )}
    </span>
  );
}

function TechnologyEquipmentList({
  equipment,
  compact = false
}: {
  readonly equipment: readonly TechnologyEquipmentPresentation[];
  readonly compact?: boolean;
}) {
  const t = useTranslation();
  if (!equipment.length) {
    return compact ? null : (
      <span class="technology-equipment-unavailable">
        {t("ui.technology.equipment-unavailable")}
      </span>
    );
  }
  return (
    <div class={`technology-equipment-list${compact ? " is-compact" : ""}`}
      aria-label={t("ui.technology.required-equipment")}>
      {equipment.map((device) => (
        <span class="technology-equipment-chip" key={device.buildingId}>
          <V5CatalogVisual assetSetId={device.assetSetId} displaySize={compact ? 20 : 24} />
          <span>{device.nameKey
            ? t(device.nameKey)
            : t("ui.technology.equipment-unavailable")}</span>
        </span>
      ))}
    </div>
  );
}

function branchGlyph(id: string): string {
  return id === "gathering" ? "⌁" : id === "construction" ? "⌂" :
    id === "materials" ? "◆" : id === "logistics" ? "⇄" :
      id === "research" ? "✦" : "◇";
}

function nodeGlyph(node: TechnologyTreeNode): string {
  if (node.kind === "necessary-build") return "⌂";
  if (node.kind === "era-gate") return "✥";
  if (node.status === "roadmap") return "…";
  return node.status === "hold" ? "◇" : "✦";
}

function statusGlyph(status: TechnologyTreeNode["status"]): string {
  return status === "completed" ? "✓" : status === "researching" ? "◉" :
    status === "available" ? "○" : status === "roadmap" ? "…" :
      status === "hold" ? "◇" : "×";
}

function localizedNodeLabel(
  node: TechnologyTreeNode,
  t: (key: string) => string
): string {
  if (node.labelKey) return t(node.labelKey);
  if (node.localizationKey) {
    const localized = t(node.localizationKey);
    if (localized !== node.localizationKey) return localized;
  }
  return node.labelZhCN;
}

function eraLabelKey(eraId: string): string {
  return `ui.technology.era.${eraId.replace(/^era\./, "")}`;
}

function grantGlyph(category: keyof TechnologyTreeNode["grants"]): string {
  if (category === "buildingIds") return "⌂";
  if (category === "recipeIds") return "▤";
  if (category === "itemIds") return "◆";
  if (category === "capabilityIds") return "✦";
  if (category === "projectIds") return "◈";
  if (category === "objectiveIds") return "◎";
  return "⌁";
}

function toneForPublishedItemIcon(
  iconAssetId: string | null
): MaterialResourceTone {
  const tones: Readonly<Record<string, MaterialResourceTone>> = {
    "asset.item.wood.icon": "wood",
    "asset.item.coal.icon": "coal",
    "asset.item.iron-ore.icon": "iron",
    "asset.item.copper-ore.icon": "copper",
    "asset.item.gold-ore.icon": "gold",
    "asset.item.wood-plank.icon": "plank",
    "asset.item.fireseed.fiber-grass.icon": "fiber",
    "asset.item.fireseed.river-clay.icon": "clay",
    "asset.item.fireseed.flint.icon": "flint",
    "asset.item.fireseed.moss-gel.icon": "moss",
    "asset.item.fireseed.salt-crystal.icon": "salt",
    "asset.item.frontier.limestone.icon": "limestone",
    "asset.item.frontier.quartz-sand.icon": "quartz",
    "asset.item.frontier.sulfur-clay.icon": "sulfur",
    "asset.item.frontier.hardwood.icon": "hardwood",
    "asset.item.frontier.mineral-fiber.icon": "mineral-fiber",
    "asset.item.steam.tar-sand.icon": "tar-sand",
    "asset.item.steam.graphite.icon": "graphite",
    "asset.item.steam.sulfur-crystal.icon": "sulfur-crystal",
    "asset.item.steam.hot-spring-brine.icon": "hot-spring-brine",
    "asset.item.steam.iron-rich-clay.icon": "iron-rich-clay"
  };
  return iconAssetId ? tones[iconAssetId] ?? "frontier" : "frontier";
}

function clampZoom(value: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(value * 100) / 100));
}
