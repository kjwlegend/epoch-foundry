import type { Direction } from "@fluxloom/sim";
import type { RuntimeView } from "../../application/game-runtime";
import {
  isOperationSelection,
  operationSelection,
  type ToolSelection
} from "../../application/controllers/build-tool-model";
import { useState } from "preact/hooks";
import { useTranslation } from "../../localization/localization-context";
import type { MessageKey } from "../../localization/messages";
import {
  type MvpCivilizationPanelInput,
  type MvpCivilizationPanelModel
} from "../hud/mvp-civilization-panel-model";
import {
  createCivilizationGuidanceModel,
  type CivilizationGuidanceAction,
  type CivilizationGuidanceModel,
  type CivilizationTechnologyAnchor
} from "../hud/civilization-guidance-model";
import {
  createV5PlayModel,
  type V5ProductionMaterial
} from "./v5-play-model";
import { MaterialResourceIcon } from "./MaterialResourceIcon";
import { BUILD_CATALOG_TOGGLE_ID } from "../controls/build-catalog-dom";
import { useV5ChronicleHud } from "./v5-chronicle-hud-manifest";
import {
  CivilizationChronicleMinimap
} from "./CivilizationChronicleMinimap";
import { SolarCalendarHud } from "./SolarCalendarHud";
import { keyCodeLabel } from "../../application/input/core-keybindings";
import type { CurrentResearchTrackerModel } from
  "../../application/technology/current-research-tracker-model";
import { CurrentResearchTrackerList } from
  "../technology/CurrentResearchTracker";
import type { TechnologyTreeNode } from
  "../../application/technology/technology-tree-model";
import { formatResourceQuantity } from "../format-resource-quantity";

export interface V5PlayHudProps {
  readonly view: RuntimeView;
  readonly civilization: MvpCivilizationPanelInput;
  readonly ready: boolean;
  readonly fatalError: string;
  readonly selectedBuildingName: string | null;
  readonly catalogOpen: boolean;
  readonly catalogGuided: boolean;
  readonly assetsOpen: boolean;
  readonly onOpenAssets: () => void;
  readonly technologyOpen: boolean;
  readonly technologyNodes: readonly TechnologyTreeNode[];
  readonly currentResearch: readonly CurrentResearchTrackerModel[];
  readonly onOpenTechnology: (technologyId?: string | null) => void;
  readonly journalOpen: boolean;
  readonly journalShortcut: string;
  readonly onOpenJournal: () => void;
  readonly onToggleCatalog: () => void;
  readonly onChooseTool: (tool: ToolSelection) => void;
  readonly onRotate: () => void;
  readonly onTogglePause: () => void;
  readonly onCycleSpeed: () => void;
  readonly onResetCamera: () => void;
  readonly onOpenSettings: () => void;
  readonly onZoomOut: () => void;
  readonly onZoomIn: () => void;
  readonly onToggleAudioMuted: () => void;
  readonly onLocateWorldCell?:
    ((position: { readonly x: number; readonly y: number }) => void) | undefined;
  readonly onNavigateMinimap: (
    position: { readonly x: number; readonly y: number }
  ) => void;
  readonly reducedMotion: boolean;
}

type V5CivilizationVisibility = "compact" | "expanded";

