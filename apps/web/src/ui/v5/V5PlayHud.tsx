import type { Direction } from "@fluxloom/sim";
import type {
  MvpEraTransitionPresentation,
  MvpEraTransitionTerminalModel
} from "../../application/civilization/mvp-era-transition";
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
  buildingLabelKey,
  constructionStatusKey,
  itemLabelKey,
  type MvpCivilizationPanelInput,
  type MvpConstructionAuthorization,
  type MvpCivilizationPanelModel
} from "../hud/mvp-civilization-panel-model";
import {
  MvpCivilizationDetails,
  MvpFailureDiagnostic,
  MvpRequirementRow
} from "../hud/MvpCivilizationDetails";
import {
  MvpEraTransitionOverlay as EraTransitionOverlay
} from "../hud/MvpEraTransitionOverlay";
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
  readonly onAuthorizeHeadquartersConstruction?: (() => void) | undefined;
  readonly onAuthorizeOutpostConstruction?: (() => void) | undefined;
  readonly onAuthorizeTransition?: (() => void) | undefined;
  readonly onLocateWorldCell?:
    ((position: { readonly x: number; readonly y: number }) => void) | undefined;
  readonly onNavigateMinimap: (
    position: { readonly x: number; readonly y: number }
  ) => void;
  readonly transition?: MvpEraTransitionPresentation | null;
  readonly transitionTerminal?: MvpEraTransitionTerminalModel | null;
  readonly onSkipTransition?: (() => void) | undefined;
  readonly reducedMotion: boolean;
}

