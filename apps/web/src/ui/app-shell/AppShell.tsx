import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from "preact/hooks";
import {
  CONTENT_CATALOG,
  TECHNOLOGY_PATH_CATALOG,
  TECHNOLOGY_RESEARCH_CATALOG,
  type ContentCatalog
} from "@fluxloom/content";
import { TICKS_PER_SECOND } from "@fluxloom/sim";
import {
  consumePlayEntryIntent,
  type PlayEntryIntent
} from "../../bootstrap/play-entry-intent";
import {
  GameRuntime,
  type RuntimeView
} from "../../application/game-runtime";
import type { SimulationPersistenceProfile } from "../../application/session/save-exchange";
import {
  buildingSelection
} from "../../application/controllers/build-catalog";
import {
  buildCatalogShortcuts
} from "../../application/controllers/build-catalog-shortcuts";
import {
  keyCodeLabel,
  resolveCoreKeyAction
} from "../../application/input/core-keybindings";
import {
  CLOSED_BUILD_CATALOG_STATE,
  transitionBuildCatalogNavigation,
  type BuildCatalogNavigationAction,
  type BuildCatalogNavigationState
} from "../../application/controllers/build-catalog-navigation";
import {
  projectBuildCatalog
} from "../../application/controllers/build-catalog-projection";
import type {
  ToolSelection
} from "../../application/controllers/build-tool-model";
import { BuildingInspector } from "../building-inspector/BuildingInspector";
import {
  ResourceNodeInspector
} from "../building-inspector/ResourceNodeInspector";
import { PlacementPreviewStatus } from "../controls/PlacementPreviewStatus";
import { BuildCatalogPanel } from "../controls/BuildCatalogPanel";
import {
  BUILD_CATALOG_PANEL_ID,
  BUILD_CATALOG_TOGGLE_ID
} from "../controls/build-catalog-dom";
import { INITIAL_RUNTIME_VIEW } from "./runtime-view";
import { SettingsPanel } from "../settings/SettingsPanel";
import { LocalizationProvider } from "../../localization/localization-context";
import {
  translate,
  type LocaleMessageOverlay
} from "../../localization/messages";
import { KeyboardGridCursor } from "./KeyboardGridCursor";
import { PauseMenu } from "./PauseMenu";
import { ResetConfirmDialog } from "./ResetConfirmDialog";
import {
  isInteractiveShortcutTarget
} from "../../application/input/interactive-shortcut-target";
import {
  readMvpCivilizationRuntimeActions,
  readMvpCivilizationRuntimeSnapshot,
  type MvpCivilizationCommandOutcomeContract
} from "./runtime-view";
import {
  createMvpEraTransitionPresentation,
  createMvpEraTransitionTerminalModel,
  isAuthoritativeFrontierTransition,
  projectMvpEraTransitionInput,
  type MvpEraTransitionSnapshot,
  type MvpEraTransitionPresentationInput,
  type MvpEraTransitionPresentation,
  type MvpEraTransitionTerminalModel
} from "../../application/civilization/mvp-era-transition";
import type { MvpTransitionOutcome } from "../hud/mvp-civilization-panel-model";
import { V5PlayHud } from "../v5/V5PlayHud";
import { AssetModuleDialog } from "../assets/AssetModuleDialog";
import { TechnologyTreeDialog } from "../technology/TechnologyTreeDialog";
import {
  AchievementChronicleDialog
} from "../achievements/AchievementChronicleDialog";
import {
  AchievementCompletionToast
} from "../achievements/AchievementCompletionToast";
import { projectTechnologyTree } from
  "../../application/technology/technology-tree-model";
import { parseTechnologyPathAuthority } from
  "../../application/technology/technology-path-authority";
import { projectCurrentResearchTrackers } from
  "../../application/technology/current-research-tracker-model";

const TECHNOLOGY_AUTHORITY = parseTechnologyPathAuthority(
  TECHNOLOGY_PATH_CATALOG
);

export interface AppShellProps {
  readonly catalog?: ContentCatalog;
  readonly runtimeFactory?: AppRuntimeFactory;
  readonly runtimeProfile?: SimulationPersistenceProfile;
  readonly playEntryIntent?: PlayEntryIntent | null;
  readonly messageOverlay?: LocaleMessageOverlay | null;
}

export type AppRuntimeFactory = (
  host: HTMLElement,
  listener: (view: RuntimeView) => void,
  profile?: SimulationPersistenceProfile,
  playEntryIntent?: PlayEntryIntent | null
) => Promise<GameRuntime>;