export function V5PlayHud({
  view,
  civilization,
  ready,
  fatalError,
  selectedBuildingName,
  catalogOpen,
  catalogGuided,
  assetsOpen,
  onOpenAssets,
  technologyOpen,
  technologyNodes = [],
  currentResearch,
  onOpenTechnology,
  journalOpen,
  journalShortcut,
  onOpenJournal,
  onToggleCatalog,
  onChooseTool,
  onRotate,
  onTogglePause,
  onCycleSpeed,
  onResetCamera,
  onOpenSettings,
  onZoomOut,
  onZoomIn,
  onToggleAudioMuted,
  onLocateWorldCell,
  onNavigateMinimap,
  reducedMotion
}: V5PlayHudProps) {
  const t = useTranslation();
  const model = createV5PlayModel(
    view.headquartersStockpile,
    civilization
  );
  const civilizationGuidance = createCivilizationGuidanceModel(
    civilization,
    model.civilization,
    technologyNodes
  );
  const [civilizationVisibility, setCivilizationVisibility] =
    useState<V5CivilizationVisibility>("compact");
  const [productionExpanded, setProductionExpanded] = useState(true);
  const chronicleHud = useV5ChronicleHud();
  const visualManifestBlocked =
    fatalError.toLowerCase().includes("visual manifest");

  return (
    <div
      class={`v5-play-hud${
        chronicleHud.status === "ready" ? " has-chronicle-hud" : ""
      }`}
      style={
        chronicleHud.status === "ready"
          ? chronicleHud.assets.cssVariables
          : undefined
      }
      data-testid="v5-play-hud"
      data-chronicle-hud={chronicleHud.status}
      data-chronicle-density={
        chronicleHud.status === "ready"
          ? `${chronicleHud.assets.density}x`
          : undefined
      }
      data-runtime-ready={String(ready)}
      data-visual-manifest={
        ready ? "ready" : visualManifestBlocked ? "blocked" : "pending"
      }
      data-paused={String(view.paused)}
      data-reduced-motion={String(reducedMotion)}
    >
      <V5TopBar
        view={view}
        onTogglePause={onTogglePause}
        onCycleSpeed={onCycleSpeed}
        onResetCamera={onResetCamera}
        onOpenSettings={onOpenSettings}
        onZoomOut={onZoomOut}
        onZoomIn={onZoomIn}
        onToggleAudioMuted={onToggleAudioMuted}
      />
      <SolarCalendarHud calendar={view.solarCalendar} />
      {currentResearch.length > 0 ? (
        <CurrentResearchTrackerList
          models={currentResearch}
          onOpenTechnology={onOpenTechnology}
        />
      ) : null}

      <div class="v5-play-hud-world-label" aria-hidden="true">
        <span>{t("ui.v5.world.eyebrow")}</span>
        <strong>{t("ui.v5.world.title")}</strong>
      </div>

      {!ready || fatalError ? (
        <V5RuntimeState
          fatalError={fatalError}
          visualManifestBlocked={visualManifestBlocked}
        />
      ) : null}

      <V5BuildRail
        selectedTool={view.selectedTool}
        selectedDirection={view.selectedDirection}
        selectedBuildingName={selectedBuildingName}
        catalogOpen={catalogOpen}
        catalogGuided={catalogGuided}
        technologyOpen={technologyOpen}
        assetsOpen={assetsOpen}
        journalOpen={journalOpen}
        journalShortcut={journalShortcut}
        onToggleCatalog={onToggleCatalog}
        onChooseTool={onChooseTool}
        onRotate={onRotate}
        onToggleTechnology={onOpenTechnology}
        onToggleAssets={onOpenAssets}
        onToggleJournal={onOpenJournal}
      />
      <V5ProductionStrip
        production={model.production}
        expanded={productionExpanded}
        onToggle={() =>
          setProductionExpanded((current) => !current)
        }
      />

      <div
        class="v5-right-hud-column"
        data-civilization-visibility={civilizationVisibility}
      >
      <aside
        id="v5-civilization-panel"
        class={`v5-civilization-hud is-${civilizationVisibility}`}
        aria-label={t("ui.v5.civilization.aria")}
        data-testid="v5-civilization-hud"
        data-visibility={civilizationVisibility}
        data-api-status={civilization.status}
        data-active-era-id={
          model.civilization.currentEraId || undefined
        }
        data-query-revision={
          civilization.status === "available" &&
          civilization.queryRevision !== undefined
            ? String(civilization.queryRevision)
            : undefined
        }
      >
        <header class="v5-civilization-header">
          <div class="v5-civilization-title">
            <span class="v5-era-symbol" aria-hidden="true">✣</span>
            <div>
              <span class="v5-kicker">
                {t("ui.v5.civilization.current-era", {
                  era: t(model.civilization.currentEraLabelKey)
                })}
              </span>
              <h1>{t(civilizationGuidance.titleKey)}</h1>
            </div>
          </div>
          <div class="v5-civilization-actions">
            <span
              class={`v5-era-status is-${model.civilization.headerState}`}
            >
              {t(`ui.mvp.${model.civilization.headerState}`)}
            </span>
            <button
              type="button"
              class="v5-civilization-toggle"
              data-testid="v5-civilization-toggle"
              aria-expanded={civilizationVisibility === "expanded"}
              aria-controls="v5-civilization-panel"
              aria-label={t(
                civilizationVisibility === "expanded"
                  ? "ui.v5.civilization.compact"
                  : "ui.v5.civilization.expand"
              )}
              onClick={() =>
                setCivilizationVisibility((current) =>
                  current === "expanded" ? "compact" : "expanded"
                )
              }
            >
              <span aria-hidden="true">
                {civilizationVisibility === "expanded" ? "⌃" : "⌄"}
              </span>
            </button>
          </div>
        </header>

        {civilizationVisibility === "compact" ? (
          <V5CivilizationCompactSummary
            guidance={civilizationGuidance}
            locale={view.locale}
            onAction={(action) => executeCivilizationGuidanceAction(
              action,
              onOpenTechnology,
              onOpenAssets,
              onLocateWorldCell
            )}
          />
        ) : (
          civilization.status === "unavailable" ? (
            <section class="v5-unavailable-state" role="status">
              <strong>{t("ui.v5.civilization.unavailable-title")}</strong>
              <p>{t("ui.v5.civilization.unavailable-copy")}</p>
            </section>
          ) : (
            <V5CivilizationContent
              model={model.civilization}
              guidance={civilizationGuidance}
              locale={view.locale}
              onOpenTechnology={onOpenTechnology}
              onAction={(action) => executeCivilizationGuidanceAction(
                action,
                onOpenTechnology,
                onOpenAssets,
                onLocateWorldCell
              )}
            />
          )
        )}

      </aside>
      </div>
      <CivilizationChronicleMinimap
        view={view.minimap}
        locale={view.locale}
        civilizationVisibility={civilizationVisibility}
        reducedMotion={reducedMotion}
        onNavigate={onNavigateMinimap}
      />
    </div>
  );
}