type V5CivilizationVisibility = "compact" | "expanded" | "hidden";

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
  onAuthorizeHeadquartersConstruction,
  onAuthorizeOutpostConstruction,
  onAuthorizeTransition,
  onLocateWorldCell,
  onNavigateMinimap,
  transition = null,
  transitionTerminal = null,
  onSkipTransition,
  reducedMotion
}: V5PlayHudProps) {
  const t = useTranslation();
  const model = createV5PlayModel(
    view.headquartersStockpile,
    civilization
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
        eraLabelKey={model.civilization.currentEraLabelKey}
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
        hidden={civilizationVisibility === "hidden"}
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
              <span class="v5-kicker">{t("ui.v5.civilization.kicker")}</span>
              <h1>{t(model.civilization.currentEraLabelKey)}</h1>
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
            <button
              type="button"
              class="v5-civilization-hide"
              data-testid="v5-civilization-hide"
              aria-label={t("ui.v5.civilization.hide")}
              onClick={() => setCivilizationVisibility("hidden")}
            >
              <span aria-hidden="true">×</span>
            </button>
          </div>
        </header>

        {civilizationVisibility === "compact" ? (
          <V5CivilizationCompactSummary
            presentation={civilization}
            model={model.civilization}
          />
        ) : (
          civilization.status === "unavailable" ? (
            <section class="v5-unavailable-state" role="status">
              <strong>{t("ui.v5.civilization.unavailable-title")}</strong>
              <p>{t("ui.v5.civilization.unavailable-copy")}</p>
            </section>
          ) : (
            <V5CivilizationContent
              presentation={civilization}
              model={model.civilization}
              onAuthorizeHeadquarters={onAuthorizeHeadquartersConstruction}
              onAuthorizeOutpost={onAuthorizeOutpostConstruction}
              onAuthorizeTransition={onAuthorizeTransition}
              onLocateWorldCell={onLocateWorldCell}
            />
          )
        )}

        {civilizationVisibility === "expanded" && transition ? (
          <EraTransitionOverlay
            presentation={transition}
            terminal={transitionTerminal}
            onSkip={onSkipTransition}
          />
        ) : null}
      </aside>
      {civilizationVisibility === "hidden" ? (
        <button
          type="button"
          class="v5-civilization-reopen"
          data-testid="v5-civilization-reopen"
          aria-expanded={false}
          aria-controls="v5-civilization-panel"
          aria-label={t("ui.v5.civilization.reopen")}
          onClick={() => setCivilizationVisibility("compact")}
        >
          <span aria-hidden="true">⌁</span>
          <span>{t("ui.v5.civilization.reopen")}</span>
        </button>
      ) : null}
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
  eraLabelKey,
  expanded,
  onToggle
}: {
  readonly production: readonly V5ProductionMaterial[];
  readonly eraLabelKey: MessageKey;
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
            count: availableTotal ?? "—"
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
                  { count: material.available.value }
                )}; ${t("ui.v5.production.reserved", {
                  count: material.reserved.status === "available"
                    ? material.reserved.value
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
                ? material.available.value
                : "—"}</strong>
              <small class={material.reserved.status === "available" &&
                  material.reserved.value > 0
                    ? "has-reservation"
                    : undefined}>
                {material.reserved.status === "available"
                  ? t("ui.v5.production.reserved", {
                      count: material.reserved.value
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
      <div class="v5-production-era" aria-label={t(eraLabelKey)}>
        <span class="v5-production-era-medallion" aria-hidden="true">✣</span>
        <strong>{t(eraLabelKey)}</strong>
      </div>
      <span class="v5-production-output" aria-hidden="true">→</span>
      <div class="v5-production-destination">
        <span class="v5-destination-mark" aria-hidden="true">⌂</span>
        <span>
          <strong>{t("ui.v5.production.destination")}</strong>
          <small>{t("ui.v5.production.destination-copy")}</small>
        </span>
      </div>
    </section>
  );
}

function V5CivilizationCompactSummary({
  presentation,
  model
}: {
  readonly presentation: MvpCivilizationPanelInput;
  readonly model: MvpCivilizationPanelModel;
}) {
  const t = useTranslation();
  if (presentation.status === "unavailable") {
    return (
      <section
        class="v5-civilization-compact-summary"
        data-testid="v5-civilization-compact-summary"
        role="status"
      >
        <strong>{t("ui.v5.civilization.unavailable-title")}</strong>
        <span>{t("ui.v5.civilization.unavailable-copy")}</span>
      </section>
    );
  }
  const statusLabel = model.authoritativeReady
    ? t("ui.mvp.ready.title")
    : model.firstUnmet
      ? t(model.firstUnmet.labelKey)
      : t("ui.v5.frontier.locked");
  return (
    <section
      class="v5-civilization-compact-summary"
      data-testid="v5-civilization-compact-summary"
    >
      <div class="v5-compact-gate">
        <span class="v5-compact-row-icon" aria-hidden="true">◉</span>
        <div>
          <strong>{t("ui.mvp.eyebrow")}</strong>
          <span>{t(buildingLabelKey(presentation.civilization.headquarters.buildingId))} · {t("ui.mvp.outpost-name")}</span>
        </div>
      </div>
      <div class="v5-compact-facts" aria-label={t("ui.v5.civilization.aria")}>
        <span>
          <i class="v5-compact-row-icon" aria-hidden="true">♧</i>
          <span>
            <small>{t("ui.v5.civilization.hq")}</small>
            <strong>{t(buildingLabelKey(presentation.civilization.headquarters.buildingId))}</strong>
          </span>
        </span>
        <span>
          <i class="v5-compact-row-icon" aria-hidden="true">◎</i>
          <span>
            <small>{t("ui.v5.civilization.outpost")}</small>
            <strong>{t("ui.mvp.outpost-name")}</strong>
          </span>
        </span>
        <span>
          <i class="v5-compact-row-icon" aria-hidden="true">⊗</i>
          <span>
            <small>{t("ui.v5.civilization.supply")}</small>
            <strong>{t(itemLabelKey(presentation.civilization.settlement.supply.itemId))}</strong>
          </span>
        </span>
      </div>
      <div class="v5-compact-conditions">
        <div class="v5-compact-conditions-heading">
          <span class="v5-compact-row-icon" aria-hidden="true">⌃</span>
          <strong>{t("ui.mvp.requirements")}</strong>
        </div>
        {model.requirements.slice(0, 1).map((requirement) => (
          <div class="v5-compact-condition" key={requirement.id}>
            <strong>{t(requirement.labelKey)}</strong>
            {requirement.state === "complete" ? <span aria-label={t("ui.mvp.condition.complete")}>☑</span> : null}
          </div>
        ))}
      </div>
      <div class="v5-compact-progress">
        <span>{statusLabel}</span>
        <strong>{model.requirements.filter((requirement) => requirement.state === "complete").length} / {model.requirements.length}</strong>
      </div>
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
  presentation,
  model,
  onAuthorizeHeadquarters,
  onAuthorizeOutpost,
  onAuthorizeTransition,
  onLocateWorldCell
}: {
  readonly presentation: Extract<MvpCivilizationPanelInput, { status: "available" }>;
  readonly model: MvpCivilizationPanelModel;
  readonly onAuthorizeHeadquarters?: (() => void) | undefined;
  readonly onAuthorizeOutpost?: (() => void) | undefined;
  readonly onAuthorizeTransition?: (() => void) | undefined;
  readonly onLocateWorldCell?:
    ((position: { readonly x: number; readonly y: number }) => void) | undefined;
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

      <section class="v5-civilization-summary">
        <div class="v5-civilization-summary-row">
          <span>{t("ui.v5.civilization.hq")}</span>
          <strong>{t(buildingLabelKey(presentation.civilization.headquarters.buildingId))}</strong>
          <small>{projectStatusCopy(presentation.civilization.headquarters.projectStatus, t)}</small>
        </div>
        <div class="v5-civilization-summary-row">
          <span>{t("ui.v5.civilization.outpost")}</span>
          <strong>{t("ui.mvp.outpost-name")}</strong>
          <small>{projectStatusCopy(presentation.civilization.settlement.projectStatus, t)}</small>
        </div>
        <div class="v5-civilization-summary-row is-supply">
          <span>{t("ui.v5.civilization.supply")}</span>
          <strong>{t(itemLabelKey(presentation.civilization.settlement.supply.itemId))}</strong>
          <small>{supplyCopy(presentation.civilization.settlement.supply, t)}</small>
        </div>
      </section>

      <section class="v5-condition-panel" data-condition-count={model.requirements.length}>
        <div class="v5-section-heading">
          <div>
            <span class="v5-kicker">{t("ui.v5.conditions.kicker")}</span>
            <h2>{t("ui.mvp.requirements")}</h2>
          </div>
          <span class="v5-condition-count">{model.requirements.length} / 4</span>
        </div>
        <ol class="v5-condition-list">
          {model.requirements.map((requirement) => (
            <MvpRequirementRow key={requirement.id} requirement={requirement} />
          ))}
        </ol>
      </section>

      {model.firstUnmet ? (
        <section class="v5-first-unmet" data-testid="v5-first-unmet">
          <span class="v5-kicker">{t("ui.mvp.first-condition")}</span>
          <strong>{t(model.firstUnmet.labelKey)}</strong>
          <span>{t(`ui.mvp.condition.${model.firstUnmet.state}`)}</span>
        </section>
      ) : null}

      {model.firstFailure ? <MvpFailureDiagnostic failure={model.firstFailure} /> : null}

      <section class="v5-next-action" data-testid="v5-next-action">
        <span class="v5-kicker">{t("ui.mvp.next-action.label")}</span>
        <strong>{t(model.nextAction.detailKey)}</strong>
        <small>{t("ui.v5.next-action.authoritative")}</small>
      </section>

      <section class="v5-construction-panel" aria-labelledby="v5-construction-title">
        <div class="v5-section-heading">
          <div>
            <span class="v5-kicker">{t("ui.v5.construction.kicker")}</span>
            <h2 id="v5-construction-title">{t("ui.mvp.construction.title")}</h2>
          </div>
        </div>
        <V5ConstructionControl
          label={t("ui.mvp.headquarters")}
          actionLabel={t("ui.mvp.construction.authorize-headquarters")}
          authorization={model.construction.headquarters}
          onAuthorize={onAuthorizeHeadquarters}
        />
        <V5ConstructionControl
          label={t("ui.mvp.outpost")}
          actionLabel={t("ui.mvp.construction.authorize-outpost")}
          authorization={model.construction.outpost}
          onAuthorize={onAuthorizeOutpost}
        />
      </section>

      <section class={`v5-frontier-confirm${model.authoritativeReady ? " is-ready" : ""}`}>
        <div>
          <span class="v5-kicker">{t("ui.v5.frontier.kicker")}</span>
          <strong>{model.authoritativeReady ? t("ui.mvp.ready.title") : t("ui.v5.frontier.locked")}</strong>
        </div>
        <button
          type="button"
          disabled={!model.canAuthorizeTransition || onAuthorizeTransition === undefined}
          onClick={onAuthorizeTransition}
          data-testid="v5-frontier-confirm"
        >
          {t("ui.mvp.confirm-transition")}
        </button>
      </section>

      <MvpCivilizationDetails
        presentation={presentation}
        model={model}
        onLocateWorldCell={onLocateWorldCell}
      />
    </>
  );
}

function V5ConstructionControl({
  label,
  actionLabel,
  authorization,
  onAuthorize
}: {
  readonly label: string;
  readonly actionLabel: string;
  readonly authorization: MvpConstructionAuthorization;
  readonly onAuthorize?: (() => void) | undefined;
}) {
  const t = useTranslation();
  return (
    <div class="v5-construction-row" data-construction-status={authorization.status}>
      <div>
        <strong>{label}</strong>
        <small>{t(constructionStatusKey(authorization.status))}</small>
      </div>
      <button
        type="button"
        disabled={!authorization.canAuthorize || onAuthorize === undefined}
        onClick={onAuthorize}
      >
        {actionLabel}
      </button>
    </div>
  );
}

function projectStatusCopy(
  status: string,
  t: ReturnType<typeof useTranslation>
): string {
  return t(
    status === "completed"
      ? "ui.mvp.project.completed"
      : status === "in-progress"
        ? "ui.mvp.project.in-progress"
        : "ui.mvp.project.unavailable"
  );
}

function supplyCopy(
  supply: Extract<MvpCivilizationPanelInput, { status: "available" }>["civilization"]["settlement"]["supply"],
  t: ReturnType<typeof useTranslation>
): string {
  const rate = supply.currentPerMinute;
  const target = supply.requiredPerMinute;
  if (rate !== null && target !== null) {
    return `${rate} / ${target} ${t("ui.mvp.unit.per-minute")}`;
  }
  return t(
    supply.status === "qualified"
      ? "ui.mvp.supply.qualified"
      : supply.status === "in-progress"
        ? "ui.mvp.supply.in-progress"
        : "ui.mvp.supply.unavailable"
  );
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
