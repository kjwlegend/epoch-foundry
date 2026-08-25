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
  parseRuntimeEraId
} from "../../application/civilization/era-id";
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
  projectMvpEraTransitionInput,
  type MvpEraTransitionSnapshot,
  type MvpEraTransitionPresentationInput,
  type MvpEraTransitionPresentation,
  type MvpEraTransitionTerminalModel
} from "../../application/civilization/mvp-era-transition";
import type { MvpTransitionOutcome } from "../hud/mvp-civilization-panel-model";
import { MvpEraTransitionOverlay } from
  "../hud/MvpEraTransitionOverlay";
import { V5PlayHud } from "../v5/V5PlayHud";
import { AssetModuleDialog } from "../assets/AssetModuleDialog";
import { TechnologyTreeDialog } from "../technology/TechnologyTreeDialog";
import {
  AchievementChronicleDialog
} from "../achievements/AchievementChronicleDialog";
import {
  AchievementCompletionToast
} from "../achievements/AchievementCompletionToast";
import { PlayLoadingScreen } from "../loading/PlayLoadingScreen";
import { LoadingPrologueScreen } from
  "../loading/LoadingPrologueScreen";
import { FirstSessionTutorial } from "../tutorial/FirstSessionTutorial";
import {
  INITIAL_RUNTIME_LOADING_PROGRESS,
  runtimeLoadingProgress,
  type RuntimeLoadingProgressListener
} from "../../application/runtime-loading-progress";
import {
  advanceLoadingPrologueScene,
  completeLoadingPrologueEntry,
  createLoadingPrologueFlow,
  failLoadingPrologueEntry,
  LOADING_PROLOGUE_SCENE_DURATION_MS,
  requestLoadingPrologueEntry,
  setLoadingPrologueAssetsReady,
  startLoadingPrologue
} from "../../application/loading/loading-prologue-flow";
import { LoadingPrologueMarkerStore } from
  "../../application/loading/loading-prologue-marker";
import {
  fetchLoadingProloguePublication,
  LOADING_PROLOGUE_CARD_COUNT,
  LOADING_PROLOGUE_FAMILY_ID,
  preloadLoadingPrologueImages,
  type LoadingPrologueAssetProgress,
  type LoadingProloguePublication
} from
  "../../application/loading/loading-prologue-publication";
import { projectTechnologyTree } from
  "../../application/technology/technology-tree-model";
import { parseTechnologyPathAuthority } from
  "../../application/technology/technology-path-authority";
import type { TechnologyAuthorityNode } from
  "../../application/technology/technology-path-authority";
import {
  type CurrentResearchItemPresentation,
  type CurrentResearchTechnologyPresentation,
  projectCivilizationGuidanceTechnologyNodes,
  projectCurrentResearchTrackers
} from
  "../../application/technology/current-research-tracker-model";

const TECHNOLOGY_AUTHORITY = parseTechnologyPathAuthority(
  TECHNOLOGY_PATH_CATALOG
);
const EMPTY_BUILD_CATALOG_PROJECTION: ReturnType<
  typeof projectBuildCatalog
> = Object.freeze({ categories: Object.freeze([]) });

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
  playEntryIntent?: PlayEntryIntent | null,
  onLoadingProgress?: RuntimeLoadingProgressListener
) => Promise<GameRuntime>;