function V5TopBar({
  view,
  onTogglePause,
  onCycleSpeed,
  onResetCamera,
  onOpenSettings,
  onZoomOut,
  onZoomIn,
  onToggleAudioMuted
}: {
  readonly view: RuntimeView;
  readonly onTogglePause: () => void;
  readonly onCycleSpeed: () => void;
  readonly onResetCamera: () => void;
  readonly onOpenSettings: () => void;
  readonly onZoomOut: () => void;
  readonly onZoomIn: () => void;
  readonly onToggleAudioMuted: () => void;
}) {
  const t = useTranslation();
  return (
    <header class="v5-top-bar" aria-label={t("ui.v5.topbar.aria")}>
      <div class="v5-top-actions">
        <button
          type="button"
          class="v5-icon-button"
          aria-label={view.paused ? t("ui.controls.resume") : t("ui.controls.pause")}
          onClick={onTogglePause}
        >
          {view.paused ? "▶" : "Ⅱ"}
        </button>
        <button
          type="button"
          class="v5-icon-button"
          aria-label={t("ui.controls.change-speed")}
          onClick={onCycleSpeed}
        >
          {view.speed}×
        </button>
        <button
          type="button"
          class="v5-icon-button"
          aria-label={t("ui.controls.center-camera")}
          onClick={onResetCamera}
        >
          ⌖
        </button>
        <button
          type="button"
          class="v5-icon-button"
          aria-label={t("ui.controls.zoom-out")}
          onClick={onZoomOut}
        >
          −
        </button>
        <button
          type="button"
          class="v5-icon-button"
          aria-label={t("ui.controls.zoom-in")}
          onClick={onZoomIn}
        >
          +
        </button>
        <button
          type="button"
          class="v5-icon-button"
          aria-label={view.audioMuted ? t("ui.controls.unmute") : t("ui.controls.mute")}
          onClick={onToggleAudioMuted}
        >
          {view.audioMuted ? "♪̸" : "♪"}
        </button>
        <button
          type="button"
          class="v5-settings-button"
          onClick={onOpenSettings}
        >
          {t("ui.v5.topbar.settings")}
        </button>
      </div>
    </header>
  );
}