const DEFAULT_RUNTIME_FACTORY: AppRuntimeFactory = (
  host,
  listener,
  profile,
  playEntryIntent
) =>
  GameRuntime.create(host, listener, {
    ...(profile ? { profile } : {}),
    ...(playEntryIntent ? { playEntryIntent } : {})
  });

export function AppShell({
  catalog = CONTENT_CATALOG,
  runtimeFactory = DEFAULT_RUNTIME_FACTORY,
  runtimeProfile,
  playEntryIntent = null,
  messageOverlay = null
}: AppShellProps = {}) {
  const canvasHost = useRef<HTMLDivElement>(null);
  const runtime = useRef<GameRuntime | null>(null);
  const [view, setView] = useState<RuntimeView>(
    INITIAL_RUNTIME_VIEW
  );
  const [ready, setReady] = useState(false);
  const [fatalError, setFatalError] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [assetModuleOpen, setAssetModuleOpen] = useState(false);
  const [technologyTreeOpen, setTechnologyTreeOpen] = useState(false);
  const [technologyFocusNodeId, setTechnologyFocusNodeId] =
    useState<string | null>(null);
  const [journalOpen, setJournalOpen] = useState(false);
  const suppressAchievementCompletions = useCallback(() => {
    runtime.current?.suppressAchievementCompletions();
  }, []);
  const presentAchievementCompletion = useCallback((groupId: string) => {
    runtime.current?.presentAchievementCompletion(groupId);
  }, []);
  const [mvpTransition, setMvpTransition] =
    useState<MvpEraTransitionPresentation | null>(null);
  const [mvpTransitionTerminal, setMvpTransitionTerminal] =
    useState<MvpEraTransitionTerminalModel | null>(null);
  const [mvpTransitionOutcome, setMvpTransitionOutcome] =
    useState<MvpTransitionOutcome | null>(null);
  const mvpTransitionInput =
    useRef<MvpEraTransitionPresentationInput | null>(null);
  const mvpTransitionTimer = useRef<number | null>(null);
  const [catalogState, setCatalogState] =
    useState<BuildCatalogNavigationState>(
      CLOSED_BUILD_CATALOG_STATE
    );
  const mvpActions = readMvpCivilizationRuntimeActions(
    runtime.current
  );
  const mvpSnapshot = readMvpCivilizationRuntimeSnapshot(
    view,
    mvpActions !== null
  );
  const mvpBasePresentation =
    mvpSnapshot?.panel ?? {
      status: "unavailable" as const,
      reason: "civilization-runtime-unavailable"
    };
  const mvpPresentation =
    mvpBasePresentation.status === "available" &&
    mvpTransitionOutcome !== null
      ? {
          ...mvpBasePresentation,
          transitionOutcome: mvpTransitionOutcome
        }
      : mvpBasePresentation;
  const catalogProjection = useMemo(
    () =>
      projectBuildCatalog({
        catalog,
        unlockedContentIds:
          view.snapshot.progression.unlockedContentIds,
        activeEraId:
          view.civilization.snapshot?.activeEraId ?? null,
        eraOrder:
          TECHNOLOGY_PATH_CATALOG.deterministicOrder.era,
        technologyDefinitions:
          TECHNOLOGY_RESEARCH_CATALOG.definitions,
        shortcuts: buildCatalogShortcuts(view.coreKeybindings),
        headquartersStockpile: view.headquartersStockpile
      }),
    [
      catalog,
      view.snapshot.progression.unlockedContentIds,
      view.civilization.snapshot?.activeEraId,
      view.coreKeybindings,
      view.headquartersStockpile
    ]
  );
  const catalogOpen = catalogState.level !== "closed";
  const technologyTree = useMemo(
    () => projectTechnologyTree({
      authority: TECHNOLOGY_AUTHORITY,
      researchCatalogVersion: TECHNOLOGY_RESEARCH_CATALOG.version,
      research: view.technologyResearch,
      catalog,
      summary: view.snapshot,
      civilization: view.civilization.snapshot
    }),
    [catalog, view.civilization.snapshot, view.snapshot, view.technologyResearch]
  );
  const currentResearchTracker = useMemo(() => {
    if (view.technologyResearch === null) return [];
    return projectCurrentResearchTrackers({
      snapshot: view.technologyResearch,
      ticksPerSecond: TICKS_PER_SECOND,
      technologies: technologyTree.nodes
        .filter((node) => node.kind === "technology")
        .map((node) => ({
          technologyId: node.id,
          name: localizedTechnologyName(
            node,
            view.locale,
            messageOverlay
          ),
          branchId: node.branchId
        })),
      items: catalog.items.map((item) => ({
        itemId: item.id,
        name: translate(item.nameKey, view.locale, {}, messageOverlay),
        iconAssetId: item.iconAssetId
      }))
    });
  }, [catalog, messageOverlay, technologyTree, view.locale, view.technologyResearch]);
  const civilizationSnapshot = view.civilization.snapshot;
  const selectedCivicPosition = view.selectedPosition;
  const civicInspectorOpen =
    selectedCivicPosition !== null &&
    civilizationSnapshot !== null &&
    (sameGridCell(
      selectedCivicPosition,
      civilizationSnapshot.headquarters.position
    ) ||
      sameGridCell(
        selectedCivicPosition,
        civilizationSnapshot.settlement.position
      ));
  const inspectorOpen =
    view.selectedPosition !== null &&
    (
      view.selectedBuilding !== null ||
      view.selectedResourceNode !== null ||
      civicInspectorOpen
    );

  useEffect(() => {
    let active = true;
    const host = canvasHost.current;
    if (!host) return;

    // A retry/remount starts from a clean UI state.  In particular, an old
    // manifest failure must not keep the HUD in a permanent fail-closed toast
    // while a new runtime attempt is loading.
    setReady(false);
    setFatalError("");

    void runtimeFactory(
      host,
      (nextView) => {
        if (active) setView(nextView);
      },
      runtimeProfile,
      playEntryIntent
    )
      .then((game) => {
        if (!active) {
          game.destroy();
          return;
        }
        if (game.playEntryIntentApplied) {
          consumePlayEntryIntent();
        }
        runtime.current = game;
        setReady(true);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setReady(false);
        setFatalError(
          error instanceof Error
            ? error.message
            : translate(
                "ui.fatal.title",
                view.locale,
                {},
                messageOverlay
              )
        );
      });

    return () => {
      active = false;
      runtime.current?.destroy();
      runtime.current = null;
    };
  }, [messageOverlay, playEntryIntent, runtimeFactory, runtimeProfile]);

  useEffect(() => {
    document.documentElement.lang = view.locale;
  }, [view.locale]);

  useEffect(() => {
    return () => {
      if (mvpTransitionTimer.current !== null) {
        window.clearTimeout(mvpTransitionTimer.current);
      }
    };
  }, []);

  useLayoutEffect(() => {
    const handleCatalogShortcut = (event: KeyboardEvent) => {
      if (settingsOpen || view.paused || technologyTreeOpen || assetModuleOpen || journalOpen) return;
      if (
        event.code === "Escape" &&
        catalogState.level !== "closed"
      ) {
        event.preventDefault();
        event.stopImmediatePropagation();
        setCatalogState((current) =>
          transitionBuildCatalogNavigation(
            current,
            { type: "escape" },
            catalogProjection
          )
        );
        return;
      }
      const action = resolveCoreKeyAction(
        event.code,
        view.coreKeybindings
      );
      if (
        action === "simulation.pause" &&
        isBuildCatalogToggleTarget(event.target)
      ) {
        event.preventDefault();
        event.stopImmediatePropagation();
        runtime.current?.togglePause();
        return;
      }
      const buildingShortcutIndex =
        action === "build.1"
          ? 0
          : action === "build.2"
            ? 1
            : action === "build.3"
              ? 2
              : null;
      if (
        isBuildCatalogToggleTarget(event.target) &&
        buildingShortcutIndex !== null
      ) {
        event.preventDefault();
        event.stopImmediatePropagation();
        const shortcut = runtime.current?.getBuildingShortcut(
          buildingShortcutIndex
        );
        if (shortcut) runtime.current?.selectTool(shortcut);
        return;
      }
      if (
        action !== "catalog.toggle" ||
        (
          isInteractiveShortcutTarget(event.target) &&
          !isBuildCatalogTarget(event.target) &&
          !isBuildCatalogToggleTarget(event.target)
        )
      ) {
        return;
      }
      event.preventDefault();
      event.stopImmediatePropagation();
      if (catalogState.level === "closed") {
        runtime.current?.closeInspector();
      }
      setCatalogState((current) =>
        current.level === "closed"
          ? transitionBuildCatalogNavigation(
              current,
              { type: "open" },
              catalogProjection
            )
          : CLOSED_BUILD_CATALOG_STATE
      );
    };
    window.addEventListener(
      "keydown",
      handleCatalogShortcut,
      true
    );
    return () =>
      window.removeEventListener(
        "keydown",
        handleCatalogShortcut,
        true
      );
  }, [
    catalogProjection,
    catalogState.level,
    assetModuleOpen,
    settingsOpen,
    technologyTreeOpen,
    journalOpen,
    view.paused,
    view.coreKeybindings
  ]);

  useLayoutEffect(() => {
    const handleTechnologyShortcut = (event: KeyboardEvent) => {
      if (event.code === "Escape" && technologyTreeOpen) {
        event.preventDefault();
        event.stopImmediatePropagation();
        setTechnologyTreeOpen(false);
        return;
      }
      const action = resolveCoreKeyAction(event.code, view.coreKeybindings);
      if (action === "simulation.pause" && technologyTreeOpen) {
        event.preventDefault();
        event.stopImmediatePropagation();
        runtime.current?.togglePause();
        return;
      }
      if (action !== "panel.technology" || settingsOpen || resetConfirmOpen ||
        assetModuleOpen ||
        journalOpen ||
        (view.paused && !technologyTreeOpen) ||
        (isInteractiveShortcutTarget(event.target) && !technologyTreeOpen)) {
        return;
      }
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!technologyTreeOpen) {
        setCatalogState(CLOSED_BUILD_CATALOG_STATE);
        runtime.current?.closeInspector();
      }
      setTechnologyTreeOpen((open) => !open);
    };
    window.addEventListener("keydown", handleTechnologyShortcut, true);
    return () => window.removeEventListener(
      "keydown",
      handleTechnologyShortcut,
      true
    );
  }, [
    assetModuleOpen,
    resetConfirmOpen,
    settingsOpen,
    technologyTreeOpen,
    journalOpen,
    view.coreKeybindings,
    view.paused
  ]);

  useLayoutEffect(() => {
    const handleAssetShortcut = (event: KeyboardEvent) => {
      const action = resolveCoreKeyAction(event.code, view.coreKeybindings);
      if (action === "simulation.pause" && assetModuleOpen) {
        event.preventDefault();
        event.stopImmediatePropagation();
        runtime.current?.togglePause();
        return;
      }
      if (action !== "panel.assets" || settingsOpen || resetConfirmOpen ||
        technologyTreeOpen ||
        journalOpen ||
        (isInteractiveShortcutTarget(event.target) && !assetModuleOpen)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      const open = !assetModuleOpen;
      setAssetModuleOpen(open);
      runtime.current?.setAssetModuleOpen(open);
    };
    window.addEventListener("keydown", handleAssetShortcut, true);
    return () => window.removeEventListener("keydown", handleAssetShortcut, true);
  }, [assetModuleOpen, resetConfirmOpen, settingsOpen, technologyTreeOpen, journalOpen,
    view.coreKeybindings]);

  useLayoutEffect(() => {
    const handleJournalShortcut = (event: KeyboardEvent) => {
      const action = resolveCoreKeyAction(event.code, view.coreKeybindings);
      if (action === "simulation.pause" && journalOpen) {
        event.preventDefault();
        event.stopImmediatePropagation();
        runtime.current?.togglePause();
        return;
      }
      if (event.code === "Escape" && journalOpen) {
        event.preventDefault();
        event.stopImmediatePropagation();
        setJournalOpen(false);
        return;
      }
      if (action !== "panel.chronicle" || settingsOpen || resetConfirmOpen ||
        technologyTreeOpen || assetModuleOpen ||
        (view.paused && !journalOpen) ||
        (isInteractiveShortcutTarget(event.target) && !journalOpen)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (journalOpen) {
        setJournalOpen(false);
        return;
      }
      setCatalogState(CLOSED_BUILD_CATALOG_STATE);
      runtime.current?.closeInspector();
      setJournalOpen(true);
    };
    window.addEventListener("keydown", handleJournalShortcut, true);
    return () => window.removeEventListener(
      "keydown",
      handleJournalShortcut,
      true
    );
  }, [
    assetModuleOpen,
    journalOpen,
    resetConfirmOpen,
    settingsOpen,
    technologyTreeOpen,
    view.coreKeybindings,
    view.paused
  ]);

  useEffect(() => {
    const handlePauseEscape = (event: KeyboardEvent) => {
      if (
        event.code !== "Escape" ||
        !view.paused ||
        settingsOpen ||
        resetConfirmOpen ||
        technologyTreeOpen ||
        assetModuleOpen ||
        journalOpen
      ) {
        return;
      }
      event.preventDefault();
      event.stopImmediatePropagation();
      runtime.current?.togglePause();
    };
    window.addEventListener("keydown", handlePauseEscape, true);
    return () =>
      window.removeEventListener(
        "keydown",
        handlePauseEscape,
        true
      );
  }, [
    assetModuleOpen,
    resetConfirmOpen,
    settingsOpen,
    technologyTreeOpen,
    journalOpen,
    view.paused
  ]);

  function chooseTool(tool: ToolSelection): void {
    setCatalogState(CLOSED_BUILD_CATALOG_STATE);
    runtime.current?.selectTool(tool);
    // Selecting a world tool hands control back to the playable surface.
    // The catalog's close layout effect intentionally restores focus to its
    // toggle for ordinary dismissal, so defer this focus handoff until after
    // that commit. Otherwise KeyR and the other world shortcuts are ignored
    // because the now-hidden catalog leaves focus on an interactive button.
    window.requestAnimationFrame(() => {
      canvasHost.current
        ?.querySelector<HTMLCanvasElement>(
          'canvas[data-world-ready="true"]'
        )
        ?.focus({ preventScroll: true });
    });
  }

  function navigateCatalog(
    action: BuildCatalogNavigationAction
  ): void {
    if (action.type === "open") {
      runtime.current?.closeInspector();
    }
    setCatalogState((current) =>
      transitionBuildCatalogNavigation(
        current,
        action,
        catalogProjection
      )
    );
  }

  function toggleCatalog(): void {
    navigateCatalog({
      type: catalogOpen ? "close" : "open"
    });
  }

  function confirmResetGame(): void {
    setResetConfirmOpen(false);
    runtime.current?.resetGame();
  }

  function openSettings(): void {
    runtime.current?.setSystemPanelOpen(true);
    setSettingsOpen(true);
  }

  function closeSettings(): void {
    runtime.current?.setSystemPanelOpen(false);
    setSettingsOpen(false);
  }

  function openAssetModule(): void {
    setAssetModuleOpen(true);
    runtime.current?.setAssetModuleOpen(true);
  }

  function closeAssetModule(): void {
    setAssetModuleOpen(false);
    runtime.current?.setAssetModuleOpen(false);
  }

  function openJournal(): void {
    setCatalogState(CLOSED_BUILD_CATALOG_STATE);
    runtime.current?.closeInspector();
    setTechnologyTreeOpen(false);
    if (assetModuleOpen) closeAssetModule();
    setJournalOpen(true);
  }

  async function exportSlot(slotId: string): Promise<void> {
    const exported = await runtime.current?.saves.export(slotId);
    downloadExport(exported);
  }

  async function exportProtectedSave(): Promise<void> {
    const exported =
      await runtime.current?.saves.exportProtected();
    downloadExport(exported);
  }

  function downloadExport(
    exported:
      | Awaited<
          ReturnType<GameRuntime["saves"]["export"]>
        >
      | undefined
  ): void {
    if (!exported) return;
    const url = URL.createObjectURL(
      new Blob([exported.serialized], {
        type: "application/json"
      })
    );
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = exported.filename;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  }

  function presentMvpTransition(
    input: MvpEraTransitionPresentationInput
  ): void {
    if (mvpTransitionTimer.current !== null) {
      window.clearTimeout(mvpTransitionTimer.current);
      mvpTransitionTimer.current = null;
    }
    mvpTransitionInput.current = input;
    const presentation = createMvpEraTransitionPresentation(input, {
      reducedMotion: prefersReducedMotion(),
      audioEnabled: !view.audioMuted,
      assetAvailable: input.assetPair === "valid",
      skip: !input.committed
    });
    const terminal = createMvpEraTransitionTerminalModel(
      input,
      presentation
    );
    setMvpTransition(presentation);
    setMvpTransitionTerminal(
      presentation.terminal ? terminal : null
    );
    if (!presentation.terminal) {
      mvpTransitionTimer.current = window.setTimeout(() => {
        mvpTransitionTimer.current = null;
        setMvpTransitionTerminal(terminal);
      }, presentation.durationMs);
    }
  }

  function authorizeMvpFrontierTransition(): void {
    const outcome =
      mvpActions?.authorizeFrontierTransition() ?? null;
    if (!outcome) return;
    const previousEraId =
      mvpSnapshot?.panel.status === "available"
        ? mvpSnapshot.panel.civilization.activeEraId
        : null;
    const snapshot = projectTransitionSnapshot(
      outcome,
      previousEraId
    );
    if (!snapshot) return;
    const input = projectMvpEraTransitionInput(
      snapshot,
      snapshot.queryRevision
    );
    if (!input) return;
    if (input.committed && !isAuthoritativeFrontierTransition(input)) {
      return;
    }
    setMvpTransitionOutcome(
      input.committed
        ? null
        : {
            status: "rejected",
            activeEraId:
              input.activeEraId ?? previousEraId ?? "",
            reasonCode:
              input.reasonCode ?? "civilization-unavailable",
            recoveryAction:
              mvpSnapshot?.panel.status === "available"
                ? mvpSnapshot.panel.firstFailure
                    ?.recoveryAction ?? "retry-authorization"
                : "retry-authorization"
          }
    );
    presentMvpTransition(input);
  }

  function skipMvpTransition(): void {
    const input = mvpTransitionInput.current;
    if (!input || !input.committed) return;
    const presentation = createMvpEraTransitionPresentation(input, {
      reducedMotion: prefersReducedMotion(),
      audioEnabled: !view.audioMuted,
      assetAvailable: input.assetPair === "valid",
      skip: true
    });
    setMvpTransition(presentation);
    setMvpTransitionTerminal(
      createMvpEraTransitionTerminalModel(input, presentation)
    );
  }

  return (
    <LocalizationProvider
      locale={view.locale}
      messageOverlay={messageOverlay}
    >
      <main
        class="game-shell"
        data-v5-play="true"
        data-render-profile={view.renderProfile}
        data-catalog-open={String(catalogOpen)}
        data-asset-open={String(assetModuleOpen)}
        data-technology-open={String(technologyTreeOpen)}
        data-journal-open={String(journalOpen)}
        data-inspector-open={String(inspectorOpen)}
        data-selected-position={positionDataset(
          view.selectedPosition
        )}
        data-inspection-focus-position={positionDataset(
          view.inspectionFocusPosition
        )}
        data-keyboard-cursor-position={positionDataset(
          view.keyboardCursorPosition
        )}
      >
      <div
        ref={canvasHost}
        class="canvas-host"
        data-render-profile={view.renderProfile}
        data-testid="game-canvas-host"
      />
      <KeyboardGridCursor
        host={canvasHost.current}
        position={view.keyboardCursorPosition}
        cellSize={view.worldCellSize}
      />
      <V5PlayHud
          view={view}
          civilization={mvpPresentation}
          ready={ready}
          fatalError={fatalError}
          selectedBuildingName={selectedBuildingName(
            catalogProjection,
            view.selectedTool,
            (key) => translate(key, view.locale, {}, messageOverlay)
          )}
          catalogOpen={catalogOpen}
          catalogGuided={
            view.snapshot.progression.tutorialStepId ===
            "tutorial.material.choose-extractor"
          }
          onToggleCatalog={toggleCatalog}
          assetsOpen={assetModuleOpen}
          onOpenAssets={openAssetModule}
          technologyOpen={technologyTreeOpen}
          currentResearch={currentResearchTracker}
          onOpenTechnology={(technologyId = null) => {
            setTechnologyFocusNodeId(technologyId);
            setTechnologyTreeOpen(true);
          }}
          journalOpen={journalOpen}
          journalShortcut={view.coreKeybindings["panel.chronicle"]}
          onOpenJournal={openJournal}
          onChooseTool={chooseTool}
          onRotate={() => runtime.current?.rotateSelection()}
          onTogglePause={() => runtime.current?.togglePause()}
          onCycleSpeed={() => runtime.current?.cycleSpeed()}
          onResetCamera={() => runtime.current?.resetCamera()}
          onOpenSettings={openSettings}
          onZoomOut={() => runtime.current?.zoomBy(0.8)}
          onZoomIn={() => runtime.current?.zoomBy(1.25)}
          onToggleAudioMuted={() => runtime.current?.toggleAudioMuted()}
          onAuthorizeHeadquartersConstruction={
            mvpActions
              ? () => mvpActions.authorizeHeadquartersConstruction()
              : undefined
          }
          onAuthorizeOutpostConstruction={
            mvpActions
              ? () => mvpActions.authorizeOutpostConstruction()
              : undefined
          }
          onAuthorizeTransition={
            mvpActions
              ? authorizeMvpFrontierTransition
              : undefined
          }
          onLocateWorldCell={(position) =>
            runtime.current?.focusInspectionCell(position)
          }
          onNavigateMinimap={(position) =>
            runtime.current?.navigateMinimap(position)
          }
          transition={mvpTransition}
          transitionTerminal={mvpTransitionTerminal}
          onSkipTransition={skipMvpTransition}
          reducedMotion={prefersReducedMotion()}
        />
      <AssetModuleDialog
        open={assetModuleOpen}
        projection={view.assetModule}
        paused={view.paused}
        assetShortcut={view.coreKeybindings["panel.assets"]}
        pauseShortcut={view.coreKeybindings["simulation.pause"]}
        onClose={closeAssetModule}
        onLocate={(queryKey, targetKey) => {
          if (runtime.current?.locateAssetTarget(queryKey, targetKey)) {
            setAssetModuleOpen(false);
          }
        }}
      />
      <TechnologyTreeDialog
        open={technologyTreeOpen}
        model={technologyTree}
        focusNodeId={technologyFocusNodeId}
        technologyShortcut={view.coreKeybindings["panel.technology"]}
        pauseShortcut={view.coreKeybindings["simulation.pause"]}
        paused={view.paused}
        reducedMotion={prefersReducedMotion()}
        onSelectTechnology={(technologyId) => {
          runtime.current?.selectTechnology(technologyId);
        }}
        onClose={() => setTechnologyTreeOpen(false)}
      />
      <AchievementChronicleDialog
        open={journalOpen}
        snapshot={view.achievements}
        locale={view.locale}
        journalShortcut={keyCodeLabel(view.coreKeybindings["panel.chronicle"])}
        pauseShortcut={keyCodeLabel(view.coreKeybindings["simulation.pause"])}
        onClose={() => setJournalOpen(false)}
      />
      <AchievementCompletionToast
        queue={view.achievementCompletions}
        onPresent={presentAchievementCompletion}
        onSuppress={suppressAchievementCompletions}
        suppressed={
          Boolean(fatalError) ||
          settingsOpen ||
          resetConfirmOpen ||
          assetModuleOpen ||
          technologyTreeOpen ||
          journalOpen ||
          view.paused ||
          mvpTransition !== null
        }
      />
      <BuildingInspector
        snapshot={view.snapshot}
        civilization={view.civilization}
        lighting={view.lighting}
        headquartersStockpile={view.headquartersStockpile}
        building={view.selectedBuilding}
        position={view.selectedPosition}
        localFlowDiagnostic={view.localFlowDiagnostic}
        splitterFlowDiagnostic={view.splitterFlowDiagnostic}
        onSelectRecipe={(position, recipeId) =>
          runtime.current?.selectBuildingRecipe(position, recipeId)
        }
        onClose={() => runtime.current?.closeInspector()}
        onFocusCell={(position) =>
          runtime.current?.focusInspectionCell(position)
        }
      />
      <ResourceNodeInspector
        resourceNode={view.selectedResourceNode}
        onClose={() => runtime.current?.closeInspector()}
      />
      <BuildCatalogPanel
        state={catalogState}
        projection={catalogProjection}
        selectedTool={view.selectedTool}
        onNavigate={navigateCatalog}
        onChooseBuilding={(entry) =>
          chooseTool(buildingSelection(entry.buildingId))
        }
      />
      <PlacementPreviewStatus preview={view.placementPreview} />
      <PauseMenu
        open={view.paused}
        inactive={settingsOpen || resetConfirmOpen}
        onResume={() => runtime.current?.togglePause()}
        onOpenSettings={openSettings}
      />
      <ResetConfirmDialog
        open={resetConfirmOpen}
        onCancel={() => setResetConfirmOpen(false)}
        onConfirm={confirmResetGame}
      />
      <SettingsPanel
        open={settingsOpen}
        locale={view.locale}
        audioMuted={view.audioMuted}
        audioVolume={view.audioVolume}
        saveManagement={view.saveManagement}
        onClose={closeSettings}
        onLocaleChange={(locale) =>
          runtime.current?.setLocale(locale)
        }
          onToggleAudioMuted={() =>
            runtime.current?.toggleAudioMuted()
          }
        onAudioVolumeChange={(volume) =>
          runtime.current?.setAudioVolume(volume)
        }
        sfxMuted={view.sfxMuted}
        sfxVolume={view.sfxVolume}
        musicMuted={view.musicMuted}
        musicVolume={view.musicVolume}
        musicAvailable={view.musicAvailable}
        renderProfile={view.renderProfile}
        coreKeybindings={view.coreKeybindings}
        onToggleSfxMuted={() => runtime.current?.toggleSfxMuted()}
        onSfxVolumeChange={(volume) =>
          runtime.current?.setSfxVolume(volume)
        }
        onToggleMusicMuted={() =>
          runtime.current?.toggleMusicMuted()
        }
        onMusicVolumeChange={(volume) =>
          runtime.current?.setMusicVolume(volume)
        }
        onRenderProfileChange={(profile) =>
          runtime.current?.setRenderProfile(profile)
        }
        onCoreKeybindingChange={(action, code) =>
          runtime.current?.setCoreKeybinding(action, code) ?? false
        }
        onResetCoreKeybindings={() =>
          runtime.current?.resetCoreKeybindings()
        }
        onCreateSlot={(name) =>
          runtime.current?.saves.create(name)
        }
        onSwitchSlot={async (slotId) => {
          const activeRuntime = runtime.current;
          if (!activeRuntime) return false;
          if (view.saveManagement.activeSlotId === slotId) return true;
          const outcome = await activeRuntime.saves.switchTo(slotId);
          return outcome.simulationChanged;
        }}
        onRenameSlot={(slotId, name) =>
          runtime.current?.saves.rename(slotId, name)
        }
        onDeleteSlot={(slotId) =>
          runtime.current?.saves.delete(slotId)
        }
        onExportSlot={(slotId) => void exportSlot(slotId)}
        onExportProtected={() => void exportProtectedSave()}
        onImportSlot={(serialized) =>
          runtime.current?.saves.import(serialized)
        }
      />
      </main>
    </LocalizationProvider>
  );
}

function localizedTechnologyName(
  node: ReturnType<typeof projectTechnologyTree>["nodes"][number],
  locale: RuntimeView["locale"],
  messageOverlay: LocaleMessageOverlay | null
): string {
  for (const key of [node.labelKey, node.localizationKey]) {
    if (!key) continue;
    const localized = translate(key, locale, {}, messageOverlay);
    if (localized !== key) return localized;
  }
  return locale === "en" && node.labelEn ? node.labelEn : node.labelZhCN;
}

function projectTransitionSnapshot(
  outcome: MvpCivilizationCommandOutcomeContract,
  previousEraId: string | null
): MvpEraTransitionSnapshot | null {
  const snapshot = outcome.snapshot;
  if (!snapshot) return null;
  return {
    queryRevision: snapshot.tick,
    fromEraId: previousEraId ?? snapshot.activeEraId,
    toEraId: snapshot.activeEraId,
    result: outcome.committed ? "committed" : "rejected",
    activeEraId: snapshot.activeEraId,
    frontierGrantIds: [
      ...snapshot.grantedCapabilityIds,
      ...snapshot.activeObjectiveIds
    ],
    reasonCode:
      outcome.result?.ok === false
        ? outcome.result.reason ?? "civilization-unavailable"
        : outcome.committed
          ? null
          : "civilization-unavailable",
    startedAtMs:
      typeof performance === "undefined" ? 0 : performance.now(),
    visualVariant:
      outcome.committed &&
      snapshot.activeEraId === "era.frontier" &&
      snapshot.grantedCapabilityIds.length > 0 &&
      snapshot.activeObjectiveIds.length > 0
        ? "B"
        : "A",
    assetPair: "valid"
  };
}

function isBuildCatalogTarget(target: EventTarget | null): boolean {
  return target instanceof Element &&
    target.closest(`#${BUILD_CATALOG_PANEL_ID}`) !== null;
}

function isBuildCatalogToggleTarget(target: EventTarget | null): boolean {
  return target instanceof Element &&
    target.closest(`#${BUILD_CATALOG_TOGGLE_ID}`) !== null;
}

function sameGridCell(
  a: { readonly x: number; readonly y: number },
  b: { readonly x: number; readonly y: number }
): boolean {
  return a.x === b.x && a.y === b.y;
}

function selectedBuildingName(
  projection: ReturnType<typeof projectBuildCatalog>,
  selection: ToolSelection,
  t: (key: string) => string
): string | null {
  if (selection.type !== "building") return null;
  for (const category of projection.categories) {
    for (const group of category.groups) {
      const entry = group.entries.find(
        ({ buildingId }) =>
          buildingId === selection.buildingId
      );
      if (entry) return t(entry.nameKey);
    }
  }
  return null;
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function positionDataset(
  position: { readonly x: number; readonly y: number } | null
): string | undefined {
  return position ? `${position.x},${position.y}` : undefined;
}