const DEFAULT_RUNTIME_FACTORY: AppRuntimeFactory = (
  host,
  listener,
  profile,
  playEntryIntent,
  onLoadingProgress
) =>
  GameRuntime.create(host, listener, {
    ...(profile ? { profile } : {}),
    ...(playEntryIntent ? { playEntryIntent } : {}),
    ...(onLoadingProgress ? { onLoadingProgress } : {})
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
  const prologueMarker = useRef(
    LoadingPrologueMarkerStore.create()
  );
  const [showLoadingPrologue] = useState(() =>
    playEntryIntent?.kind === "new" &&
    !(prologueMarker.current?.isCompleted(
      LOADING_PROLOGUE_FAMILY_ID
    ) ?? false)
  );
  const [view, setView] = useState<RuntimeView>(
    INITIAL_RUNTIME_VIEW
  );
  const [presentationLocale, setPresentationLocale] =
    useState<RuntimeView["locale"]>(INITIAL_RUNTIME_VIEW.locale);
  const [ready, setReady] = useState(false);
  const [runtimePrepared, setRuntimePrepared] = useState(false);
  const [fatalError, setFatalError] = useState("");
  const [loadingAttempt, setLoadingAttempt] = useState(0);
  const [prologuePublication, setProloguePublication] =
    useState<LoadingProloguePublication | null>(null);
  const [prologueFlow, setPrologueFlow] = useState(() =>
    createLoadingPrologueFlow(LOADING_PROLOGUE_CARD_COUNT)
  );
  const [prologueAssetProgress, setPrologueAssetProgress] =
    useState<LoadingPrologueAssetProgress>({
      taskId: "images",
      completed: 0,
      total: LOADING_PROLOGUE_CARD_COUNT
    });
  const [prologueImagesReady, setPrologueImagesReady] =
    useState(false);
  const [prologueError, setPrologueError] = useState("");
  const [entryError, setEntryError] = useState("");
  const prologueScenePlaying =
    prologueFlow.phase === "prologuePlaying" ||
    prologueFlow.phase === "assetsReadyWaitingPrologue";
  const [loadingProgress, setLoadingProgress] = useState(
    INITIAL_RUNTIME_LOADING_PROGRESS
  );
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
  const catalogOpen = catalogState.level !== "closed";
  const projectCurrentBuildCatalog = useCallback(
    () => projectBuildCatalog({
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
  const projectCurrentBuildCatalogRef = useRef(projectCurrentBuildCatalog);
  projectCurrentBuildCatalogRef.current = projectCurrentBuildCatalog;
  const catalogProjection = useMemo(
    () => catalogOpen ? projectCurrentBuildCatalog() : null,
    [catalogOpen, projectCurrentBuildCatalog]
  );
  const technologyTree = useMemo(
    () => technologyTreeOpen
      ? projectTechnologyTree({
          authority: TECHNOLOGY_AUTHORITY,
          researchCatalogVersion: TECHNOLOGY_RESEARCH_CATALOG.version,
          research: view.technologyResearch,
          catalog,
          summary: view.snapshot,
          civilization: view.civilization.snapshot,
          advancedTransition: view.civilization.advancedTransition,
          headquartersStockpile: view.headquartersStockpile
        })
      : null,
    [
      catalog,
      technologyTreeOpen,
      view.civilization.snapshot,
      view.civilization.advancedTransition,
      view.headquartersStockpile,
      view.snapshot,
      view.technologyResearch
    ]
  );
  const technologyTreeCache = useRef(technologyTree);
  if (technologyTree !== null) technologyTreeCache.current = technologyTree;
  const technologyTreeDialogModel = technologyTree ?? technologyTreeCache.current;
  const technologyGuidanceNodes = useMemo(
    () => technologyTree?.nodes ?? projectCivilizationGuidanceTechnologyNodes({
      authority: TECHNOLOGY_AUTHORITY,
      research: view.technologyResearch
    }),
    [
      technologyTree,
      view.technologyResearch
    ]
  );
  const technologyPresentationById = useMemo(() => new Map<
    string,
    CurrentResearchTechnologyPresentation
  >(
    TECHNOLOGY_AUTHORITY.nodes.map((node) => [
      node.technologyId,
      {
        technologyId: node.technologyId,
        name: localizedTechnologyName(node, view.locale, messageOverlay),
        branchId: node.branchId
      }
    ] as const)
  ), [messageOverlay, view.locale]);
  const itemPresentationById = useMemo(() => new Map<
    string,
    CurrentResearchItemPresentation
  >(catalog.items.map((item) => [
      item.id,
      {
        itemId: item.id,
        name: translate(item.nameKey, view.locale, {}, messageOverlay),
        iconAssetId: item.iconAssetId
      }
    ] as const)), [catalog, messageOverlay, view.locale]);
  const buildingNameKeyById = useMemo(() => new Map(catalog.buildings.map(
    (building) => [building.id, building.nameKey] as const
  )), [catalog]);
  const currentResearchTracker = useMemo(() => {
    if (view.technologyResearch === null) return [];
    const scheduledTechnologyIds = [
      ...(view.technologyResearch.activeTechnologyId === null
        ? []
        : [view.technologyResearch.activeTechnologyId]),
      ...view.technologyResearch.queueTechnologyIds
    ];
    const technologies = scheduledTechnologyIds.flatMap((technologyId) => {
      const presentation = technologyPresentationById.get(technologyId);
      return presentation ? [presentation] : [];
    });
    const requiredItemIds = new Set<string>();
    for (const technologyId of scheduledTechnologyIds) {
      const node = view.technologyResearch.nodes.find(
        (candidate) => candidate.technologyId === technologyId
      );
      for (const cost of node?.requiredCosts ?? []) {
        requiredItemIds.add(cost.itemId);
      }
    }
    const items = [...requiredItemIds].flatMap((itemId) => {
      const presentation = itemPresentationById.get(itemId);
      return presentation ? [presentation] : [];
    });
    return projectCurrentResearchTrackers({
      snapshot: view.technologyResearch,
      ticksPerSecond: TICKS_PER_SECOND,
      technologies,
      items
    });
  }, [itemPresentationById, technologyPresentationById, view.technologyResearch]);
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
  const tutorialStep = catalog.tutorialSteps.find(
    (step) => step.id === view.snapshot.progression.tutorialStepId
  ) ?? null;
  const tutorialSequence = catalog.tutorialSteps.filter(
    (step) => step.id !== "tutorial.material.explore"
  );
  const tutorialIndex = tutorialStep === null
    ? -1
    : tutorialSequence.findIndex((step) => step.id === tutorialStep.id);
  const tutorialVisible = tutorialStep !== null && tutorialIndex >= 0;
  const tutorialHintKey = tutorialStep && view.tutorialHintLevel > 0
    ? tutorialStep.hintKeys[view.tutorialHintLevel - 1] ?? null
    : null;
  const tutorialHint = tutorialHintKey
    ? translate(
        tutorialHintKey,
        view.locale,
        {},
        messageOverlay
      )
    : null;
  const tutorialShortcut = tutorialStep
    ? tutorialShortcutForStep(
        tutorialStep.id,
        view.coreKeybindings
      )
    : null;
  const tutorialAction = tutorialStep
    ? tutorialActionForStep(tutorialStep.id)
    : null;

  useEffect(() => {
    if (!showLoadingPrologue) return;
    const abort = new AbortController();
    let active = true;
    setProloguePublication(null);
    setPrologueImagesReady(false);
    setPrologueError("");
    setPrologueAssetProgress({
      taskId: "manifest",
      completed: 0,
      total: LOADING_PROLOGUE_CARD_COUNT
    });
    setPrologueFlow(createLoadingPrologueFlow(
      LOADING_PROLOGUE_CARD_COUNT
    ));

    void fetchLoadingProloguePublication({
      locale: view.locale,
      signal: abort.signal
    }).then(async (publication) => {
      if (!active) return;
      setProloguePublication(publication);
      setPrologueFlow((current) => startLoadingPrologue(current));
      await preloadLoadingPrologueImages({
        publication,
        signal: abort.signal,
        onProgress: (progress) => {
          if (active) setPrologueAssetProgress(progress);
        }
      });
      if (active) setPrologueImagesReady(true);
    }).catch((error: unknown) => {
      if (!active || abort.signal.aborted) return;
      setPrologueError(readLoadingError(error));
    });

    return () => {
      active = false;
      abort.abort();
    };
  }, [loadingAttempt, showLoadingPrologue]);

  useEffect(() => {
    let active = true;
    let preparedGame: GameRuntime | null = null;
    const host = canvasHost.current;
    if (!host) return;

    setReady(false);
    setRuntimePrepared(false);
    setFatalError("");
    setEntryError("");
    setLoadingProgress(INITIAL_RUNTIME_LOADING_PROGRESS);

    void runtimeFactory(
      host,
      (nextView) => {
        if (active) setView(nextView);
      },
      runtimeProfile,
      playEntryIntent,
      (progress) => {
        if (active) setLoadingProgress(progress);
      }
    ).then(async (game) => {
      if (!active) {
        game.destroy();
        return;
      }
      preparedGame = game;
      runtime.current = game;
      setPresentationLocale(game.preparedLocale);
      setLoadingProgress(runtimeLoadingProgress("ready", 1000));
      setRuntimePrepared(true);
      if (showLoadingPrologue) return;
      await game.enterWorld();
      if (!active) return;
      if (game.playEntryIntentApplied) consumePlayEntryIntent();
      setReady(true);
    }).catch((error: unknown) => {
      if (!active) return;
      setReady(false);
      setFatalError(readLoadingError(error));
    });

    return () => {
      active = false;
      if (runtime.current === preparedGame) runtime.current = null;
      preparedGame?.destroy();
    };
  }, [loadingAttempt, playEntryIntent, runtimeFactory, runtimeProfile,
    showLoadingPrologue]);

  useEffect(() => {
    if (!showLoadingPrologue || !runtimePrepared ||
      !prologueImagesReady) return;
    setPrologueFlow((current) =>
      setLoadingPrologueAssetsReady(current)
    );
  }, [prologueImagesReady, runtimePrepared, showLoadingPrologue]);

  useEffect(() => {
    if (!showLoadingPrologue || prologuePublication === null ||
      prologueFlow.prologueComplete || !prologueScenePlaying) {
      return;
    }
    const timer = window.setTimeout(() => {
      setPrologueFlow((current) =>
        advanceLoadingPrologueScene(current)
      );
    }, LOADING_PROLOGUE_SCENE_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [
    prologueFlow.cardIndex,
    prologueFlow.prologueComplete,
    prologueScenePlaying,
    prologuePublication,
    showLoadingPrologue
  ]);

  const activeLocale = ready ? view.locale : presentationLocale;

  useEffect(() => {
    document.documentElement.lang = activeLocale;
  }, [activeLocale]);

  useEffect(() => {
    if (!ready || !catalogOpen) return;
    runtime.current?.recordTutorialAction({
      type: "panel.opened",
      panelId: "build-catalog"
    });
  }, [catalogOpen, ready]);

  useEffect(() => {
    if (!ready || !assetModuleOpen) return;
    runtime.current?.recordTutorialAction({
      type: "panel.opened",
      panelId: "assets"
    });
  }, [assetModuleOpen, ready]);

  useEffect(() => {
    if (!ready || !technologyTreeOpen) return;
    runtime.current?.recordTutorialAction({
      type: "panel.opened",
      panelId: "technology"
    });
  }, [ready, technologyTreeOpen]);

  useEffect(() => {
    return () => {
      if (mvpTransitionTimer.current !== null) {
        window.clearTimeout(mvpTransitionTimer.current);
      }
    };
  }, []);

  useLayoutEffect(() => {
    if (!ready) return;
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
            catalogProjection ?? projectCurrentBuildCatalogRef.current()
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
      const projection = catalogProjection ??
        projectCurrentBuildCatalogRef.current();
      setCatalogState((current) =>
        current.level === "closed"
          ? transitionBuildCatalogNavigation(
              current,
              { type: "open" },
              projection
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
    ready,
    view.paused,
    view.coreKeybindings
  ]);

  useLayoutEffect(() => {
    if (!ready) return;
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
    ready,
    view.coreKeybindings,
    view.paused
  ]);

  useLayoutEffect(() => {
    if (!ready) return;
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
    ready, view.coreKeybindings]);

  useLayoutEffect(() => {
    if (!ready) return;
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
    ready,
    view.coreKeybindings,
    view.paused
  ]);

  useEffect(() => {
    if (!ready) return;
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
    ready,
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
    const projection = catalogProjection ?? projectCurrentBuildCatalog();
    setCatalogState((current) =>
      transitionBuildCatalogNavigation(
        current,
        action,
        projection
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

  function performTutorialAction(
    action: "build-catalog" | "assets" | "technology"
  ): void {
    if (action === "build-catalog") {
      if (!catalogOpen) toggleCatalog();
      return;
    }
    if (action === "assets") {
      if (!assetModuleOpen) openAssetModule();
      return;
    }
    setCatalogState(CLOSED_BUILD_CATALOG_STATE);
    if (assetModuleOpen) closeAssetModule();
    runtime.current?.closeInspector();
    setTechnologyFocusNodeId(
      "technology.fireseed.gather.01-habitat-reading"
    );
    setTechnologyTreeOpen(true);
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
    if (presentation.terminal) {
      scheduleMvpTransitionDismiss(700);
    } else {
      const terminalHoldMs = 400;
      mvpTransitionTimer.current = window.setTimeout(() => {
        mvpTransitionTimer.current = null;
        setMvpTransitionTerminal(terminal);
        scheduleMvpTransitionDismiss(terminalHoldMs);
      }, Math.max(0, presentation.durationMs - terminalHoldMs));
    }
  }

  function scheduleMvpTransitionDismiss(delayMs: number): void {
    if (mvpTransitionTimer.current !== null) {
      window.clearTimeout(mvpTransitionTimer.current);
    }
    mvpTransitionTimer.current = window.setTimeout(() => {
      mvpTransitionTimer.current = null;
      mvpTransitionInput.current = null;
      setMvpTransition(null);
      setMvpTransitionTerminal(null);
    }, delayMs);
  }

  function authorizeMvpEraTransition(
    fromEraId: `era.${string}`,
    toEraId: `era.${string}`
  ): void {
    const outcome = runtime.current?.authorizeEraTransition(
      fromEraId,
      toEraId
    ) ?? null;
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
    if (input.committed) setTechnologyTreeOpen(false);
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
    scheduleMvpTransitionDismiss(450);
  }

  function retryLoading(): void {
    setFatalError("");
    setPrologueError("");
    setEntryError("");
    setLoadingAttempt((attempt) => attempt + 1);
  }

  function enterPreparedWorld(): void {
    if (prologueFlow.phase !== "enterReady") return;
    const game = runtime.current;
    if (!game) return;
    setEntryError("");
    setPrologueFlow((current) =>
      requestLoadingPrologueEntry(current)
    );
    void game.enterWorld().then(() => {
      // An unmount or retry destroys and unpublishes the prepared runtime.
      // A late promise must never consume the URL intent or mark the story as
      // completed for a world the player did not actually enter.
      if (runtime.current !== game || !game.worldEntered) return;
      if (game.playEntryIntentApplied) consumePlayEntryIntent();
      prologueMarker.current?.markCompleted(
        LOADING_PROLOGUE_FAMILY_ID
      );
      setPrologueFlow((current) =>
        completeLoadingPrologueEntry(current)
      );
      setReady(true);
    }).catch((error: unknown) => {
      if (runtime.current !== game) return;
      setEntryError(readLoadingError(error));
      setPrologueFlow((current) =>
        failLoadingPrologueEntry(current)
      );
    });
  }

  return (
    <LocalizationProvider
      locale={activeLocale}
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
      {!ready && showLoadingPrologue && prologuePublication ? (
        <LoadingPrologueScreen
          publication={prologuePublication}
          flow={prologueFlow}
          assetProgress={prologueAssetProgress}
          runtimeProgress={loadingProgress}
          runtimePrepared={runtimePrepared}
          error={prologueError || fatalError || entryError}
          onEnter={enterPreparedWorld}
          onRetry={retryLoading}
        />
      ) : !ready ? (
        <PlayLoadingScreen
          progress={loadingProgress}
          error={prologueError || fatalError || entryError}
          onRetry={retryLoading}
        />
      ) : null}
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
            buildingNameKeyById,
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
          technologyNodes={technologyGuidanceNodes}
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
          onLocateWorldCell={(position) =>
            runtime.current?.focusInspectionCell(position)
          }
          onNavigateMinimap={(position) =>
            runtime.current?.navigateMinimap(position)
          }
          reducedMotion={prefersReducedMotion()}
        />
      {mvpTransition ? (
        <MvpEraTransitionOverlay
          presentation={mvpTransition}
          terminal={mvpTransitionTerminal}
          onSkip={skipMvpTransition}
        />
      ) : null}
      {ready && tutorialVisible && tutorialStep ? (
        <FirstSessionTutorial
          instruction={translate(
            tutorialStep.instructionKey,
            view.locale,
            {},
            messageOverlay
          )}
          hint={tutorialHint}
          progressLabel={translate(
            "ui.tutorial.progress",
            view.locale,
            {
              current: tutorialIndex + 1,
              total: tutorialSequence.length
            },
            messageOverlay
          )}
          shortcut={tutorialShortcut}
          actionLabel={tutorialAction === null
            ? null
            : translate(
                `ui.tutorial.action.${tutorialAction}`,
                view.locale,
                {},
                messageOverlay
              )}
          ariaLabel={translate(
            "ui.tutorial.aria",
            view.locale,
            {},
            messageOverlay
          )}
          guideLabel={translate(
            "ui.tutorial.guide",
            view.locale,
            {},
            messageOverlay
          )}
          helpLabel={translate(
            "ui.tutorial.help",
            view.locale,
            {},
            messageOverlay
          )}
          {...(tutorialAction === null
            ? {}
            : {
                onAction: () => performTutorialAction(tutorialAction)
              })}
        />
      ) : null}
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
      {technologyTreeDialogModel !== null ? (
        <TechnologyTreeDialog
          open={technologyTreeOpen}
          model={technologyTreeDialogModel}
          focusNodeId={technologyFocusNodeId}
          technologyShortcut={view.coreKeybindings["panel.technology"]}
          pauseShortcut={view.coreKeybindings["simulation.pause"]}
          paused={view.paused}
          reducedMotion={prefersReducedMotion()}
          onSelectTechnology={(technologyId) => {
            runtime.current?.selectTechnology(technologyId);
          }}
          onPauseTechnology={(technologyId) => {
            runtime.current?.pauseTechnology(technologyId);
          }}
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
          onAuthorizeEraTransition={authorizeMvpEraTransition}
          onClose={() => setTechnologyTreeOpen(false)}
        />
      ) : null}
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
        projection={
          catalogProjection ?? EMPTY_BUILD_CATALOG_PROJECTION
        }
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
        onRestoreSlot={(slotId) =>
          runtime.current?.saves.restore(slotId)
        }
        onDeleteSlot={(slotId) =>
          runtime.current?.saves.delete(slotId)
        }
        onExportSlot={(slotId) => void exportSlot(slotId)}
        onExportProtected={() => void exportProtectedSave()}
        onImportSlot={async (serialized) => {
          const activeRuntime = runtime.current;
          if (!activeRuntime) return false;
          const outcome = await activeRuntime.saves.import(serialized);
          return outcome.simulationChanged;
        }}
      />
      </main>
    </LocalizationProvider>
  );
}

function localizedTechnologyName(
  node: TechnologyAuthorityNode,
  locale: RuntimeView["locale"],
  messageOverlay: LocaleMessageOverlay | null
): string {
  const localized = translate(
    node.localizationKey,
    locale,
    {},
    messageOverlay
  );
  if (localized !== node.localizationKey) return localized;
  return locale === "en" && node.labelEn ? node.labelEn : node.labelZhCN;
}

function projectTransitionSnapshot(
  outcome: MvpCivilizationCommandOutcomeContract,
  previousEraId: string | null
): MvpEraTransitionSnapshot | null {
  const snapshot = outcome.snapshot;
  if (!snapshot) return null;
  const activeEraId = parseRuntimeEraId(snapshot.activeEraId);
  if (!activeEraId) return null;
  return {
    queryRevision: snapshot.tick,
    fromEraId: parseRuntimeEraId(previousEraId) ?? activeEraId,
    toEraId: activeEraId,
    result: outcome.committed ? "committed" : "rejected",
    activeEraId,
    grantIds: [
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
    visualVariant: activeEraId,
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
  buildingNameKeyById: ReadonlyMap<string, string>,
  selection: ToolSelection,
  t: (key: string) => string
): string | null {
  if (selection.type !== "building") return null;
  const nameKey = buildingNameKeyById.get(selection.buildingId);
  return nameKey ? t(nameKey) : null;
}

function tutorialShortcutForStep(
  stepId: string,
  bindings: RuntimeView["coreKeybindings"]
): string | null {
  if (
    stepId === "tutorial.material.open-build-catalog" ||
    stepId === "tutorial.material.choose-extractor"
  ) {
    return keyCodeLabel(bindings["catalog.toggle"]);
  }
  if (stepId === "tutorial.material.place-belt") {
    return keyCodeLabel(bindings["build.1"]);
  }
  if (stepId === "tutorial.material.rotate-building") {
    return keyCodeLabel(bindings["selection.rotate"]);
  }
  if (stepId === "tutorial.material.open-assets") {
    return keyCodeLabel(bindings["panel.assets"]);
  }
  if (
    stepId === "tutorial.material.open-technology" ||
    stepId === "tutorial.material.research-wood"
  ) {
    return keyCodeLabel(bindings["panel.technology"]);
  }
  return null;
}

function tutorialActionForStep(
  stepId: string
): "build-catalog" | "assets" | "technology" | null {
  if (
    stepId === "tutorial.material.open-build-catalog" ||
    stepId === "tutorial.material.choose-extractor" ||
    stepId === "tutorial.material.place-belt"
  ) {
    return "build-catalog";
  }
  if (stepId === "tutorial.material.open-assets") {
    return "assets";
  }
  if (
    stepId === "tutorial.material.open-technology" ||
    stepId === "tutorial.material.research-wood"
  ) {
    return "technology";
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

function readLoadingError(error: unknown): string {
  return error instanceof Error && error.message.trim().length > 0
    ? error.message
    : "unknown loading failure";
}