function V5RuntimeState({
  fatalError,
  visualManifestBlocked
}: {
  readonly fatalError: string;
  readonly visualManifestBlocked: boolean;
}) {
  const t = useTranslation();
  const [visible, setVisible] = useState(true);
  if (!visible) return null;
  return (
    <section
      class={`v5-runtime-state${fatalError ? " is-error" : ""}`}
      role={fatalError ? "alert" : "status"}
      data-testid={visualManifestBlocked ? "v5-visual-manifest-error" : "v5-runtime-state"}
      data-error-message={fatalError || undefined}
    >
      <span class="v5-state-mark" aria-hidden="true">
        {fatalError ? "!" : "·"}
      </span>
      <div>
        <strong>
          {visualManifestBlocked
            ? t("ui.v5.visual-manifest.error-title")
            : fatalError
              ? t("ui.v5.runtime.error-title")
              : t("ui.v5.runtime.loading-title")}
        </strong>
        <p>
          {visualManifestBlocked
            ? t("ui.v5.visual-manifest.error-copy")
            : fatalError
              ? t("ui.v5.runtime.error-copy")
              : t("ui.v5.runtime.loading-copy")}
        </p>
        {fatalError ? (
          <div class="v5-runtime-actions">
            <button type="button" onClick={() => window.location.reload()}>
              {t("ui.fatal.reload")}
            </button>
            <button
              type="button"
              class="v5-runtime-close"
              aria-label={t("ui.v5.runtime.close")}
              onClick={() => setVisible(false)}
            >
              ×
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}

function V5ProductionStrip({
  production,
  expanded,
  onToggle
}: {
  readonly production: readonly V5ProductionMaterial[];
  readonly expanded: boolean;
  readonly onToggle: () => void;
}) {
  const t = useTranslation();
  const availableValues = production.flatMap((material) =>
    material.available.status === "available"
      ? [material.available.value]
      : []
  );
  const availableTotal = availableValues.length === production.length
    ? availableValues.reduce((total, amount) => total + amount, 0)
    : null;
  return (
    <section
      class={`v5-production-strip ${expanded ? "is-expanded" : "is-compact"}`}
      aria-label={t("ui.v5.production.aria")}
      data-testid="v5-production-strip"
      data-expanded={String(expanded)}
    >
      <div class="v5-production-heading">
        <span class="v5-kicker">{t("ui.v5.production.kicker")}</span>
        <span class="v5-production-compact-summary">
          {t("ui.v5.production.compact-summary", {
            count: availableTotal === null
              ? "—"
              : formatResourceQuantity(availableTotal)
          })}
        </span>
        <button
          type="button"
          class="v5-production-toggle"
          data-testid="v5-production-toggle"
          aria-expanded={expanded}
          aria-controls="v5-production-chain"
          aria-label={t(
            expanded
              ? "ui.v5.production.collapse"
              : "ui.v5.production.expand"
          )}
          onClick={onToggle}
        >
          <span aria-hidden="true">{expanded ? "⌃" : "⌄"}</span>
        </button>
      </div>
      <div
        id="v5-production-chain"
        class="v5-production-chain"
        aria-label={t("ui.v5.production.chain")}
      >
        {production.map((material, index) => (
          <article
            class="v5-material-node v5-material-card"
            data-material-id={material.id}
            data-stockpile-status={material.available.status}
            aria-label={material.available.status === "available"
              ? `${t(material.labelKey)} ${t(
                  "ui.v5.production.available",
                  { count: formatResourceQuantity(material.available.value) }
                )}; ${t("ui.v5.production.reserved", {
                  count: material.reserved.status === "available"
                    ? formatResourceQuantity(material.reserved.value)
                    : "—"
                })}`
              : `${t(material.labelKey)} ${t(
                  "ui.v5.production.stock-unavailable"
                )}`}
            key={material.id}
          >
            <MaterialResourceIcon
              tone={material.tone}
              iconAssetId={material.iconAssetId}
              label={t(material.labelKey)}
            />
            <span class="v5-material-copy">
              <span class="v5-material-name">{t(material.labelKey)}</span>
              <strong>{material.available.status === "available"
                ? formatResourceQuantity(material.available.value)
                : "—"}</strong>
              <small class={material.reserved.status === "available" &&
                  material.reserved.value > 0
                    ? "has-reservation"
                    : undefined}>
                {material.reserved.status === "available"
                  ? t("ui.v5.production.reserved", {
                      count: formatResourceQuantity(material.reserved.value)
                    })
                  : t("ui.v5.production.stock-unavailable")}
              </small>
            </span>
            {index < production.length - 1 ? (
              <span class="v5-chain-arrow" aria-hidden="true">→</span>
            ) : null}
          </article>
        ))}
      </div>
    </section>
  );
}

function V5CivilizationCompactSummary({
  guidance,
  locale,
  onAction
}: {
  readonly guidance: CivilizationGuidanceModel;
  readonly locale: RuntimeView["locale"];
  readonly onAction: (action: CivilizationGuidanceAction) => void;
}) {
  const t = useTranslation();
  const firstAnchor = guidance.technologyAnchors.find(
    ({ status }) => status !== "completed"
  ) ?? guidance.technologyAnchors[0] ?? null;
  return (
    <section
      class="v5-civilization-compact-summary"
      data-testid="v5-civilization-compact-summary"
      data-guidance-status={guidance.available ? "available" : "unavailable"}
    >
      <div class="v5-compact-guidance">
        <span class="v5-compact-row-icon" aria-hidden="true">◉</span>
        <div>
          <span>{t("ui.v5.civilization.current-task")}</span>
          <strong>{t(guidance.taskKey)}</strong>
          <small>{t(guidance.stateKey)}</small>
        </div>
      </div>
      {firstAnchor ? (
        <p class="v5-compact-anchor" data-technology-id={firstAnchor.technologyId}>
          <span>{civilizationAnchorLabel(firstAnchor, locale, t)}</span>
          <strong>{t(`ui.v5.civilization.anchor.${firstAnchor.status}`)}</strong>
        </p>
      ) : null}
      <button
        type="button"
        class="v5-civilization-primary-action"
        disabled={guidance.primaryAction.kind === "unavailable"}
        onClick={() => onAction(guidance.primaryAction)}
        data-action-kind={guidance.primaryAction.kind}
        data-focus-node-id={
          guidance.primaryAction.kind === "technology"
            ? guidance.primaryAction.technologyNodeId ?? undefined
            : undefined
        }
      >
        {t(guidance.primaryAction.labelKey)}
      </button>
    </section>
  );
}

function V5BuildRail({
  selectedTool,
  selectedDirection,
  selectedBuildingName,
  catalogOpen,
  catalogGuided,
  technologyOpen,
  assetsOpen,
  journalOpen,
  journalShortcut,
  onToggleCatalog,
  onChooseTool,
  onRotate,
  onToggleTechnology,
  onToggleAssets,
  onToggleJournal
}: {
  readonly selectedTool: ToolSelection;
  readonly selectedDirection: Direction;
  readonly selectedBuildingName: string | null;
  readonly catalogOpen: boolean;
  readonly catalogGuided: boolean;
  readonly technologyOpen: boolean;
  readonly assetsOpen: boolean;
  readonly journalOpen: boolean;
  readonly journalShortcut: string;
  readonly onToggleCatalog: () => void;
  readonly onChooseTool: (tool: ToolSelection) => void;
  readonly onRotate: () => void;
  readonly onToggleTechnology: () => void;
  readonly onToggleAssets: () => void;
  readonly onToggleJournal: () => void;
}) {
  const t = useTranslation();
  return (
    <section
      class={`v5-build-rail${catalogOpen ? " is-catalog-open" : ""}`}
      aria-label={t("ui.v5.build.aria")}
      data-selected-building={selectedBuildingName ?? undefined}
    >
      <button
        id={BUILD_CATALOG_TOGGLE_ID}
        type="button"
        class={`v5-build-catalog-button${catalogOpen ? " is-active" : ""}${catalogGuided ? " is-guided" : ""}`}
        aria-pressed={catalogOpen}
        aria-expanded={catalogOpen}
        aria-controls="build-catalog-panel"
        onClick={onToggleCatalog}
      >
        <V5ActionGlyph action="build" />
        <strong class="v5-action-copy">{t("ui.v5.build.kicker")}</strong>
        <kbd>B</kbd>
      </button>
      <V5ToolButton
        active={isOperationSelection(selectedTool, "demolish")}
        action="demolish"
        hotkey="X"
        label={t("ui.tools.demolish")}
        onClick={() => onChooseTool(operationSelection("demolish"))}
      />
      <V5ToolButton
        active={isOperationSelection(selectedTool, "pan")}
        action="pan"
        hotkey="V"
        label={t("ui.tools.pan")}
        onClick={() => onChooseTool(operationSelection("pan"))}
      />
      <button
        type="button"
        class="v5-rotate-button"
        aria-label={t("ui.tools.rotate-aria", {
          direction: directionLabel(selectedDirection, t)
        })}
        onClick={onRotate}
      >
        <V5ActionGlyph action="rotate" />
        <strong class="v5-action-copy">{t("ui.tools.rotate")}</strong>
        <kbd>R</kbd>
      </button>
      <V5ToolButton
        active={isOperationSelection(selectedTool, "inspect")}
        action="inspect"
        hotkey="C"
        label={t("ui.tools.inspect")}
        onClick={() => onChooseTool(operationSelection("inspect"))}
      />
      <V5ToolButton
        active={technologyOpen}
        action="technology"
        hotkey="T"
        label={t("ui.tools.technology")}
        onClick={onToggleTechnology}
      />
      <V5ToolButton
        active={assetsOpen}
        action="assets"
        hotkey="A"
        label={t("ui.tools.assets")}
        onClick={onToggleAssets}
      />
      <V5ToolButton
        active={journalOpen}
        action="journal"
        hotkey={keyCodeLabel(journalShortcut)}
        label={t("ui.tools.journal")}
        onClick={onToggleJournal}
      />
      {selectedBuildingName ? (
        <span class="sr-only" data-testid="v5-selected-building">
          {selectedBuildingName}
        </span>
      ) : null}
    </section>
  );
}

function V5ToolButton({
  active,
  action,
  hotkey,
  label,
  onClick
}: {
  readonly active: boolean;
  readonly action:
    | "inspect"
    | "demolish"
    | "pan"
    | "technology"
    | "assets"
    | "journal";
  readonly hotkey: string;
  readonly label: string;
  readonly onClick: () => void;
}) {
  return (
    <button
      type="button"
      class={`v5-tool-button${active ? " is-active" : ""}`}
      aria-pressed={active}
      onClick={onClick}
    >
      <V5ActionGlyph action={action} />
      <strong class="v5-action-copy">{label}</strong>
      <kbd>{hotkey}</kbd>
    </button>
  );
}

function V5ActionGlyph({
  action
}: {
  readonly action:
    | "build"
    | "inspect"
    | "demolish"
    | "pan"
    | "rotate"
    | "technology"
    | "assets"
    | "journal";
}) {
  const common = {
    width: 32,
    height: 32,
    viewBox: "0 0 32 32",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 3,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": "true" as const,
    class: `v5-action-glyph is-${action}`
  };
  switch (action) {
    case "build":
      return (
        <svg {...common}>
          <path
            class="v5-action-glyph-handle"
            d="m5 27 4 4 12-12-4-4z"
            fill="currentColor"
            stroke="none"
          />
          <path
            d="m14 7 5-5 11 11-5 5-4-4-8 8-4-4 8-8z"
            fill="currentColor"
            stroke="none"
          />
        </svg>
      );
    case "inspect":
      return (
        <svg {...common}>
          <circle cx="14" cy="14" r="9" />
          <path d="m21 21 7 7" />
        </svg>
      );
    case "demolish":
      return (
        <svg {...common}>
          <path d="M25 10a11 11 0 0 0-18-2l-2 3" />
          <path d="m5 5 0 6 6 0" />
          <path d="M7 22a11 11 0 0 0 18 2l2-3" />
          <path d="m27 27 0-6-6 0" />
        </svg>
      );
    case "pan":
      return (
        <svg {...common}>
          <path d="M16 3v26M3 16h26" />
          <path d="m12 7 4-4 4 4M12 25l4 4 4-4M7 12l-4 4 4 4M25 12l4 4-4 4" />
        </svg>
      );
    case "rotate":
      return (
        <svg {...common}>
          <path d="M26 11a11 11 0 1 0 0 10" />
          <path d="m21 6 5 5-5 5" />
        </svg>
      );
    case "technology":
      return (
        <svg {...common}>
          <circle cx="16" cy="6" r="3" />
          <circle cx="8" cy="24" r="3" />
          <circle cx="24" cy="24" r="3" />
          <path d="m14 9-5 12M18 9l5 12M11 24h10" />
        </svg>
      );
    case "assets":
      return (
        <svg {...common}>
          <path d="m16 3 11 6-11 6L5 9z" />
          <path d="m5 15 11 6 11-6M5 21l11 6 11-6" />
        </svg>
      );
    case "journal":
      return (
        <svg {...common}>
          <path d="M6 5h8a5 5 0 0 1 5 5v17H11a5 5 0 0 0-5 2z" />
          <path d="M26 5h-8a5 5 0 0 0-5 5v17h8a5 5 0 0 1 5 2z" />
          <path d="M10 11h5M17 11h5M10 16h5M17 16h5" />
        </svg>
      );
  }
}

function V5CivilizationContent({
  model,
  guidance,
  locale,
  onOpenTechnology,
  onAction
}: {
  readonly model: MvpCivilizationPanelModel;
  readonly guidance: CivilizationGuidanceModel;
  readonly locale: RuntimeView["locale"];
  readonly onOpenTechnology: (technologyId?: string | null) => void;
  readonly onAction: (action: CivilizationGuidanceAction) => void;
}) {
  const t = useTranslation();
  return (
    <>
      {model.boundary.state === "outside" ? (
        <div class="v5-boundary-alert" role="alert" data-boundary-status="outside">
          <span aria-hidden="true">!</span>
          <span>{t("ui.mvp.boundary.outside")}</span>
        </div>
      ) : model.boundary.state === "unavailable" ? (
        <p class="v5-boundary-unavailable" role="status">
          {t("ui.mvp.boundary.unavailable")}
        </p>
      ) : null}

      <section class="v5-civilization-guidance" data-testid="v5-next-action">
        <span class="v5-kicker">{t("ui.v5.civilization.current-task")}</span>
        <strong>{t(guidance.taskKey)}</strong>
        <small>{t(guidance.stateKey)}</small>
        <button
          type="button"
          class="v5-civilization-primary-action"
          disabled={guidance.primaryAction.kind === "unavailable"}
          onClick={() => onAction(guidance.primaryAction)}
          data-action-kind={guidance.primaryAction.kind}
          data-focus-node-id={
            guidance.primaryAction.kind === "technology"
              ? guidance.primaryAction.technologyNodeId ?? undefined
              : undefined
          }
        >
          {t(guidance.primaryAction.labelKey)}
        </button>
      </section>

      {guidance.technologyAnchors.length ? (
      <section class="v5-civilization-anchors" aria-labelledby="v5-civilization-anchors-title">
        <div class="v5-section-heading">
          <div>
            <span class="v5-kicker">{t("ui.v5.civilization.anchor-kicker")}</span>
            <h2 id="v5-civilization-anchors-title">
              {t("ui.v5.civilization.anchor-title")}
            </h2>
          </div>
        </div>
        <ol>
          {guidance.technologyAnchors.map((anchor) => (
            <li key={anchor.technologyId} data-anchor-status={anchor.status}>
              <button
                type="button"
                onClick={() => onOpenTechnology(anchor.technologyId)}
                data-technology-id={anchor.technologyId}
              >
                <span>{civilizationAnchorLabel(anchor, locale, t)}</span>
                <strong>
                  <span class="v5-civilization-status-glyph" aria-hidden="true">
                    {civilizationStatusGlyph(anchor.status)}
                  </span>
                  {t(`ui.v5.civilization.anchor.${anchor.status}`)}
                </strong>
              </button>
            </li>
          ))}
        </ol>
      </section>
      ) : null}

      <section class="v5-civilization-qualifications" aria-labelledby="v5-civilization-qualifications-title">
        <div class="v5-section-heading">
          <div>
            <span class="v5-kicker">{t("ui.v5.civilization.qualification-kicker")}</span>
            <h2 id="v5-civilization-qualifications-title">
              {t("ui.v5.civilization.qualification-title")}
            </h2>
          </div>
        </div>
        {guidance.qualificationStatuses.length ? (
          <ul>
            {guidance.qualificationStatuses.map((qualification) => (
              <li key={qualification.id} data-status={qualification.status}>
                <span aria-hidden="true">
                  {qualification.status === "complete" ? "✓" :
                    qualification.status === "pending" ? "◌" : "!"}
                </span>
                <strong>{t(qualification.labelKey)}</strong>
                <small>{t(`ui.v5.civilization.qualification.${qualification.status}`)}</small>
              </li>
            ))}
          </ul>
        ) : (
          <p>{t("ui.v5.civilization.qualification.final-era")}</p>
        )}
      </section>
    </>
  );
}

function executeCivilizationGuidanceAction(
  action: CivilizationGuidanceAction,
  onOpenTechnology: (technologyId?: string | null) => void,
  onOpenAssets: () => void,
  onLocateWorldCell?:
    ((position: { readonly x: number; readonly y: number }) => void)
): void {
  if (action.kind === "technology") {
    onOpenTechnology(action.technologyNodeId);
  } else if (action.kind === "assets") {
    onOpenAssets();
  } else if (action.kind === "locate") {
    onLocateWorldCell?.(action.position);
  }
}

function civilizationAnchorLabel(
  anchor: CivilizationTechnologyAnchor,
  locale: RuntimeView["locale"],
  t: ReturnType<typeof useTranslation>
): string {
  if (anchor.labelKey) return t(anchor.labelKey);
  if (locale === "en" && anchor.labelEn) return anchor.labelEn;
  return anchor.labelZhCN || anchor.technologyId;
}

function civilizationStatusGlyph(
  status: CivilizationTechnologyAnchor["status"]
): string {
  if (status === "completed") return "✓";
  if (status === "researching") return "◌";
  if (status === "available") return "→";
  if (status === "unrevealed") return "?";
  if (status === "locked") return "◇";
  return "!";
}

function directionLabel(
  direction: Direction,
  t: ReturnType<typeof useTranslation>
): string {
  if (direction === 0) return t("ui.v5.direction.north");
  if (direction === 1) return t("ui.v5.direction.east");
  if (direction === 2) return t("ui.v5.direction.south");
  return t("ui.v5.direction.west");
}
